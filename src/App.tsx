import { Route, Routes, useParams } from 'react-router'
import { BackLink } from './menu/BackLink'
import { Menu } from './menu/Menu'
import { NotFound } from './menu/NotFound'
import { Pad } from './pad/Pad'
import { POOLS, problemRoutes, type Area } from './problemRoutes'
import type { Manifest, Pool, Problem } from './problems/problem'
import {
  MADE_UP_PATH,
  madeUpProblemPath,
  poolPath,
  problemAt,
  problemPath,
} from './problems/problemPaths'
import { shownAs } from './problems/shownAs'
import type { Runner } from './runner/runner'

interface AppProps {
  runner: Runner
  /** Every problem, in the order the lists show them. */
  problems: readonly Problem[]
  /** The made-up problems, in the order their list shows them. Only a dev build has that list. */
  madeUpProblems: readonly Problem[]
  isDevBuild: boolean
}

/** What the screens need of an area. */
interface AreaScreens {
  name: string
  /** The path of its list. */
  path: string
  problems: readonly Problem[]
  pathOf: (manifest: Manifest) => string
  /** The problem that the last part of a URL names, if there is one. */
  problemAt: (segment: string | undefined) => Problem | undefined
}

const POOL_NAMES: Record<Pool, string> = { orbit: 'Orbit', ascension: 'Ascension' }

const MAIN_MENU = { to: '/', label: 'Back to main menu' }

/** Which screen each URL shows (DECISIONS.md D13). It needs a router around it. */
export function App({ runner, problems, madeUpProblems, isDevBuild }: AppProps) {
  const areas: Record<Area, AreaScreens> = {
    orbit: poolScreens('orbit', problems),
    ascension: poolScreens('ascension', problems),
    'made-up': madeUpScreens(madeUpProblems),
  }
  return (
    <Routes>
      <Route index element={<MainMenu />} />
      {problemRoutes(isDevBuild).map(({ path, area, shows }) => (
        <Route
          key={path}
          path={path}
          element={
            shows === 'list' ? (
              // Keyed, or going from one list to the other would keep the arrow where it was.
              <ProblemList key={area} area={areas[area]} />
            ) : (
              <ProblemScreen area={areas[area]} runner={runner} />
            )
          }
        />
      ))}
      <Route path="*" element={<NotFound back={MAIN_MENU} />} />
    </Routes>
  )
}

const poolScreens = (pool: Pool, problems: readonly Problem[]): AreaScreens => ({
  name: POOL_NAMES[pool],
  path: poolPath(pool),
  problems: problems.filter(({ manifest }) => manifest.pool === pool),
  pathOf: problemPath,
  problemAt: (segment) => problemAt(problems, pool, segment),
})

const madeUpScreens = (problems: readonly Problem[]): AreaScreens => ({
  name: 'Made-up',
  path: MADE_UP_PATH,
  problems,
  pathOf: madeUpProblemPath,
  problemAt: (segment) => problems.find(({ manifest }) => manifest.id === segment),
})

function MainMenu() {
  const options = POOLS.map((pool) => ({ to: poolPath(pool), label: POOL_NAMES[pool] }))
  return <Menu title="Escape Velocity" options={options} />
}

function ProblemList({ area }: { area: AreaScreens }) {
  const options = area.problems.map(({ manifest }) => ({
    to: area.pathOf(manifest),
    label: <RowLabel manifest={manifest} />,
  }))
  return (
    <Menu
      title={area.name}
      options={options}
      emptyText={`No ${area.name} problems yet.`}
      back={MAIN_MENU}
    />
  )
}

/** What a list says of a problem. */
function RowLabel({ manifest }: { manifest: Manifest }) {
  const { id, title } = shownAs(manifest)
  if (id === null) return title
  return (
    <>
      <span className="mr-2 text-muted">{id}</span> {title}
    </>
  )
}

/** The pad, on the problem the URL names. */
function ProblemScreen({ area, runner }: { area: AreaScreens; runner: Runner }) {
  const { segment } = useParams()
  const problem = area.problemAt(segment)
  if (!problem) return <NotFound back={MAIN_MENU} />
  return (
    <Pad
      // A pad reads its drafts once, so a second problem needs a pad of its own.
      key={problem.manifest.id}
      runner={runner}
      problem={problem}
      backLink={<BackLink to={area.path} label={`Back to ${area.name}`} />}
    />
  )
}
