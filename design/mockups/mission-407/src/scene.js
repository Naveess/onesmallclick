// Five ideas for the Mission page. Every frame is drawn in whole art pixels, two screen pixels each, 30 stepped frames a second.
const P={bg:'#05091a',d1:'#081128',line:'#3c5a8e',b1:'#25599f',b2:'#4a8fe0',b3:'#8ccfff',b4:'#b9e2ff',w:'#eef3ff',o1:'#8a4620',o2:'#c8743e',o3:'#ffb37a',o4:'#ffd9a8'};
const LV=[[3,'Streak'],[10,'Boost'],[25,'Overdrive'],[50,'Max Q']],BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let UNIT='km';const U=n=>(UNIT==='mi'?Math.round(n*.621371):n).toLocaleString('en-GB')+' '+UNIT,Rn=Math.random;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function disc(x,cx,cy,r,c){x.fillStyle=c;for(let y=-r;y<=r;y++){const h=Math.floor(Math.sqrt((r+.45)*(r+.45)-y*y-.3));if(h>=0)x.fillRect(Math.round(cx-h),Math.round(cy+y),h*2+1,1)}}
function ring(x,cx,cy,r,c,s=1,gap=2,sq=1){x.fillStyle=c;const n=Math.max(8,Math.round(6.283*r/(s+gap)));for(let i=0;i<n;i++){const a=i/n*6.283;x.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r*sq),s,s)}}
function ray(x,cx,cy,a,r0,r1,c,s=1){x.fillStyle=c;const ca=Math.cos(a),sa=Math.sin(a);for(let r=r0;r<r1;r+=s)x.fillRect(Math.round(cx+ca*r),Math.round(cy+sa*r),s,s)}
function plume(x,px,py,len,w,a=0){for(const[c,k]of[[P.b1,1],[P.b2,.72],[P.b3,.46],[P.w,.22]]){x.fillStyle=c;const L=len*(.55+k*.45);for(let i=0;i<L;i++){const t=i/L;let h=Math.round(w*k*(t<.18?.8+t*1.1:1-(t-.18)*.95)+(((i>>2)%2)&&t>.25?Rn():0));if(h>0)x.fillRect(Math.round(px-h+Math.sin(a)*-i),Math.round(py+i*Math.cos(a)),h*2,1)}}}
const GL={};function glow(x,cx,cy,r0,r1,c){const k=r0+'|'+r1+c;let g=GL[k];if(!g){g=GL[k]=cv(r1*2,r1*2);const q=g.getContext('2d');q.fillStyle=c;for(let j=0;j<r1*2;j++)for(let i=0;i<r1*2;i++){const d=Math.hypot(i-r1,j-r1),t=(1-(d-r0)/(r1-r0))*.5;if(d<r1&&t>(BY[(j%4)*4+i%4]+.5)/16)q.fillRect(i,j,1,1)}}x.globalAlpha=.5;x.drawImage(g,Math.round(cx-r1),Math.round(cy-r1));x.globalAlpha=1}
// flames all round a rim, squashed by sq when the rim is seen at an angle
function corona(x,cx,cy,r,len,t,sq=1){const n=72,R=[];for(let i=0;i<n;i++)R.push(len*(.32+.3*Math.sin(i*1.31+t*.9)*Math.sin(i*.47-t*.6)+.5*Rn()*Math.abs(Math.sin(i*.785+t*.35))));const m=Math.ceil(r+len),mj=Math.ceil(m*sq);for(let j=-mj;j<=mj;j++)for(let i=-m;i<=m;i++){const J=j/sq,d=Math.hypot(i,J);if(d<r-2||d>m)continue;const a=((Math.atan2(J,i)/6.2832+1)%1)*n,f=a|0,w=a-f,L=Math.max(2,R[f]*(1-w)+R[(f+1)%n]*w),q=(d-r)/L;if(q>1)continue;x.fillStyle=q<.22?P.w:q<.42?P.b4:q<.64?P.b3:q<.84?P.b2:P.b1;x.fillRect(Math.round(cx+i),Math.round(cy+j),1,1)}}
function bolt(x,x0,y0,x1,y1,c,j=7){const n=Math.max(3,Math.hypot(x1-x0,y1-y0)/7|0);let a=x0,b=y0;for(let i=1;i<=n;i++){const t=i/n,k=i===n?0:j,u=x0+(x1-x0)*t+(Rn()-.5)*k*2,v=y0+(y1-y0)*t+(Rn()-.5)*k*2,s=Math.max(Math.abs(u-a),Math.abs(v-b))|0;x.fillStyle=c;for(let q=0;q<=s;q++)x.fillRect(Math.round(a+(u-a)*q/(s||1)),Math.round(b+(v-b)*q/(s||1)),1,1);a=u;b=v}}

