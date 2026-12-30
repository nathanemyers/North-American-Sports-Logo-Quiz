import { CheckIcon, MinusIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import type { Result } from "@/game/types"

export type ShownOutcome = Exclude<Result["outcome"], "unavailable">

const OUTCOMES = {
  correct: { label: "Correct", Icon: CheckIcon, color: "text-success" },
  wrong: { label: "Wrong", Icon: XIcon, color: "text-destructive" },
  passed: { label: "Passed", Icon: MinusIcon, color: "text-muted-foreground" },
}

export const outcomeLabel = (outcome: ShownOutcome) => OUTCOMES[outcome].label

/** The result in words with an icon, so it never depends on color alone. */
export function Outcome({ outcome, className }: { outcome: ShownOutcome; className?: string }) {
  const { label, Icon, color } = OUTCOMES[outcome]
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold", color, className)}>
      <Icon aria-hidden className="size-[1.2em]" />
      {label}
    </span>
  )
}
