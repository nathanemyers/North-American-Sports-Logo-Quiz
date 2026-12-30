import { useState, type FormEvent, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { NewDetails } from "../api"
import type { Problem, Snapshot } from "../rules/types"
import { DETAIL_FIELDS, DetailsFields } from "./DetailsFields"
import { capitalize, Field, Problems } from "./parts"

type Props = {
  snapshot: Snapshot
  busy: boolean
  heading: RefObject<HTMLHeadingElement | null>
  onRecord: (details: NewDetails) => Promise<Problem[]>
}

export function NewLogo({ snapshot, busy, heading, onRecord }: Props) {
  const [details, setDetails] = useState<NewDetails>({
    teamId: "",
    letter: "",
    type: "",
    description: "",
    source: "",
    // Swedish dates are written as YYYY-MM-DD.
    checkedOn: new Date().toLocaleDateString("sv-SE"),
  })
  const [problems, setProblems] = useState<Problem[]>([])
  const elsewhere = problems.filter(
    ({ field }) => field !== "checkedOn" && !DETAIL_FIELDS.includes(field),
  )
  const earlierId = problems.find((problem) => problem.logoId)?.logoId

  async function record(event: FormEvent) {
    event.preventDefault()
    setProblems(await onRecord(details))
  }

  return (
    <div className="grid max-w-2xl gap-6">
      <nav aria-label="Catalog">
        <a href="#" className="underline">
          Back to the list
        </a>
      </nav>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        New Logo
      </h1>
      <p>It becomes a candidate. Nothing changes in the quiz until you approve it.</p>

      <form onSubmit={record} noValidate className="grid gap-4">
        <Problems problems={elsewhere} />
        <DetailsFields
          teams={snapshot.teams}
          details={details}
          problems={problems}
          onChange={setDetails}
        />
        {earlierId && <EarlierLogo id={earlierId} snapshot={snapshot} />}
        <Field id="checkedOn" label="Date checked" field="checkedOn" problems={problems}>
          {(props) => (
            <Input
              {...props}
              type="date"
              className="h-9 w-44"
              value={details.checkedOn}
              onChange={(event) => setDetails({ ...details, checkedOn: event.target.value })}
            />
          )}
        </Field>
        <Button type="submit" size="lg" className="justify-self-start" disabled={busy}>
          Record candidate
        </Button>
      </form>
    </div>
  )
}

/** The logo that already has this source, and why it is not in the quiz. */
function EarlierLogo({ id, snapshot }: { id: string; snapshot: Snapshot }) {
  const logo = snapshot.logos.find((logo) => logo.id === id)
  if (!logo) return null
  const team = snapshot.teams.find((team) => team.id === logo.teamId)
  const last = logo.decisions.at(-1)
  const canRestore = logo.status === "rejected" || logo.status === "removed"
  return (
    <div className="grid gap-1 rounded-lg border p-4">
      <p className="font-medium">
        {team?.name ?? "Unknown team"} {logo.letter}: {logo.description}
      </p>
      <p>
        {capitalize(logo.status)}
        {last && ` on ${last.date}`}
        {last?.reason && `: ${last.reason}`}
      </p>
      <a href={`#${logo.id}`} className="underline">
        {canRestore ? "Open it to restore it" : "Open it"}
      </a>
    </div>
  )
}
