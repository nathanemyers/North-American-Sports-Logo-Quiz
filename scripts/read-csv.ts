/** Reads CSV text with a header row, including quoted fields that contain commas. */
export function readCsv(text: string): Record<string, string>[] {
  const [header, ...rows] = text
    .trim()
    .split(/\r?\n/)
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
        ([, quoted, bare]) => quoted?.replaceAll('""', '"') ?? bare,
      ),
    )
  return rows.map((row) =>
    Object.fromEntries(header.map((name, index) => [name, row[index]])),
  )
}
