import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Action, Problem, Status } from "../rules/types"
import { Field } from "./parts"

type Props = {
  status: Status
  disabled: boolean
  onDecide: (action: Action, reason: string) => Promise<Problem[]>
}

/** The decisions a logo's status allows, with a reason where one is required. */
export function DecisionForm({ status, disabled, onDecide }: Props) {
  const [reason, setReason] = useState("")
  const [problems, setProblems] = useState<Problem[]>([])
  const reasonFor: Action | null =
    status === "candidate" ? "rejected" : status === "approved" ? "removed" : null

  async function decide(action: Action) {
    if (action === reasonFor && !reason.trim()) {
      setProblems([{ field: "reason", message: "Give a reason." }])
      return
    }
    setProblems(await onDecide(action, action === reasonFor ? reason : ""))
  }

  const others = problems.filter(({ field }) => field !== "reason")
  return (
    <div className="grid gap-3">
      {others.length > 0 && (
        <p role="alert" className="text-sm text-destructive">
          {others.map(({ message }) => message).join(" ")}
        </p>
      )}
      {reasonFor && (
        <Field
          id="decision-reason"
          label={reasonFor === "rejected" ? "Reason, if you reject it" : "Reason to remove it from the quiz"}
          field="reason"
          problems={problems}
        >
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
      )}
      <div className="flex gap-2">
        {status === "candidate" && (
          <>
            <Button size="lg" disabled={disabled} onClick={() => decide("approved")}>
              Approve
            </Button>
            <Button variant="outline" size="lg" disabled={disabled} onClick={() => decide("rejected")}>
              Reject
            </Button>
          </>
        )}
        {status === "approved" && (
          <Button variant="outline" disabled={disabled} onClick={() => decide("removed")}>
            Remove
          </Button>
        )}
        {reasonFor === null && (
          <Button size="lg" disabled={disabled} onClick={() => decide("restored")}>
            Restore
          </Button>
        )}
      </div>
    </div>
  )
}
