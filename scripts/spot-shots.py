#!/usr/bin/env python3
"""Contact sheets for the Spotlight engine. Needs `npm run dev` and Playwright.

  python3 scripts/spot-shots.py 52 --view phone --seats 4 --at 1,2.5,3.6 --out /tmp/52.png
  --plan '[{"at":1,"v":[1,0]},{"at":2,"v":[1,0],"skill":true}]'   scripted seat 0
  --seq 3.4:3.9:6      six frames between two times (check an impact)
Prints scores, camera state, draw calls and any page error.
"""
import argparse,io,json,math
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
SIZES={'phone':(390,844),'small':(320,568),'land':(844,390),'tv':(1280,720)}
a=argparse.ArgumentParser();a.add_argument('game',type=int)
for k,d in dict(view='phone',seats='4',at='',seq='',out='/tmp/spot.png',plan='',seed='7',port='5173',me='0',extra='',eval='').items():a.add_argument('--'+k,default=d)
a.add_argument('--still',action='store_true');a=a.parse_args()
times=[float(x) for x in a.at.split(',') if x]
if a.seq:
    b,e,n=a.seq.split(':');n=int(n);times+=[float(b)+(float(e)-float(b))*i/max(1,n-1) for i in range(n)]
times=sorted(times or [1,4,8,14]);W,H=SIZES[a.view];shots=[]
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=br.new_page(viewport=dict(width=W,height=H),reduced_motion='reduce' if a.still else 'no-preference')
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and errs.append(m.text[:300]))
    pg.goto(f'http://localhost:{a.port}/qa-spot?game={a.game}&seats={a.seats}&view={"tv" if a.view=="tv" else "phone"}&seed={a.seed}&me={a.me}{a.extra}')
    try: pg.wait_for_function('document.title==="ready"',timeout=60000)
    except Exception: print('NOT READY',errs);raise SystemExit(1)
    if a.plan: pg.evaluate('l=>lab.plan(l)',json.loads(a.plan))
    for t in times:
        r=pg.evaluate('t=>{const r=lab.to(t);const i=lab.scene.spot?.ctx&&lab.scene.renderInfo;return r}',t)
        shots.append((t,Image.open(io.BytesIO(pg.screenshot(type='jpeg',quality=88)))));print(json.dumps(r))
    if a.eval: print('eval:',json.dumps(pg.evaluate(a.eval)))
    print('info:',json.dumps(pg.evaluate('lab.scene.info?.()')));print('errors:',errs[:8]);br.close()
cols=min(len(shots),2 if W>700 else 5);rows=math.ceil(len(shots)/cols);k=min(1,1900/(cols*W));w,h=int(W*k),int(H*k)
sheet=Image.new('RGB',(cols*w,rows*h))
for i,(t,im) in enumerate(shots):
    im=im.convert('RGB').resize((w,h));ImageDraw.Draw(im).text((6,h-16),f't={t:.2f}',fill='white');sheet.paste(im,(i%cols*w,i//cols*h))
sheet.save(a.out);print('saved',a.out,sheet.size)
