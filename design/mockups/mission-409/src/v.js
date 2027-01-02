// V · Ridgelines. Everyone's pushes, drawn as a mountain range of light that rolls away towards Mars.
Scene.prototype.build_v=function(){const w=this.wide;this.N=w?34:30;this.cols=(this.W>>1)+1;this.hz=w?200:192;this.bt=w?366:320;this.rows=[];this.sp=[];this.ph=0;this.n=0;for(let i=0;i<this.N+2;i++)this.rows.unshift(this.newRow());
 this.stars=Array.from({length:w?170:70},()=>[Rn()*this.W|0,Rn()*this.hz|0,Rn()]);
 this.h(`<div class="v-hero"><p>Distance to Mars</p><p class="num"><span data-dist></span></p><p class="sub">km · <b>9</b> pushing now</p></div>`);
 this.pv=w?[266,368,172,76]:[36,300,123,68];const[a,b,c,d]=this.pv;this.button(a,b,c,d,`<span class="lbl">THRUST</span><i data-hint></i>`,'v-b');this.h(`<em class="v-run" data-run></em>`)};
Scene.prototype.spike=function(s=1,x=.5+(Rn()-.5)*.26,who=0){if(this.sp.length<14)this.sp.push({x,a:s*(.75+Rn()*.4),l:who?4:3,w:who?.018:.026,who})};
Scene.prototype.newRow=function(){const n=this.cols,r=new Float32Array(n),t=this.n=(this.n||0)+1,mx=this.wide?.489:.5;let me=0;for(const q of this.sp||[])q.who||(me=1);for(let i=0;i<n;i++){const u=i/n,e=Math.exp(-Math.pow((u-mx)/(this.wide?.19:.24),2)),e2=Math.exp(-Math.pow((u-mx)/.5,2));let v=Math.pow(noise(u*(this.wide?34:15),t*.33,0,2),2.2)*e*.62+Math.pow(noise(u*(this.wide?90:38)+7,t*.5,0,3),2)*e*.22+noise(u*60,t,0,4)*.035*e2;for(const q of this.sp||[]){const d=(u-q.x-(mx-.5))/q.w;if(Math.abs(d)<4)v+=Math.exp(-d*d)*q.a*(q.who?.55:1)*(.7+.3*noise(u*120,t))}r[i]=v/(1+v*.55)}if(this.sp)this.sp=this.sp.filter(q=>--q.l>0);r.me=me;r.hot=this.hot;return r};
Scene.prototype.draw_v=function(){const{W,H,px,x,hz,bt,N}=this,w=this.wide,h=this.glow,mx=w?352:97;this.ph+=.12+h*.24;if(Rn()<.018)this.spike(.9,.28+Rn()*.44,1);while(this.ph>=1){this.ph-=1;this.rows.unshift(this.newRow());this.rows.length=N+2}
 // sky: dark, with a warm dawn behind the ridges
 const S=ramp2(this.hot),nl=S.length-1;for(let y=0,k=0;y<H;y++)for(let a=0;a<W;a++,k++){if(y>hz+4){px[k]=0xff0b0402;continue}const d=Math.hypot((a-mx)*(w?.5:.72),y-hz),q=clamp(Math.exp(-d/(w?62:50))*(.55+h*.5)+Math.exp(-(hz-y)/(w?26:22))*.16*Math.exp(-Math.abs(a-mx)/(w?230:110))+.02);px[k]=S[q*nl+B8[(y&7)*8+(a&7)]|0]||S[nl]}this.flush();
 for(const[a,b,s]of this.stars)if(((this.t>>3)+a)%11){x.fillStyle=s>.7?'#eef3ff':'#3c5a8e';x.fillRect(a,b,1,1)}
 // Mars coming up behind them
 const M=A.mars,mr=64;if(!this.mm){const c=cv(128,128);c.getContext('2d').drawImage(M,0,0,128,128,0,0,128,128);this.mm=c}x.drawImage(this.mm,mx-64,hz-(w?108:96)-(h*5|0));
 // the lines, back to front, each hiding what's behind it
 const am=w?104:78;for(let i=N;i>=0;i--){const p=clamp(1-(i+this.ph)/N),r=this.rows[i];if(!r)continue;const e=Math.pow(p,1.55),y=hz+(bt-hz)*e,sc=(.28+.72*e),fade=i===0?this.ph:1,A0=am*sc*(.5+h*.72)*fade,zo=.62+.38*e,ho=r.hot,c=p>.72?(ho?'#e8894a':'#8ccfff'):p>.45?(ho?'#a8582a':'#5aa4e0'):p>.2?(ho?'#8a4620':'#2b5a8f'):'#1c3a6e';
  let py=null;for(let a=0;a<W;a++){const u=(a-mx)/zo+mx,g=u/2,j=g|0;let v=j>=0&&j<r.length-1?r[j]+(r[j+1]-r[j])*(g-j):0;const Y=Math.round(y-v*A0);x.fillStyle=e>.35?'#05091a':'#04060f';x.fillRect(a,Y+1,1,Math.max(1,bt-Y+2));x.fillStyle=v>.42?(ho?'#ffd9a8':'#eef3ff'):c;if(py===null||Math.abs(Y-py)<2)x.fillRect(a,Y,1,1);else x.fillRect(a,Math.min(Y,py),1,Math.abs(Y-py)+1);py=Y}}
 const g2=x.createLinearGradient(0,0,0,0);x.fillStyle='#04060f';x.fillRect(0,bt+2,W,H);
 // OSC-1, riding above the peaks
 const ox=mx,oy=(w?116:146)-h*(w?12:8)+Math.sin(this.t/25)*2;plume(x,ox,oy+20,(w?14:12)+h*(w?50:30),5,this.hot?HOT:BLUE);x.drawImage(A.up,ox-40|0,oy-34|0);
 // the drum pad
 const[a,b,c,d]=this.pv,dn=this.kick>2?3:0,bx=(i,o,col)=>{x.fillStyle=col;x.fillRect(a+i+2,b+i+o,c-2*i-4,d-5-2*i);x.fillRect(a+i,b+i+2+o,c-2*i,d-9-2*i)};line(x,0,bt+2,W,bt+2,this.hot?'#ffb37a':'#8ccfff');bx(0,5,'#02040b');bx(0,4,'#0c2448');bx(0,dn,'#04060f');bx(1,dn,this.hot?'#ffb37a':'#b9e2ff');bx(3,dn,'#04060f');bx(4,dn,'#1a427c');
 for(let y=6;y<d-11;y++)for(let i=6;i<c-6;i++){const X=a+i,Y=b+y+dn,q=clamp(1-Math.hypot((i-c/2)/(c*.56),(y-d*.3)/(d*.8)))*3.2+(this.kick>2?.9:0)+B8[(Y&7)*8+(X&7)]*.9-.2|0;if(q>0){x.fillStyle=['#1a427c','#25599f','#3474c4','#4a8fe0'][Math.min(3,q)];x.fillRect(X,Y,1,1)}}
 // the streak fills the pad's own edge, all the way round
 const pr=this.level>=4?1:this.streak?this.prog:0,P=2*(c+d-5),L=pr*P;x.fillStyle=this.hot?'#ffffff':'#eef3ff';for(let i=0;i<L;i++){let q=(i+c/2)%P,X,Y;if(q<c){X=q;Y=1}else if(q<c+d-5){X=c-3;Y=q-c}else if(q<2*c+d-5){X=2*c+d-5-q;Y=d-8}else{X=1;Y=P-q}x.fillRect(a+clamp(X,1,c-3)|0,b+clamp(Y,1,d-8)+dn|0,2,2)}this.btn.style.setProperty('--d',dn*2+'px')};
const SK1=ramp('02040b 04060f 05091a 060d24 0c1232 181430 22132a 3a1e10 5a2c12 8a4620 a8582a e8894a'),SK2=ramp('02040b 04060f 05091a 0c1232 181430 2a1420 3a1e10 5a2c12 8a4620 e8894a ffb37a ffd9a8'),ramp2=h=>h?SK2:SK1;
