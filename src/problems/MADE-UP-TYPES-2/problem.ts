import { filesByName, type Problem } from '../problem'
import hiddenTestSource from './hiddenTest.ts?raw'
import hiddenTypeTestSource from './hiddenTypeTest.ts?raw'
import { manifest } from './manifest'

const starter = filesByName(
  import.meta.glob<string>('./starter/*', { query: '?raw', import: 'default', eager: true }),
)

/** MADE-UP-TYPES-2, as the app uses it. The reference solution stays out: only tests import it. */
export const madeUpTypes2: Problem = {
  manifest,
  starter,
  hiddenTestSource,
  hiddenTypeTestSource,
}
