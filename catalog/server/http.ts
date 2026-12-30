import type { IncomingMessage, ServerResponse } from "node:http"

import { Refused, type Action, type PairDecision } from "../rules/types.ts"
import type { Catalog } from "./service.ts"

/** Room for a 20 MB image, which grows by a third when sent as text. */
const MAX_BODY = 28 * 1024 * 1024

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Answers the review page's requests, and passes everything else on. */
export function catalogMiddleware(catalog: Catalog) {
  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")
    if (!pathname.startsWith("/api/")) return next()

    const send = (status: number, body: string | Buffer, type = "application/json") => {
      response.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      response.end(body)
    }
    const sendProblem = (status: number, message: string) =>
      send(status, JSON.stringify({ problems: [{ field: "", message }] }))

    try {
      checkCaller(request)
      const result = await answer(catalog, request, pathname)
      if (Buffer.isBuffer(result.body)) send(200, result.body, result.type)
      else send(200, JSON.stringify(result.body))
    } catch (error) {
      if (error instanceof Refused) {
        send(422, JSON.stringify({ problems: error.problems }))
      } else if (error instanceof HttpError) {
        sendProblem(error.status, error.message)
      } else {
        console.error(error)
        sendProblem(500, "Something went wrong, so this may not be saved. Reload the page to check.")
      }
    }
  }
}

/** Refuses requests made by other websites open in the owner's browser. */
function checkCaller(request: IncomingMessage) {
  const host = request.headers.host ?? ""
  // Another site can point its own name at this computer, so check the name used.
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) {
    throw new HttpError(403, "This address is not allowed.")
  }
  const site = request.headers["sec-fetch-site"]
  if (site !== undefined && site !== "same-origin" && site !== "none") {
    throw new HttpError(403, "Requests from other sites are not allowed.")
  }
  const changes = request.method !== "GET" && request.method !== "HEAD"
  const origin = request.headers.origin
  if ((changes || origin !== undefined) && origin !== `http://${host}`) {
    throw new HttpError(403, "Requests from other sites are not allowed.")
  }
}

type Answer = { body: unknown; type?: string }

async function answer(
  catalog: Catalog,
  request: IncomingMessage,
  pathname: string,
): Promise<Answer> {
  const { method } = request
  if (method === "GET" && pathname === "/api/catalog") {
    return { body: await catalog.snapshot() }
  }

  if (method === "POST" && pathname === "/api/logos") {
    return { body: await catalog.record(await readBody(request)) }
  }
  if (method === "POST" && pathname === "/api/pairs") {
    const { logoIds } = await readBody(request)
    const [first, second] = Array.isArray(logoIds) ? logoIds : []
    return { body: await catalog.markPair(text(first), text(second)) }
  }
  const pair = /^\/api\/pairs\/(l-[0-9a-f]{4}_l-[0-9a-f]{4})$/.exec(pathname)
  if (method === "PATCH" && pair) {
    const { decision, keepId, reason, keys } = await readBody(request)
    return {
      body: await catalog.decidePair(pair[1], {
        decision: text(decision) as PairDecision,
        keepId: text(keepId),
        reason: text(reason),
        keys: Array.isArray(keys) ? keys.map(text) : [],
      }),
    }
  }

  const team = /^\/api\/teams\/([a-z0-9-]+)$/.exec(pathname)
  if (method === "PATCH" && team) {
    return { body: await catalog.renameTeam(team[1], await readBody(request)) }
  }

  const match = /^\/api\/logos\/(l-[0-9a-f]{4})(?:\/([a-z]+))?$/.exec(pathname)
  if (!match) throw new HttpError(404, "Not found.")
  const [, id, part] = match

  switch (`${method} ${part ?? ""}`) {
    case "GET image":
      return image(await catalog.readImage(id), "image/webp")
    case "GET original":
      return image(await catalog.readOriginal(id), "image/png")
    case "PATCH ":
      return { body: await catalog.correct(id, await readBody(request)) }
    case "POST decisions": {
      const { action, reason } = await readBody(request)
      return { body: await catalog.decide(id, text(action) as Action, text(reason)) }
    }
    case "PUT image": {
      const { from, data } = await readBody(request)
      return {
        body: await catalog.addImage(id, Buffer.from(text(data), "base64"), text(from).trim()),
      }
    }
    case "DELETE image":
      return { body: await catalog.discardImage(id) }
    case "POST confirmation": {
      const { key } = await readBody(request)
      return { body: await catalog.confirm(id, text(key)) }
    }
    default:
      throw new HttpError(404, "Not found.")
  }
}

const text = (value: unknown) => (typeof value === "string" ? value : "")

function image(body: Buffer | null, type: string): Answer {
  if (!body) throw new HttpError(404, "There is no image.")
  return { body, type }
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  if (!request.headers["content-type"]?.startsWith("application/json")) {
    throw new HttpError(415, "Send JSON.")
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY) throw new HttpError(413, "The image is larger than 20 MB.")
    chunks.push(chunk)
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"))
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>
    }
  } catch {
    // Refused below.
  }
  throw new HttpError(400, "The request could not be read.")
}
