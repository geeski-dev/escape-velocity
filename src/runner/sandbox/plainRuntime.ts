/** The plain runtime: the sandbox runtime of every problem that isn't `react-ts`. */
import { startRuntime } from './runtime'

startRuntime({ packages: {}, testApi: {} })
