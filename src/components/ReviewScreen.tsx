import { useEffect, useRef } from "react"

import { LogoImage } from "@/components/LogoImage"
import { Outcome, type ShownOutcome } from "@/components/outcomes"
import { Button } from "@/components/ui/button"
import { pointsText } from "@/game/points"
import { hintsFor, netPoints, resultFor, scoreOf } from "@/game/round"
import type { Logo, Round, Rules, Team } from "@/game/types"

type Props = {
  round: Round
  logos: Logo[]
  teams: Team[]
  rules: Rules
  onPlayAgain: () => void
}

export function ReviewScreen({ round, logos, teams, rules, onPlayAgain }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])

  const played = round.results.filter((result) => result.outcome !== "unavailable")
  const count = (outcome: ShownOutcome) =>
    played.filter((result) => result.outcome === outcome).length
  // A hint bought on the logo that was showing when the round was ended early.
  const unusedHints = round.hints
    .filter((hint) => !resultFor(round, hint.logoId))
    .reduce((total, hint) => total + hint.cost, 0)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
          Final score: {scoreOf(round)}
        </h1>
        <p>
          {count("correct")} correct, {count("wrong")} wrong, {count("passed")} passed
        </p>
        <Button size="lg" className="mt-2 w-full sm:w-auto sm:self-start" onClick={onPlayAgain}>
          Play again
        </Button>
      </header>

      <section aria-labelledby="played" className="flex flex-col gap-2">
        <h2 id="played" className="text-lg font-semibold">
          Logos you played
        </h2>
        {played.length === 0 && <p>You did not answer any logos.</p>}
        <ol className="divide-y">
          {played.map((result) => {
            const logo = logos.find((each) => each.id === result.logoId)
            const team = teams.find((each) => each.id === logo?.teamId)
            const hints = hintsFor(round, result.logoId).map(
              ({ hintId }) => rules.hints.find((hint) => hint.id === hintId)?.label ?? "Hint",
            )
            return (
              <li key={result.logoId} className="flex items-center gap-4 py-3">
                {logo && <LogoImage logo={logo} loading="lazy" className="w-16 shrink-0 rounded-lg" />}
                <div className="min-w-0 flex-1">
                  {team ? (
                    <>
                      <p className="font-semibold">{team.name}</p>
                      <p className="text-sm text-muted-foreground">{team.league}</p>
                    </>
                  ) : (
                    <p className="font-semibold">Logo no longer available</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <Outcome outcome={result.outcome as ShownOutcome} />
                  <p className="tabular-nums">{pointsText(netPoints(round, result))}</p>
                  {hints.length > 0 && (
                    <p className="text-sm text-muted-foreground">{hints.join(", ")} hint</p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        {unusedHints > 0 && (
          <p>Hint bought for the logo you did not answer: {pointsText(-unusedHints)}</p>
        )}
      </section>
    </div>
  )
}
