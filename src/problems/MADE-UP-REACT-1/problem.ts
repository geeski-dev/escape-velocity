import { filesByName, type Problem } from '../problem'
import hiddenTestSource from './hiddenTest.tsx?raw'
import { manifest } from './manifest'

const starter = filesByName(
  import.meta.glob<string>('./starter/*', { query: '?raw', import: 'default', eager: true }),
)

/** MADE-UP-REACT-1, as the app uses it. The reference solution stays out: only tests import it. */
export const madeUpReact1: Problem = { manifest, starter, hiddenTestSource }
