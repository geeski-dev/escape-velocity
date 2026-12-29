import json,sys,glob,collections
r=[json.loads(l) for a in sys.argv[1:] for f in glob.glob(a) for l in open(f) if l.strip()]
c=collections.defaultdict(list)
for x in r:
  t=[e['heard'] for e in x['seen']]
  slow=sum(1 for a,b in zip(t,t[1:]) if b-a>800)
  lateR=bool(x['made'] and any(z['t']>x['made']['t'] for z in x['resizes']))
  c[(x['NAME'],tuple(x['size']))].append((slow>=2,x['last']=='stopped',lateR,x['failed'],x['end']-x['t0']))
for k,v in sorted(c.items()):
  d=sorted(q[4] for q in v)
  print(k,'n',len(v),'SLOW',sum(q[0] for q in v),'(%.1f%%)'%(100*sum(q[0] for q in v)/len(v)),'cut off',sum(q[1] for q in v),'failed asserts in',sum(1 for q in v if q[3]),'| resize after sandbox made',sum(q[2] for q in v),'of which slow',sum(1 for q in v if q[2] and q[0]),'| median ms %.0f'%d[len(d)//2])
