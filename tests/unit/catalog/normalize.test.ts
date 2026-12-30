// @vitest-environment node
import sharp from "sharp"
import { describe, expect, test } from "vitest"

import { MARGIN, normalize, SIZE } from "../../../catalog/server/normalize"

type Format = "png" | "jpeg" | "webp"

/** Draws a test picture. Nothing here is a real logo. */
const draw = (shapes: string, width = 1200, height = 1200) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes}</svg>`,
  )
const picture = (svg: Buffer, format: Format = "png") => sharp(svg).toFormat(format).toBuffer()

const WHITE = '<rect width="100%" height="100%" fill="#fff"/>'
const DISC = '<circle cx="600" cy="600" r="500" fill="#c8102e"/>'

async function look(image: Buffer) {
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true })
  expect(info).toMatchObject({ width: SIZE, height: SIZE, channels: 4 })
  const at = (x: number, y: number) => [...data.subarray((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)]
  let [left, top, right, bottom] = [SIZE, SIZE, -1, -1]
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (data[(y * SIZE + x) * 4 + 3] < 8) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  return { data, at, box: { left, top, right: SIZE - 1 - right, bottom: SIZE - 1 - bottom } }
}

const near = (actual: number[], expected: number[], tolerance = 12) =>
  actual.forEach((value, i) => expect(Math.abs(value - expected[i])).toBeLessThanOrEqual(tolerance))

describe("size", () => {
  test("a round logo fills the space inside the margin", async () => {
    const { box, at } = await look((await normalize(await picture(draw(DISC)))).image)
    for (const side of Object.values(box)) expect(Math.abs(side - MARGIN)).toBeLessThanOrEqual(1)
    near(at(512, 512), [200, 16, 46, 255])
  })

  test.each([
    ["wide", '<rect x="100" y="500" width="1000" height="200"/>', "left", "top"],
    ["tall", '<rect x="500" y="100" width="200" height="1000"/>', "top", "left"],
  ] as const)("a %s logo is centered and not stretched", async (_, shape, long, short) => {
    const { box } = await look((await normalize(await picture(draw(shape)))).image)
    expect(box[long]).toBe(MARGIN)
    // A fifth of 896 is 179, which leaves about 422 on each side.
    expect(Math.abs(box[short] - 422)).toBeLessThanOrEqual(2)
    expect(Math.abs(box.left - box.right)).toBeLessThanOrEqual(1)
    expect(Math.abs(box.top - box.bottom)).toBeLessThanOrEqual(1)
  })

  test("a small original is marked, but an SVG never is", async () => {
    const small = draw('<circle cx="100" cy="100" r="80" fill="#00573f"/>', 200, 200)
    expect((await normalize(await picture(small))).small).toBe(true)
    expect(await normalize(small)).toMatchObject({ small: false, extension: "svg" })
    expect((await normalize(await picture(draw(DISC)))).small).toBe(false)
  })
})

describe("background", () => {
  test.each<Format>(["png", "jpeg", "webp"])("a plain one is cleared from a %s", async (format) => {
    const ring = `${WHITE}${DISC}<circle cx="600" cy="600" r="250" fill="#fff"/>`
    const { at } = await look((await normalize(await picture(draw(ring), format))).image)
    expect(at(0, 0)[3]).toBe(0)
    expect(at(80, 80)[3]).toBe(0)
    near(at(150, 512), [200, 16, 46, 255])
    // White inside the logo stays.
    near(at(512, 512), [255, 255, 255, 255])
  })

  test("no line of the old color is left around the logo", async () => {
    const { data } = await look((await normalize(await picture(draw(`${WHITE}${DISC}`)))).image)
    let pale = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 40 && data[i + 1] > 110) pale++
    }
    expect(pale).toBeLessThan(20)
  })

  test("an outline of another color is kept", async () => {
    const outlined = `${WHITE}<circle cx="600" cy="600" r="480" fill="#0c2340" stroke="#ffb81c" stroke-width="12"/>`
    const { at } = await look((await normalize(await picture(draw(outlined)))).image)
    near(at(MARGIN + 5, 512), [255, 184, 28, 255], 20)
  })

  test("one that is already transparent is left alone", async () => {
    const shape = `<circle cx="600" cy="600" r="500" fill="#fff"/>`
    const { at } = await look((await normalize(await picture(draw(shape)))).image)
    near(at(512, 512), [255, 255, 255, 255])
    expect(at(80, 80)[3]).toBe(0)
  })

  test("an uneven one is refused", async () => {
    const gradient = `<defs><linearGradient id="g"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${DISC}`
    await expect(normalize(await picture(draw(gradient)))).rejects.toThrow(/not one plain color/)
  })

  test("a picture with nothing on it is refused", async () => {
    await expect(normalize(await picture(draw(WHITE)))).rejects.toThrow(/Nothing is left/)
  })
})

describe("files", () => {
  test("the same original always gives the same image", async () => {
    const original = await picture(draw(`${WHITE}${DISC}`), "jpeg")
    expect((await normalize(original)).fingerprint).toBe((await normalize(original)).fingerprint)
  })

  test("other files are refused", async () => {
    const gif = await sharp(draw(DISC)).gif().toBuffer()
    for (const file of [gif, Buffer.from("not an image"), Buffer.from("<html></html>")]) {
      await expect(normalize(file)).rejects.toThrow(/SVG, PNG, JPEG or WebP/)
    }
    await expect(normalize(Buffer.alloc(0))).rejects.toThrow(/Choose an image/)
    await expect(normalize(Buffer.alloc(20 * 1024 * 1024 + 1))).rejects.toThrow(/20 MB/)
  })
})
