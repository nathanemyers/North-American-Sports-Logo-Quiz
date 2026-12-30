import { createHash } from "node:crypto"
import sharp from "sharp"

import { refuse } from "../rules/types.ts"

/** Every finished image is a square of this size, in pixels. */
export const SIZE = 1024
/** Empty space on every side. The logo fits inside what is left. */
export const MARGIN = 64
const INNER = SIZE - 2 * MARGIN

const MAX_BYTES = 20 * 1024 * 1024
const WORKING_SIZE = 4096
const EXTENSIONS: Record<string, string> = {
  svg: "svg",
  png: "png",
  jpeg: "jpg",
  webp: "webp",
}

/** How far a color can be from the background and still count as background. */
const TOLERANCE = 36
/** How much of the edge must be one color for it to be a background. */
const PLAIN_EDGE = 0.8
/** Alpha below this is as good as invisible. */
const FAINT = 8

type Pixels = { data: Buffer; width: number; height: number }
type Box = { left: number; top: number; width: number; height: number }

export type Normalized = {
  image: Buffer
  fingerprint: string
  /** True if the logo had to be enlarged. */
  small: boolean
  /** File extension for the original, from its content and not its name. */
  extension: string
}

export const fingerprintOf = (file: Uint8Array) =>
  createHash("sha256").update(file).digest("hex")

/** Turns an added image into a transparent square with the logo centered. */
export async function normalize(original: Buffer): Promise<Normalized> {
  if (original.length === 0) refuse("file", "Choose an image.")
  if (original.length > MAX_BYTES) refuse("file", "The image is larger than 20 MB.")
  const { extension, longest } = await identify(original)
  const isSvg = extension === "svg"

  // An SVG has no fixed size, so draw it large enough to stay sharp.
  let density = isSvg ? (72 * 2048) / longest : 72
  let pixels = await draw(original, isSvg, density)
  let box = prepare(pixels)
  const content = Math.max(box.width, box.height)
  if (isSvg && content < INNER) {
    density *= Math.min(INNER / content, 4) * 1.05
    pixels = await draw(original, isSvg, density)
    box = prepare(pixels)
  }

  const fitted = await sharp(pixels.data, {
    raw: { width: pixels.width, height: pixels.height, channels: 4 },
  })
    .extract(box)
    .resize(INNER, INNER, { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true })

  const left = Math.floor((SIZE - fitted.info.width) / 2)
  const top = Math.floor((SIZE - fitted.info.height) / 2)
  const image = await sharp(fitted.data)
    .extend({
      left,
      top,
      right: SIZE - fitted.info.width - left,
      bottom: SIZE - fitted.info.height - top,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ lossless: true })
    .toBuffer()

  return {
    image,
    fingerprint: fingerprintOf(image),
    small: !isSvg && Math.max(box.width, box.height) < INNER,
    extension,
  }
}

async function identify(file: Buffer) {
  try {
    const { format, width, height } = await sharp(file).metadata()
    const extension = EXTENSIONS[format ?? ""]
    if (extension && width && height) {
      return { extension, longest: Math.max(width, height) }
    }
  } catch {
    // Not an image, or damaged. Refused below.
  }
  return refuse("file", "Use an SVG, PNG, JPEG or WebP image.")
}

