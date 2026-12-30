import type { Rules } from "./types"

/**
 * The point values and hints. They are provisional: change them here and the
 * game, the rules on the start page and the buttons all follow.
 */
export const RULES: Rules = {
  correct: 5,
  wrong: -3,
  pass: 0,
  hints: [
    {
      id: "league",
      label: "League",
      cost: 3,
      reveal: (_logo, team) => team.league,
    },
  ],
}
