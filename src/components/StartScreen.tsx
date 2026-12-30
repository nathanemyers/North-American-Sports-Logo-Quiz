import { Button } from "@/components/ui/button"
import { ConfirmButton } from "@/components/ConfirmButton"
import { pointsText } from "@/game/points"
import { scoreOf } from "@/game/round"
import type { Round, Rules } from "@/game/types"

type Props = {
  rules: Rules
  logoCount: number
  unfinished: Round | null
  onStart: () => void
  onResume: () => void
}

export function StartScreen({ rules, logoCount, unfinished, onStart, onResume }: Props) {
  const values = [
    ["Correct guess", pointsText(rules.correct)],
    ["Wrong guess", pointsText(rules.wrong)],
    ["Pass", pointsText(rules.pass)],
    ...rules.hints.map((hint) => [`${hint.label} hint`, pointsText(-hint.cost)]),
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Letter Logo Quiz</h1>
        <p className="text-lg">
          Name the team from its single-letter logo. There are {logoCount} logos from the NFL, NBA,
          MLB, NHL, MLS, WNBA, CFL and PWHL, all mixed together from A to Z.
        </p>
      </header>

      {unfinished ? (
        <section aria-labelledby="unfinished" className="flex flex-col gap-3 rounded-xl border p-4">
          <div>
            <h2 id="unfinished" className="text-lg font-semibold">
              You have an unfinished round
            </h2>
            <p>
              Logo {unfinished.position + 1} of {unfinished.order.length}, score {scoreOf(unfinished)}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={onResume}>
              Resume
            </Button>
            <ConfirmButton
              label="Start new round"
              title="Start a new round?"
              description="Your unfinished round and its score will be lost."
              cancel="Keep my round"
              onConfirm={onStart}
              variant="outline"
              size="lg"
            />
          </div>
        </section>
      ) : (
        <Button size="lg" className="w-full sm:w-auto sm:self-start" onClick={onStart}>
          Start round
        </Button>
      )}

      <section aria-labelledby="scoring" className="flex flex-col gap-2">
        <h2 id="scoring" className="text-lg font-semibold">
          Scoring
        </h2>
        <dl className="divide-y">
          {values.map(([name, points]) => (
            <div key={name} className="flex justify-between gap-4 py-2">
              <dt>{name}</dt>
              <dd className="font-medium tabular-nums">{points}</dd>
            </div>
          ))}
        </dl>
        <p>
          You get one guess per logo. A hint is paid for when you buy it, whatever you do next, and
          your score can go below 0.
        </p>
      </section>
    </div>
  )
}
