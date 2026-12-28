import { Route, Routes, useParams } from 'react-router'
import { BackLink } from './menu/BackLink'
import { Menu } from './menu/Menu'
import { NotFound } from './menu/NotFound'
import { Pad } from './pad/Pad'
import type { Manifest, Pool, Problem } from './problems/problem'
import { poolPath, problemAt, problemPath } from './problems/problemPaths'
import { shownAs } from './problems/shownAs'
import type { Runner } from './runner/runner'

interface AppProps {
  runner: Runner
  /** Every problem, in the order the lists show them. */
  problems: readonly Problem[]
}

const POOL_NAMES: Record<Pool, string> = { orbit: 'Orbit', ascension: 'Ascension' }

/** The pools, in the order the main menu offers them. */
const POOLS: readonly Pool[] = ['orbit', 'ascension']

const MAIN_MENU = { to: '/', label: 'Back to main menu' }

/** Which screen each URL shows (DECISIONS.md D13). It needs a router around it. */
export function App({ runner, problems }: AppProps) {
  return (
    <Routes>
      <Route index element={<MainMenu />} />
      {POOLS.map((pool) => (
        <Route key={pool} path={poolPath(pool)}>
          {/* Keyed, or going from one list to the other would keep the arrow where it was. */}
          <Route index element={<PoolList key={pool} pool={pool} problems={problems} />} />
          <Route
            path=":segment"
            element={<ProblemScreen pool={pool} problems={problems} runner={runner} />}
          />
        </Route>
      ))}
      <Route path="*" element={<NotFound back={MAIN_MENU} />} />
    </Routes>
  )
}

function MainMenu() {
  const options = POOLS.map((pool) => ({ to: poolPath(pool), label: POOL_NAMES[pool] }))
  return <Menu title="Escape Velocity" options={options} />
}

function PoolList({ pool, problems }: { pool: Pool; problems: readonly Problem[] }) {
  const options = problems
    .filter(({ manifest }) => manifest.pool === pool)
    .map(({ manifest }) => ({ to: problemPath(manifest), label: <RowLabel manifest={manifest} /> }))
  return (
    <Menu
      title={POOL_NAMES[pool]}
      options={options}
      emptyText={`No ${POOL_NAMES[pool]} problems yet.`}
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
function ProblemScreen({ pool, problems, runner }: AppProps & { pool: Pool }) {
  const { segment } = useParams()
  const problem = problemAt(problems, pool, segment)
  if (!problem) return <NotFound back={MAIN_MENU} />
  return (
    <Pad
      // A pad reads its drafts once, so a second problem needs a pad of its own.
      key={problem.manifest.id}
      runner={runner}
      problem={problem}
      backLink={<BackLink to={poolPath(pool)} label={`Back to ${POOL_NAMES[pool]}`} />}
    />
  )
}
