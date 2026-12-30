import type { League, LogoType, Team } from "../../src/game/types.ts"

export type Status = "candidate" | "approved" | "rejected" | "removed"
export type Action = "approved" | "rejected" | "removed" | "restored"

export type Decision = {
  action: Action
  date: string
  /** Always set for rejected and removed. */
  reason?: string
}

export type LogoImage = {
  /** File name in catalog/originals/. */
  original: string
  /** Page or file the image came from. */
  from: string
  /** SHA-256 of the finished image. */
  fingerprint: string
  /** True if the original had to be enlarged. */
  small: boolean
}

export type Confirmation = {
  date: string
  /** The confirmation key of what was confirmed. */
  of: string
}

/** The parts of a record the owner can correct. */
export type LogoDetails = {
  teamId: string
  letter: string
  type: LogoType
  description: string
  source: string
  checkedOn: string
}

export type LogoRecord = LogoDetails & {
  id: string
  status: Status
  /** Oldest first. Never edited or deleted. */
  decisions: Decision[]
  image: LogoImage | null
  confirmation: Confirmation | null
}

/** The names of a team that the owner can change. */
export type TeamNames = Pick<Team, "name" | "location" | "nickname" | "shortNames">

export type PairDecision = "keep both" | "keep one" | "keep neither"

export type LookAlikePair = {
  logoIds: [string, string]
  decision: PairDecision | null
  date?: string
  reason?: string
}

export type Need = "image" | "confirmation" | "look-alike" | "ready"

/** A record as the page sees it, with everything that is worked out. */
export type LogoView = LogoRecord & {
  /** Null unless the logo is approved. */
  need: Need | null
  due: boolean
  confirmationKey: string
}

/** A pair as the page sees it. */
export type PairView = LookAlikePair & {
  id: string
  /** True while it still has to be decided. */
  open: boolean
}

export type Totals = Record<Need | "due", number>

export type Snapshot = {
  logos: LogoView[]
  pairs: PairView[]
  teams: Team[]
  totals: { all: Totals; byLeague: Record<League, Totals> }
}

export type Problem = {
  /** The field it belongs to, or empty for the whole request. */
  field: string
  message: string
  /** Another logo that causes the problem. */
  logoId?: string
}

/** Thrown when a change is not allowed. Nothing is saved. */
export class Refused extends Error {
  problems: Problem[]

  constructor(problems: Problem[]) {
    super(problems.map((problem) => problem.message).join(" "))
    this.problems = problems
  }
}

export function refuse(field: string, message: string): never {
  throw new Refused([{ field, message }])
}
