import json,sys,glob,collections
def med(v): v=sorted(v); return v[len(v)//2] if v else None
r=[json.loads(l) for a in sys.argv[1:] for f in glob.glob(a) for l in open(f) if l.strip()]
by=collections.defaultdict(list)
for x in r: by[tuple(x['size'])].append(x)
for k,v in sorted(by.items(),reverse=True):
  stop=[x for x in v if x['last']=='stopped']; bad=[x for x in v if x['failed']]
  late=sum(1 for x in v if x['made'] and any(z['t']>x['made']['t'] for z in x['resizes']))
  noscale=sum(1 for x in v if x['atCreate'] and x['atCreate']['tf']!=('none' if 0 else {1280:'matrix(1, 0, 0, 1, 0, 0)',1182:'matrix(0.923438, 0, 0, 0.923438, 0, 0)',900:'matrix(0.703125, 0, 0, 0.703125, 0, 0)'}.get(k[0])))
  mism=sum(1 for x in v if x['atCreate'] and x['atCreate']['top']!=list(k))
  gap=[];g2=[]
  for x in v:
    s=[e for e in x['seen'] if e.get('rootless')]
    c=[e for e in s if e['kind']=='create']; e=[q for q in s if q['kind']=='entry']; sc=[q for q in x['seen'] if q['kind']=='scrolled']
    if c and e: gap.append(e[0]['t']-c[0]['t'])
    if len(e)>1 and sc: g2.append(e[1]['t']-sc[-1]['t'])
  end=[x['end']-x['t0'] for x in v]
  f=lambda a:'%.0f/%.0f'%(med(a),max(a)) if a else '-'
  print(k,'n',len(v),'STOPPED',len(stop),'failed',len(bad),'| resize event after sandbox made',late,'| wrong scale at create',noscale,'| top size wrong at create',mism,'| ms med/max: 1st entry',f(gap),'2nd',f(g2),'run',f(end))
