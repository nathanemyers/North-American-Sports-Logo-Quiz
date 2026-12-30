import { useState, type FormEvent, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Team } from "@/game/types"
import type { Problem, Snapshot, TeamNames } from "../rules/types"
import { giveaways } from "../rules/validate"
import { Field, Problems, Select } from "./parts"

type Props = {
  snapshot: Snapshot
  busy: boolean
  heading: RefObject<HTMLHeadingElement | null>
  onRename: (id: string, names: TeamNames) => Promise<Problem[]>
}

export function Teams({ snapshot, busy, heading, onRename }: Props) {
  const [teamId, setTeamId] = useState("")
  const team = snapshot.teams.find((team) => team.id === teamId)
  const toCorrect = snapshot.logos.flatMap((logo) => {
    const team = snapshot.teams.find((team) => team.id === logo.teamId)
    if (!team || (logo.status !== "approved" && logo.status !== "candidate")) return []
    const names = giveaways(logo.description, team)
    return names.length > 0 ? [{ logo, team, names }] : []
  })

  return (
    <div className="grid max-w-2xl gap-6">
      <nav aria-label="Catalog">
        <a href="#" className="underline">
          Back to the list
        </a>
      </nav>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Teams
      </h1>
      <p>
        Change a team’s names when it moves or rebrands. You then need to confirm all its logos
        again.
      </p>

      {toCorrect.length > 0 && (
        <section aria-labelledby="to-correct" className="grid gap-3 rounded-lg border p-4">
          <h2 id="to-correct" className="text-lg font-semibold">
            Descriptions to correct
          </h2>
          <p>These give away the team. Open each logo and edit its details.</p>
          <ul className="grid gap-2">
            {toCorrect.map(({ logo, team, names }) => (
              <li key={logo.id}>
                <a href={`#${logo.id}`} className="underline">
                  {team.name} {logo.letter}
                </a>
                : {logo.description} (gives away {names.join(", ")})
              </li>
            ))}
          </ul>
        </section>
      )}

      <Field id="team" label="Team to change" field="" problems={[]}>
        {({ id }) => (
          <Select id={id} value={teamId} onChange={(event) => setTeamId(event.target.value)}>
            <option value="">Choose a team</option>
            {[...snapshot.teams]
              .sort((a, b) => a.name.localeCompare(b.name, "en"))
              .map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name} ({team.league})
                </option>
              ))}
          </Select>
        )}
      </Field>
      {team && (
        <NamesForm
          key={team.id}
          team={team}
          busy={busy}
          onSave={(names) => onRename(team.id, names)}
        />
      )}
    </div>
  )
}

const FIELDS = [
  { field: "name", label: "Full name" },
  { field: "location", label: "Location" },
  { field: "nickname", label: "Nickname" },
  { field: "shortNames", label: "Short names, separated by commas" },
] as const

type NamesFormProps = {
  team: Team
  busy: boolean
  onSave: (names: TeamNames) => Promise<Problem[]>
}

function NamesForm({ team, busy, onSave }: NamesFormProps) {
  const [names, setNames] = useState({
    name: team.name,
    location: team.location,
    nickname: team.nickname,
    shortNames: team.shortNames.join(", "),
  })
  const [problems, setProblems] = useState<Problem[]>([])

  async function save(event: FormEvent) {
    event.preventDefault()
    const shortNames = names.shortNames.split(",").map((short) => short.trim())
    setProblems(await onSave({ ...names, shortNames: shortNames.filter(Boolean) }))
  }

  return (
    <form onSubmit={save} noValidate className="grid gap-4">
      <Problems problems={problems.filter(({ field }) => !FIELDS.some((f) => f.field === field))} />
      {FIELDS.map(({ field, label }) => (
        <Field key={field} id={field} label={label} field={field} problems={problems}>
          {(props) => (
            <Input
              {...props}
              className="h-9"
              autoComplete="off"
              value={names[field]}
              onChange={(event) => setNames({ ...names, [field]: event.target.value })}
            />
          )}
        </Field>
      ))}
      <Button type="submit" size="lg" className="justify-self-start" disabled={busy}>
        Save team
      </Button>
    </form>
  )
}
