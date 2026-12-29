import json,sys
def show(x):
  t=x['answered'];R=lambda v:round(v-t,1)
  print('==',x['NAME'],x['i'],x['size'],x['last'],'passed',x['passed'],'failed',x['failed'],'asked',R(x['asked']),'end',R(x['end']))
  print('  atAnswer',x['atAnswer']); m=x['made']; print('  made',R(m['t']),{k:v for k,v in m.items() if k!='t'})
  a=x['atCreate']; print('  atCreate',a and (R(a['heard']),{k:v for k,v in a.items() if k!='heard'}))
  for z in x['resizes']: print('  resize',z['who'],R(z['t']),z['win'],z['top'],z['outer'])
  for s in x['seen']: print('  ',{k:(R(v) if k in('t','heard','et') else v) for k,v in s.items() if v is not None})
if __name__=='__main__':
  r=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]
  n=[int(a) for a in sys.argv[2:]]
  for i in n: show(r[i])
