import { randomBytes } from "node:crypto"

import sharp from "sharp"

import type { Team } from "../../src/game/types.ts"
import { confirmationKey } from "../rules/confirmation.ts"
import { decidePair, isOpen, markPair, pairId } from "../rules/pairs.ts"
import { imageName, publish } from "../rules/publish.ts"
import { countTotals, isDue, whatItNeeds } from "../rules/readiness.ts"
import { confirm, decide } from "../rules/status.ts"
import {
  refuse,
  Refused,
  type Action,
  type LogoDetails,
  type LogoRecord,
  type LookAlikePair,
  type PairDecision,
  type Problem,
  type Snapshot,
  type TeamNames,
} from "../rules/types.ts"
import { checkDetails, checkImageAddress, checkTeamNames } from "../rules/validate.ts"
import { CatalogFiles } from "./files.ts"
import { fingerprintOf, normalize } from "./normalize.ts"
import { makePlaceholder } from "./placeholder.ts"

const RECORDS = "catalog/logos.json"
const PAIRS = "catalog/pairs.json"
const TEAMS = "src/data/teams.json"
const QUIZ_LOGOS = "src/data/logos.json"
const finished = (id: string) => `public/logos/${imageName(id)}`
const originalPath = (name: string) => `catalog/originals/${name}`

/** Longest side of an original when shown on the page. */
const SHOWN = 1024

const DETAILS = ["teamId", "letter", "type", "description", "source", "checkedOn"] as const

/** Takes the details out of a request. Fields that are left out use the fallback. */
function readDetails(
  given: Partial<LogoDetails>,
  fallback: Partial<LogoDetails> = {},
): LogoDetails {
  const entries = DETAILS.map((field) => {
    const value = given[field] ?? fallback[field] ?? ""
    if (typeof value !== "string") refuse(field, "Enter text.")
    return [field, value.trim()]
  })
  return Object.fromEntries(entries) as LogoDetails
}

/** Takes a team's names out of a request. Names that are left out stay as they are. */
function readNames(given: Partial<TeamNames>, team: Team): TeamNames {
  const read = (field: "name" | "location" | "nickname") => {
    const value = given[field] ?? team[field]
    if (typeof value !== "string") refuse(field, "Enter text.")
    return value.trim()
  }
  const shortNames: unknown = given.shortNames ?? team.shortNames
  if (!Array.isArray(shortNames) || !shortNames.every((short) => typeof short === "string")) {
    refuse("shortNames", "Enter text.")
  }
  return {
    name: read("name"),
    location: read("location"),
    nickname: read("nickname"),
    shortNames: [...new Set(shortNames.map((short: string) => short.trim()))],
  }
}

/** A random id, so it says nothing about the team. */
function newId(logos: LogoRecord[]): string {
  for (;;) {
    const id = `l-${randomBytes(2).toString("hex")}`
    if (!logos.some((logo) => logo.id === id)) return id
  }
}

type Options = {
  /** The project folder, or a copy of it in tests. */
  root: string
  /** Today's date as YYYY-MM-DD. */
  today?: () => string
  files?: CatalogFiles
}

export type Catalog = ReturnType<typeof createCatalog>

