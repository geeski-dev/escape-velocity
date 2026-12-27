/** Where each pool and problem is in the app. */
import type { Manifest, Pool, Problem } from './problem'
import { shownAs } from './shownAs'

/** A codename as it is written in a URL. */
export function codenameSlug(codename: string): string {
  return codename.toLowerCase().replaceAll(' ', '-')
}

/** The part of a problem's path that names it: the ID that may be shown, or the codename. */
function segmentOf(manifest: Manifest): string {
  const { id, title } = shownAs(manifest)
  return id ?? codenameSlug(title)
}

/** The path of a pool's list. */
export function poolPath(pool: Pool): string {
  return `/${pool}`
}

export function problemPath(manifest: Manifest): string {
  return `${poolPath(manifest.pool)}/${segmentOf(manifest)}`
}

/** The problem whose path is `segment` under its pool's, if there is one. */
export function problemAt(
  problems: readonly Problem[],
  pool: Pool,
  segment: string | undefined,
): Problem | undefined {
  return problems.find(
    ({ manifest }) => manifest.pool === pool && segmentOf(manifest) === segment,
  )
}
