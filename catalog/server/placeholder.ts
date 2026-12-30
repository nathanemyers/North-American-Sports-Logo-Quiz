import sharp from "sharp"

/** A marked letter, the same size as a real image, to use until there is one. */
export async function makePlaceholder(letter: string): Promise<Buffer> {
  if (!/^[A-Z]$/.test(letter)) throw new Error(`Not a letter: ${letter}`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 200 200">
  <rect x="14.5" y="14.5" width="171" height="171" rx="12" fill="#fff" stroke="#6b7280" stroke-width="4" stroke-dasharray="12 8"/>
  <text x="100" y="126" font-family="sans-serif" font-size="100" font-weight="700" text-anchor="middle" fill="#374151">${letter}</text>
  <text x="100" y="164" font-family="sans-serif" font-size="16" letter-spacing="2" text-anchor="middle" fill="#374151">PLACEHOLDER</text>
</svg>`
  return sharp(Buffer.from(svg)).webp({ lossless: true }).toBuffer()
}