export function createCatalog({
  root,
  // Swedish dates are written as YYYY-MM-DD, in this computer's time zone.
  today = () => new Date().toLocaleDateString("sv-SE"),
  files = new CatalogFiles(root),
}: Options) {
  // Changes run one at a time, so two of them cannot overwrite each other.
  let last: Promise<unknown> = Promise.resolve()
  function inTurn<T>(work: () => Promise<T>): Promise<T> {
    const result = last.then(work)
    last = result.catch(() => {})
    return result
  }

  const readTeams = () => files.readJson<Team[]>(TEAMS)
  const readLogos = () => files.readJson<LogoRecord[]>(RECORDS)
  const readPairs = () => files.readJson<LookAlikePair[]>(PAIRS)

  async function snapshot(): Promise<Snapshot> {
    const [records, storedPairs, teams] = await Promise.all([
      readLogos(),
      readPairs(),
      readTeams(),
    ])
    const pairs = storedPairs.map((pair) => ({
      ...pair,
      id: pairId(pair),
      open: isOpen(pair, records),
    }))
    const openPairs = pairs.filter((pair) => pair.open)
    const teamById = new Map(teams.map((team) => [team.id, team]))
    const logos = await Promise.all(
      records.map(async (logo) => {
        const team = teamById.get(logo.teamId)
        const file = logo.image && (await files.read(finished(logo.id)))
        return {
          ...logo,
          need: whatItNeeds(logo, team, openPairs, file && fingerprintOf(file)),
          due: logo.status === "approved" && isDue(logo.checkedOn, today()),
          confirmationKey: confirmationKey(logo, team),
        }
      }),
    )
    return { logos, pairs, teams, totals: countTotals(logos, teams) }
  }

  /** Whether the logo's image is in place and is the one on record. */
  async function hasImage(logo: LogoRecord) {
    const file = logo.image && (await files.read(finished(logo.id)))
    return Boolean(file) && fingerprintOf(file!) === logo.image?.fingerprint
  }

  /**
   * Makes the finished image of a logo that joins the quiz. A logo that was
   * removed earlier still has its original. Any other gets a placeholder.
   */
  async function putImageBack(logo: LogoRecord): Promise<LogoRecord["image"]> {
    const original = logo.image && (await files.read(originalPath(logo.image.original)))
    if (logo.image && original) {
      const result = await normalize(original)
      await files.save(finished(logo.id), result.image)
      return { ...logo.image, fingerprint: result.fingerprint, small: result.small }
    }
    await files.save(finished(logo.id), await makePlaceholder(logo.letter))
    return null
  }

  /** Changes one record, then saves the records and the quiz's list. */
  function change(
    id: string,
    update: (
      logo: LogoRecord,
      context: { logos: LogoRecord[]; teams: Team[] },
    ) => LogoRecord | Promise<LogoRecord>,
    afterSaving?: (before: LogoRecord, after: LogoRecord) => Promise<void>,
  ): Promise<Snapshot> {
    return inTurn(async () => {
      const [logos, teams] = await Promise.all([readLogos(), readTeams()])
      const before = logos.find((logo) => logo.id === id)
      if (!before) refuse("", "This logo is no longer in the catalog.")
      const after = await update(before, { logos, teams })
      const updated = logos.map((logo) => (logo.id === id ? after : logo))
      await files.saveJson(RECORDS, updated)
      await files.saveJson(QUIZ_LOGOS, publish(updated))
      await afterSaving?.(before, after)
      return snapshot()
    })
  }

  return {
    snapshot,

    /** Records a new candidate, which becomes the last logo in the catalog. */
    record(given: Partial<LogoDetails>) {
      return inTurn(async () => {
        const [logos, teams] = await Promise.all([readLogos(), readTeams()])
        const details = readDetails(given)
        const problems = checkDetails(details, { logos, teams, today: today() })
        if (problems.length > 0) throw new Refused(problems)
        const logo: LogoRecord = {
          id: newId(logos),
          ...details,
          status: "candidate",
          decisions: [],
          image: null,
          confirmation: null,
        }
        // The quiz's list does not change until the logo is approved.
        await files.saveJson(RECORDS, [...logos, logo])
        return snapshot()
      })
    },

    /** Approves, rejects, removes or restores a logo. */
    decide(id: string, action: Action, reason: string) {
      return change(
        id,
        async (logo, context) => {
          const decided = decide(logo, action, today(), reason)
          if (action !== "approved") return decided
          const problems = checkDetails(logo, { ...context, today: today(), id })
          if (problems.length > 0) throw new Refused(problems)
          // The image is put in place first, so the quiz never lists one that is missing.
          return { ...decided, image: await putImageBack(logo) }
        },
        async (_, after) => {
          // Players must not get the image. The original is kept to make it again.
          if (after.status !== "approved") await files.remove(finished(id))
        },
      )
    },

    /** Corrects a logo's details. Fields that are left out stay as they are. */
    correct(id: string, changes: Partial<LogoDetails>) {
      return change(
        id,
        (logo, context) => {
          const details = readDetails(changes, logo)
          const problems = checkDetails(details, { ...context, today: today(), id })
          if (problems.length > 0) throw new Refused(problems)
          return { ...logo, ...details }
        },
        async (before, after) => {
          const showsPlaceholder = after.status === "approved" && !after.image
          if (showsPlaceholder && before.letter !== after.letter) {
            await files.save(finished(id), await makePlaceholder(after.letter))
          }
        },
      )
    },

    addImage(id: string, file: Buffer, from: string) {
      return change(
        id,
        async (logo) => {
          const problems: Problem[] = checkImageAddress(from)
          if (logo.status !== "approved") {
            problems.push({ field: "", message: "Only an approved logo can have an image." })
          }
          if (problems.length > 0) throw new Refused(problems)

          const result = await normalize(file)
          const original = `${id}.${result.extension}`
          await files.save(originalPath(original), file)
          await files.save(finished(id), result.image)
          return {
            ...logo,
            image: {
              original,
              from,
              fingerprint: result.fingerprint,
              small: result.small,
            },
            // A new image always has to be looked at, even if it is identical.
            confirmation: null,
          }
        },
        async (before, after) => {
          if (before.image && before.image.original !== after.image?.original) {
            await files.remove(originalPath(before.image.original))
          }
        },
      )
    },

    discardImage(id: string) {
      return change(
        id,
        (logo) => {
          if (logo.status !== "approved") {
            refuse("", "Only an approved logo's image can be rejected.")
          }
          if (!logo.image) refuse("", "This logo has no image.")
          return { ...logo, image: null, confirmation: null }
        },
        async (before) => {
          await files.save(finished(id), await makePlaceholder(before.letter))
          if (before.image) await files.remove(originalPath(before.image.original))
        },
      )
    },

    confirm(id: string, shownKey: string) {
      return change(id, async (logo, context) => {
        if (logo.image && !(await hasImage(logo))) {
          refuse("", "The image file is missing or was changed. Add it again.")
        }
        const problems = checkDetails(logo, { ...context, today: today(), id })
        if (problems.length > 0) throw new Refused(problems)
        const team = context.teams.find((team) => team.id === logo.teamId)
        return confirm(logo, team, shownKey, today())
      })
    },

    /** Changes a team's names. All its logos then have to be confirmed again. */
    renameTeam(id: string, given: Partial<TeamNames>) {
      return inTurn(async () => {
        const [logos, teams] = await Promise.all([readLogos(), readTeams()])
        const team = teams.find((team) => team.id === id)
        if (!team) refuse("", "This team is not in the list.")
        const names = readNames(given, team)
        const problems = checkTeamNames(names, id, teams)
        if (problems.length > 0) throw new Refused(problems)
        const renamed: Team = { ...team, ...names }
        if (JSON.stringify(renamed) === JSON.stringify(team)) return snapshot()

        // The records come first. If saving stops there, nothing counts as ready by mistake.
        await files.saveJson(
          RECORDS,
          logos.map((logo) => (logo.teamId === id ? { ...logo, confirmation: null } : logo)),
        )
        await files.saveJson(
          TEAMS,
          teams.map((other) => (other === team ? renamed : other)),
        )
        return snapshot()
      })
    },

    markPair(firstId: string, secondId: string) {
      return inTurn(async () => {
        const [logos, pairs] = await Promise.all([readLogos(), readPairs()])
        await files.saveJson(PAIRS, markPair(pairs, logos, firstId, secondId))
        return snapshot()
      })
    },

    decidePair(
      id: string,
      choice: {
        decision: PairDecision
        keepId: string
        reason: string
        /** Confirmation keys of the two logos as the page showed them. */
        keys: string[]
      },
    ) {
      return inTurn(async () => {
        const [logos, pairs, teams] = await Promise.all([readLogos(), readPairs(), readTeams()])
        const pair = pairs.find((pair) => pairId(pair) === id)
        if (!pair) refuse("", "This pair is no longer in the catalog.")
        for (const [index, logoId] of pair.logoIds.entries()) {
          const logo = logos.find((logo) => logo.id === logoId)
          if (!logo || !(await hasImage(logo))) {
            refuse("", "Both logos need a real image before you can decide.")
          }
          const team = teams.find((team) => team.id === logo.teamId)
          if (confirmationKey(logo, team) !== choice.keys[index]) {
            refuse("", "One of these logos has changed since the page showed it. Compare them again.")
          }
        }

        const { decision, keepId, reason } = choice
        const result = decidePair(pair, logos, decision, keepId, reason, today())
        // The records come first. If saving stops there, the pair is already settled.
        await files.saveJson(RECORDS, result.logos)
        await files.saveJson(PAIRS, pairs.map((other) => (other === pair ? result.pair : other)))
        await files.saveJson(QUIZ_LOGOS, publish(result.logos))
        for (const logo of result.logos) {
          // Players must not get the image. The original is kept to make it again.
          if (pair.logoIds.includes(logo.id) && logo.status === "removed") {
            await files.remove(finished(logo.id))
          }
        }
        return snapshot()
      })
    },

    /** The image players see, or null. */
    readImage: (id: string) => files.read(finished(id)),

    /** The original drawn as a PNG, so an SVG is never opened in the page. */
    async readOriginal(id: string): Promise<Buffer | null> {
      const logo = (await readLogos()).find((logo) => logo.id === id)
      const file = logo?.image && (await files.read(originalPath(logo.image.original)))
      if (!file) return null
      return sharp(file)
        .rotate()
        .resize(SHOWN, SHOWN, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer()
    },
  }
}
