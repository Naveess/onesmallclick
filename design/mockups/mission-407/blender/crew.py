# the crew from behind, standing and cheering, at two sizes
from lib import *
for nm,W,H,o in (('s',150,40,2.55),('l',228,58,2.55)):
    for up in (0,1):
        clear_mats(); reset(W,H,64,'#3c5a8e',.6); px=2.55/H
        for i,t in enumerate(('#e8894a','#3474c4','#3d9a4a','#d99a1c','#c58bd0')):
            astro(loc=((i-2)*W/5*px,0,-1.15+(.12 if up else 0)),rot=(0,0,R(180+(i%3-1)*14)),arms=(165,160) if up else (22,26) if i%2 else (30,70),trim=t,visor=True)
        sun((50,0,-30),2.6,'#fff2e0'); area((0,3,3),(0,0,0),120,2,'#8ccfff'); area((0,-5,0),(0,0,0),160,3,'#c9d4ee'); cam((0,-12,.6),(0,0,0),ortho=2.55); shot(f'crew-{nm}-{up}')
