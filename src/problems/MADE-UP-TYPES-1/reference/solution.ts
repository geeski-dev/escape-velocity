import { loud, type Loud } from './words'

export function cheer<Word extends string>(word: Word): `${Loud<Word>} ${Loud<Word>}` {
  return `${loud(word)} ${loud(word)}`
}
