import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import App from "@/App"

import { logos, teams } from "../unit/helpers"

export const button = (name: string | RegExp) => screen.getByRole("button", { name })

/** Starts a round of three logos: Bears (NFL), Cubs (MLB), Packers (NFL). */
export async function startQuiz() {
  const user = userEvent.setup()
  const view = render(<App logos={logos} teams={teams} />)
  await user.click(button("Start round"))
  const team = () => screen.getByRole("combobox", { name: "Team" })
  return {
    user,
    team,
    unmount: view.unmount,
    pick: (name: string) => user.type(team(), `${name}{Enter}`),
    guess: async (name: string) => {
      await user.type(team(), `${name}{Enter}`)
      await user.click(button("Guess"))
    },
    endRound: async () => {
      await user.click(button("End round"))
      await user.click(screen.getAllByRole("button", { name: "End round" }).at(-1)!)
    },
  }
}
