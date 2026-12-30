import { Check, CircleAlert, Copy, ImagePlus, Search, type LucideIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import type { LogoView, Need, Problem } from "../rules/types"

export const NEEDS: Record<Need, { label: string; icon: LucideIcon }> = {
  image: { label: "Needs an image", icon: ImagePlus },
  confirmation: { label: "Needs confirmation", icon: Search },
  "look-alike": { label: "Waiting on a look-alike", icon: Copy },
  ready: { label: "Ready", icon: Check },
}

/** Today on this computer. Swedish dates are written as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("sv-SE")

export const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)

export function StateBadge({ logo }: { logo: LogoView }) {
  if (!logo.need) return <Badge variant="outline">{capitalize(logo.status)}</Badge>
  const { label, icon: Icon } = NEEDS[logo.need]
  return (
    <Badge variant={logo.need === "ready" ? "default" : "secondary"}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <select
      className={`h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive ${className}`}
      {...props}
    />
  )
}

/** Problems that belong to no field on screen. */
export function Problems({ problems }: { problems: Problem[] }) {
  if (problems.length === 0) return null
  return (
    <div role="alert" className="flex gap-2 rounded-lg border border-destructive p-3 text-sm">
      <CircleAlert aria-hidden className="size-5 shrink-0 text-destructive" />
      <div>
        {problems.map(({ message }) => (
          <p key={message}>{message}</p>
        ))}
      </div>
    </div>
  )
}

type FieldProps = {
  id: string
  label: string
  problems: Problem[]
  /** The part of the id that problems use, such as "letter". */
  field: string
  className?: string
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode
}

/** A labeled control with its problems beneath it. */
export function Field({ id, label, problems, field, className = "", children }: FieldProps) {
  const own = problems.filter((problem) => problem.field === field)
  const errorId = `${id}-problem`
  return (
    <div className={`grid content-start gap-1.5 ${className}`}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": own.length > 0,
        "aria-describedby": own.length > 0 ? errorId : undefined,
      })}
      {own.length > 0 && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {own.map((problem) => problem.message).join(" ")}
        </p>
      )}
    </div>
  )
}
