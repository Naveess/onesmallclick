// The second five: M night train, N one beam, O campfire, P the giant, Q the doll's house.
Object.assign(NAME,{m:'train',n:'beam',o:'camp',p:'giant',q:'house'});
Object.assign(Scene.prototype,{
 foot(crew,x=24){if(this.wide){this.stat(x,350,`<b>9</b><span>${crew}</span>`,'plain');this.stat(x,388,'<b>24 May</b><span>Arriving at Mars</span>','plain')}},
 // ---------- M: the night train. THRUST is the great driving wheel; every upgrade is a coach.
 build_m(){const q=this.q,w=this.wide;this.sx=q.c[0];this.sy=q.c[1];this.r=q.px*.68|0;this.button(this.sx,this.sy,this.r,this.r,w?32:25);this.hero();this.foot('riding with you');
  w?this.combo(this.sx+58,this.sy+96):this.combo(6,82);if(!w)this.stat(6,320,'<b>9</b><span>riding along</span>');this.roll=0;this.puffs=[];this.hills=Array.from({length:9},(_,i)=>({x:i*this.W/4,k:.5+Rn(),r:14+Rn()*26|0}));
  // the line to Mars: under the wheels, then away up into the sky
  const y=q.rail+2;this.ry=y;const a=[q.front[0]-8,y],b=w?[this.W*.93,y+6]:[this.W*1.35,y+4],c=w?[this.W*1.02,y-120]:[this.W*1.25,y-120],d=w?[536,124]:[150,112];this.line=Array.from({length:90},(_,i)=>{const t=i/89,u=1-t;return[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1],t]})},
 draw_m(){const x=this.x,q=this.q,w=this.wide,h=this.heat,v=.5+h*6.5;this.sky();this.twinkle();this.roll+=v;w?this.mars(540,108):this.mars(146,116);
  // the line ahead
  const L=this.line,hw=t=>(w?7:5)*(1-t)*(1-t)+.8;for(let i=0;i<L.length;i++){const[a,b,t]=L[i];if((i*3+this.roll*.45*(1-t*.6)|0)%9<3){x.fillStyle=t<.5?'#8a4620':P.o1;const z=hw(t);x.fillRect(Math.round(a-1),Math.round(b-z),Math.max(1,3*(1-t))|0||1,Math.round(z*2))}}
  for(const s of[-1,1])for(let i=1;i<L.length;i++){const[a,b,t]=L[i],[c,d]=L[i-1],z=hw(t)*s*.7;x.fillStyle=this.kick&&Math.abs(i-(5-this.kick)*18)<9?P.w:t<.15?P.b4:P.b3;const n=Math.max(Math.abs(a-c),Math.abs(b-d))|0;for(let j=0;j<=n;j++)x.fillRect(Math.round(c+(a-c)*j/(n||1)),Math.round(d+(b-d)*j/(n||1)+z),1,t<.3?2:1)}
  // the line under the wheels
  const y=this.ry;for(let i=-20;i<this.W+20;i+=18){const X=i-this.roll%18;if(X<q.front[0]){x.fillStyle='#5a2c12';x.fillRect(Math.round(X),y+2,10,5);x.fillStyle=P.o1;x.fillRect(Math.round(X),y+2,10,2)}}
  x.fillStyle=P.b2;x.fillRect(0,y-1,q.front[0]-4,3);x.fillStyle=P.b4;x.fillRect(0,y-1,q.front[0]-4,1);
  // star smoke
  const st=q.stack;if(this.kick===5||this.t%(h>.3?4:14)===0)this.puffs.push({x:st[0]+(Rn()-.5)*6,y:st[1],r:2,g:.16+h*.3,u:-v*.35-Rn()*.4,v:-1-h*1.7-Rn()*.5,l:0,c:this.hot});this.puffs=this.puffs.filter(p=>p.l<46);for(const p of this.puffs){p.l++;if(!w&&p.y<84)p.l=99;p.x+=p.u;p.y+=p.v;p.v*=.965;p.r+=p.g*(1-p.l/46);const k=p.l/46;x.globalAlpha=k>.7?.35:.85;disc(x,p.x,p.y,p.r|0,k<.16?P.w:k<.36?(p.c?P.o4:P.b4):k<.6?(p.c?P.o3:P.b3):P.line);x.globalAlpha=1}
  const j=this.t%(h>.3?3:9)===0?-1:0;x.save();x.translate(0,j);x.drawImage(this.i('body'),0,0);
  // the lamp's beam
  const[lx,ly]=q.lamp;x.globalAlpha=.16+h*.16;x.fillStyle=P.o4;for(let i=0;i<(w?120:30);i++)if(i%2||h>.5)x.fillRect(lx+6+i|0,ly-3-i*.16|0,1,6+i*.34|0);x.globalAlpha=1;
  const f=(this.roll*.16|0)%4,W1=this.i('wheel'+f),H=this.i('hub'+(this.kick>2?1:'')),o=W1.width/2;this.waves(this.sx,this.sy,q.px*1.34,1,w?1.1:.6);x.drawImage(W1,Math.round(this.sx-o),Math.round(this.sy-o));
  // the rod
  const a=this.roll*.16*.157,rx=this.sx+Math.cos(a)*q.px*.98,ry=this.sy+Math.sin(a)*q.px*.98;x.fillStyle=P.o3;
  corona(x,this.sx,this.sy,q.px*.72,h*(w?20:15),this.t);x.drawImage(H,Math.round(this.sx-o),Math.round(this.sy-o));disc(x,rx,ry,w?5:4,'#9aa8c6');disc(x,rx,ry,w?2:1,P.w);
  this.lamps(Array.from({length:12},(_,i)=>{const b=(i*30-90)/57.3;return[this.sx+Math.cos(b)*q.px*.8,this.sy+Math.sin(b)*q.px*.8]}),w?3:2);x.restore();
  if(this.kick>3)for(let i=0;i<5;i++)this.bits.push({x:this.sx+(Rn()-.3)*20,y:y-2,u:-1-Rn()*4,v:-Rn()*2.2,l:8+Rn()*8|0,c:this.hot?P.o3:P.b4});this.sparks(.15);if(!w)this.shade(84,1)},
 // ---------- N: one beam. The whole night side of Earth lights OSC-1's sail.
 build_n(){const q=this.q,w=this.wide;this.sx=q.c[0];this.sy=q.c[1];this.r=q.r[0]-q.c[0];this.button(this.sx,this.sy,this.r,this.r,w?44:30);this.hero();this.foot('beams from Earth');w?this.combo(this.sx+118,this.sy-54):this.combo(6,216);if(!w)this.stat(140,222,'<b>9</b><span>beams</span>');this.px=w?400:92;this.py=w?108:132},
 draw_n(){const x=this.x,q=this.q,w=this.wide,h=this.heat;this.sky();this.twinkle();w?this.mars(536,100):this.mars(150,112);const lift=Math.round(h*(w?10:7)),bob=Math.round(Math.sin(this.t/24)*2),px=this.px,py=this.py-lift+bob,S=this.i('sail'),n=S.width/2,hitY=py+(w?6:4);
  // everyone's beams
  q.tw.forEach(([a,b],i)=>{const on=(i*37+(this.t/50|0)*13)%10<7||h>.4;if(!on)return;const X=px+(i%5-2)*(w?12:8),n2=Math.hypot(X-a,hitY-b),d=(this.t*3+i*17)%18;x.globalAlpha=.3+h*.45;for(let r=0;r<n2;r+=1){const t=r/n2;x.fillStyle=((r-d)%18+18)%18<5?P.b4:i%3===2&&this.hot?P.o3:P.b2;x.fillRect(Math.round(a+(X-a)*t),Math.round(b+(hitY-b)*t),1,1)}x.globalAlpha=1});
  // ours
  const[tx,ty]=q.top,k=this.kick,W0=1+h*(w?13:8)+(k>2?4:0),L=ty-hitY;for(const[c,m,al]of[[P.b1,1.7,.5],[this.hot?P.o2:P.b2,1.1,.75],[this.hot?P.o3:P.b3,.7,.9],[P.w,.34,1]]){x.globalAlpha=al*(.35+h*.65+(k?.2:0))>1?1:al*(.35+h*.65+(k?.2:0));x.fillStyle=c;for(let i=0;i<L;i++){const t=i/L,X=tx+(px-tx)*t,z=Math.max(.5,W0*m*(.55+t*.9)+(((i+this.t*6)>>3)%3===0?1:0));x.fillRect(Math.round(X-z),ty-i|0,Math.max(1,Math.round(z*2)),1)}}x.globalAlpha=1;
  glow(x,px,py-(w?16:10),w?44:28,w?104:66,this.hot?P.o3:P.b3);if(h>.3)glow(x,px,py-(w?16:10),w?30:20,w?80:50,P.b4);
  x.drawImage(S,Math.round(px-n),Math.round(py-n*.86));if(k===5)this.spark(px,hitY,w?16:10,w?2.6:1.8);
  for(let i=0;i<(h*10|0);i++){x.fillStyle=Rn()<.5?P.w:this.col;const s=Rn()*6.28,r=Rn()*(w?60:38);x.fillRect(Math.round(px+Math.cos(s)*r),Math.round(py-14+Math.sin(s)*r),1,2)}
  x.drawImage(this.i(k>2?'press':'up'),0,0);glow(x,tx,ty,2,(w?30:20)+h*12|0,P.b4);this.waves(this.sx,this.sy,this.r+12,1,w?1.3:.7);corona(x,this.sx,this.sy,this.r-1-(k>2?3:0),h*(w?22:14),this.t);this.lamps(q.lamps,w?4:3);this.sparks(.04);if(!w)this.shade(80,.8)},
 // ---------- O: the campfire. Sit down, feed the fire, and its sparks carry OSC-1 up.
 build_o(){const q=this.q,w=this.wide;this.sx=q.c[0];this.sy=(q.ty[1]+q.by[1])/2;this.rx=q.rx[0]-q.c[0];this.ry=(q.by[1]-q.ty[1])/2;this.button(this.sx,this.sy,this.rx,this.ry,w?40:26);this.hero();this.foot('round the fire');w?this.combo(this.sx+132,this.sy+44):this.combo(6,308);if(!w)this.stat(120,312,'<b>9</b><span>round the fire</span>');this.emb=[];this.up=0},
 draw_o(){const x=this.x,q=this.q,w=this.wide,h=this.heat,l=this.level,k=this.kick;this.sky();this.twinkle();w?this.mars(566,96):this.mars(150,104);
  const L=l>=3?3:l>=2?2:l>=1||h>.25?1:0,im=this.i(k>2&&L===1?'1press':L);x.drawImage(im,0,0);if(L<3&&(this.t>>2)%3===0&&h>.1){x.globalAlpha=.25;x.drawImage(this.i(L+1),0,0);x.globalAlpha=1}
  // flames stand up from the rim, back row first
  // one sheet of fire along the back rim: each column has its own height, whole tongues at a time
  const fl=()=>{const M=Math.ceil(this.rx*.96),top=(w?8:6)+h*(w?62:42)+(k>2?8:0),n=w?11:8;for(let c=-M;c<=M;c++){const u=(c+M)/(2*M)*n,i=u|0,f=u-i,pk=i=>(.5+.5*Math.sin(i*2.4+this.t*.21))*.5+(.5+.5*Math.sin(i*5.1-this.t*.34))*.35+.15,A=Math.pow(1-Math.abs(f*2-1),.8),env=Math.sqrt(1-(c/M)**2)*.75+.25,len=top*env*(.28+.72*A*pk(i+(Math.sin(this.t*.11+i)>.2?1:0)))*(.9+Rn()*.14),Y=this.sy-Math.sqrt(Math.max(0,1-(c/this.rx)**2))*this.ry*.96;for(let j=0;j<len;j++){const t=j/len,e=t+(1-A)*.35;x.fillStyle=e<.2?P.w:e<.4?P.b4:e<.62?(this.hot&&i%3===1?P.o4:P.b3):e<.86?(this.hot&&i%3===1?P.o3:P.b2):P.b1;x.fillRect(Math.round(this.sx+c+Math.sin(j*.16-this.t*.4+i)*t*2),Math.round(Y-j),1,1)}}};
  fl();
  x.save();x.beginPath();x.ellipse(this.sx,this.sy,this.rx,this.ry,0,0,7);x.clip();x.drawImage(im,0,0);x.globalAlpha=.55;x.fillStyle=P.b1;x.fillRect(0,0,this.W,this.H);x.restore();
  this.waves(this.sx,this.sy,this.rx*1.45,this.ry/this.rx,w?1.2:.7);
  // OSC-1 floats on the sparks
  const px=w?360:78,hi=w?78:112;this.up+=(h-this.up)*.06;const py=hi+Math.round(Math.sin(this.t/20)*3-this.up*(w?14:12));
  const n=(k===5?w?16:10:0)+(Rn()<.25+h?1+h*3|0:0);for(let i=0;i<n;i++)this.emb.push({x:this.sx+(Rn()-.5)*this.rx*1.3,y:this.sy-6-Rn()*10,l:0,s:.6+Rn()*.8,p:Rn()*6});this.emb=this.emb.filter(e=>e.y>py+(w?22:16)&&e.l<220);for(const e of this.emb){e.l++;e.y-=e.s*(1+h*1.6);const t=Math.max(0,Math.min(1,(this.sy-e.y)/(this.sy-py)));e.x+=(px-e.x)*.012*(1+t*2)+Math.sin(e.l*.12+e.p)*.55;x.fillStyle=e.l<14?P.w:e.p<2?P.b3:e.p<4.4?P.o3:P.o4;x.fillRect(Math.round(e.x),Math.round(e.y),e.p>4.8?2:1,e.p>4.8?2:1)}
  glow(x,px,py+(w?24:16),w?14:9,(w?44:28)+h*14|0,P.o3);x.drawImage(A.up,0,0,80,64,px-40,py-32,80,64);
  // cheers: little notes over their heads
  q.heads.forEach(([a,b],i)=>{if((k&&(i+this.hit)%3===0)||h>.7&&((this.t>>3)+i)%4===0){x.fillStyle=i%2?P.o4:P.b4;const Y=Math.round(b-(w?20:13)-(5-k));x.fillRect(a+4|0,Y-5,1,6);x.fillRect(a+4|0,Y-5,3,1);x.fillRect((a|0)+2,Y,3,2)}});
  this.lamps(q.lamps,w?3:2);if(!w)this.shade(88,.8)},
 // ---------- P: the giant. OSC-1 rides in its hand, and THRUST is its heart.
 build_p(){const q=this.q,w=this.wide;this.sx=q.c[0];this.sy=q.c[1];this.r=q.r[0]-q.c[0];this.oy=0;this.button(this.sx,this.sy,this.r,this.r,w?34:24);this.hero();this.foot('riding on its shoulders');w?this.combo(this.sx+112,this.sy+40):this.combo(6,316);if(!w)this.stat(134,320,'<b>9</b><span>on board</span>');this.jump=[0,0,0];this.blink=90},
 draw_p(){const x=this.x,q=this.q,w=this.wide,h=this.heat,k=this.kick,l=this.level;this.sky();this.rush();w?this.mars(560,92):this.mars(40,122);
  const oy=Math.round(Math.sin(this.t/22)*3)-(k>2?4:k?2:0);if(q.ft[0][1]<this.H)q.ft.forEach(([a,b])=>{const Y=Math.min(b,w?this.H-30:this.H);plume(x,a,Math.round(b+oy),22+h*(w?90:70),w?17:12)});
  // light from its heart spills past it
  if(h>.15){glow(x,this.sx,this.sy+oy,w?70:50,(w?120:84)+h*20|0,this.hot?P.o3:P.b3)}
  q.crew.forEach((_,i)=>{if(k===5&&Rn()<.8||Rn()<.003+h*.03)this.jump[i]=this.jump[i]||10;if(this.jump[i])this.jump[i]--});
  x.drawImage(this.i(k>2?'press':'up'),0,oy);const z=w?30:21;q.crew.forEach(([a,b],i)=>{const X=Math.round(a-z),Y=Math.round(b-z);x.drawImage(this.i(this.jump[i]>2?'crew1':'crew0'),X,Y,z*2,z*2,X,Y+oy,z*2,z*2)});
  // its face, drawn pixel by pixel
  const[fx,fy]=q.face,u=w?3:2,c=this.hot?P.o3:P.b3,Y=fy+oy;if(--this.blink<-4)this.blink=70+Rn()*120|0;const px=(a,b,W,H,C=c)=>{x.fillStyle=C;x.fillRect(Math.round(fx+a*u),Math.round(Y+b*u),W*u,H*u)};
  for(const s of[-1,1]){const e=s*4-1.5-(s>0?0:0);if(this.blink<0&&!h)px(e,0,3,1);else if(l>=3||k>2&&l>=1){px(e,-2,1,1);px(e-1+0,-1,1,1);px(e+1,-3,1,1);px(e+2,-2,1,1);px(e+3,-1,1,1)}else{px(e,-3,3,1);px(e-1,-2,5,3);px(e,1,3,1);px(e,-2,1,1,P.w)}}
  if(l>=4){px(-3,3,6,1);px(-3,4,6,2);px(-2,6,4,1);px(-1,5,2,1,P.o2)}else if(l>=1||k){px(-4,3,1,1);px(3,3,1,1);px(-3,4,6,1)}else px(-2,4,4,1);
  // the antenna pulses
  if(k||l>=2)glow(x,q.ant[0],q.ant[1]+oy,2,(w?16:11)+k,P.o3);
  this.waves(this.sx,this.sy+oy,this.r+9,1,w?1.3:.8);corona(x,this.sx,this.sy+oy,this.r-1-(k>2?2:0),h*(w?17:12),this.t);this.lamps(q.lamps.map(([a,b])=>[a,b+oy]),2);if(!w)this.shade(78,.8)},
 // ---------- Q: the doll's house. The ship cut open: rooms full of crew, THRUST in the boiler room.
 build_q(){const q=this.q,w=this.wide;this.sx=q.c[0];this.sy=q.c[1];this.r=q.r[0]-q.c[0];this.button(this.sx,this.sy,this.r,this.r,w?34:27);this.hero();if(!w)this.root.querySelector('.sub').innerHTML='<b>21.00 km/s</b> crew speed';this.foot('at home on board');w?this.combo(this.sx+168,this.sy-30):this.combo(4,284,'sm');if(w){const N=['Jets workshop','Galley','Ion tanks','Garden','Bunks','Star room'];q.rooms.slice(0,6).forEach(([a,b],i)=>{});this.stat(530,226,'<b>6</b><span>rooms built</span>','plain')}this.jump=q.crew.map(()=>0)},
 draw_q(){const x=this.x,q=this.q,w=this.wide,h=this.heat,k=this.kick;this.sky();this.rush();w?this.mars(545,112):this.mars(36,98);
  const oy=Math.round(Math.sin(this.t/26)*2)-(k>2?2:0);q.nz.forEach(([a,b])=>plume(x,a,Math.round(b+oy),16+h*(w?70:50),w?15:13));
  x.drawImage(this.i(k>2?'press':'up'),0,oy);
  // lamps in the rooms warm up with the streak, one room at a time
  const on=Math.min(q.rooms.length,this.level*2+(this.streak?1:0));q.rooms.forEach(([a,b],i)=>{const r=q.rooms.length-1-i;if(r>=on)return;x.globalCompositeOperation='overlay';x.globalAlpha=.42+(this.t>>2)%2*.05;x.fillStyle=this.hot?P.o3:P.o4;const W=i>=q.rooms.length-(w?3:2)?q.cw:q.cw;x.fillRect(Math.round(a)+3,Math.round(b)+oy+3,Math.round(W)-5,Math.round(q.ch)-5);x.globalAlpha=1;x.globalCompositeOperation='source-over'});
  const z=w?27:25,zy=w?27:24;q.crew.forEach(([a,b],i)=>{if(k===5&&Rn()<.7||Rn()<.003+h*.03)this.jump[i]=this.jump[i]||10;if(this.jump[i])this.jump[i]--;const X=Math.round(a-z/1.35),Y=Math.round(b-zy);x.drawImage(this.i(this.jump[i]>2?'crew1':'crew0'),X,Y,z*1.5|0,zy*2,X,Y+oy,z*1.5|0,zy*2)});
  // steam in the boiler room
  if(k===5)for(const s of[-1,1])for(let i=0;i<4;i++)this.bits.push({x:this.sx+s*this.r*1.25,y:this.sy-this.r*.6+oy,u:s*(.2+Rn()),v:-.5-Rn(),l:10+Rn()*9|0,c:P.b4});
  this.waves(this.sx,this.sy+oy,this.r+8,1,w?1.1:.5);corona(x,this.sx,this.sy+oy,this.r-1-(k>2?2:0),h*(w?17:11),this.t);this.lamps(q.lamps.map(([a,b])=>[a,b+oy]),2);this.sparks(0);if(!w)this.shade(72,.8)}
});
