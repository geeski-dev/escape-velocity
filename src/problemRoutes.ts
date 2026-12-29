/** Which URLs show problems, and what each shows. The main menu and the not-found screen are App's own. */
import type { Pool } from './problems/problem'
import { MADE_UP_PATH, poolPath } from './problems/problemPaths'

/** A part of the app with a list of problems of its own: a pool, or the made-up problems. */
export type Area = Pool | 'made-up'

/** The pools, in the order the main menu offers them. */
export const POOLS: readonly Pool[] = ['orbit', 'ascension']

export interface ProblemRoute {
  path: string
  area: Area
  /** The area's list, or the pad on the problem that `:segment` names. */
  shows: 'list' | 'problem'
}

/** The routes a build has. The made-up problems have theirs only in a dev build. */
export function problemRoutes(isDevBuild: boolean): ProblemRoute[] {
  const pools = POOLS.flatMap((pool) => routesUnder(poolPath(pool), pool))
  return isDevBuild ? [...pools, ...routesUnder(MADE_UP_PATH, 'made-up')] : pools
}

const routesUnder = (path: string, area: Area): ProblemRoute[] => [
  { path, area, shows: 'list' },
  { path: `${path}/:segment`, area, shows: 'problem' },
]
