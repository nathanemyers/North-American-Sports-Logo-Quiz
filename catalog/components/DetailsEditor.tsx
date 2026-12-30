import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import type { Team } from "@/game/types"
import type { LogoDetails, LogoView, Problem } from "../rules/types"
import { DETAIL_FIELDS, DetailsFields } from "./DetailsFields"
import { Problems } from "./parts"

type Props = {
  logo: LogoView
  teams: Team[]
  busy: boolean
  onSave: (changes: Partial<LogoDetails>) => Promise<Problem[]>
  onClose: () => void
}

export function DetailsEditor({ logo, teams, busy, onSave, onClose }: Props) {
  const [details, setDetails] = useState({
    teamId: logo.teamId,
    letter: logo.letter,
    type: logo.type,
    description: logo.description,
    source: logo.source,
  })
  const [problems, setProblems] = useState<Problem[]>([])

  async function save(event: FormEvent) {
    event.preventDefault()
    const found = await onSave(details)
    setProblems(found)
    if (found.length === 0) onClose()
  }

  return (
    <form onSubmit={save} noValidate className="grid gap-4 rounded-lg border p-4">
      <Problems problems={problems.filter(({ field }) => !DETAIL_FIELDS.includes(field))} />
      <DetailsFields teams={teams} details={details} onChange={setDetails} problems={problems} />
      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={busy}>
          Save details
        </Button>
        <Button variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
