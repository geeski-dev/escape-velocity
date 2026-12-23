import type { Problem } from '../problem'
import hiddenTestSource from './hiddenTest.ts?raw'
import { manifest } from './manifest'
import starter from './starter.ts?raw'

/** JSU-1, as the app uses it. The reference solution stays out: only tests import it. */
export const jsu1: Problem = { manifest, starter, hiddenTestSource }
