import { expect, type Page } from "@playwright/test"
import { readFileSync } from "node:fs"

import type { Logo, Team } from "../../src/game/types"

export const logos: Logo[] = JSON.parse(readFileSync("src/data/logos.json", "utf8"))
export const teams: Team[] = JSON.parse(readFileSync("src/data/teams.json", "utf8"))
export const teamById = new Map(teams.map((team) => [team.id, team]))

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name })
export const teamBox = (page: Page) => page.getByRole("combobox", { name: "Team" })
export const score = (page: Page, points: number) =>
  expect(page.getByText(`Score ${points}`, { exact: true })).toBeVisible()

/** The logo on screen and its team, looked up from the image name. */
export async function shown(page: Page): Promise<{ logo: Logo; team: Team }> {
  const src = await page.locator("main img").getAttribute("src")
  const logo = logos.find((logo) => src?.endsWith(`/${logo.image}`))!
  return { logo, team: teamById.get(logo.teamId)! }
}

export async function start(page: Page) {
  await page.goto("/")
  await button(page, "Start round").click()
  await expect(teamBox(page)).toBeFocused()
}

export async function pick(page: Page, name: string) {
  await teamBox(page).fill(name)
  await page.getByRole("option", { name, exact: true }).click()
  await expect(teamBox(page)).toHaveValue(name)
}

export async function guess(page: Page, name: string) {
  await pick(page, name)
  await button(page, "Guess").click()
}

export async function next(page: Page, position: number) {
  await button(page, "Continue").click()
  await expect(page.getByText(`${position} of ${logos.length}`, { exact: true })).toBeVisible()
}

/** Closes the end round question without ending the round. */
export async function keepPlaying(page: Page) {
  await button(page, "Keep playing").click()
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
}

export async function endRound(page: Page) {
  await button(page, "End round").click()
  await page.getByRole("alertdialog").getByRole("button", { name: "End round" }).click()
  await expect(page.getByRole("heading", { level: 1, name: /^Final score/ })).toBeVisible()
}
