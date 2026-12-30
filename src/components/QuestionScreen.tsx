import { useEffect, useRef, useState } from "react"

import { ConfirmButton } from "@/components/ConfirmButton"
import { LogoImage, logoAddress } from "@/components/LogoImage"
import { Outcome, outcomeLabel, type ShownOutcome } from "@/components/outcomes"
import { TeamPicker } from "@/components/TeamPicker"
import { Button } from "@/components/ui/button"
import { pointsText } from "@/game/points"
import { hintsFor, resultFor, scoreOf } from "@/game/round"
import type { HintType, Logo, Round, Rules, Team } from "@/game/types"

type Props = {
  round: Round
  logo: Logo
  team: Team
  nextLogo: Logo | undefined
  teams: Team[]
  rules: Rules
  onGuess: (teamId: string) => void
  onPass: () => void
  onBuyHint: (hint: HintType) => void
  onBrokenLogo: (logoId: string) => void
  onContinue: () => void
  onEnd: () => void
}

/** Whether the site answers at all, to tell one broken image from a lost connection. */
async function siteResponds(): Promise<boolean> {
  try {
    await fetch(import.meta.env.BASE_URL, { method: "HEAD", cache: "no-store" })
    return true
  } catch {
    return false
  }
}

export function QuestionScreen(props: Props) {
  const { round, logo, team, nextLogo, teams, rules } = props
  const result = resultFor(round, logo.id)
  const hints = hintsFor(round, logo.id)
  const score = scoreOf(round)
  const position = `Logo ${round.position + 1} of ${round.order.length}`

  const [picked, setPicked] = useState<Team | null>(null)
  const [problem, setProblem] = useState("")
  const [skipped, setSkipped] = useState(false)
  const [offline, setOffline] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const teamBox = useRef<HTMLInputElement>(null)
  const continueButton = useRef<HTMLButtonElement>(null)

  // Each logo starts with an empty form.
  const [shownLogo, setShownLogo] = useState(logo.id)
  if (shownLogo !== logo.id) {
    setShownLogo(logo.id)
    setPicked(null)
    setProblem("")
    setOffline(false)
    setSkipped(resultFor(round, shownLogo)?.outcome === "unavailable")
  }

  const answered = result !== undefined
  useEffect(() => {
    const target = answered ? continueButton : teamBox
    target.current?.focus()
  }, [answered, logo.id])

  const nextAddress = nextLogo && logoAddress(nextLogo)
  useEffect(() => {
    if (nextAddress) new Image().src = nextAddress
  }, [nextAddress])

  async function imageFailed() {
    if (answered) return
    if (await siteResponds()) props.onBrokenLogo(logo.id)
    else setOffline(true)
  }

  const boughtHints = hints.flatMap((bought) => {
    const hint = rules.hints.find((each) => each.id === bought.hintId)
    if (!hint) return []
    const text = `${hint.label}: ${hint.reveal(logo, team)}`
    return [{ id: hint.id, text, paid: `${hint.label} hint: ${pointsText(-bought.cost)}` }]
  })
  const outcome = result?.outcome as ShownOutcome | undefined
  const guessedTeam = teams.find((each) => each.id === result?.guessTeamId)

  const announcement = result
    ? `${outcomeLabel(outcome!)}. ${pointsText(result.points)}. ${team.name}, ${team.league}. Score ${score}.`
    : [
        skipped && "The last logo could not be shown, so it was skipped.",
        `${position}. ${logo.description}.`,
        ...boughtHints.map((hint) => `${hint.text}.`),
        `Score ${score}.`,
      ]
        .filter(Boolean)
        .join(" ")

  return (
    <div
      className="flex flex-col gap-4"
      onKeyDownCapture={(event) => {
        // Holding Enter must not guess and then run past the result.
        if (event.key === "Enter" && event.repeat) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
    >
      <h1 className="sr-only">Which team is this?</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="tabular-nums">
          {round.position + 1} of {round.order.length}
        </p>
        <p className="text-lg font-semibold tabular-nums">Score {score}</p>
        <ConfirmButton
          label="End round"
          title="End this round?"
          description={`Your final score will be ${score}. You cannot come back to this round.`}
          cancel="Keep playing"
          onConfirm={props.onEnd}
          variant="outline"
        />
      </div>

      {skipped && !answered && (
        <p className="text-sm text-muted-foreground">
          The last logo could not be shown, so it was skipped.
        </p>
      )}

      {offline && !answered ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border p-4">
          <p>The logo could not be loaded. Check your connection. Your round is safe.</p>
          <Button
            onClick={() => {
              setOffline(false)
              setAttempt(attempt + 1)
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <LogoImage
          key={`${logo.id} ${attempt}`}
          logo={logo}
          onError={imageFailed}
          className="mx-auto w-60 max-w-full sm:w-80"
        />
      )}

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {!answered &&
        boughtHints.map((hint) => (
          <p key={hint.id} className="text-center text-lg font-semibold">
            {hint.text}
          </p>
        ))}

      {result ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <p className="flex items-center justify-center gap-2 text-xl">
              <Outcome outcome={outcome!} />
              <span className="tabular-nums">{pointsText(result.points)}</span>
            </p>
            {boughtHints.map((hint) => (
              <p key={hint.id} className="text-muted-foreground tabular-nums">
                {hint.paid}
              </p>
            ))}
          </div>
          <div>
            <p className="text-2xl font-bold text-balance">{team.name}</p>
            <p>{team.league}</p>
          </div>
          {outcome === "wrong" && guessedTeam && <p>Your guess: {guessedTeam.name}</p>}
          <Button
            ref={continueButton}
            size="lg"
            className="w-full sm:w-auto sm:min-w-48"
            onClick={props.onContinue}
          >
            Continue
          </Button>
        </div>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (picked) {
              props.onGuess(picked.id)
            } else {
              setProblem("Pick a team from the suggestions first.")
              teamBox.current?.focus()
            }
          }}
        >
          <TeamPicker
            key={logo.id}
            teams={teams}
            picked={picked}
            onPick={(team) => {
              setPicked(team)
              setProblem("")
            }}
            problem={problem}
            inputRef={teamBox}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button type="submit">Guess</Button>
            <Button variant="outline" onClick={props.onPass}>
              Pass
            </Button>
          </div>
          {rules.hints
            .filter((hint) => !hints.some((bought) => bought.hintId === hint.id))
            .map((hint) => (
              <Button
                key={hint.id}
                variant="secondary"
                onClick={() => {
                  props.onBuyHint(hint)
                  teamBox.current?.focus()
                }}
              >
                Show {hint.label.toLowerCase()} ({pointsText(-hint.cost)})
              </Button>
            ))}
        </form>
      )}
    </div>
  )
}
