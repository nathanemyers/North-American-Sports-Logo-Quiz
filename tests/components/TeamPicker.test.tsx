import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test, vi } from "vitest"

import { TeamPicker } from "@/components/TeamPicker"
import teamsJson from "@/data/teams.json"
import type { Team } from "@/game/types"

const teams = teamsJson as Team[]

function setup() {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
  const onPick = vi.fn()
  function Form() {
    const [picked, setPicked] = useState<Team | null>(null)
    return (
      <form onSubmit={onSubmit}>
        <TeamPicker
          teams={teams}
          picked={picked}
          onPick={(team) => {
            onPick(team?.name ?? null)
            setPicked(team)
          }}
        />
        <button>Guess</button>
      </form>
    )
  }
  render(<Form />)
  return { user: userEvent.setup(), box: screen.getByRole("combobox", { name: "Team" }), onSubmit, onPick }
}

const options = () => screen.queryAllByRole("option").map((option) => option.textContent)

test("suggestions start at the second character", async () => {
  const { user, box } = setup()
  await user.type(box, "p")
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  await user.type(box, "ack")
  expect(options()).toEqual(["Green Bay Packers"])
})

test("suggestions show full names without leagues", async () => {
  const { user, box } = setup()
  await user.type(box, "chicago")
  const chicago = teams.filter((team) => team.name.startsWith("Chicago")).map((team) => team.name)
  expect(options().sort()).toEqual(chicago.sort())
  // By role, so this fails if the count is hidden from screen readers.
  const announced = screen.getAllByRole("status").map((status) => status.textContent)
  expect(announced.join(" ")).toContain(`${chicago.length} teams match`)
})

test("clicking a suggestion fills the box without submitting", async () => {
  const { user, box, onSubmit, onPick } = setup()
  await user.type(box, "pack")
  await user.click(screen.getByRole("option", { name: "Green Bay Packers" }))
  expect(box).toHaveValue("Green Bay Packers")
  expect(onPick).toHaveBeenLastCalledWith("Green Bay Packers")
  expect(onSubmit).not.toHaveBeenCalled()
})

test("the arrow keys move, Enter picks, and Enter again submits", async () => {
  const { user, box, onSubmit, onPick } = setup()
  await user.type(box, "giants")
  await user.keyboard("{ArrowDown}{Enter}")
  expect(onPick).toHaveBeenLastCalledWith("San Francisco Giants")
  expect(onSubmit).not.toHaveBeenCalled()
  await user.keyboard("{Enter}")
  expect(onSubmit).toHaveBeenCalledTimes(1)
})

test("changing the text clears the picked team", async () => {
  const { user, box, onPick } = setup()
  await user.type(box, "pack{Enter}")
  expect(onPick).toHaveBeenLastCalledWith("Green Bay Packers")
  await user.type(box, "{Backspace}")
  expect(onPick).toHaveBeenLastCalledWith(null)
  expect(options()).toEqual(["Green Bay Packers"])
})

test("Escape closes the suggestions and keeps the text", async () => {
  const { user, box } = setup()
  await user.type(box, "pack{Escape}")
  expect(options()).toEqual([])
  expect(box).toHaveValue("pack")
})

test("leaving the box keeps the text", async () => {
  const { user, box } = setup()
  await user.type(box, "pack")
  await user.tab()
  expect(box).toHaveValue("pack")
})

test("says when nothing matches", async () => {
  const { user, box } = setup()
  await user.type(box, "zzzz")
  expect(screen.getByText(/^No teams match/)).toBeVisible()
})
