export const LEAGUES = [
  "NFL",
  "NBA",
  "MLB",
  "NHL",
  "MLS",
  "WNBA",
  "CFL",
  "PWHL",
] as const
export type League = (typeof LEAGUES)[number]

export const LOGO_TYPES = [
  "primary",
  "secondary",
  "alternate",
  "cap",
  "helmet",
  "batting practice",
] as const
export type LogoType = (typeof LOGO_TYPES)[number]

export type Team = {
  id: string
  league: League
  name: string
  /** Empty when the name has no location, such as Athletics. */
  location: string
  /** Empty when the team has none, such as Toronto FC. */
  nickname: string
  shortNames: string[]
}

export type Logo = {
  id: string
  teamId: string
  letter: string
  /** File name in public/logos/. */
  image: string
  /** Shown before the answer, so it must never name the team or its location. */
  description: string
  type: LogoType
  source: string
  checkedOn: string
}

export type HintType = {
  id: string
  label: string
  cost: number
  reveal: (logo: Logo, team: Team) => string
}

export type Rules = {
  correct: number
  wrong: number
  pass: number
  hints: HintType[]
}

export type Result = {
  logoId: string
  outcome: "correct" | "wrong" | "passed" | "unavailable"
  /** Only set for a guess. */
  guessTeamId?: string
  /** Points gained or lost, not including hints. */
  points: number
}

export type BoughtHint = {
  logoId: string
  hintId: string
  /** The cost when it was bought, so later rule changes do not alter the round. */
  cost: number
}

export type Round = {
  version: number
  order: string[]
  position: number
  results: Result[]
  hints: BoughtHint[]
}
