import { test } from 'pad:test'
// The file itself, and no name from it: an import of types alone would drop the file from the
// build, and a syntax error in it would then compile.
import './solution'

test('Your file loads', () => {})
