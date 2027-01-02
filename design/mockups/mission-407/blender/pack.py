import sys,re,json,ast; sys.path.insert(0,'py'); from quant import *
import os,glob
Q={}
for l in open('out/all.txt'):
    m=re.match(r'JOB (\w+)\.py (\w)(.*?) :: POS (.*)',l)
    if m: k=m[1]+'-'+m[2]; d=ast.literal_eval(m[4]); Q.setdefault(k,{}).update(d)
json.dump(Q,open('page/pos.json','w'),separators=(',',':'))
def one(f):
    n=os.path.basename(f)[:-4]; o=f'page/img/{n}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): return 0
    im=quant(Image.open(f),nogreen=n.startswith(('core','walk','mars','camp','house')))
    if n.startswith(('world','crew','walk-p-hands','walk-d-hands','giant','train','house-p-crew','house-d-crew')): im=outline(im)
    im.save(o,lossless=True,quality=90,method=5); return 1
if __name__=='__main__':
    from multiprocessing import Pool
    F=[f for f in sorted(glob.glob('out/*.png')) if re.match(r'(core-[pd]-\d|orrery-[pd]-(\d|press)|world-[pd]-(up|press|crew[01])|pin-[pd]-(off|lit|flip)|walk-[pd]-(hull2?|hands[012]|visor)|crew-[sl]-[01]|mars-big|train-[pd]-(body|wheel[0-3]|hub1?)|beam-[pd]-(up|press|sail)|camp-[pd]-([0-3]|1press)|giant-[pd]-(up|press|crew[01])|house-[pd]-(up|press|crew[01]))$',os.path.basename(f)[:-4])]
    with Pool(2) as p: k=sum(p.map(one,F,1))
    print(len(Q),'scenes',k,'redone of',len(F),sum(os.path.getsize(f) for f in glob.glob('page/img/*.webp'))//1024,'KB')
