import { cheer } from './solution'
import type { Loud } from './words'

typeTest('`Loud` is the word in capitals, then an exclamation mark', () => {
  void ('GO!' satisfies Loud<'go'>)
  // @ts-expect-error: it has no exclamation mark.
  void ('GO' satisfies Loud<'go'>)
  // @ts-expect-error: it is not in capitals.
  void ('go!' satisfies Loud<'go'>)
})

typeTest(
  "`cheer()`'s type is the very words it says",
  () => {
    void (cheer('go') satisfies 'GO! GO!')
  },
  'A plain `string` says too little.',
)