// An SVG drawn from memory has no location, so links to other files go nowhere.
async function draw(file: Buffer, isSvg: boolean, density: number): Promise<Pixels> {
  try {
    const { data, info } = await sharp(file, isSvg ? { density } : {})
      .rotate()
      .resize(WORKING_SIZE, WORKING_SIZE, { fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb")
      .ensureAlpha()
      .raw({ depth: "uchar" })
      .toBuffer({ resolveWithObject: true })
    if (info.channels !== 4) throw new Error(`Expected 4 channels, got ${info.channels}`)
    return { data, width: info.width, height: info.height }
  } catch {
    return refuse("file", "This image could not be read. Try another version.")
  }
}

/** Clears the background if there is one, and returns where the logo is. */
function prepare(pixels: Pixels): Box {
  if (!hasTransparentEdge(pixels)) clearBackground(pixels)
  return findLogo(pixels)
}

function edgePixels({ width, height }: Pixels): number[] {
  const edge = []
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1)
  return edge
}

function hasTransparentEdge(pixels: Pixels): boolean {
  const edge = edgePixels(pixels)
  const clear = edge.filter((pixel) => pixels.data[pixel * 4 + 3] < FAINT).length
  return clear / edge.length > 0.01
}

/**
 * Makes the plain color around the logo transparent. Only pixels connected to
 * the edge are cleared, so the same color inside the logo stays.
 */
function clearBackground(pixels: Pixels): void {
  const { data, width, height } = pixels
  const edge = edgePixels(pixels)
  const middle = Math.floor(edge.length / 2)
  const background = [0, 1, 2].map(
    (channel) =>
      edge.map((pixel) => data[pixel * 4 + channel]).sort((a, b) => a - b)[middle],
  )
  const matches = (pixel: number) =>
    Math.hypot(
      data[pixel * 4] - background[0],
      data[pixel * 4 + 1] - background[1],
      data[pixel * 4 + 2] - background[2],
    ) <= TOLERANCE

  if (edge.filter(matches).length / edge.length < PLAIN_EDGE) {
    refuse(
      "file",
      "The background is not one plain color, so it cannot be removed cleanly. Try another version of the image.",
    )
  }

  const cleared = new Uint8Array(width * height)
  const queue = new Int32Array(width * height)
  let end = 0
  const visit = (pixel: number) => {
    if (!cleared[pixel] && matches(pixel)) {
      cleared[pixel] = 1
      queue[end++] = pixel
    }
  }
  edge.forEach(visit)
  for (let next = 0; next < end; next++) {
    const pixel = queue[next]
    const x = pixel % width
    if (x > 0) visit(pixel - 1)
    if (x < width - 1) visit(pixel + 1)
    if (pixel >= width) visit(pixel - width)
    if (pixel < width * (height - 1)) visit(pixel + width)
  }

  softenOutline(pixels, cleared, background)
  for (let i = 0; i < end; i++) data.fill(0, queue[i] * 4, queue[i] * 4 + 4)
}

/**
 * Pixels on the outline are a blend of logo and background. This works out the
 * blend, so no line of the old background color is left around the logo.
 */
function softenOutline(
  { data, width, height }: Pixels,
  cleared: Uint8Array,
  background: number[],
): void {
  const REACH = 2
  const source = Buffer.from(data)
  const difference = (pixel: number, channel: number) =>
    source[pixel * 4 + channel] - background[channel]

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = y * width + x
      if (cleared[pixel]) continue

      let onOutline = false
      let solid = pixel
      let furthest = 0
      for (let ny = Math.max(0, y - REACH); ny <= Math.min(height - 1, y + REACH); ny++) {
        for (let nx = Math.max(0, x - REACH); nx <= Math.min(width - 1, x + REACH); nx++) {
          const near = ny * width + nx
          if (cleared[near]) {
            onOutline = true
            continue
          }
          const distance = Math.hypot(
            difference(near, 0),
            difference(near, 1),
            difference(near, 2),
          )
          if (distance > furthest) {
            furthest = distance
            solid = near
          }
        }
      }
      if (!onOutline || solid === pixel || furthest === 0) continue

      // How far this pixel is along the line from the background to the logo.
      let along = 0
      for (let c = 0; c < 3; c++) along += difference(pixel, c) * difference(solid, c)
      const share = Math.min(1, along / furthest ** 2)
      let offLine = 0
      for (let c = 0; c < 3; c++) {
        offLine += (difference(pixel, c) - share * difference(solid, c)) ** 2
      }
      // A different color is part of the logo, such as an outline of its own.
      if (share >= 0.95 || Math.sqrt(offLine) > 24) continue

      for (let c = 0; c < 3; c++) data[pixel * 4 + c] = source[solid * 4 + c]
      data[pixel * 4 + 3] = Math.round(Math.max(0, share) * 255)
    }
  }
}

function findLogo({ data, width, height }: Pixels): Box {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < FAINT) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      bottom = y
    }
  }
  if (right < 0) refuse("file", "Nothing is left once the background is removed.")
  return { left, top, width: right - left + 1, height: bottom - top + 1 }
}
