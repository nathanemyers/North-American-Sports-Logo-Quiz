import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, test, vi } from "vitest"

import { LogoReview } from "../../../catalog/components/LogoReview"
import type { LogoView, Problem } from "../../../catalog/rules/types"
import { image, packers, record } from "../../unit/catalog/helpers"

const saved = async (): Promise<Problem[]> => []

function show(changes: Partial<LogoView> = {}, handlers = {}) {
  const props = {
    onNext: vi.fn(),
    onStillCurrent: vi.fn(async (): Promise<Problem[]> => []),
    onMark: vi.fn(saved),
    onDecide: vi.fn(saved),
    logos: [] as LogoView[],
    pairs: [],
    onCorrect: vi.fn(saved),
    onAddImage: vi.fn(saved),
    onRejectImage: vi.fn(saved),
    onConfirm: vi.fn(saved),
    ...handlers,
  }
  const logo: LogoView = {
    ...record(),
    need: "image",
    due: false,
    confirmationKey: "key",
    ...changes,
  }
  render(
    <LogoReview logo={logo} teams={[packers]} busy={false} heading={createRef()} {...props} />,
  )
  return { ...props, user: userEvent.setup() }
}
const button = (name: string) => screen.getByRole("button", { name })
const png = new File(["x"], "g.png", { type: "image/png" })

describe("adding an image", () => {
  test("sends the file and its address, then empties the form", async () => {
    const { user, onAddImage } = show()
    await user.upload(screen.getByLabelText("Image file"), png)
    await user.type(screen.getByLabelText(/Web address it came from/), "https://example.com/brand")
    await user.click(button("Add image"))
    expect(onAddImage).toHaveBeenCalledWith(png, "https://example.com/brand")
    expect(screen.getByLabelText(/Web address it came from/)).toHaveValue("")
  })

  test("needs a file", async () => {
    const { user, onAddImage } = show()
    await user.click(button("Add image"))
    expect(onAddImage).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Image file")).toHaveAccessibleDescription("Choose an image.")
  })

  test("a refused image explains why and keeps what was entered", async () => {
    const { user } = show(
      {},
      { onAddImage: async () => [{ field: "from", message: "Enter another address." }] },
    )
    await user.upload(screen.getByLabelText("Image file"), png)
    await user.type(screen.getByLabelText(/Web address it came from/), "https://x.test")
    await user.click(button("Add image"))
    const address = screen.getByLabelText(/Web address it came from/)
    expect(address).toBeInvalid()
    expect(address).toHaveAccessibleDescription("Enter another address.")
    expect(address).toHaveValue("https://x.test")
  })
})

describe("checking an image", () => {
  test("a logo without an image cannot be confirmed", () => {
    show()
    expect(screen.queryByRole("button", { name: "Confirm logo" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Reject image" })).toBeNull()
  })

  test("the image can be confirmed or rejected", async () => {
    const { user, onConfirm, onRejectImage } = show({ need: "confirmation", image })
    expect(screen.getByRole("img", { name: /as you added it/ })).toBeVisible()
    expect(within(screen.getByRole("region", { name: "Confirm" })).getAllByRole("listitem")).toHaveLength(4)
    await user.click(button("Confirm logo"))
    expect(onConfirm).toHaveBeenCalledOnce()
    await user.click(button("Reject image"))
    expect(onRejectImage).toHaveBeenCalledOnce()
  })

  test("a refused confirmation explains why", async () => {
    const { user } = show(
      { need: "confirmation", image },
      { onConfirm: async () => [{ field: "", message: "This logo has changed." }] },
    )
    await user.click(button("Confirm logo"))
    expect(screen.getByRole("alert")).toHaveTextContent("This logo has changed.")
  })

  test("a small original has a warning", () => {
    show({ need: "confirmation", image: { ...image, small: true } })
    expect(screen.getByText(/smaller than needed/)).toBeVisible()
  })

  test("a rejected logo shows its reason and takes no image", () => {
    show({
      need: null,
      status: "rejected",
      decisions: [{ action: "rejected", date: "2026-12-29", reason: "Not a letter" }],
    })
    expect(screen.getByText("Rejected on 2026-12-29: Not a letter")).toBeVisible()
    expect(screen.queryByLabelText("Image file")).toBeNull()
  })
})

describe("correcting details", () => {
  test("saves the changes and returns to the button", async () => {
    const { user, onCorrect } = show()
    await user.click(button("Edit details"))
    const description = screen.getByLabelText("Description")
    await user.clear(description)
    await user.type(description, "A pale G")
    await user.click(button("Save details"))
    expect(onCorrect).toHaveBeenCalledWith(expect.objectContaining({ description: "A pale G", letter: "G" }))
    await vi.waitFor(() => expect(button("Edit details")).toHaveFocus())
  })

  test("a refused change stays open with the reason", async () => {
    const { user } = show(
      {},
      { onCorrect: async () => [{ field: "description", message: "This gives away the team: Packers." }] },
    )
    await user.click(button("Edit details"))
    await user.click(button("Save details"))
    expect(screen.getByLabelText("Description")).toHaveAccessibleDescription(/gives away/)
  })
})

describe("marking a look-alike", () => {
  const other = (id: string, changes: Partial<LogoView> = {}): LogoView => ({
    ...record({ id, description: `Shape ${id}` }),
    need: "image",
    due: false,
    confirmationKey: id,
    ...changes,
  })

  test("offers only approved logos with the same letter that are not marked yet", async () => {
    const { user, onMark } = show(
      {},
      {
        logos: [
          other("l-0001"),
          other("l-0002"),
          other("l-0003", { letter: "B" }),
          other("l-0004", { status: "rejected", need: null }),
          other("l-0005"),
        ],
        pairs: [{ id: "p", logoIds: ["l-0005", "l-0001"], decision: null, open: true }],
      },
    )
    const select = screen.getByLabelText(/Another G/)
    expect(within(select).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Choose a logo",
      "Green Bay Packers: Shape l-0002",
    ])
    await user.click(button("Mark as look-alikes"))
    expect(onMark).not.toHaveBeenCalled()
    await user.selectOptions(select, "l-0002")
    await user.click(button("Mark as look-alikes"))
    expect(onMark).toHaveBeenCalledWith("l-0002")
  })
})
