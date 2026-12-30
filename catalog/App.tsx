import { useEffect, useMemo, useRef, useState } from "react"

import { api, type Outcome } from "./api"
import { LookAlikes } from "./components/LookAlikes"
import { LogoList } from "./components/LogoList"
import { LogoReview } from "./components/LogoReview"
import { NewLogo } from "./components/NewLogo"
import { Teams } from "./components/Teams"
import { Problems } from "./components/parts"
import { applyFilters, NO_FILTERS, nextLogo, type Filters } from "./filters"
import type { Action, Problem, Snapshot } from "./rules/types"

const openLogo = () => window.location.hash.slice(1)

export function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [problems, setProblems] = useState<Problem[]>([])
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [openId, setOpenId] = useState(openLogo)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const heading = useRef<HTMLHeadingElement>(null)
  const firstView = useRef(true)
  /** True while moving on by itself, so the message about the last logo stays. */
  const keepMessage = useRef(false)

  useEffect(() => {
    api.load().then((outcome) => {
      if ("snapshot" in outcome) setSnapshot(outcome.snapshot)
      else setProblems(outcome.problems)
    })
    const follow = () => {
      setOpenId(openLogo())
      if (!keepMessage.current) setMessage("")
      keepMessage.current = false
    }
    window.addEventListener("hashchange", follow)
    return () => window.removeEventListener("hashchange", follow)
  }, [])

  const loaded = snapshot !== null
  useEffect(() => {
    if (!loaded) return
    if (firstView.current) firstView.current = false
    else {
      window.scrollTo(0, 0)
      heading.current?.focus()
    }
  }, [openId, loaded])

  const teams = useMemo(
    () => new Map(snapshot?.teams.map((team) => [team.id, team])),
    [snapshot],
  )
  const logos = useMemo(
    () => (snapshot ? applyFilters(snapshot.logos, teams, filters) : []),
    [snapshot, teams, filters],
  )

  if (!snapshot) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        {problems.length > 0 ? <Problems problems={problems} /> : <p>Loading the catalog…</p>}
      </main>
    )
  }

  const logo = snapshot.logos.find((logo) => logo.id === openId)
  const undecided = snapshot.pairs.filter((pair) => pair.open).length

  async function save(change: Promise<Outcome>, done: string, after?: (now: Snapshot) => void) {
    setBusy(true)
    setMessage("")
    const outcome = await change
    setBusy(false)
    if ("problems" in outcome) return outcome.problems
    setSnapshot(outcome.snapshot)
    setMessage(done)
    after?.(outcome.snapshot)
    return []
  }

  function saveDecision(id: string, action: Action, reason: string) {
    return save(api.decide(id, action, reason), "", (now) => {
      const { need } = now.logos.find((logo) => logo.id === id)!
      setMessage(
        {
          approved: `Approved. ${need === "image" ? "Add its image next." : "Check the image, then confirm the logo."}`,
          rejected: "Rejected. The record and your reason are kept.",
          removed: "Removed from the quiz. The record and your reason are kept.",
          restored: "Restored as a candidate. Approve or reject it.",
        }[action],
      )
      // The button that was pressed is gone.
      heading.current?.focus()
    })
  }

  function openNext(now: Snapshot, done = "") {
    const left = applyFilters(now.logos, new Map(now.teams.map((t) => [t.id, t])), filters)
    // Someone can open a logo that the filters hide, so fall back to the whole list.
    const before = logos.some(({ id }) => id === openId) ? logos : snapshot!.logos
    const next = nextLogo(before, openId, left)
    keepMessage.current = (next ?? "") !== openId
    window.location.hash = next ?? ""
    setMessage(next ? done : `${done} There are no more logos in this list.`.trim())
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-6 p-6">
      <p
        role="status"
        className={message ? "rounded-lg border bg-muted p-3" : "sr-only"}
      >
        {message}
      </p>
      {logo ? (
        <LogoReview
          // A new logo starts with empty forms.
          key={logo.id}
          logo={logo}
          teams={snapshot.teams}
          logos={snapshot.logos}
          pairs={snapshot.pairs}
          busy={busy}
          heading={heading}
          onDecide={(action, reason) => saveDecision(logo.id, action, reason)}
          onMark={(otherId) =>
            save(api.markPair(logo.id, otherId), "Marked as look-alikes. Neither is ready until you decide.")
          }
          onNext={() => openNext(snapshot)}
          onStillCurrent={(checkedOn) =>
            save(api.correct(logo.id, { checkedOn }), "Still current. The date checked is now today.")
          }
          onCorrect={(changes) => save(api.correct(logo.id, changes), "Details saved.")}
          onAddImage={(file, from) =>
            save(api.addImage(logo.id, file, from), "Image added. Check it, then confirm the logo.")
          }
          onRejectImage={() =>
            save(api.discardImage(logo.id), "Image rejected. This logo needs a new one.")
          }
          onConfirm={() => {
            const name = `${teams.get(logo.teamId)?.name} ${logo.letter}`
            return save(api.confirm(logo.id, logo.confirmationKey), "", (now) =>
              openNext(now, `${name} confirmed.`),
            )
          }}
        />
      ) : openId === "new" ? (
        <NewLogo
          snapshot={snapshot}
          busy={busy}
          heading={heading}
          onRecord={(details) =>
            save(api.record(details), "", (now) => {
              keepMessage.current = true
              setMessage("Recorded as a candidate. Approve or reject it.")
              window.location.hash = now.logos.at(-1)!.id
            })
          }
        />
      ) : openId === "look-alikes" ? (
        <LookAlikes
          snapshot={snapshot}
          busy={busy}
          heading={heading}
          onDecide={(id, choice) =>
            save(api.decidePair(id, choice), "Decision saved.", () => heading.current?.focus())
          }
        />
      ) : openId === "teams" ? (
        <Teams
          snapshot={snapshot}
          busy={busy}
          heading={heading}
          onRename={(id, names) =>
            save(api.renameTeam(id, names), "", (now) => {
              const left = now.logos.filter(
                (logo) => logo.teamId === id && logo.need === "confirmation",
              ).length
              setMessage(
                left === 0
                  ? "Team saved."
                  : `Team saved. ${left === 1 ? "1 logo needs" : `${left} logos need`} confirming.`,
              )
            })
          }
        />
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
            Logo Catalog
          </h1>
          <p>
            <a href="#new" className="underline">
              Add a new logo
            </a>
          </p>
          <p>
            <a href="#look-alikes" className="underline">
              Look-alikes
            </a>{" "}
            ({undecided} to decide)
          </p>
          <p>
            <a href="#teams" className="underline">
              Teams
            </a>
          </p>
          {openId && <p>That logo is not in the catalog.</p>}
          <LogoList
            snapshot={snapshot}
            teams={teams}
            logos={logos}
            filters={filters}
            onFilter={setFilters}
          />
        </>
      )}
    </main>
  )
}
