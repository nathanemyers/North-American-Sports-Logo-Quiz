import type { Action, LogoDetails, LogoView, PairDecision, Problem, Snapshot, TeamNames } from "./rules/types"

export type Outcome = { snapshot: Snapshot } | { problems: Problem[] }

/** What the form holds, where a type may not be chosen yet. */
export type NewDetails = Omit<LogoDetails, "type"> & { type: LogoDetails["type"] | "" }

export type PairChoice = {
  decision: PairDecision
  /** The logo to keep, only for "keep one". */
  keepId?: string
  reason: string
  /** What the page was showing, so an outdated page cannot decide. */
  keys: string[]
}

async function send(method: string, path: string, body?: unknown): Promise<Outcome> {
  try {
    const response = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    })
    const result = await response.json()
    return response.ok ? { snapshot: result } : { problems: result.problems }
  } catch {
    return {
      problems: [
        {
          field: "",
          message: "The catalog is not responding. Check that npm run catalog is still running.",
        },
      ],
    }
  }
}

function toBase64(file: File): Promise<string> {
  return new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(file)
  })
}

export const api = {
  load: () => send("GET", "/catalog"),
  record: (details: NewDetails) => send("POST", "/logos", details),
  decide: (id: string, action: Action, reason = "") =>
    send("POST", `/logos/${id}/decisions`, { action, reason }),
  correct: (id: string, changes: Partial<LogoDetails>) => send("PATCH", `/logos/${id}`, changes),
  async addImage(id: string, file: File, from: string): Promise<Outcome> {
    let data
    try {
      data = await toBase64(file)
    } catch {
      return { problems: [{ field: "file", message: "The file could not be read. Choose it again." }] }
    }
    return send("PUT", `/logos/${id}/image`, { data, from })
  },
  discardImage: (id: string) => send("DELETE", `/logos/${id}/image`),
  markPair: (firstId: string, secondId: string) =>
    send("POST", "/pairs", { logoIds: [firstId, secondId] }),
  renameTeam: (id: string, names: TeamNames) => send("PATCH", `/teams/${id}`, names),
  decidePair: (id: string, choice: PairChoice) => send("PATCH", `/pairs/${id}`, choice),
  confirm: (id: string, key: string) => send("POST", `/logos/${id}/confirmation`, { key }),
}

/** Changes with the image, so the browser never shows an old one. */
export const imageUrl = ({ id, image, letter }: LogoView) =>
  `/api/logos/${id}/image?v=${image?.fingerprint ?? letter}`
export const originalUrl = (id: string, version: string) => `/api/logos/${id}/original?v=${version}`
