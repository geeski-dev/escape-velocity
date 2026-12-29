S='/private/tmp/claude-501/s/696082789390/scratchpad/copy/src/problems/JSU-1/'
p=S+'problem.ts';s=open(p).read()
if 'drawnProblem' not in s:
  s=s.replace("import hiddenTestSource from './hiddenTest.ts?raw'","import { drawnProblem } from '../../runner/fixtures/drawnProblem/problem'\nconst hiddenTestSource = drawnProblem.hiddenTestSource")
  open(p,'w').write(s)
p=S+'manifest.ts';s=open(p).read()
s=s.replace("stack: 'ts'","stack: 'react-ts'").replace("requires: ['clock']","requires: []");open(p,'w').write(s)
