import { useState } from "react"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
} from "@/components/ui/combobox"
import { Label } from "@/components/ui/label"
import { canSearch, findTeams } from "@/game/search"
import type { Team } from "@/game/types"

type Props = {
  teams: Team[]
  picked: Team | null
  onPick: (team: Team | null) => void
  /** Shown under the box, for example when guessing without a team. */
  problem?: string
  inputRef?: React.Ref<HTMLInputElement>
}

export function TeamPicker({ teams, picked, onPick, problem, inputRef }: Props) {
  const [text, setText] = useState("")
  const [open, setOpen] = useState(false)
  const matches = findTeams(text, teams)
  const showList = open && !picked && canSearch(text)

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="team">Team</Label>
      <Combobox<Team>
        items={matches}
        // The list is already searched.
        filter={null}
        autoHighlight
        value={picked}
        onValueChange={(team) => {
          if (team) {
            onPick(team)
            setText(team.name)
          }
        }}
        inputValue={text}
        onInputValueChange={(value, { reason }) => {
          // The combobox also resets the text when it closes. Keep what was typed.
          if (reason !== "input-change") return
          setText(value)
          onPick(null)
        }}
        open={showList}
        onOpenChange={setOpen}
        itemToStringLabel={(team) => team.name}
        isItemEqualToValue={(a, b) => a.id === b.id}
      >
        <ComboboxInput
          id="team"
          ref={inputRef}
          showTrigger={false}
          placeholder="Type a city or team name"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "team-problem" : undefined}
        />
        <ComboboxContent>
          {/* Inside the list, because everything else is hidden from screen readers while it is open. */}
          <ComboboxStatus className="sr-only">
            {matches.length > 0 &&
              `${matches.length} ${matches.length === 1 ? "team matches" : "teams match"}`}
          </ComboboxStatus>
          <ComboboxEmpty>No teams match</ComboboxEmpty>
          <ComboboxList>
            {(team: Team) => (
              <ComboboxItem key={team.id} value={team}>
                {team.name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {problem && (
        <p id="team-problem" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </div>
  )
}
