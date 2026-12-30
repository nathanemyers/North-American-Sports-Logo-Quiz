import { useState, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Team } from "@/game/types"
import { imageUrl, type PairChoice } from "../api"
import type { LogoView, PairView, Problem, Snapshot } from "../rules/types"
import { capitalize, Field, Problems } from "./parts"

type Props = {
  snapshot: Snapshot
  busy: boolean
  heading: RefObject<HTMLHeadingElement | null>
  onDecide: (id: string, choice: PairChoice) => Promise<Problem[]>
}

type Side = { logo: LogoView; team: Team | undefined; name: string }

export function LookAlikes({ snapshot, busy, heading, onDecide }: Props) {
  const sidesOf = (pair: PairView): Side[] =>
    pair.logoIds.flatMap((id) => {
      const logo = snapshot.logos.find((logo) => logo.id === id)
      if (!logo) return []
      const team = snapshot.teams.find((team) => team.id === logo.teamId)
      return [{ logo, team, name: `${team?.name ?? "Unknown team"} ${logo.letter}` }]
    })
  const open = snapshot.pairs.filter((pair) => pair.open)
  const decided = snapshot.pairs.filter((pair) => !pair.open && pair.decision)

  return (
    <div className="grid gap-6">
      <nav aria-label="Catalog">
        <a href="#" className="underline">
          Back to the list
        </a>
      </nav>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Look-alikes
      </h1>

      {open.length === 0 && <p>There are no pairs to decide.</p>}
      {open.map((pair) => (
        <PairForm
          key={pair.id}
          pair={pair}
          sides={sidesOf(pair)}
          busy={busy}
          onDecide={(choice) => onDecide(pair.id, choice)}
        />
      ))}

      {decided.length > 0 && (
        <section aria-labelledby="decided" className="grid gap-3">
          <h2 id="decided" className="text-lg font-semibold">
            Decided
          </h2>
          <ul className="grid gap-2">
            {decided.map((pair) => (
              <li key={pair.id}>
                {sidesOf(pair)
                  .map(({ name, logo }) => `${name} (${logo.status})`)
                  .join(" and ")}
                : {capitalize(pair.decision!)} on {pair.date}. {pair.reason}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

type PairFormProps = {
  pair: PairView
  sides: Side[]
  busy: boolean
  onDecide: (choice: PairChoice) => Promise<Problem[]>
}

function PairForm({ pair, sides, busy, onDecide }: PairFormProps) {
  const [reason, setReason] = useState("")
  const [problems, setProblems] = useState<Problem[]>([])
  const missing = sides.filter(({ logo }) => logo.need === "image")
  const title = sides.map(({ name }) => name).join(" and ")

  async function decide(decision: PairChoice["decision"], keepId?: string) {
    if (!reason.trim()) {
      setProblems([{ field: "reason", message: "Give a reason." }])
      return
    }
    setProblems(
      await onDecide({
        decision,
        keepId,
        reason,
        keys: sides.map(({ logo }) => logo.confirmationKey),
      }),
    )
  }

  return (
    <section aria-labelledby={pair.id} className="grid gap-4 rounded-lg border p-4">
      <h2 id={pair.id} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="flex flex-wrap gap-6">
        {sides.map(({ logo, team, name }) => (
          <figure key={logo.id} className="grid w-[322px] content-start gap-1.5">
            {/* The border is outside the 320 pixels that players see. */}
            <div className="w-fit rounded-lg border bg-background">
              <img
                src={imageUrl(logo)}
                alt={logo.image ? logo.description : `Placeholder letter ${logo.letter}`}
                width={320}
                height={320}
              />
            </div>
            <figcaption>
              <a href={`#${logo.id}`} className="font-medium underline">
                {name}
              </a>
              <span className="block text-sm text-muted-foreground">
                {team?.league} · {logo.description}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>

      {missing.length > 0 ? (
        <p>
          Before you can decide, add a real image for {missing.map(({ name }) => name).join(" and ")}.
        </p>
      ) : (
        <>
          <p>
            Could a player tell which team each logo belongs to? A logo you don’t keep leaves the
            quiz, but its record stays.
          </p>
          <Problems problems={problems.filter(({ field }) => field !== "reason")} />
          <Field id={`${pair.id}-reason`} label="Reason" field="reason" problems={problems} className="max-w-xl">
            {(props) => (
              <Input
                {...props}
                className="h-9"
                autoComplete="off"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={busy} onClick={() => decide("keep both")}>
              Keep both
            </Button>
            {sides.map(({ logo, name }) => (
              <Button
                key={logo.id}
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={() => decide("keep one", logo.id)}
              >
                Keep only {name}
              </Button>
            ))}
            <Button variant="outline" size="lg" disabled={busy} onClick={() => decide("keep neither")}>
              Keep neither
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
