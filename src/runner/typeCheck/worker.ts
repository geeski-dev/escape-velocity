/**
 * The type checker's Worker: TypeScript, its type libraries and one checker, kept from one check to
 * the next. It runs none of the user's code. Only `typeCheckWorker.ts` starts it.
 */
import reactTypes from 'virtual:react-types'
import libraries from 'virtual:type-libraries'
import { createTypeChecker, type TypeCheckInput } from './typeChecker'

const checkTypes = createTypeChecker({ ...libraries, ...reactTypes })

self.onmessage = ({ data }: MessageEvent<TypeCheckInput>) => self.postMessage(checkTypes(data))
