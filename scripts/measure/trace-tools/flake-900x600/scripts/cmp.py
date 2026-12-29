import sys,glob,json,collections
sys.path.insert(0,'/private/tmp/claude-501/s/696082789390/scratchpad/probe')
from show import show
r=[json.loads(l) for f in glob.glob(sys.argv[1]) for l in open(f) if l.strip()]
st=[x for x in r if x['last']=='stopped']
print('last steps of cut-off runs',collections.Counter((x['size'][0],x['passed'],tuple(s['kind'] for s in x['seen'][-3:])) for x in st))
for w in (1182,900):
  for x in [x for x in st if x['size'][0]==w][:2]: show(x)
c=collections.Counter()
for x in r:
  L=[z for z in x['resizes'] if z['who']=='top']
  rel='none' if not L else 'before made' if L[-1]['t']<x['made']['t'] else 'after made'
  c[x['size'][0],rel,len(L),x['last']]+=1
for k,v in sorted(c.items()): print(k,v)
print('scale made->create',collections.Counter((x['size'][0],x['made']['tf'],x['atCreate'] and x['atCreate']['tf'],x['last']) for x in r))
