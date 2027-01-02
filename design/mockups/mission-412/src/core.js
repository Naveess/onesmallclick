// Shared by all five: whole art pixels (two screen pixels each), a 16-bit style dithered painter, and the tap rules.
const LV=[[3,'Streak'],[10,'Boost'],[25,'Overdrive'],[50,'Max Q']],Rn=Math.random,TAU=Math.PI*2;
const B8=(()=>{const b=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];return Float32Array.from(b,v=>(v+.5)/64)})();
const rgb=h=>{const n=parseInt(h.slice(1),16);return(255<<24|(n&255)<<16|(n>>8&255)<<8|n>>16)>>>0};
const ramp=s=>Uint32Array.from(s.trim().split(/\s+/).map(c=>rgb('#'+c)));
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
function hash(x,y,z=0){let h=x*374761393+y*668265263+z*1274126177|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function noise(x,y,wrap=0,s=0){const i=Math.floor(x),j=Math.floor(y),f=ease(x-i),g=ease(y-j),w=k=>wrap?((k%wrap)+wrap)%wrap:k;return mix(mix(hash(w(i),j,s),hash(w(i+1),j,s),f),mix(hash(w(i),j+1,s),hash(w(i+1),j+1,s),f),g)}
function fbm(x,y,o=5,wrap=0,s=0){let v=0,a=.5,n=0;for(let i=0;i<o;i++){v+=a*noise(x,y,wrap,s+i);n+=a;a*=.5;x*=2;y*=2;wrap*=2}return v/n}
function disc(x,cx,cy,r,c){x.fillStyle=c;for(let y=-Math.ceil(r);y<=r;y++){const h=Math.sqrt(r*r-y*y);if(h>0)x.fillRect(Math.round(cx-h),Math.round(cy+y),Math.max(1,Math.round(h*2)),1)}}
function line(x,x0,y0,x1,y1,c,dash=0,w=1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);x.fillStyle=c;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);if(n>3000)return;for(let i=0;i<=n;i++)if(!dash||i%(dash*2)<dash)x.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),w,w)}
function plume(x,px,py,len,w,cols){cols.forEach(([c,k])=>{x.fillStyle=c;const L=len*(.5+k*.5);for(let i=0;i<L;i++){const t=i/L,h=w*k*(t<.16?.75+t*1.6:1-Math.pow((t-.16)/.84,1.3))+((i>>2)%2?Rn()*1.1:0);if(h>.4)x.fillRect(Math.round(px-h),Math.round(py+i),Math.max(1,Math.round(h*2)),1)}})}
const BLUE=[['#25599f',1],['#4a8fe0',.72],['#8ccfff',.46],['#eef3ff',.22]],HOT=[['#25599f',1],['#e8894a',.74],['#ffb37a',.5],['#eef3ff',.26]];
const NAMES=['Bold Comet','Brave Orbit','Quiet Nova','Swift Moon','Lucky Star','Tiny Rocket','Calm Nebula','Happy Dust','Keen Meteor'];
class Scene{
 constructor(k,wide){Object.assign(this,{k,wide,W:wide?720:195,H:wide?450:422,t:0,streak:0,run:0,last:0,heat:0,kick:0,hit:0,bits:[],dist:257937270,rings:[]});
  const r=this.root=document.createElement('div');r.className=`sc s-${k} ${wide?'is-wide':'is-phone'}`;r.style.cssText=`width:${this.W*2}px;height:${this.H*2}px`;this.c=cv(this.W,this.H);this.c.className='cv';r.append(this.c);this.x=this.c.getContext('2d');this.x.imageSmoothingEnabled=false;this.img=this.x.createImageData(this.W,this.H);this.px=new Uint32Array(this.img.data.buffer);this['build_'+k]();this.ui()}
 h(s,p=this.root){const t=document.createElement('template');t.innerHTML=s.trim();const e=t.content.firstElementChild;p.append(e);return e}
 button(x,y,w,h,html,cls=''){const b=this.btn=this.h(`<button type="button" class="tb ${cls}" aria-label="Thrust" style="left:${x*2}px;top:${y*2}px;width:${w*2}px;height:${h*2}px">${html}</button>`),ev=e=>{e.preventDefault();this.tap()};b.addEventListener('pointerdown',ev);b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)ev(e)});return b}
 get level(){let l=0;LV.forEach(([n],i)=>{if(this.streak>=n)l=i+1});return l}
 get prog(){const l=this.level;if(l>=4)return 1;const a=l?LV[l-1][0]:0;return(this.streak-a)/(LV[l][0]-a)}
 get hot(){return this.level>=3}
 tap(now=performance.now()){const was=this.level;this.streak=now-this.last<800?this.streak+1:1;if(this.streak===1)this.run=0;this.last=now;this.run+=4;this.dist-=4;this.heat=Math.min(1,this.heat+.12);this.kick=5;this.hit++;this.rings.push({r:0,big:this.level>was});if(this.rings.length>6)this.rings.shift();this.onTap&&this.onTap(this.level>was);this.ui()}
 ui(){const l=this.level,$=(s,f)=>this.root.querySelectorAll(s).forEach(f);$('[data-dist]',e=>e.textContent=Math.round(this.dist).toLocaleString('en-GB'));$('[data-hint]',e=>e.textContent=l?`${LV[l-1][1]} ×${this.streak}`:this.wide?'click, or press space':'tap to push');$('[data-run]',e=>{e.style.visibility=this.streak>2?'visible':'hidden';e.textContent=`+${this.run.toLocaleString('en-GB')} km`});this.root.classList.toggle('hot',this.hot)}
 tick(now=performance.now()){this.t++;if(this.streak&&now-this.last>800){this.streak=0;this.ui()}this.heat=Math.max(0,this.heat-.018);if(this.kick)this.kick--;this.glow=(this.glow||0)+(this.heat-(this.glow||0))*.14;if(this.t%9===0){this.dist-=7+Rn()*5|0;this.ui()}this['draw_'+this.k]();this.btn.classList.toggle('down',this.kick>2)}
 flush(){this.x.putImageData(this.img,0,0)}
}
