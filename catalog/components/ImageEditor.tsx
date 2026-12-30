import { TriangleAlert } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { imageUrl, originalUrl } from "../api"
import type { LogoView, Problem } from "../rules/types"
import { Field, Problems } from "./parts"

type Props = {
  logo: LogoView
  busy: boolean
  /** Resolves to what is wrong, or nothing if it was saved. */
  onAdd: (file: File, from: string) => Promise<Problem[]>
  onReject: () => Promise<Problem[]>
}

export function ImageEditor({ logo, busy, onAdd, onReject }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [from, setFrom] = useState("")
  const [problems, setProblems] = useState<Problem[]>([])
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { image } = logo

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setProblems([{ field: "file", message: "Choose an image." }])
      return
    }
    const found = await onAdd(file, from)
    setProblems(found)
    if (found.length === 0) {
      setFile(null)
      setFrom("")
      if (input.current) input.current.value = ""
    }
  }

  return (
    <section aria-labelledby="image" className="grid gap-4">
      <h2 id="image" className="text-lg font-semibold">
        Image
      </h2>

      {image && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <Comparison
              title="Original"
              src={originalUrl(logo.id, image.fingerprint)}
              alt="The image as you added it"
            />
            <Comparison
              title="Result"
              src={imageUrl(logo)}
              alt="The image after its background was removed and it was resized"
            />
          </div>
          <p className="text-sm">The checkered pattern shows through wherever the image is transparent.</p>
          {image.small && (
            <p className="flex gap-2 rounded-lg border p-3 text-sm">
              <TriangleAlert aria-hidden className="size-5 shrink-0" />
              The original is smaller than needed, so it was enlarged. If it looks blurry, find a
              larger one.
            </p>
          )}
          <p className="text-sm break-all">
            From:{" "}
            <a href={image.from} target="_blank" rel="noreferrer" className="underline">
              {image.from}
            </a>
          </p>
          <Button
            variant="outline"
            className="justify-self-start"
            disabled={busy}
            onClick={async () => setProblems(await onReject())}
          >
            Reject image
          </Button>
        </>
      )}

      <form onSubmit={add} noValidate className="grid gap-4 rounded-lg border p-4">
        <h3 className="font-medium">{image ? "Replace the image" : "Add an image"}</h3>
        <Problems problems={problems.filter(({ field }) => field !== "file" && field !== "from")} />
        <Field id="file" label="Image file" field="file" problems={problems}>
          {(props) => (
            <div
              className={`grid gap-2 rounded-lg border border-dashed border-input p-4 ${dragging ? "bg-muted" : ""}`}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                const [dropped] = event.dataTransfer.files
                if (dropped) {
                  setFile(dropped)
                  if (input.current) input.current.value = ""
                }
              }}
            >
              <input
                {...props}
                ref={input}
                type="file"
                accept=".svg,.png,.jpg,.jpeg,.webp"
                className="text-sm file:mr-3 file:rounded-lg file:border file:border-solid file:border-input file:bg-background file:px-3 file:py-1.5"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <p className="text-sm text-muted-foreground">
                {file ? `Selected: ${file.name}` : "Or drop one here. SVG, PNG, JPEG or WebP, up to 20 MB."}
              </p>
            </div>
          )}
        </Field>
        <Field id="from" label="Web address it came from" field="from" problems={problems}>
          {(props) => (
            <Input
              {...props}
              type="url"
              className="h-9"
              placeholder="https://"
              autoComplete="off"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" size="lg" className="justify-self-start" disabled={busy}>
          {busy ? "Working…" : image ? "Replace image" : "Add image"}
        </Button>
      </form>
    </section>
  )
}

function Comparison({ title, src, alt }: { title: string; src: string; alt: string }) {
  return (
    <figure className="grid gap-1.5">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <div className="checkered grid aspect-square place-items-center rounded-lg border">
        <img src={src} alt={alt} className="max-h-full max-w-full" />
      </div>
    </figure>
  )
}
