import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import type { Team } from "@/game/types"
import type { LogoView, PairView, Problem } from "../rules/types"
import { capitalize, Field, Problems, Select } from "./parts"

type Props = {
  logo: LogoView
  logos: LogoView[]
  teams: Team[]
  pairs: PairView[]
  busy: boolean
  onMark: (otherId: string) => Promise<Problem[]>
}

/** Lists this logo's look-alikes and lets the owner mark another. */
export function MarkLookAlike({ logo, logos, teams, pairs, busy, onMark }: Props) {
  const [otherId, setOtherId] = useState("")
  const [problems, setProblems] = useState<Problem[]>([])
  const nameOf = (other: LogoView) => teams.find((team) => team.id === other.teamId)?.name

  const own = pairs.flatMap((pair) => {
    if (!pair.logoIds.includes(logo.id)) return []
    const other = logos.find(({ id }) => id !== logo.id && pair.logoIds.includes(id))
    return other ? [{ pair, other }] : []
  })
  const choices = logos.filter(
    (other) =>
      other.id !== logo.id &&
      other.status === "approved" &&
      other.letter === logo.letter &&
      !own.some((entry) => entry.other.id === other.id),
  )

  async function mark(event: FormEvent) {
    event.preventDefault()
    if (!otherId) {
      setProblems([{ field: "other", message: "Choose another logo." }])
      return
    }
    const found = await onMark(otherId)
    setProblems(found)
    if (found.length === 0) setOtherId("")
  }

  return (
    <section aria-labelledby="look-alikes-title" className="grid gap-3">
      <h2 id="look-alikes-title" className="text-lg font-semibold">
        Look-alikes
      </h2>
      {own.length > 0 && (
        <ul className="grid gap-1">
          {own.map(({ pair, other }) => (
            <li key={pair.id}>
              <a href={`#${other.id}`} className="underline">
                {nameOf(other)} {other.letter}
              </a>
              : {pair.open ? "not decided" : capitalize(pair.decision ?? "no longer both in the quiz")}
            </li>
          ))}
        </ul>
      )}
      {choices.length > 0 ? (
        <form onSubmit={mark} className="grid gap-3">
          <Problems problems={problems.filter(({ field }) => field !== "other")} />
          <Field id="other" label={`Another ${logo.letter} that looks too similar`} field="other" problems={problems}>
            {(props) => (
              <Select {...props} value={otherId} onChange={(event) => setOtherId(event.target.value)}>
                <option value="">Choose a logo</option>
                {choices.map((other) => (
                  <option key={other.id} value={other.id}>
                    {nameOf(other)}: {other.description}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" variant="outline" className="justify-self-start" disabled={busy}>
            Mark as look-alikes
          </Button>
        </form>
      ) : (
        own.length === 0 && <p>No other logo in the quiz has this letter.</p>
      )}
    </section>
  )
}
