import { Input } from "@/components/ui/input"
import { LOGO_TYPES, type Team } from "@/game/types"
import type { NewDetails } from "../api"
import type { LogoDetails, Problem } from "../rules/types"
import { capitalize, Field, Select } from "./parts"

/** The fields shown here, which show their own problems. */
export const DETAIL_FIELDS = ["teamId", "letter", "type", "description", "source"]

type Props<Details> = {
  teams: Team[]
  details: Details
  problems: Problem[]
  onChange: (details: Details) => void
}

/** The details that a new logo and a correction have in common. */
export function DetailsFields<Details extends Omit<NewDetails, "checkedOn">>({
  teams,
  details,
  problems,
  onChange,
}: Props<Details>) {
  const set = (changes: Partial<Omit<LogoDetails, "checkedOn">>) =>
    onChange({ ...details, ...changes })

  return (
    <>
      <Field id="teamId" label="Team" field="teamId" problems={problems}>
        {(props) => (
          <Select
            {...props}
            autoFocus
            value={details.teamId}
            onChange={(event) => set({ teamId: event.target.value })}
          >
            {!details.teamId && <option value="">Choose a team</option>}
            {[...teams]
              .sort((a, b) => a.name.localeCompare(b.name, "en"))
              .map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name} ({team.league})
                </option>
              ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field id="letter" label="Letter" field="letter" problems={problems}>
          {(props) => (
            <Input
              {...props}
              className="h-9"
              maxLength={1}
              value={details.letter}
              onChange={(event) => set({ letter: event.target.value.toUpperCase() })}
            />
          )}
        </Field>
        <Field id="type" label="Type" field="type" problems={problems}>
          {(props) => (
            <Select
              {...props}
              value={details.type}
              onChange={(event) => set({ type: event.target.value as LogoDetails["type"] })}
            >
              {!details.type && <option value="">Choose a type</option>}
              {LOGO_TYPES.map((type) => (
                <option key={type} value={type}>
                  {capitalize(type)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field id="description" label="Description" field="description" problems={problems}>
        {(props) => (
          <Input
            {...props}
            className="h-9"
            value={details.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        )}
      </Field>
      <Field id="source" label="Listing source" field="source" problems={problems}>
        {(props) => (
          <Input
            {...props}
            type="url"
            className="h-9"
            value={details.source}
            onChange={(event) => set({ source: event.target.value })}
          />
        )}
      </Field>
    </>
  )
}
