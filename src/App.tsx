import { useEffect, useState } from "react"

import { Notice } from "@/components/Notice"
import { QuestionScreen } from "@/components/QuestionScreen"
import { ReviewScreen } from "@/components/ReviewScreen"
import { StartScreen } from "@/components/StartScreen"
import logosJson from "@/data/logos.json"
import teamsJson from "@/data/teams.json"
import {
  buyHint,
  continueRound,
  currentLogoId,
  endRound,
  guess,
  pass,
  phaseOf,
  skipBrokenLogo,
  startRound,
} from "@/game/round"
import { RULES } from "@/game/rules"
import { deleteRound, loadRound, saveRound } from "@/game/storage"
import type { Logo, Round, Team } from "@/game/types"

type Props = { logos?: Logo[]; teams?: Team[] }

export default function App({ logos = logosJson as Logo[], teams = teamsJson as Team[] }: Props) {
  const [round, setRound] = useState<Round | null>(() => loadRound(logos))
  // A saved round waits on the start page until the player resumes it.
  const [playing, setPlaying] = useState(false)
  const finished = round !== null && phaseOf(round) === "finished"

  useEffect(() => {
    if (round && !finished) saveRound(round)
    else deleteRound()
  }, [round, finished])

  const screen = finished ? "review" : playing ? "question" : "start"
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const move = (next: (round: Round) => Round) => setRound((round) => round && next(round))
  const start = () => {
    setRound(startRound(logos))
    setPlaying(true)
  }

  const logoAt = (position: number) => logos.find((logo) => logo.id === round?.order[position])
  const logo = round ? logos.find((each) => each.id === currentLogoId(round)) : undefined
  const team = teams.find((each) => each.id === logo?.teamId)

  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col px-4 py-6">
      <main>
        {round && finished ? (
          <ReviewScreen
            round={round}
            logos={logos}
            teams={teams}
            rules={RULES}
            onPlayAgain={start}
          />
        ) : round && playing && logo && team ? (
          <QuestionScreen
            round={round}
            logo={logo}
            team={team}
            nextLogo={logoAt(round.position + 1)}
            teams={teams}
            rules={RULES}
            onGuess={(teamId) => move((round) => guess(round, logo, teamId, RULES))}
            onPass={() => move((round) => pass(round, RULES))}
            onBuyHint={(hint) => move((round) => buyHint(round, hint))}
            onBrokenLogo={(logoId) => move((round) => skipBrokenLogo(round, logoId))}
            onContinue={() => move(continueRound)}
            onEnd={() => move(endRound)}
          />
        ) : (
          <StartScreen
            rules={RULES}
            logoCount={logos.length}
            unfinished={round}
            onStart={start}
            onResume={() => setPlaying(true)}
          />
        )}
      </main>
      <Notice />
    </div>
  )
}
