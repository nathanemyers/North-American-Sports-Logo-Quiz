import { useRef, useState, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import type { Team } from "@/game/types"
import { imageUrl } from "../api"
import type { Action, LogoDetails, LogoView, PairView, Problem } from "../rules/types"
import { DecisionForm } from "./DecisionForm"
import { DetailsEditor } from "./DetailsEditor"
import { ImageEditor } from "./ImageEditor"
import { MarkLookAlike } from "./MarkLookAlike"
import { capitalize, Problems, StateBadge, today } from "./parts"

const CHECKS = [
  "It is the right team and the right letter.",
  "It matches the description.",
  "It does not show the team or city name.",
  "Nothing is cut off, and no background is left behind.",
]

type Props = {
  logo: LogoView
  teams: Team[]
  logos: LogoView[]
  pairs: PairView[]
  busy: boolean
  heading: RefObject<HTMLHeadingElement | null>
  onDecide: (action: Action, reason: string) => Promise<Problem[]>
  onMark: (otherId: string) => Promise<Problem[]>
  onNext: () => void
  onStillCurrent: (checkedOn: string) => Promise<Problem[]>
  onCorrect: (changes: Partial<LogoDetails>) => Promise<Problem[]>
  onAddImage: (file: File, from: string) => Promise<Problem[]>
  onRejectImage: () => Promise<Problem[]>
  onConfirm: () => Promise<Problem[]>
}

export function LogoReview({
  logo,
  teams,
  logos,
  pairs,
  busy,
  heading,
  onDecide,
  onMark,
  onNext,
  onStillCurrent,
  onCorrect,
  onAddImage,
  onRejectImage,
  onConfirm,
}: Props) {
  const [editing, setEditing] = useState(false)
  const [problems, setProblems] = useState<Problem[]>([])
  const [checkProblems, setCheckProblems] = useState<Problem[]>([])
  const editButton = useRef<HTMLButtonElement>(null)
  const team = teams.find((team) => team.id === logo.teamId)

  function closeEditor() {
    setEditing(false)
    // The button is only on screen again after the editor closes.
    requestAnimationFrame(() => editButton.current?.focus())
  }

  const decisionForm = (
    // A new status starts with an empty reason.
    <DecisionForm
      key={logo.status}
      status={logo.status}
      disabled={busy || editing}
      onDecide={onDecide}
    />
  )

  return (
    <div className="grid gap-6">
      <nav aria-label="Logos" className="flex justify-between">
        <a href="#" className="underline">
          Back to the list
        </a>
        <Button variant="outline" onClick={onNext}>
          Next logo
        </Button>
      </nav>

      <div className="flex flex-wrap items-center gap-3">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
          {team?.name ?? "Unknown team"} {logo.letter}
        </h1>
        <StateBadge logo={logo} />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid content-start gap-8">
          {logo.status === "approved" ? (
            <ImageEditor logo={logo} busy={busy} onAdd={onAddImage} onReject={onRejectImage} />
          ) : (
            <section aria-labelledby="decide" className="grid gap-3 rounded-lg border p-4">
              <h2 id="decide" className="text-lg font-semibold">
                {logo.status === "candidate" ? "Decide" : "Not in the quiz"}
              </h2>
              <p>
                {logo.status === "candidate"
                  ? "Does this logo belong in the quiz? If you approve it, you can add its image next."
                  : "Restore this logo to look at it again. It becomes a candidate, so you still approve or reject it."}
              </p>
              {decisionForm}
            </section>
          )}
        </div>

        <div className="grid content-start gap-8">
          {logo.status === "approved" && (
            <section aria-labelledby="preview" className="grid gap-3">
              <h2 id="preview" className="text-lg font-semibold">
                As players see it
              </h2>
              <div className="flex flex-wrap items-end gap-6">
                <Preview logo={logo} title="Phone" size={240} />
                <Preview logo={logo} title="Desktop" size={320} />
              </div>
            </section>
          )}

          {logo.need && logo.need !== "image" && (
            <section aria-labelledby="confirm" className="grid gap-3 rounded-lg border p-4">
              <h2 id="confirm" className="text-lg font-semibold">
                Confirm
              </h2>
              {logo.need === "confirmation" ? (
                <>
                  <p>Confirm that all of this is true of the image:</p>
                  <ul className="list-disc pl-5">
                    {CHECKS.map((check) => (
                      <li key={check}>{check}</li>
                    ))}
                  </ul>
                  <Problems problems={problems} />
                  <Button
                    size="lg"
                    className="justify-self-start"
                    disabled={busy || editing}
                    onClick={async () => setProblems(await onConfirm())}
                  >
                    Confirm logo
                  </Button>
                </>
              ) : (
                <p>
                  Confirmed on {logo.confirmation?.date}.
                  {logo.need === "look-alike" && (
                    <>
                      {" "}
                      It may look like another logo, so it is not ready until you{" "}
                      <a href="#look-alikes" className="underline">
                        decide about the pair
                      </a>
                      .
                    </>
                  )}
                </p>
              )}
            </section>
          )}

          <section aria-labelledby="details" className="grid gap-3">
            <h2 id="details" className="text-lg font-semibold">
              Details
            </h2>
            {editing ? (
              <DetailsEditor
                logo={logo}
                teams={teams}
                busy={busy}
                onSave={onCorrect}
                onClose={closeEditor}
              />
            ) : (
              <>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                  <Detail name="Team">{team?.name ?? "Unknown"}</Detail>
                  <Detail name="League">{team?.league ?? "Unknown"}</Detail>
                  <Detail name="Letter">{logo.letter}</Detail>
                  <Detail name="Type">{capitalize(logo.type)}</Detail>
                  <Detail name="Description">{logo.description}</Detail>
                  <Detail name="Listing source">
                    <a href={logo.source} target="_blank" rel="noreferrer" className="break-all underline">
                      {logo.source}
                    </a>
                  </Detail>
                  <Detail name="Last checked">
                    {logo.checkedOn}
                    {logo.due && " (due for a check)"}
                  </Detail>
                </dl>
                <Problems problems={checkProblems} />
                <div className="flex flex-wrap gap-2">
                  <Button ref={editButton} variant="outline" onClick={() => setEditing(true)}>
                    Edit details
                  </Button>
                  {logo.status === "approved" && (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={async () => setCheckProblems(await onStillCurrent(today()))}
                    >
                      Still current
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>

          {logo.status === "approved" && (
            <MarkLookAlike
              logo={logo}
              logos={logos}
              teams={teams}
              pairs={pairs}
              busy={busy}
              onMark={onMark}
            />
          )}

          <section aria-labelledby="history" className="grid gap-3">
            <h2 id="history" className="text-lg font-semibold">
              Decisions
            </h2>
            <ul className="grid gap-1">
              {logo.decisions.length === 0 && <li>None yet</li>}
              {logo.decisions.map((decision, index) => (
                <li key={index}>
                  {capitalize(decision.action)} on {decision.date}
                  {decision.reason && `: ${decision.reason}`}
                </li>
              ))}
            </ul>
            {logo.status === "approved" && decisionForm}
          </section>
        </div>
      </div>
    </div>
  )
}

function Preview({ logo, title, size }: { logo: LogoView; title: string; size: number }) {
  return (
    <figure className="grid gap-1.5">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <div className="rounded-lg border bg-background">
        <img
          src={imageUrl(logo)}
          alt={logo.image ? logo.description : `Placeholder letter ${logo.letter}`}
          width={size}
          height={size}
        />
      </div>
    </figure>
  )
}

function Detail({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{name}</dt>
      <dd>{children}</dd>
    </>
  )
}
