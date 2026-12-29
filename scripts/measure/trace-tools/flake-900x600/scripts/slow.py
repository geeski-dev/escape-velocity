import json,sys,glob,collections
r=[json.loads(l) for a in sys.argv[1:] for f in glob.glob(a) for l in open(f) if l.strip()]
c=collections.defaultdict(collections.Counter); post=collections.defaultdict(list)
for x in r:
  s=[e for e in x['seen']]; k=(x['NAME'],x['size'][0])
  t=[e['heard'] for e in s]
  slow=sum(1 for a,b in zip(t,t[1:]) if b-a>800)
  c[k][(x['last'],'slow waits %d'%slow)]+=1
  raf=next((b['heard']-a['heard'] for a,b in zip(s,s[1:]) if b.get('name')=='animation frames fire'),None)
  e=[q for q in s if q['kind']=='entry' and q['rootless']]
  if len(e)>1 and slow>3: post[k].append(x['end']-x['t0'])
for k in sorted(c): print(k,sum(c[k].values()),dict(sorted(c[k].items())), 'slow Runs that finished took ms',[round(v) for v in sorted(post[k])][:40])
