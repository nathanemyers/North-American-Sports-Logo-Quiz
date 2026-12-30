import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LEAGUES, type Team } from "@/game/types"
import { imageUrl } from "../api"
import { NO_FILTERS, type Filters } from "../filters"
import type { LogoView, Need, Snapshot, Status } from "../rules/types"
import { capitalize, NEEDS, Select, StateBadge } from "./parts"

const COLUMNS = [
  ...(["image", "confirmation", "look-alike", "ready"] as Need[]).map((key) => ({
    key,
    label: NEEDS[key].label,
  })),
  { key: "due" as const, label: "Due for a check" },
]
const STATUSES: Status[] = ["candidate", "approved", "rejected", "removed"]

type Props = {
  snapshot: Snapshot
  teams: Map<string, Team>
  logos: LogoView[]
  filters: Filters
  onFilter: (filters: Filters) => void
}

export function LogoList({ snapshot, teams, logos, filters, onFilter }: Props) {
  const { all, byLeague } = snapshot.totals
  const set = (changes: Partial<Filters>) => onFilter({ ...filters, ...changes })
  const filtered = Object.values(filters).some(Boolean)

  return (
    <div className="grid gap-6">
      <section aria-labelledby="progress" className="grid gap-3">
        <h2 id="progress" className="text-lg font-semibold">
          Progress
        </h2>
        <p>
          {all.ready} of {all.ready + all.image + all.confirmation + all["look-alike"]} approved
          logos are ready for players.
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <caption className="sr-only">What approved logos still need, by league</caption>
            <thead>
              <tr className="border-b bg-muted text-left">
                <th scope="col" className="p-2">
                  League
                </th>
                {COLUMNS.map(({ key, label }) => (
                  <th key={key} scope="col" className="p-2 text-right">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LEAGUES.map((league) => (
                <tr key={league} className="border-b">
                  <th scope="row" className="p-2 text-left font-normal">
                    {league}
                  </th>
                  {COLUMNS.map(({ key }) => (
                    <td key={key} className="p-2 text-right tabular-nums">
                      {byLeague[league][key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <th scope="row" className="p-2 text-left">
                  All
                </th>
                {COLUMNS.map(({ key }) => (
                  <td key={key} className="p-2 text-right tabular-nums">
                    {all[key]}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section aria-labelledby="logos" className="grid gap-3">
        <h2 id="logos" className="text-lg font-semibold">
          Logos
        </h2>
        <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-[1fr_1fr_1fr_2fr_auto]">
          <div className="grid gap-1.5">
            <Label htmlFor="need">Needs</Label>
            <Select
              id="need"
              value={filters.need}
              onChange={(event) => set({ need: event.target.value as Filters["need"] })}
            >
              <option value="">Anything</option>
              {COLUMNS.map(({ key, label }) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="league">League</Label>
            <Select
              id="league"
              value={filters.league}
              onChange={(event) => set({ league: event.target.value as Filters["league"] })}
            >
              <option value="">All leagues</option>
              {LEAGUES.map((league) => (
                <option key={league}>{league}</option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="status">Status</Label>
            <Select
              id="status"
              value={filters.status}
              onChange={(event) => set({ status: event.target.value as Filters["status"] })}
            >
              <option value="">Any status</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {capitalize(status)}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="search">Team</Label>
            <Input
              id="search"
              type="search"
              className="h-9"
              autoComplete="off"
              value={filters.search}
              onChange={(event) => set({ search: event.target.value })}
            />
          </div>
          <Button
            variant="outline"
            size="lg"
            disabled={!filtered}
            onClick={() => onFilter(NO_FILTERS)}
          >
            Clear filters
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {logos.length === 1 ? "1 logo" : `${logos.length} logos`}
        </p>
        <ul className="divide-y rounded-lg border empty:hidden">
          {logos.map((logo) => {
            const team = teams.get(logo.teamId)
            return (
              <li key={logo.id}>
                <a
                  href={`#${logo.id}`}
                  className="flex items-center gap-4 p-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center">
                    {logo.status === "approved" ? (
                      <img
                        src={imageUrl(logo)}
                        alt=""
                        loading="lazy"
                        className="size-12"
                      />
                    ) : (
                      <span className="text-xl font-semibold">{logo.letter}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      {team?.name ?? "Unknown team"} {logo.letter}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {team?.league} · {logo.description}
                    </span>
                  </span>
                  <StateBadge logo={logo} />
                </a>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