class Scene{
 constructor(kind,wide){Object.assign(this,{kind,wide,W:wide?720:195,H:wide?450:422});this.streak=this.run=this.heat=this.kick=this.t=this.last=this.fr=0;this.dist=257937270;this.rings=[];this.bits=[];
  const r=this.root=document.createElement('div');r.className=`sc sc--${kind} ${wide?'is-wide':'is-phone'}`;r.style.cssText=`width:${this.W*2}px;height:${this.H*2}px`;
  this.c=cv(this.W,this.H);this.c.className='cv';r.append(this.c);this.x=this.c.getContext('2d');this.x.imageSmoothingEnabled=false;this.q=POS[NAME[kind]+(wide?'-d':'-p')];this.w=wide?'-d-':'-p-';
  this.stars=Array.from({length:wide?230:95},()=>({a:Rn()*6.283,r:8+Rn()*Rn()*this.W,x:Rn()*this.W|0,y:Rn()*this.H,s:Rn()}));
  this['build_'+kind]();this.ui()}
 i(n){return A[NAME[this.kind]+this.w+n]}
 h(s,p=this.root){const t=document.createElement('template');t.innerHTML=s.trim();const e=t.content.firstElementChild;p.append(e);return e}
 hero(cls=''){this.h(`<div class="hero ${cls}"><p class="lab">Distance to Mars</p><p class="num" data-dist></p><p class="sub"><b>21.00 km/s</b> crew speed <span>· Arrive <b class="w">24 May</b></span></p></div>`)}
 // the real button: round, over the drawn one
 button(cx,cy,rx,ry,fs){const b=this.btn=this.h(`<button type="button" class="tb" aria-label="Thrust" style="left:${(cx-rx)*2}px;top:${(cy-ry)*2}px;width:${rx*4}px;height:${ry*4}px;--fs:${fs}px"><span class="wd"><b>THRUST</b><i data-hint></i></span></button>`);const ev=e=>{e.preventDefault();this.tap()};b.addEventListener('pointerdown',ev);b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)ev(e)})}
 combo(x,y,cls=''){this.co=this.h(`<div class="combo ${cls}" style="left:${x*2}px;top:${y*2}px"><b></b><span></span></div>`)}
 stat(x,y,html,cls=''){return this.h(`<div class="stat ${cls}" style="left:${x*2}px;top:${y*2}px">${html}</div>`)}
 get level(){let l=0;LV.forEach(([n],i)=>{if(this.streak>=n)l=i+1});return l}
 get lit(){const l=this.level;if(l>=4)return 12;const a=l?LV[l-1][0]:0;return Math.min(12,Math.ceil((this.streak-a)/(LV[l][0]-a)*12))}
 get hot(){return this.level>=3} get col(){return this.hot?P.o3:P.b3}
 tap(now=performance.now()){const was=this.level;this.streak=now-this.last<800?this.streak+1:1;if(this.streak===1)this.run=0;this.last=now;this.run+=4;this.dist-=4;this.heat=Math.min(1,this.heat+.13);this.kick=5;this.rings.push({r:0,big:this.level>was});if(this.rings.length>5)this.rings.shift();this.hit=(this.hit||0)+1;this.ui()}
 ui(){const l=this.level;this.root.querySelectorAll('[data-dist]').forEach(e=>e.textContent=U(this.dist));this.root.querySelectorAll('[data-hint]').forEach(e=>e.textContent=l?`${LV[l-1][1]} ×${this.streak}`:this.wide?'click to push':'tap to push');if(this.co){this.co.style.visibility=this.streak>2?'visible':'hidden';this.co.children[0].textContent='+'+U(this.run);this.co.children[1].textContent=`${this.streak} in a row`}}
 tick(now=performance.now()){this.t++;if(this.streak&&now-this.last>800){this.streak=0;this.ui()}this.heat=Math.max(0,this.heat-.02);if(this.kick)this.kick--;if(this.t%9===0){this.dist-=7+Rn()*5|0;this.ui()}this.x.globalAlpha=1;this['draw_'+this.kind]()}
 sky(){if(!this.bg){this.bg=cv(this.W,this.H);const g=this.bg.getContext('2d');g.fillStyle=P.bg;g.fillRect(0,0,this.W,this.H);g.globalAlpha=.85;g.fillStyle=g.createPattern(A.nebula,'repeat');g.fillRect(0,0,this.W,this.H)}this.x.drawImage(this.bg,0,0)}
 shade(h,a=.9){const k='sh'+h;if(!this[k]){const c=this[k]=cv(this.W,h),g=c.getContext('2d');g.fillStyle=P.bg;for(let y=0;y<h;y++)for(let i=0;i<this.W;i++)if(Math.min(1,(1-y/h)*1.7)*a>(BY[(y%4)*4+i%4]+.5)/16)g.fillRect(i,y,1,1)}this.x.globalAlpha=.8;this.x.drawImage(this[k],0,0);this.x.globalAlpha=1}
 warp(vx,vy,R=this.W*1.05,clip){const x=this.x;if(clip){x.save();x.beginPath();x.arc(...clip,0,7);x.clip()}for(const s of this.stars){s.r*=1.012+s.s*.012+this.heat*.055;if(s.r>R){s.r=6+Rn()*22;s.a=Rn()*6.283}const L=1+s.r*(.03+this.heat*.34);x.globalAlpha=s.r<40?.7:1;ray(x,vx,vy,s.a,s.r,s.r+L,s.r<40?P.line:s.s<.55?P.b2:s.s<.85?P.b3:P.w,s.r>150&&s.s>.7?2:1)}x.globalAlpha=1;if(clip)x.restore()}
 rush(){const x=this.x;for(const s of this.stars){s.y+=(.3+s.s*2)*(1+this.heat*5);if(s.y>this.H+40){s.y=-40;s.x=Rn()*this.W|0}x.fillStyle=s.s<.5?P.line:s.s<.85?P.b3:P.w;x.globalAlpha=.8;x.fillRect(s.x,Math.round(s.y),1,Math.max(1,Math.round(s.s*(3+this.heat*36))))}x.globalAlpha=1}
 twinkle(){const x=this.x;this.stars.forEach((s,i)=>{if((this.t+i*7>>3)%6){x.fillStyle=s.s<.6?P.line:P.w;x.fillRect(s.x,s.y|0,1,1)}})}
 mars(mx,my,big){const x=this.x;if(big){glow(x,mx,my,90,150,P.o3);x.drawImage(A['mars-big'],mx-128|0,my-128|0)}else{glow(x,mx,my,44,76,P.o3);x.drawImage(A.mars,(this.t>>4)%5*128,0,128,128,mx-63|0,my-62|0,128,128)}}
 lamps(pts,r){const x=this.x,n=this.lit;pts.forEach(([a,b],i)=>{const on=i<n;if(on){x.globalAlpha=.35;disc(x,a,b,r+2,this.col);x.globalAlpha=1}disc(x,a,b,r,on?this.col:'#0c2448');if(on){x.fillStyle=P.w;x.fillRect(Math.round(a)-1,Math.round(b)-1,r>2?2:1,1)}})}
 waves(cx,cy,r0,sq=1,sp=1){const x=this.x;this.rings=this.rings.filter(q=>q.r<16);for(const q of this.rings){q.r++;const R=r0+q.r*q.r*(q.big?1.3:.75)*sp;x.globalAlpha=(1-q.r/17)*.75;ring(x,cx,cy,R,this.col,q.big?3:2,2,sq);if(q.big)ring(x,cx,cy,R-8,P.w,1,3,sq)}x.globalAlpha=1}
 spark(x0,y0,n,sp){for(let i=0;i<n;i++){const a=Rn()*6.283,v=(.5+Rn())*sp;this.bits.push({x:x0,y:y0,u:Math.cos(a)*v,v:Math.sin(a)*v,l:10+Rn()*10|0,c:[P.w,P.b3,P.o3,P.b4][Rn()*4|0]})}}
 sparks(g=.08){const x=this.x;this.bits=this.bits.filter(b=>b.l-->0);for(const b of this.bits){b.x+=b.u;b.y+=b.v;b.v+=g;x.fillStyle=b.c;x.fillRect(Math.round(b.x),Math.round(b.y),b.l>7?2:1,b.l>7?2:1)}}

 // ---------- H: the orrery. A clockwork solar system; the Sun is THRUST.
 build_h(){const q=this.q,w=this.wide,d=q.dome;this.cx=(w?-38:0)+0;this.ox=w?-62:0;this.oy=w?12:14;const X=this.sx=q.dome[1][0]+this.ox,T=d[2][1],B=d[1][1];this.sy=(T+B)/2+this.oy;this.rx=d[0][0]-d[1][0]+2;this.ry=(B-T)/2;this.button(this.sx,this.sy,this.rx,this.ry,w?44:27);this.hero();
  w?this.combo(q.probe[0]+this.ox+46,q.probe[1]+this.oy-20):this.combo(7,86);
  const k=w?[q.earth[0]+this.ox-44,q.earth[1]+this.oy-10]:0;this.stat(w?24:8,w?388:0,w?'<b>24 May</b><span>Arriving at Mars</span>':'','plain');this.stat(w?24:118,w?350:336,`<b>9</b><span>crew winding${w?' the clock':''}</span>`,w?'plain':'')}
 draw_h(){const x=this.x,q=this.q,w=this.wide,ox=this.ox,oy=this.oy;this.sky();this.twinkle();
  this.fr+=.1+this.heat*.9;  x.drawImage(this.i((this.fr|0)%6),ox,oy);
  // the waves run out over the table, and a pulse runs along the route to the probe
  x.save();x.beginPath();x.rect(0,w?70:118,this.W,this.H);x.clip();this.waves(this.sx,this.sy+6,this.rx+6,this.ry/this.rx,w?1.3:.8);x.restore();
  const k=q.k;if(this.kick===4)this.pulse=0;if(this.pulse<k){this.pulse+=3;for(let i=0;i<4;i++){const p=q.path[Math.max(0,Math.min(k,(this.pulse|0)-i))];x.fillStyle=i?P.b4:P.w;const s=i?2:4;x.fillRect(p[0]+ox-s/2|0,p[1]+oy-s/2|0,s,s)}if(this.pulse>=k)this.spark(q.probe[0]+ox,q.probe[1]+oy,w?14:9,w?2.2:1.5)}
  corona(x,this.sx,this.sy+(w?6:5),this.rx*1.24,2+this.heat*(w?46:26),this.t,this.ry/this.rx);{const Z=this.rx*1.25|0,z=Z*this.ry/this.rx|0;x.save();x.beginPath();x.ellipse(this.sx,this.sy+(w?5:4),Z,z+1,0,0,7);x.clip();x.drawImage(this.i((this.fr|0)%6),ox,oy);x.restore()}
  const sx=q.dome[1][0]-this.rx-2|0,sy=q.dome[2][1]-4|0,sw=this.rx*2+4|0,sh=this.ry*2+9|0;x.save();x.beginPath();x.ellipse(this.sx,this.sy+1,this.rx+1,this.ry+2,0,0,7);x.clip();x.drawImage(this.i(this.kick>2?'press':'0'),sx,sy,sw,sh,sx+ox,sy+oy,sw,sh);if(this.kick>2){x.globalAlpha=.14;x.fillStyle=P.b3;x.fillRect(sx+ox,sy+oy,sw,sh);x.globalAlpha=1}x.restore();
  this.lamps(q.lamps.map(([a,b])=>[a+ox,b+oy]),w?3:2);this.sparks();if(!w)this.shade(96)}

 // ---------- I: the engine room. THRUST is the star in the reactor, and it lights the whole ship.
 build_i(){const q=this.q,w=this.wide,ox=this.ox=0;if(w)q.gal=[[206,297],[244,297],[478,297],[516,297]];this.sx=q.star[0]+ox;this.sy=q.star[1];this.r=q.sr[0]-q.star[0];this.wx=q.win[0]+ox;this.wy=q.win[1];this.wr=q.winr[0]-q.win[0];this.button(this.sx,this.sy,this.r,this.r,w?44:27);this.hero();
  w?this.combo(this.sx+this.r+52,this.sy-30):this.combo(6,262);if(w)this.stat(24,388,'<b>24 May</b><span>Arriving at Mars</span>','plain');this.stat(w?24:146,w?350:266,'<b>9</b><span>on shift</span>',w?'plain':'')}
 draw_i(){const x=this.x,q=this.q,w=this.wide,ox=this.ox,l=[0,1,2,3,3][this.level],h=this.heat;this.sky();this.warp(this.wx,this.wy,this.wr*1.5,[this.wx,this.wy,this.wr+6]);this.mars(this.wx+(w?8:6),this.wy+(w?-4:-6));
  const sh=this.kick>3&&this.hot?1:0,im=this.i(l);x.drawImage(im,ox,sh);
  // the crew at the window: they throw their arms up when you push
  const C=A[w?'crew-l-0':'crew-s-0'],D=A[w?'crew-l-1':'crew-s-1'],cw=C.width/5,ch=C.height;q.gal.forEach(([a,b],i)=>{if(!w&&(i===3))return;const up=(this.kick>1&&(i+this.hit)%3<2)||h>.75&&(this.t>>2)+i&1;x.drawImage(up?D:C,i%5*cw,0,cw,ch,Math.round(a+ox-cw/2),Math.round(b-ch+(w?4:3)),cw,ch)});
  if(w)q.crew.forEach(([a,b],i)=>{if(i%4===3||i%4===1)return;const up=this.kick>1&&(i+this.hit)%2;x.drawImage(up?D:C,(i+2)%5*cw,0,cw,ch,Math.round(a+ox-cw/2),Math.round(b-ch+6),cw,ch)});
  // the reactor in front of them again
  const R=q.rim[0]-q.star[0]+(w?16:11);x.save();x.beginPath();x.arc(this.sx,this.sy,R,0,7);x.clip();x.drawImage(im,ox,0);x.restore();
  this.waves(this.sx,this.sy,this.r+4,1,w?1.3:.7);
  // the star: bands that swirl, arcs to the ring
  const r=this.r-(this.kick>2?2:0),t=this.t;x.save();x.beginPath();x.arc(this.sx,this.sy,r,0,7);x.clip();for(let i=0;i<(w?34:20);i++){const y=-r+i*(r*2/(w?34:20)),a=Math.sin(i*.7+t*.08*(1+h*2)),b=Math.cos(i*1.3-t*.05);if(a*b<.12)continue;const L=Math.sqrt(Math.max(0,r*r-y*y)),X=a*L*.8;x.fillStyle=a*b>.6?P.b4:a*b>.35?P.b3:P.b2;x.globalAlpha=.25+h*.45;x.fillRect(Math.round(this.sx+X-L*.3),Math.round(this.sy+y),Math.round(L*.6*b*b+2),2)}x.globalAlpha=1;x.restore();
  corona(x,this.sx,this.sy,r,1.5+h*(w?16:11),t);
  const nb=this.kick?2+this.level:Rn()<.08?1:0;for(let i=0;i<nb;i++){const a=q.lamps[Rn()*12|0];const th=Math.atan2(a[1]-this.sy,a[0]+ox-this.sx)+(Rn()-.5)*1.2;bolt(x,this.sx+Math.cos(th)*r*.72,this.sy+Math.sin(th)*r*.72,a[0]+ox,a[1],i%2?P.w:this.col,w?7:4)}
  if(this.kick&&this.level>1){const a=Rn()*6.283;bolt(x,this.sx,this.sy-r,this.wx+Math.cos(a)*this.wr,this.wy+Math.sin(a)*this.wr,this.hot?P.o4:P.b4,w?10:7)}
  this.lamps(q.lamps.map(([a,b])=>[a+ox,b]),w?4:3);if(!w)this.shade(104,1);else this.shade(70,.6)}

 // ---------- J: the tiny world. The crew lives on it, upgrades are its buildings, THRUST is its heart.
 build_j(){const q=this.q,w=this.wide,ox=this.ox=w?134:0,oy=this.oy=w?10:78;this.sx=q.c[0]+ox;this.sy=q.c[1]+oy;this.r=q.r[0]-q.c[0];this.button(this.sx,this.sy,this.r,this.r,w?44:26);this.hero();
  w?this.combo(this.sx+150,this.sy+96):this.combo(6,332);if(w)this.stat(24,388,'<b>24 May</b><span>Arriving at Mars</span>','plain');this.stat(w?24:140,w?350:336,'<b>9</b><span>living here</span>',w?'plain':'');this.jump=q.crew.map(()=>0)}
 draw_j(){const x=this.x,q=this.q,w=this.wide,h=this.heat;this.sky();this.rush();w?this.mars(545,112,1):this.mars(152,104);
  const bob=Math.round(Math.sin(this.t/22)*(w?3:2)),ox=this.ox,oy=this.oy+bob-(this.kick>2?3:this.kick?1:0);
  [[0,0],[1,-.6],[2,.6]].forEach(([n,a])=>{const[px,py]=q.nz[n];plume(x,px+ox,py+oy-2,(n?10:16)+h*(n?34:70)*(w?1.4:1),(n?5:10)*(w?1.5:1),a)});
  x.drawImage(this.i(this.kick>2?'press':'up'),ox,oy);
  const C0=this.i('crew0'),C1=this.i('crew1'),z=w?24:16;q.crew.forEach(([a,b],i)=>{if(this.kick===5&&Rn()<.75||Rn()<.004+h*.03)this.jump[i]=this.jump[i]||10;if(this.jump[i])this.jump[i]--;const j=this.jump[i],X=Math.round(a-z),Y=Math.round(b-z);x.drawImage(j>2?C1:C0,X,Y,z*2,z*2,X+ox,Y+oy,z*2,z*2)});
  this.waves(this.sx,this.sy+bob,this.r+10,1,w?1.2:.7);corona(x,this.sx,this.sy+oy-this.oy,this.r-1-(this.kick>2?3:0),h*(w?15:9),this.t);
  this.lamps(q.lamps.map(([a,b])=>[a+ox,b+oy]),w?3:2);if(!w)this.shade(78,.7)}

 // ---------- K: the pinball table. Earth at the flippers, Mars at the top, and the probe is the ball.
 build_k(){const q=this.q,w=this.wide,ox=this.ox=w?-38:0;this.sx=q.c[0]+ox;this.oy=w?0:-9;this.sy=q.c[1]+this.oy;this.r=q.r[0]-q.c[0];this.button(this.sx,this.sy,this.r,this.r*(w?.93:1),w?40:22);
  if(w){this.h(`<div class="glass" style="left:${this.sx*2}px;top:${44*2}px"><p>Distance to Mars</p><b data-dist></b></div>`);this.combo(this.sx+186,232);this.stat(24,60,'<b>21.00 km/s</b><span>Crew speed</span>','plain');this.stat(24,388,'<b>24 May</b><span>Arriving at Mars</span>','plain');this.stat(24,350,'<b>9</b><span>crew playing</span>','plain')}else{this.hero();this.combo(6,246,'sm')}
  for(const[k,n]of[['ping','Ping'],['vote','Vote']])this.h(`<span class="pin-l" style="left:${(q[k][0]+ox)*2}px;top:${(q[k][1]+this.oy+(w?23:17))*2}px">${n}</span>`);this.at=18;this.bf=[0,0,0]}
 draw_k(){const x=this.x,q=this.q,w=this.wide,ox=this.ox,off=this.i('off'),lit=this.i('lit'),fl=this.i('flip');this.sky();w?this.rush():this.twinkle();const Sy=this.sy-this.oy;x.save();x.translate(0,this.oy);x.drawImage(off,ox,0);
  const L=(a,b,r)=>{a=Math.round(a-r);b=Math.round(b-r);x.drawImage(lit,a,b,r*2,r*2,a+ox,b,r*2,r*2)},rt=q.rt,rr=w?4:3;
  // the route so far stays lit; a light runs up it on every push
  if(this.kick===5){this.pulse=0;const b=this.hit%3;this.bf[b]=8;this.spark(q.bump[b][0]+ox,q.bump[b][1],w?10:6,w?2.4:1.6)}
  for(let i=0;i<=40;i++){const s=q.st.includes(i);if(i<=18||s&&i===20&&(this.t>>3)%2||this.level>1&&(i-this.t/2|0)%6===0)L(rt[i][0],rt[i][1],s?rr+4:rr)}
  if(this.pulse<20){this.pulse+=1.6;const p=rt[Math.min(18,this.pulse|0)];disc(x,p[0]+ox,p[1],w?5:3,P.w);x.globalAlpha=.4;disc(x,p[0]+ox,p[1],w?9:6,this.col);x.globalAlpha=1}
  q.bump.forEach(([a,b],i)=>{if(this.bf[i]){this.bf[i]--;L(a,b+(w?4:3),w?26:17)}});
  const mr=q.marsr[0]-q.mars[0];if(this.hot||this.level>1&&(this.t>>2)%2){const a=q.mars[0]-mr*1.7|0,b=q.mars[1]-mr*1.5|0,z=mr*3.4|0;x.drawImage(lit,a,b,z,mr*3|0,a+ox,b,z,mr*3|0)}
  // flippers and THRUST go together
  const fy=Sy-this.r*(w?1.45:1.6)|0,fx=this.sx-ox-this.r*1.9|0,fw=this.r*3.8|0;if(this.kick>1)x.drawImage(fl,fx,fy,fw,this.r*2.8|0,fx+ox,fy,fw,this.r*2.8|0);
  corona(x,this.sx,Sy+1,this.r*1.2,this.heat*(w?30:17),this.t,w?.95:1);if(this.heat>.05){x.save();x.beginPath();x.ellipse(this.sx,Sy+1,this.r*1.2,this.r*(w?1.14:1.2),0,0,7);x.clip();x.drawImage(this.kick>1?fl:off,ox,0);x.restore()}
  // the ball: a little gold OSC-1, buzzing on its spot
  const p=rt[18],j=this.kick?Math.round((Rn()-.5)*3):0,bx=Math.round(p[0]+ox)+j,by=Math.round(p[1]-(w?9:6))+(this.kick>2?-3:0);x.globalAlpha=.5;disc(x,bx,by+(w?11:7),w?8:5,'#05081a');x.globalAlpha=1;x.drawImage(A.up,0,0,80,64,bx-40,by-(w?34:34),80,64);
  this.waves(this.sx,Sy,this.r+6,w?.9:1,w?1:.5);this.lamps(q.lamps.map(([a,b])=>[a+ox,b]),w?3:2);this.sparks();x.restore();if(!w)this.shade(70,.8)}

 // ---------- L: the spacewalk. You're in the suit, with your hands on the probe.
 build_l(){const q=this.q,w=this.wide,ox=this.ox=0;this.sx=q.c[0];this.sy=q.c[1];this.r=q.r[0]-q.c[0];this.button(this.sx,this.sy,this.r,this.r,w?44:26);this.hero('hud');
  w?this.combo(584,312):this.combo(64,328);if(!w)this.root.querySelector('.sub').innerHTML='<b>9</b> pushing with you · Arrive <b class="w">24 May</b>';if(w)this.stat(62,330,'<b>9</b><span>pushing with you</span>','hud');if(w)this.stat(62,368,'<b>24 May</b><span>Arriving at Mars</span>','hud')}
 draw_l(){const x=this.x,q=this.q,w=this.wide,h=this.heat,mx=w?470:128,my=w?98:104;this.sky();this.warp(mx,my);this.mars(mx,my,w);if(!w)this.shade(92,1);
  const D=A[w?'crew-l-1':'crew-s-1'],cw=D.width/5,ch=D.height,sh=-(this.kick>2?2:this.kick?1:0);
  // crewmates on the far side of the hull
  (w?[[212,150],[168,196],[508,150],[552,196]]:[[24,112],[172,114]]).forEach(([a,b],i)=>{const y=b+Math.round(Math.sin(this.t/17+i*2)*1.5)+sh;plume(x,a-5,y+ch*.62,8+h*26,3);plume(x,a+5,y+ch*.62,8+h*26,3);x.drawImage(D,i%5*cw,0,cw,ch,Math.round(a-cw/2),y-4,cw,ch)});
  const pr=this.kick>2;x.drawImage(this.i(pr?'hull2':'hull'),0,sh);
  this.waves(this.sx,this.sy,this.r+12,1,w?1.3:.7);corona(x,this.sx,this.sy+sh,this.r-1-(pr?3:0),1+h*(w?22:14),this.t);this.lamps(q.lamps.map(([a,b])=>[a,b+sh]),w?4:3);
  x.drawImage(this.i('hands'+(this.kick>3?2:this.kick>1?1:0)),0,Math.round(Math.sin(this.t/20)*1));
  // stars and flame light on the glass
  x.globalAlpha=.09+h*.05;x.fillStyle=P.b4;for(let i=0;i<(w?80:52);i++){const k=w?[30+i*.8,262-i*2]:[14+i*.5,150-i*1.6];x.fillRect(k[0]|0,k[1]|0,w?12:5,2);x.fillRect((k[0]|0)+(w?18:8),k[1]|0,w?4:2,2)}x.globalAlpha=1;
  x.drawImage(this.i('visor'),0,0);}
}
const NAME={h:'orrery',i:'core',j:'world',k:'pin',l:'walk'};
