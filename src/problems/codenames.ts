import type { Manifest } from './problem'

/**
 * The themed names Ascension problems carry, handed out first to last: a new
 * Ascension problem takes the first name that no problem holds and that is not
 * retired (`RETIRED_CODENAMES`). The list was fixed before any Ascension
 * problem existed, so a name says nothing about the problem it goes to. Never
 * reorder or edit a name once a problem holds it.
 */
export const CODENAMES = [
  'Vega',
  'Titan',
  'Rigel',
  'Europa',
  'Kestrel',
  'Altair',
  'Ganymede',
  'Deneb',
  'Callisto',
  'Halcyon',
  'Sirius',
  'Vesta',
  'Antares',
  'Enceladus',
  'Peregrine',
  'Polaris',
  'Ceres',
  'Capella',
  'Phobos',
  'Corsair',
  'Arcturus',
  'Deimos',
  'Aldebaran',
  'Oberon',
  'Valiant',
  'Betelgeuse',
  'Lyra',
  'Procyon',
  'Rhea',
  'Spica',
  'Tethys',
  'Mira',
  'Dione',
  'Castor',
  'Iapetus',
  'Pollux',
  'Charon',
  'Bellatrix',
  'Hyperion',
  'Mintaka',
  'Ariel',
  'Fomalhaut',
  'Umbriel',
  'Achernar',
  'Nereid',
  'Canopus',
  'Regulus',
  'Hadar',
  'Shaula',
  'Alnitak',
] as const

export type Codename = (typeof CODENAMES)[number]

/**
 * The names of Ascension problems that have been removed. A retired name stays
 * taken: no problem may hold it again, and it is not skipped. To remove an
 * Ascension problem, move its codename here in the same commit.
 */
export const RETIRED_CODENAMES: readonly Codename[] = []

const onList: ReadonlySet<string> = new Set(CODENAMES)

/**
 * What is wrong with the codenames these manifests hold, one line each: a
 * name not on the list, a name two problems share, a retired name a problem
 * holds, or a name skipped. Empty if the Ascension problems and the `retired`
 * names together take the first names on the list, one each.
 */
export function codenameErrors(
  manifests: readonly Manifest[],
  retired: readonly Codename[] = [],
): string[] {
  const holders = new Map<string, number>()
  for (const { codename } of manifests) {
    if (codename !== undefined) holders.set(codename, (holders.get(codename) ?? 0) + 1)
  }
  const retirements = new Map<string, number>()
  for (const codename of retired) retirements.set(codename, (retirements.get(codename) ?? 0) + 1)

  const found: string[] = []
  for (const [codename, count] of holders) {
    if (!onList.has(codename)) found.push(`"${codename}" is not on the list.`)
    if (count > 1) found.push(`"${codename}" is held by ${count} problems.`)
    if (retirements.has(codename)) found.push(`"${codename}" is retired: no problem may hold it.`)
  }
  for (const [codename, count] of retirements) {
    if (!onList.has(codename)) found.push(`"${codename}" is not on the list.`)
    if (count > 1) found.push(`"${codename}" is retired ${count} times.`)
  }

  const isTaken = (name: string) => holders.has(name) || retirements.has(name)
  const lastTaken = CODENAMES.findLastIndex(isTaken)
  for (const name of CODENAMES.slice(0, lastTaken + 1)) {
    if (!isTaken(name)) found.push(`"${name}" is skipped: no problem holds it.`)
  }
  return found
}
