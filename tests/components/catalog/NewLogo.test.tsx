import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, test, vi } from "vitest"

import { DecisionForm } from "../../../catalog/components/DecisionForm"
import { NewLogo } from "../../../catalog/components/NewLogo"
import type { Problem, Snapshot, Status } from "../../../catalog/rules/types"
import { packers, record } from "../../unit/catalog/helpers"

const button = (name: string) => screen.getByRole("button", { name })

describe("new logo form", () => {
  const rejected = {
    ...record({
      status: "rejected",
      decisions: [{ action: "rejected", date: "2026-12-29", reason: "Two letters" }],
    }),
    need: null,
    due: false,
    confirmationKey: "",
  }
  const snapshot = { logos: [rejected], pairs: [], teams: [packers] } as unknown as Snapshot

  function show(problems: Problem[] = []) {
    const onRecord = vi.fn(async () => problems)
    render(<NewLogo snapshot={snapshot} busy={false} heading={createRef()} onRecord={onRecord} />)
    return { onRecord, user: userEvent.setup() }
  }

  test("sends every detail", async () => {
    const { user, onRecord } = show()
    await user.selectOptions(screen.getByLabelText("Team"), packers.id)
    await user.type(screen.getByLabelText("Letter"), "g")
    await user.selectOptions(screen.getByLabelText("Type"), "cap")
    await user.type(screen.getByLabelText("Description"), "Round shape")
    await user.type(screen.getByLabelText("Listing source"), "https://example.com/1")
    await user.click(button("Record candidate"))
    expect(onRecord).toHaveBeenCalledWith({
      teamId: packers.id,
      letter: "G",
      type: "cap",
      description: "Round shape",
      source: "https://example.com/1",
      checkedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
  })

  test("shows each problem beside its field", async () => {
    const { user } = show([
      { field: "teamId", message: "Choose a team." },
      { field: "checkedOn", message: "Enter a real date." },
      { field: "", message: "Not responding." },
    ])
    await user.click(button("Record candidate"))
    expect(screen.getByLabelText("Team")).toHaveAccessibleDescription("Choose a team.")
    expect(screen.getByLabelText("Date checked")).toHaveAccessibleDescription("Enter a real date.")
    expect(screen.getByText("Not responding.")).toBeVisible()
  })

  test("shows why an earlier logo was turned down, with a link to restore it", async () => {
    const { user } = show([{ field: "source", message: "Already used.", logoId: rejected.id }])
    await user.click(button("Record candidate"))
    expect(screen.getByText("Rejected on 2026-12-29: Two letters")).toBeVisible()
    expect(screen.getByRole("link", { name: "Open it to restore it" })).toHaveAttribute(
      "href",
      `#${rejected.id}`,
    )
  })
})

describe("decision buttons", () => {
  function show(status: Status, problems: Problem[] = []) {
    const onDecide = vi.fn(async () => problems)
    render(<DecisionForm status={status} disabled={false} onDecide={onDecide} />)
    return { onDecide, user: userEvent.setup() }
  }

  test.each<[Status, string[]]>([
    ["candidate", ["Approve", "Reject"]],
    ["approved", ["Remove"]],
    ["rejected", ["Restore"]],
    ["removed", ["Restore"]],
  ])("a %s logo offers %j", (status, names) => {
    show(status)
    expect(screen.getAllByRole("button").map((each) => each.textContent)).toEqual(names)
  })

  test.each<[Status, string, string]>([
    ["candidate", "Reject", "rejected"],
    ["approved", "Remove", "removed"],
  ])("a %s logo needs a reason to %s", async (status, name, action) => {
    const { user, onDecide } = show(status)
    await user.click(button(name))
    expect(onDecide).not.toHaveBeenCalled()
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Give a reason.")
    await user.type(screen.getByRole("textbox"), "Two letters")
    await user.click(button(name))
    expect(onDecide).toHaveBeenCalledWith(action, "Two letters")
  })

  test("approving and restoring need no reason", async () => {
    const { user, onDecide } = show("candidate")
    await user.click(button("Approve"))
    expect(onDecide).toHaveBeenCalledWith("approved", "")
  })

  test("a refused decision explains why", async () => {
    const { user } = show("candidate", [{ field: "description", message: "This gives away the team." }])
    await user.click(button("Approve"))
    expect(screen.getByRole("alert")).toHaveTextContent("This gives away the team.")
  })
})
