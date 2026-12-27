import type { Manifest } from './problem'

/**
 * What the app may show of a problem to say which one it is. This is the only place that
 * decides it: an Ascension problem goes by its codename, and its title and ID are never
 * shown, in text or in a URL. `id` is null when there is none to show.
 */
export function shownAs(manifest: Manifest): { id: string | null; title: string } {
  if (manifest.pool === 'ascension') return { id: null, title: manifest.codename }
  return { id: manifest.id, title: manifest.title }
}
