import type { Manifest } from './problem'

/**
 * The themed names Ascension problems carry, handed out first to last: a new
 * Ascension problem takes the first name no problem holds yet. The list was
 * fixed before any Ascension problem existed, so a name says nothing about the
 * problem it goes to. Never reorder or edit a name once a problem holds it.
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

const onList: ReadonlySet<string> = new Set(CODENAMES)

/**
 * What is wrong with the codenames these manifests hold, one line each: a
 * name not on the list, a name two problems share, or a name skipped. Empty
 * if the Ascension problems hold the first names on the list, one each.
 */
export function codenameErrors(manifests: readonly Manifest[]): string[] {
  const holders = new Map<string, number>()
  for (const { codename } of manifests) {
    if (codename !== undefined) holders.set(codename, (holders.get(codename) ?? 0) + 1)
  }

  const found: string[] = []
  for (const [codename, count] of holders) {
    if (!onList.has(codename)) found.push(`"${codename}" is not on the list.`)
    if (count > 1) found.push(`"${codename}" is held by ${count} problems.`)
  }

  const lastHeld = CODENAMES.findLastIndex((name) => holders.has(name))
  for (const name of CODENAMES.slice(0, lastHeld + 1)) {
    if (!holders.has(name)) found.push(`"${name}" is skipped: no problem holds it.`)
  }
  return found
}
