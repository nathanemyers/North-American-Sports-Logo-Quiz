import type { Logo, Team } from "@/game/types"

export const team = (id: string, name: string, league: Team["league"] = "NFL"): Team => ({
  id,
  league,
  name,
  location: "",
  nickname: "",
  shortNames: [],
})

export const logo = (id: string, letter: string, teamId: string): Logo => ({
  id,
  teamId,
  letter,
  image: `${id}.webp`,
  description: `Plain ${letter}`,
  type: "primary",
  source: "https://example.com",
  checkedOn: "2026-12-30",
})

export const teams = [
  team("bears", "Chicago Bears"),
  team("cubs", "Chicago Cubs", "MLB"),
  team("packers", "Green Bay Packers"),
  team("jets", "Winnipeg Jets", "NHL"),
]

/** Three logos that always play in this order. */
export const logos = [logo("a1", "B", "bears"), logo("b2", "C", "cubs"), logo("c3", "G", "packers")]
