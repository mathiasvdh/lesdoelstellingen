// ===========================================================================
// TEKENKIT LINOSNEDE
// Een portret ontstaat in drie stappen:
//   1. een hoofd in 3D (afstandsfunctie) met eigen maten per denker; het dient alleen om
//      licht, schaduw en verkorting te berekenen;
//   2. de lichtkaart wordt in drie vlakken gesneden (inkt, steunkleur, papier), met lange
//      gutssneden langs de schaduwgrens;
//   3. gelaat, haar, kleding en attribuut worden daaroverheen gesneden.
// Vaste afspraken voor de hele reeks: ooglijn op y=OOGLIJN, halve hoofdhoogte MAAT, licht van
// linksboven, contour alleen aan de schaduwkant, een oogmodel, een soort achtergrondsnede.
// Maten in het hoofd: 1 = half hoofd (kruin y=1, ooglijn y=0, kin y=-1), x naar beeldrechts, z naar de kijker.
//
//   1 gereedschap   2 hoofd   3 licht   4 snijden   5 gelaat   6 haar   7 stof en dingen   8 achtergrond
// ===========================================================================
export const INKT='#1e1a21',PAPIER='#f5ecd9',OOGLIJN=180,MAAT=113;
const abs=Math.abs,max=Math.max,min=Math.min,sqrt=Math.sqrt,PI=Math.PI,cos=Math.cos,sin=Math.sin,hypot=Math.hypot;
export const klem=(v,a,b)=>v<a?a:v>b?b:v;
export const mix=(a,b,t)=>a+(b-a)*t;
export const glad=(a,b,v)=>{const t=klem((v-a)/(b-a),0,1);return t*t*(3-2*t)};

// ---------------------------------------------------------------------------
// 1. GEREEDSCHAP: toeval, compacte paden, vlakken, linten, gutssneden
// ---------------------------------------------------------------------------
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let rnd=rng(1);
export const zaai=s=>{rnd=rng(s)};
export const tussen=(a,b)=>a+(b-a)*rnd();
// alle paden staan in vierde beeldpunten (gehele getallen), in een groep met scale(.25)
const FAC=4;
export class Pad{
 constructor(){this.s='';this.x=this.y=this.sx=this.sy=0;this.c=''}
 _(c,a){let s=c!==this.c?c:'';a.forEach((v,i)=>{const k=String(v);s+=(i===0&&c!==this.c)||v<0?k:' '+k});this.c=c;this.s+=s}
 r(v){return Math.round(v*FAC)}
 M(x,y){x=this.r(x);y=this.r(y);this._('m',[x-this.x,y-this.y]);this.c='l';this.x=this.sx=x;this.y=this.sy=y;return this}
 L(x,y){x=this.r(x);y=this.r(y);const a=x-this.x,b=y-this.y;if(!a&&!b)return this;if(!a)this._('v',[b]);else if(!b)this._('h',[a]);else this._('l',[a,b]);this.x=x;this.y=y;return this}
 Q(a,b,x,y){const X=this.x,Y=this.y;x=this.r(x);y=this.r(y);this._('q',[this.r(a)-X,this.r(b)-Y,x-X,y-Y]);this.x=x;this.y=y;return this}
 C(a,b,c,d,x,y){const X=this.x,Y=this.y;x=this.r(x);y=this.r(y);
  // bijna een parabool: het kortere kwadratische stuk volstaat
  if(hypot(x/FAC-3*c+3*a-X/FAC,y/FAC-3*d+3*b-Y/FAC)*.0481<.22){this.x=X;this.y=Y;return this.Q((3*(a+c)-X/FAC-x/FAC)/4,(3*(b+d)-Y/FAC-y/FAC)/4,x/FAC,y/FAC)}
  this._('c',[this.r(a)-X,this.r(b)-Y,this.r(c)-X,this.r(d)-Y,x-X,y-Y]);this.x=x;this.y=y;return this}
 Z(){this.s+='z';this.c='z';this.x=this.sx;this.y=this.sy;return this}
 toString(){return this.s}
}
export const V=(kleur,d,extra='')=>{const s=String(d);return s?`<path fill="${kleur}" ${extra}d="${s}"/>`:''};
export const blad=(steun,inhoud)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480"><path fill="${steun}" d="M0 0h400v480H0z"/><g fill="${INKT}" transform="scale(${1/FAC})">${inhoud.replaceAll(` fill="${INKT}"`,'').replaceAll('<path  ','<path ')}</g></svg>`;
export const cirkel=(kleur,cx,cy,r,w,streep='',extra='')=>`<circle cx="${Math.round(cx*FAC)}" cy="${Math.round(cy*FAC)}" r="${Math.round(r*FAC)}" fill="${w?'none':kleur}"${w?` stroke="${kleur}" stroke-width="${+(w*FAC).toFixed(1)}"`:''}${streep?` stroke-dasharray="${streep}"`:''}${extra}/>`;
export const teken=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s};
export const poly=(p,pad=new Pad())=>{p.forEach((a,i)=>i?pad.L(a[0],a[1]):pad.M(a[0],a[1]));pad.Z();return pad};
// gladde gesloten vorm door punten; derde waarde 1 = scherpe hoek
export function vlak(p,pad=new Pad(),k=.36){
 if(teken(p)>0)p=[...p].reverse(); // vaste draairichting: overlappingen worden nooit gaten
 const n=p.length,at=i=>p[(i+n)%n];
 const raak=i=>{const a=at(i-1),b=at(i+1),c=at(i);if(c[2]===1)return[0,0];const dx=b[0]-a[0],dy=b[1]-a[1],L=hypot(dx,dy)||1;return[dx/L,dy/L]};
 pad.M(p[0][0],p[0][1]);
 for(let i=0;i<n;i++){const a=at(i),b=at(i+1),t0=raak(i),t1=raak(i+1),L=hypot(b[0]-a[0],b[1]-a[1])*k;
  if(a[2]===1&&b[2]===1)pad.L(b[0],b[1]);else pad.C(a[0]+t0[0]*L,a[1]+t0[1]*L,b[0]-t1[0]*L,b[1]-t1[1]*L,b[0],b[1])}
 pad.Z();return pad}
// punten langs een gladde kromme (open of gesloten)
export function punten(p,stap=6,open=true,k=.36){
 const n=p.length,at=i=>p[(i+n)%n],uit=[];
 const raak=i=>{if(at(i)[2]===1)return[0,0];const a=open?p[max(0,i-1)]:at(i-1),b=open?p[min(n-1,i+1)]:at(i+1),dx=b[0]-a[0],dy=b[1]-a[1],L=hypot(dx,dy)||1;return[dx/L,dy/L]};
 for(let i=0;i<(open?n-1:n);i++){const a=at(i),b=at(i+1),t0=raak(i),t1=raak((i+1)%n),L=hypot(b[0]-a[0],b[1]-a[1]),m=max(1,Math.round(L/stap));
  const c=[a[0]+t0[0]*L*k,a[1]+t0[1]*L*k],d=[b[0]-t1[0]*L*k,b[1]-t1[1]*L*k];
  for(let j=0;j<m;j++){const t=j/m,u=1-t;uit.push([u*u*u*a[0]+3*u*u*t*c[0]+3*u*t*t*d[0]+t*t*t*b[0],u*u*u*a[1]+3*u*u*t*c[1]+3*u*t*t*d[1]+t*t*t*b[1],j===0&&a[2]===1?1:0])}}
 if(open)uit.push(at(n-1));return uit}
// zwierige rand: krommen door de middens van de zijden, scherpe hoeken blijven scherp
export function zwier(p,pad=new Pad(),hoek=.75){const n=p.length;if(n<4)return poly(p,pad);
 const scherp=p.map((b,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n];if(b[2]===1)return true;const d=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);return abs(Math.atan2(sin(d),cos(d)))>hoek});
 const md=(i)=>{const a=p[i],b=p[(i+1)%n];return[(a[0]+b[0])/2,(a[1]+b[1])/2]};const s=md(n-1);pad.M(s[0],s[1]);
 for(let i=0;i<n;i++){const m=md(i);if(scherp[i]){pad.L(p[i][0],p[i][1]);pad.L(m[0],m[1])}else pad.Q(p[i][0],p[i][1],m[0],m[1])}pad.Z();return pad}
// lint: lijn met wisselende dikte, p=[[x,y,dikte],...]
export function lint(p,pad=new Pad(),k=.34){
 const n=p.length,L=[],R=[];
 p.forEach((q,i)=>{const a=p[max(0,i-1)],b=p[min(n-1,i+1)];const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1,w=q[2]/2;L.push([q[0]+dy/l*w,q[1]-dx/l*w]);R.push([q[0]-dy/l*w,q[1]+dx/l*w])});
 const v=[...L,...R.reverse()];for(const i of[0,n-1,n,2*n-1])v[i][2]=1;return vlak(v,pad,k)}
// gutssnede langs een lijn [[x,y,breedte],...]: twee krommen, spits aan beide einden
export function guts(p,pad,{dik=1}={}){
 const n=p.length;if(n<3)return pad;const op=t=>{const u=t*(n-1),i=min(n-2,Math.floor(u)),f=u-i,a=p[i],b=p[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]};
 const P0=p[0],P3=p[n-1],A=op(1/3),B=op(2/3);
 const c1=[(-5*P0[0]+18*A[0]-9*B[0]+2*P3[0])/6,(-5*P0[1]+18*A[1]-9*B[1]+2*P3[1])/6],c2=[(2*P0[0]-9*A[0]+18*B[0]-5*P3[0])/6,(2*P0[1]-9*A[1]+18*B[1]-5*P3[1])/6];
 const nr=(ax,ay)=>{const l=hypot(ax,ay)||1;return[-ay/l,ax/l]};const n1=nr(B[0]-P0[0],B[1]-P0[1]),n2=nr(P3[0]-A[0],P3[1]-A[1]);
 const h1=A[2]*dik/2,h2=B[2]*dik/2,a=max(.2,3*h1-1.5*h2),b=max(.2,3*h2-1.5*h1);
 pad.M(P0[0],P0[1]).C(c1[0]+n1[0]*a,c1[1]+n1[1]*a,c2[0]+n2[0]*b,c2[1]+n2[1]*b,P3[0],P3[1]).C(c2[0]-n2[0]*b,c2[1]-n2[1]*b,c1[0]-n1[0]*a,c1[1]-n1[1]*a,P0[0],P0[1]).Z();return pad}
// losse snede tussen twee punten met buiging; dikst op plek 'top' (0..1)
export const snee=(pad,x0,y0,x1,y1,w,bocht=0,top=.5)=>{const mx=(x0+x1)/2-(y1-y0)*bocht,my=(y0+y1)/2+(x1-x0)*bocht;const q=t=>{const u=1-t;return[u*u*x0+2*u*t*mx+t*t*x1,u*u*y0+2*u*t*my+t*t*y1,w*(1+(t<.5?1:-1)*(.5-top)*1.2)]};return guts([q(0),q(.25),q(.5),q(.75),q(1)],pad)};
// plek op een gladde kromme door de gidspunten g, t van 0 tot 1
export const opKromme=(g,t)=>{const n=g.length-1,u=klem(t,0,1)*n,i=min(n-1,Math.floor(u)),f=u-i,a=g[i],b=g[i+1],c=g[max(0,i-1)],d=g[min(n,i+2)];const h=q=>.5*(2*a[q]+(b[q]-c[q])*f+(2*c[q]-5*a[q]+4*b[q]-d[q])*f*f+(3*a[q]-c[q]-3*b[q]+d[q])*f*f*f);return[h(0),h(1)]};
// waaier: n sneden tussen gidskrommen (elk evenveel punten); w = dikte van eerste naar laatste
export function waaier(pad,gidsen,n,{w=[2,2],t0=[0,.12],t1=[.88,1],schok=.22,top=.5,kies}={}){const m=gidsen.length-1;
 for(let i=0;i<n;i++){const u=n===1?.5:klem((i+tussen(-schok,schok))/(n-1),0,1),v=u*m,j=min(m-1,Math.floor(v)),f=v-j,c=gidsen[j].map((p,q)=>[mix(p[0],gidsen[j+1][q][0],f),mix(p[1],gidsen[j+1][q][1],f)]);
  const a=tussen(...t0),b=tussen(...t1),W=mix(w[0],w[1],u)*tussen(.85,1.15);if(kies&&!kies(i,u))continue;
  guts([0,.2,.4,.6,.8,1].map(q=>{const p=opKromme(c,a+(b-a)*q);return[p[0],p[1],W*(1+(q<.5?1:-1)*(.5-top)*1.3)]}),pad)}return pad}

// ---------------------------------------------------------------------------
// 2. HOOFD: afstandsfunctie met instelbare maten
// ---------------------------------------------------------------------------
export const smin=(a,b,k)=>{const h=k-abs(a-b);return h<=0?min(a,b):min(a,b)-h*h/k*.25};
export const smax=(a,b,k)=>{const h=k-abs(a-b);return h<=0?max(a,b):max(a,b)+h*h/k*.25};
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz;const k0=sqrt(a*a+b*b+c*c);const d=a/rx,e=b/ry,f=c/rz;const k1=sqrt(d*d+e*e+f*f);return k1<1e-6?-min(rx,ry,rz):k0*(k0-1)/k1};
export const kap=(x,y,z,ax,ay,az,bx,by,bz,ra,rb)=>{const px=x-ax,py=y-ay,pz=z-az,qx=bx-ax,qy=by-ay,qz=bz-az;let h=(px*qx+py*qy+pz*qz)/(qx*qx+qy*qy+qz*qz);h=h<0?0:h>1?1:h;const dx=px-qx*h,dy=py-qy*h,dz=pz-qz*h;return sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*h)};
export const bol=(x,y,z,cx,cy,cz,r)=>sqrt((x-cx)**2+(y-cy)**2+(z-cz)**2)-r;
const doos=(x,y,z,x1,y0,y1,z0,z1)=>{const a=max(x-x1,0),b=max(y0-y,y-y1,0),c=max(z0-z,z-z1,0);return sqrt(a*a+b*b+c*c)};
export const STD={gier:-22,knik:3,rol:0,cx:200,cy:OOGLIJN,S:MAAT,
 schedelB:.665,schedelH:.69,schedelZ:.80,voorhoofd:0,slaap:.5,
 brauw:.066,brauwY:.165,brauwZ:0,glabella:.04,
 oogX:.275,oogY:0,oogZ:.492,oogR:.108,lid:.016,fisB:.140,fisH:.058,schuin:.10,kas:.11,kasDiep:0,wal:0,
 jukX:.41,jukY:-.15,jukZ:.365,juk:.115,wang:.215,wangX:.30,wangY:-.38,wangZ:.35,holte:0,
 kaakX:.42,kaakY:-.50,kaak:.125,kinB:.155,kinH:.12,kinZ:.635,kinY:-.88,kuil:0,masseter:1,
 brugB:.045,brugZ:0,neusY:-.335,neusZ:.965,punt:.075,puntB:1,vleugelX:.095,vleugel:.060,wip:0,bult:0,
 mondB:.225,mondY:-.625,lipBoven:.040,lipOnder:.052,lipZ:0,muil:.265,plooi:.4,
 halsR:.375,halsX:0,adams:.5,scm:.5,schouder:0,schouderB:1.42,kuilY:-1.60,oor:1,oorX:.625};
// Huid, baard en snor vragen na elkaar hetzelfde punt op; per maatvoering onthouden we het laatste antwoord.
const HOOFDEN=new Map();
export function hoofd(P){
 const s=JSON.stringify(P);let f=HOOFDEN.get(s);if(f)return f;
 const g=hoofdvorm(P);let a=NaN,b=NaN,c=NaN,d=0;f=(x,y,z)=>{if(x!==a||y!==b||z!==c){a=x;b=y;c=z;d=g(x,y,z)}return d};
 if(HOOFDEN.size>60)HOOFDEN.clear();HOOFDEN.set(s,f);return f}
function hoofdvorm(P){
 const ce=.42,ca=cos(.24),sa=sin(.24),cb=cos(ce),sb=sin(ce);
 const sc=cos(P.schuin),ss=sin(P.schuin);
 const ny=P.neusY,nz=P.neusZ,my=P.mondY,lz=P.lipZ,bz=P.brauwZ;
 return (x0,y,z)=>{
  const x=sqrt(x0*x0+.0006),xm=abs(x0); // zachte spiegeling: geen naad in het midden
  let d=ell(x,y,z,0,.31,-.10,P.schedelB,P.schedelH,P.schedelZ);
  if((y<-1.45||y>1.25)&&d>.6)return min(d,.5+max(0,-1-y));
  d=smin(d,ell(x,y,z,0,.36,.22+P.voorhoofd,.57,.46,.50),.16);
  d=smin(d,ell(x,y,z,0,-.22,.14,.50,.56,.50),.16);
  d=smin(d,ell(x,y,z,0,-.36,.34,.33,.34,.37),.14);
  d=smin(d,ell(x,y,z,0,my+.02,.49,P.muil,.21,.315),.12);
  if(P.slaap)d=smax(d,-ell(x,y,z,.80,.13,.40,.20,.28,.30),.18*P.slaap);
  d=smin(d,kap(x,y,z,.515,-.10,-.10,P.kaakX,P.kaakY,-.02,.07,P.kaak),.14);
  d=smin(d,kap(x,y,z,P.kaakX,P.kaakY,-.02,.15,-.85,.52,P.kaak,.115),.14);
  if(P.masseter)d=smin(d,ell(x,y,z,P.kaakX,P.kaakY+.16,.10,.12*P.masseter,.22,.20),.14);
  d=smin(d,ell(x,y,z,0,P.kinY,P.kinZ,P.kinB,P.kinH,.155),.09);
  d=smin(d,ell(x,y,z,.060,P.kinY-.02,P.kinZ+.012,.085,.078,.118),.09);
  if(P.kuil)d=smax(d,-ell(x,y,z,0,P.kinY+.02,P.kinZ+.20,.020,.05,.06),.05*P.kuil);
  d=smin(d,ell(x,y,z,P.jukX,P.jukY,P.jukZ,P.juk*1.25,P.juk*.85,P.juk*1.4),.16);
  d=smin(d,kap(x,y,z,P.jukX+.03,P.jukY,P.jukZ-.05,.575,-.08,-.02,.045,.035),.16);
  d=smin(d,ell(x,y,z,P.wangX,P.wangY,P.wangZ,P.wang,P.wang*1.2,P.wang*1.25),.15);
  if(P.holte)d=smax(d,-ell(x,y,z,.56,-.44,.36,.10,.22,.18),.16*P.holte);
  if(doos(x,y,z,.56,-.92,.36,.30,1.08)<max(.02,d)+.10){
  // oogkas, wenkbrauwboog, oogbol met leden (de plooien worden later getekend)
  d=smax(d,-ell(x,y,z,.275,.005,.80-P.kasDiep,.185,.125,.235),P.kas);
  d=smax(d,-ell(x,y,z,.155,.045,.72,.055,.075,.10),.07);
  d=smin(d,kap(x,y,z,.080,P.brauwY-.010,.662+bz,.30,P.brauwY+.035,.580+bz,P.brauw,P.brauw*.95),.12);
  d=smin(d,kap(x,y,z,.30,P.brauwY+.035,.580+bz,.465,P.brauwY-.07,.365+bz*.5,P.brauw*.95,P.brauw*.75),.12);
  if(P.glabella)d=smin(d,ell(x0,y,z,0,P.brauwY+.02,.68+bz,.10,.10,P.glabella+.02),.10);
  {const ex=x-P.oogX,ey=y-P.oogY,ez=z-P.oogZ;let lid=sqrt(ex*ex+ey*ey+ez*ez)-P.oogR-P.lid;
   lid=smin(lid,ell(x,y,z,P.oogX+.01,P.oogY+.075,P.oogZ+.005,.135,.075,.105),.05);d=smin(d,lid,.05)}
  if(P.wal)d=smin(d,ell(x,y,z,P.oogX,-.125,.50,.10,.035,.09),.05*P.wal);
  // neus
  let n=kap(x0,y,z,0,.09,.665+P.brugZ,0,-.12,.790+P.brugZ+P.bult,P.brugB,P.brugB+.012);
  n=smin(n,kap(x0,y,z,0,-.12,.790+P.brugZ+P.bult,0,ny+.02,nz-.065,P.brugB+.012,P.brugB+.020),.05);
  n=smin(n,kap(x,y,z,.045,-.10,.70,.075,ny+.05,.80,.045,.055),.07);
  n=smin(n,ell(x0,y,z,0,ny+P.wip,nz-.042,P.punt*P.puntB,P.punt*.95,.075),.07);
  n=smin(n,ell(x,y,z,.030,ny+P.wip-.008,nz-.036,P.punt*.55,P.punt*.62,.055),.05);
  n=smin(n,ell(x,y,z,P.vleugelX,ny-.028+P.wip*.4,.80,P.vleugel,P.vleugel*1.02,.10),.045);
  n=smin(n,kap(x0,y,z,0,ny-.055+P.wip,nz-.06,0,ny-.095,.80,.022,.028),.04);
  d=smin(d,n,.065);
  d=smax(d,-kap(x,y,z,P.vleugelX+P.vleugel*.80,ny+.045,.76,P.vleugelX+P.vleugel*.98,ny-.045,.735,.008,.010),.035);
  d=smax(d,-ell(x,y,z,P.vleugelX*.60,ny-.098+P.wip*.7,nz-.10,.032,.040,.065),.018);
  if(P.plooi)d=smax(d,-kap(x,y,z,.185,ny-.02,.735,.315,my-.02,.60,.010*P.plooi,.006*P.plooi),.085*P.plooi);
  // mond
  d=smax(d,-kap(x0,y,z,0,my+.155,.885,0,my+.085,.900+lz,.016,.022),.045);
  d=smin(d,kap(x,y,z,.030,my+.034,.806+lz,P.mondB*.90,my+.006,.660+lz,P.lipBoven,.012),.05);
  d=smin(d,kap(x,y,z,.0,my-.050,.804+lz,P.mondB*.80,my-.016,.672+lz,P.lipOnder,.016),.045);
  d=smax(d,-kap(xm,y,z,0,my-.004,.905+lz,P.mondB*.98,my+.002,.690+lz,.008,.008),.028);
  d=smax(d,-ell(x,y,z,P.mondB+.015,my-.002,.705+lz,.028,.030,.05),.05);
  d=smax(d,-ell(x0,y,z,0,my-.135,.930,.15,.045,.13),.09);
  }
  if(P.oor){const ox=xm-P.oorX,oy=y+.14,oz=z+.10;if(ox*ox+oy*oy+oz*oz<(max(d,0)+.42)**2){const x1=ox*cb+oz*sb,z1=-ox*sb+oz*cb;const y2=oy*ca-z1*sa,z2=oy*sa+z1*ca;
   let o=ell(x1,y2,z2+.10,0,.02,0,.045,.27,.155);
   o=smax(o,-ell(x1,y2,z2+.09,.065,.05,0,.050,.185,.095),.03);
   o=smin(o,kap(x1,y2,z2+.10,.012,.14,-.045,.012,-.09,-.035,.018,.018),.03);
   d=smin(d,o,.05)}}
  return d};
}
// haargrens: hoogte y per azimut (0 = voor, 90 = opzij, 180 = achter), lijst [[graden,y],...]
export const grens=lijst=>(x,z)=>{const a=Math.atan2(abs(x),z)*180/PI;for(let i=1;i<lijst.length;i++)if(a<=lijst[i][0]){const[p,q]=lijst[i-1],[r,s]=lijst[i];const t=(a-p)/(r-p);return q+(s-q)*t*t*(3-2*t)}return lijst[lijst.length-1][1]};
// haarkap: schedel met een laagje erop, afgesneden langs de haargrens
export const haarkap=(lijst,{dik=.045,hoog=.03,P={},rond=.04}={})=>{const g=grens(lijst),Q={...STD,...P};return(x,y,z)=>{const e=ell(x,y,z,0,.31+hoog*.5,-.10,Q.schedelB+dik,Q.schedelH+hoog,Q.schedelZ+dik),v=ell(x,y,z,0,.36,.22+Q.voorhoofd,.57+dik*.8,.46+hoog,.50+dik*.6);return smax(smin(e,v,.16),(g(x,z)-y)*.7,rond)}};
function rot(P){const a=P.gier*PI/180,b=P.knik*PI/180,c=P.rol*PI/180;
 const Y=[[cos(a),0,sin(a)],[0,1,0],[-sin(a),0,cos(a)]],X=[[1,0,0],[0,cos(b),-sin(b)],[0,sin(b),cos(b)]],Z=[[cos(c),-sin(c),0],[sin(c),cos(c),0],[0,0,1]];
 const m=(A,B)=>A.map(r=>B[0].map((_,j)=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));return m(Z,m(X,Y))}

// ---------------------------------------------------------------------------
// 3. LICHT: twee lagen (huid, en daarbovenop haar of hoofddeksel) met per beeldpunt licht,
//    richting van het vlak, diepte en de afstand tot de omtrek
// ---------------------------------------------------------------------------
export const LICHT=[-.55,.58,.74];
// Het lijf staat rechtop en draait maar voor een deel mee met het hoofd.
//  naar(x,y,z): van hoofdmaat naar lijfmaat; romp(x,y,z): hals, schouders en borst in lijfmaat
export function lijfVan(p){
 const P={...STD,...p},R=rot(P);
 const lok=(x,y,z)=>[R[0][0]*x+R[1][0]*y+R[2][0]*z,R[0][1]*x+R[1][1]*y+R[2][1]*z,R[0][2]*x+R[1][2]*y+R[2][2]*z];
 const lg=(P.lijfGier??P.gier*.35)*PI/180,lc=cos(lg),ls=sin(lg),M=[lok(lc,0,-ls),lok(0,1,0),lok(ls,0,lc)];
 const nL=(x,y,z)=>[M[0][0]*x+M[0][1]*y+M[0][2]*z,M[1][0]*x+M[1][1]*y+M[1][2]*z,M[2][0]*x+M[2][1]*y+M[2][2]*z];
 // van lijfmaat terug naar hoofdmaat
 const uit=(x,y,z)=>[M[0][0]*x+M[1][0]*y+M[2][0]*z,M[0][1]*x+M[1][1]*y+M[2][1]*z,M[0][2]*x+M[1][2]*y+M[2][2]*z];
 const nk=nL(P.halsX,-.50,-.30),hX=P.halsX*1.15,mL=nL(-.50,-.42,-.20),mR=nL(.50,-.42,-.20),K=P.kuilY,sB=P.schouderB;
 const romp=(x,y,z)=>{
  let n=kap(x,y,z,nk[0],nk[1],nk[2],hX,K-.1,-.30,P.halsR,P.halsR*1.05);
  if(P.scm){const q=P.scm*2;n=smin(n,kap(x,y,z,mR[0],mR[1],mR[2],hX+.07,K+.03,.06,.075*q,.045*q),.12);n=smin(n,kap(x,y,z,mL[0],mL[1],mL[2],hX-.07,K+.03,.06,.075*q,.045*q),.12)}
  if(P.adams)n=smin(n,ell(x,y,z,nk[0]*.5,-1.17,nk[2]*.5+.13,.07,.11,.05+.06*P.adams),.12);
  if(P.schouder){const a=abs(x);
   n=smin(n,kap(a,y,z,0,-.90,-.50,sB*.80,K-.10,-.40,.26,.15),.26);
   n=smin(n,ell(a,y,z,0,K-.95,-.28,sB+.12,.92,.46),.20);
   n=smin(n,ell(a,y,z,0,K-.26,-.30,sB*.98,.34,.36),.20);
   n=smin(n,ell(a,y,z,sB,K-.42,-.36,.34,.36,.34),.22);
   n=smin(n,kap(a,y,z,sB*1.04,K-.44,-.34,sB*1.17,K-2.7,-.26,.32,.34),.16);
   n=smax(n,-bol(x,y,z,0,K+.05,.20,.10),.12);
   n=smin(n,kap(a,y,z,.10,K-.03,.10,.62,K+.02,.03,.035,.03),.08);n=smin(n,kap(a,y,z,.62,K+.02,.03,sB*.93,K-.03,-.24,.03,.035),.08)}
  return n};
 return{M,lok,naar:nL,uit,romp,hals:[nk,[hX,K-.1,-.30]]}}
// delen: [{f(x,y,z) in hoofdruimte, licht?}]
// kleinste bol (ruim genomen) om een deel, gezocht op een grof raster
const omBol=f=>{const r=.13;let a=[9,9,9],b=[-9,-9,-9];for(let x=-2.6;x<=2.6;x+=r)for(let y=-4.6;y<=1.9;y+=r)for(let z=-1.7;z<=1.5;z+=r)if(f(x,y,z)<r*.95){const q=[x,y,z];for(let i=0;i<3;i++){if(q[i]<a[i])a[i]=q[i];if(q[i]>b[i])b[i]=q[i]}}
 if(a[0]>b[0])return[0,0,0,9];return[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2+.1]};
export function belicht(p,{delen=[],stap=1,licht=LICHT,W=400,H=480}={}){
 const P={...STD,...p},R=rot(P),f=hoofd(P),S=P.S;
 const{lok,M,romp}=lijfVan(p);
 const huid=(x,y,z)=>{const by=M[1][0]*x+M[1][1]*y+M[1][2]*z;if(by>-.10)return f(x,y,z);const n=romp(M[0][0]*x+M[0][1]*y+M[0][2]*z,by,M[2][0]*x+M[2][1]*y+M[2][2]*z);return by<-1.35?n:smin(f(x,y,z),n,.06)};
 const bol1=delen.map(q=>q.bol3||(q.bol3=omBol(q.f)));
 const extra=(x,y,z)=>{let d=1e3;for(let i=0;i<delen.length;i++){const b=bol1[i],v=hypot(x-b[0],y-b[1],z-b[2])-b[3];if(v>=d)continue;const e=v>.25?v:delen[i].f(x,y,z);if(e<d)d=e}return d};
 const alles=delen.length?(x,y,z)=>min(huid(x,y,z),extra(x,y,z)):huid;
 const l=hypot(...licht),L=lok(...licht.map(v=>v/l)),D=lok(0,0,-1);
 const w=Math.ceil(W/stap),h=Math.ceil(H/stap),N=w*h,g=4,gw=Math.ceil(W/g)+2,gh=Math.ceil(H/g)+2;
 const laag=(F,ids)=>{
  const toon=new Float32Array(N).fill(-1),nm=new Float32Array(N*3),diep=new Float32Array(N).fill(9),pos=new Float32Array(N*3),rand=new Float32Array(N).fill(-9),id=new Int8Array(N).fill(-1),grof=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const o=lok((i*g-P.cx)/S,(P.cy-j*g)/S,1.7);let t=0;const straal=g*1.6/S;for(let k=0;k<60;k++){const d=F(o[0]+D[0]*t,o[1]+D[1]*t,o[2]+D[2]*t)-straal;if(d<.01)break;t+=d*.8;if(t>3.8)break}grof[j*gw+i]=t}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const q=j*w+i,gi=Math.floor((i+.5)*stap/g),gj=Math.floor((j+.5)*stap/g),gk=gj*gw+gi;
   let t=min(grof[gk],grof[gk+1],grof[gk+gw],grof[gk+gw+1]);if(t>3.7)continue;
   const o=lok(((i+.5)*stap-P.cx)/S,(P.cy-(j+.5)*stap)/S,1.7);let raak=false,md=.08;
   for(let k=0;k<80;k++){const d=F(o[0]+D[0]*t,o[1]+D[1]*t,o[2]+D[2]*t);if(d<.0012){raak=true;break}if(d<md)md=d;t+=d*.8;if(t>3.7)break}
   if(!raak){rand[q]=-md*S;continue}
   const x=o[0]+D[0]*t,y=o[1]+D[1]*t,z=o[2]+D[2]*t,e=.004;
   const a=F(x+e,y-e,z-e),b=F(x-e,y-e,z+e),c=F(x-e,y+e,z-e),u0=F(x+e,y+e,z+e);
   let nx=a-b-c+u0,ny=-a-b+c+u0,nz=-a+b-c+u0;const n0=hypot(nx,ny,nz)||1;nx/=n0;ny/=n0;nz/=n0;
   const dif=nx*L[0]+ny*L[1]+nz*L[2];
   let s=1;if(dif>0){let u=.03;for(let k=0;k<36;k++){const d=alles(x+nx*.008+L[0]*u,y+ny*.008+L[1]*u,z+nz*.008+L[2]*u);s=min(s,11*d/u);if(s<.02){s=0;break}u+=max(.016,min(d,.12));if(u>1.9)break}s=max(0,s);s=s*s*(3-2*s)}
   let oc=0,sk=1;for(let k=1;k<=3;k++){const hh=.045*k;oc+=max(0,hh-alles(x+nx*hh,y+ny*hh,z+nz*hh))*sk;sk*=.75}
   const Nz=R[2][0]*nx+R[2][1]*ny+R[2][2]*nz,Ny=R[1][0]*nx+R[1][1]*ny+R[1][2]*nz;
   nm[q*3]=R[0][0]*nx+R[0][1]*ny+R[0][2]*nz;nm[q*3+1]=Ny;nm[q*3+2]=Nz;
   diep[q]=t;pos[q*3]=x;pos[q*3+1]=y;pos[q*3+2]=z;rand[q]=.02+min(20,34*Nz*Nz);
   toon[q]=max(0,dif)*s*.92+.075*max(0,1-oc*4.5)*(.6+.4*Ny);
   if(ids){let m=0,v=1e3;delen.forEach((r,k)=>{const e2=r.f(x,y,z);if(e2<v){v=e2;m=k}});id[q]=m}
   else id[q]=M[1][0]*x+M[1][1]*y+M[1][2]*z<-.10&&romp(M[0][0]*x+M[0][1]*y+M[0][2]*z,M[1][0]*x+M[1][1]*y+M[1][2]*z,M[2][0]*x+M[2][1]*y+M[2][2]*z)<f(x,y,z)?1:0}
  return{toon,nm,diep,pos,rand,id}};
 return{w,h,stap,huid:laag(huid,false),deel:delen.length?laag(extra,true):null}}

export const HUIDZ=(f,x,y)=>{let z=1.3;for(let k=0;k<70;k++){const d=f(x,y,z);if(d<.0015)break;z-=d*.8;if(z<-1)break}return z};
export function vervaag(a,w,h,r,leeg=-1){if(r<1)return Float32Array.from(a);
 let v=Float32Array.from(a,x=>x===leeg?0:x),m=Float32Array.from(a,x=>x===leeg?0:1);
 const pas=(src,dx,dy)=>{const o=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let k=-r;k<=r;k++){const X=x+k*dx,Y=y+k*dy;if(X>=0&&X<w&&Y>=0&&Y<h){s+=src[Y*w+X];n++}}o[y*w+x]=s/n}return o};
 for(let k=0;k<2;k++){v=pas(pas(v,1,0),0,1);m=pas(pas(m,1,0),0,1)}
 return v.map((x,i)=>a[i]===leeg?leeg:(m[i]>1e-4?x/m[i]:0))}
export function contouren(f,w,h,stap){
 const g=(x,y)=>x<0||y<0||x>=w||y>=h?-1:f[y*w+x],seg=new Map(),pt={};
 const punt=(x0,y0,x1,y1)=>{const a=g(x0,y0),b=g(x1,y1);const t=min(.98,max(.02,-a/(b-a)));return[klem((x0+(x1-x0)*t+.5)*stap,-3,w*stap+3),klem((y0+(y1-y0)*t+.5)*stap,-3,h*stap+3)]};
 const K=(x,y,k)=>k+(x+1)*2+(y+1)*2*(w+3),A=(x,y)=>{const k=K(x,y,0);pt[k]??=punt(x,y,x+1,y);return k},U=(x,y)=>{const k=K(x,y,1);pt[k]??=punt(x,y,x,y+1);return k};
 for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){
  const c=(g(x,y)>=0?8:0)|(g(x+1,y)>=0?4:0)|(g(x+1,y+1)>=0?2:0)|(g(x,y+1)>=0?1:0);if(!c||c===15)continue;
  const e={T:()=>A(x,y),B:()=>A(x,y+1),L:()=>U(x,y),R:()=>U(x+1,y)},s=(p,q)=>{p=e[p]();q=e[q]();if(!seg.has(p))seg.set(p,[]);seg.get(p).push(q)};
  for(const z of['','BL','RB','RL','TR','TLBR','TB','TL','LT','BT','LBRT','RT','LR','BR','LB'][c].match(/../g))s(z[0],z[1])}
 const uit=[];for(const[st,l]of seg)while(l.length){const r=[];let k=st;while(true){const n=seg.get(k);if(!n||!n.length)break;r.push(pt[k]);k=n.pop()}if(r.length>3)uit.push(r)}
 return uit}
export const opp=p=>abs(teken(p)/2);
export function vereenvoudig(p,e){const n=p.length;if(n<5)return p;let i1=0,m=0;for(let i=0;i<n;i++){const d=hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]);if(d>m){m=d;i1=i}}
 const doe=(a,b)=>{let md=0,k=-1;const A=p[a%n],B=p[b%n],dx=B[0]-A[0],dy=B[1]-A[1],L=hypot(dx,dy)||1;for(let i=a+1;i<b;i++){const q=p[i%n],d=abs((q[0]-A[0])*dy-(q[1]-A[1])*dx)/L;if(d>md){md=d;k=i}}return md>e&&k>0?[...doe(a,k),...doe(k,b)]:[A]};
 return[...doe(0,i1),...doe(i1,n)]}
export const gelijk=(p,s,dicht=true)=>{const o=[];let r=0;const n=p.length;for(let i=0;i<(dicht?n:n-1);i++){const a=p[i],b=p[(i+1)%n],L=hypot(b[0]-a[0],b[1]-a[1]);while(r<L){o.push([a[0]+(b[0]-a[0])*r/L,a[1]+(b[1]-a[1])*r/L]);r+=s}r-=L}return o};
export const zacht=(p,n=1)=>{for(let k=0;k<n;k++)p=p.map((q,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return[(a[0]+2*q[0]+b[0])/4,(a[1]+2*q[1]+b[1])/4]});return p};

// maakKop: lichtkaart plus alles wat het snijden nodig heeft
//  retouche: [[x,y,rx,ry,doel,kracht],...] bijlichten (doel>=0) of indrukken (doel<0), in hoofdmaat
export function maakKop(params,{delen=[],retouche=[],zachtheid=2,...opt}={}){
 const sleutel=JSON.stringify([params,opt,delen.map(d=>String(d.f)+(d.zegel||''))]);
 const mem=globalThis.__linoMem,r=mem?.lees(sleutel)||belicht(params,{delen,...opt});if(mem)mem.schrijf(sleutel,r);
 const P={...STD,...params},R=rot(P),f=hoofd(P),{w,h,stap}=r,N=w*h,S=P.S;
 const naarBeeld=(x,y,z)=>{const X=R[0][0]*x+R[0][1]*y+R[0][2]*z,Y=R[1][0]*x+R[1][1]*y+R[1][2]*z,Z=R[2][0]*x+R[2][1]*y+R[2][2]*z;return[P.cx+X*S,P.cy-Y*S,Z]};
 const op=(x,y,dz=0)=>naarBeeld(x,y,HUIDZ(f,x,y)+dz);
 const ix=(x,y)=>{const i=Math.floor(x/stap),j=Math.floor(y/stap);return i<0||j<0||i>=w||j>=h?-1:j*w+i};
 const A0=params.as||[.22,.86,.46];
 const laag=(L,b)=>{if(!L)return null;
  const t=vervaag(L.toon,w,h,b),nv=[0,1,2].map(k=>vervaag(Float32Array.from({length:N},(_,i)=>L.toon[i]<0?-5:L.nm[i*3+k]),w,h,4,-5));
  const o={...L,t,toonOp:(x,y)=>{const i=ix(x,y);return i<0?-1:t[i]},idOp:(x,y)=>{const i=ix(x,y);return i<0?-1:L.id[i]},
   posOp:(x,y)=>{const i=ix(x,y);return i<0||L.id[i]<0?null:[L.pos[i*3],L.pos[i*3+1],L.pos[i*3+2]]},
   normaal:(x,y)=>{const i=ix(x,y);return i<0||nv[0][i]<-2?null:[nv[0][i],nv[1][i],nv[2][i]]}};
  // richting van de snede: langs plakken loodrecht op de as A, dus om de vorm heen
  o.richting=(x,y,A=A0)=>{const n=o.normaal(x,y);if(!n)return null;const X=n[1]*A[2]-n[2]*A[1],Y=n[0]*A[2]-n[2]*A[0],q=hypot(X,Y)||1;return[X/q,Y/q]};
  return o};
 const huid=laag(r.huid,zachtheid),deel=laag(r.deel,1);
 for(const[x,y,rx,ry,doel,kr=1]of retouche){const c=op(x,y),rxp=rx*S,ryp=ry*S,t=huid.t;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;if(t[k]<0)continue;const X=((i+.5)*stap-c[0])/rxp,Y=((j+.5)*stap-c[1])/ryp,d=X*X+Y*Y;if(d<1){const a=min(1,(1-d)*(1-d)*2.6*kr);t[k]=doel>=0?t[k]*(1-a)+doel*a:t[k]*(1-a)}}}
 const veldlijnen=(g,m)=>contouren(Float32Array.from({length:N},(_,i)=>g(i)),w,h,stap).filter(c=>opp(c)>m);
 const kop={P,R,S,w,h,stap,N,op,naarBeeld,ix,huid,deel,
  // zichtbaar: is het haar of hoofddeksel hier dichterbij dan de huid?
  voor:i=>!!deel&&deel.toon[i]>=0&&deel.diep[i]<huid.diep[i],
  // vlakken uit een veld (getal >=0 hoort erbij), als gladde vorm in een pad
  vorm:(g,{eps=.45,min:m=20,glad:s=3,pad=new Pad(),hoek=.75}={})=>{veldlijnen(g,m).forEach(c=>zwier(vereenvoudig(zacht(c,s),eps),pad,hoek));return pad},
  lijn:(g,m=60,s=3)=>veldlijnen(g,m).map(c=>zacht(c,s)),
  masker:(g,r0=1)=>{const a=vervaag(Float32Array.from({length:N},(_,i)=>g(i)?1:0),w,h,r0,-9);return i=>a[i]-.5}};
 return kop}

// ---------------------------------------------------------------------------
// 4. SNIJDEN: van lichtkaart naar drie vlakken, met lange sneden langs de schaduwgrens
// ---------------------------------------------------------------------------
// waar mogen sneden komen: voorhoofd en slaap, wang, kaak en hals; niet op ogen, neus, mond en kin
export const zoneGelaat=(p,id)=>{const a=abs(p[0]),y=p[1];if(id===1)return 1;if(p[2]<-.05&&y<.2&&y>-.5)return 0;if(y>.27)return 1;if(a>.46&&y>-.10)return .8;if(y<-.12&&y>-.60&&a>.27)return 1;if(y<=-.60&&a>.32)return .8;return 0};
// kam: langs de grens t=niveau om de d beeldpunten een lichte snede het donker in en een donkere rug het licht in
export function kam(k,niveau,{licht,donker,d=14,lang=29,dik=.48,zone=zoneGelaat,hoek=.42,op=1,rust=16,hoog=.92,laag=.0}={}){
 const L=k.huid;
 const loop=(q,e,len)=>{let x=q[0],y=q[1],g=e;const p=[];for(let s=0;s<len;s+=2){x+=g[0]*2;y+=g[1]*2;const i=k.ix(x,y);if(i<0||L.toon[i]<0||L.rand[i]<2.2||L.t[i]>hoog||L.t[i]<laag&&s>8)break;p.push([x,y]);const r=L.richting(x,y);if(!r)break;g=r[0]*g[0]+r[1]*g[1]<0?[-r[0],-r[1]]:r}return p};
 for(const c0 of k.lijn(i=>L.toon[i]<0?-1:L.t[i]-niveau,120,8)){const c=gelijk(c0,1),n=c.length;
  const ok=c.map((q,i)=>{const j=k.ix(q[0],q[1]);if(j<0||L.toon[j]<0||L.rand[j]<4)return null;const z=zone([L.pos[j*3],L.pos[j*3+1],L.pos[j*3+2]],L.id[j],q[0],q[1]);if(!z)return null;
   const a=c[(i+n-3)%n],b=c[(i+3)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1,m=[(b[1]-a[1])/l,-(b[0]-a[0])/l];let e=L.richting(q[0],q[1]);if(!e)return null;
   if(L.toonOp(q[0]+m[0]*4,q[1]+m[1]*4)<L.toonOp(q[0]-m[0]*4,q[1]-m[1]*4)){m[0]=-m[0];m[1]=-m[1]}
   const h=e[0]*m[0]+e[1]*m[1];if(abs(h)<hoek)return null;return{q,e:h<0?[-e[0],-e[1]]:e,z}});
  let s=ok.findIndex((v,i)=>v&&!ok[(i+n-1)%n]);if(s<0){if(!ok[0])continue;s=0}
  let run=[];const klaar=()=>{const l=run.length;if(l>=rust){const m=max(1,Math.round(l/d));for(let j=0;j<m*2;j++){const u=(j+.5)/(m*2),v=run[min(l-1,Math.floor(u*l+tussen(-.12,.12)*d))],env=(.5+.5*sin(PI*u))*v.z*tussen(.86,1.12),nr=j%2;
     const doel=nr?licht:donker;if(!doel)continue;const r=nr?[-v.e[0],-v.e[1]]:v.e,heen=loop(v.q,r,lang*env*(nr?op:1)),terug=loop(v.q,[-r[0],-r[1]],lang*env*.42);if(heen.length<4)continue;
     const p=[...terug.reverse(),v.q,...heen],W=d*dik*tussen(.88,1.1);guts(p.map((q,i)=>[q[0],q[1],W*(i<=terug.length?1:mix(1,.42,(i-terug.length)/heen.length))]),doel)}}run=[]};
  for(let i=0;i<n;i++){const v=ok[(s+i)%n];if(v)run.push(v);else klaar()}klaar()}}
// huid: inkt voor de schaduw, steunkleur als halftoon, papier waar het licht valt. Bij een donkere huid
// (donker:true) is inkt de grond en worden bruin en papier eruit gesneden. Aan de schaduwkant blijft
// een inktrand van 'contour' beeldpunten staan.
// binnen: ligt een punt in een veelhoek, op minstens marge beeldpunten van de rand?
export const binnen=(p,x,y,marge=0)=>{let in_=false,d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])in_=!in_;if(marge){const dx=b[0]-a[0],dy=b[1]-a[1],t=klem(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);d=min(d,hypot(x-a[0]-dx*t,y-a[1]-dy*t))}}return in_&&d>=marge};
//  buiten(x,y) of dek (veelhoeken van wat eroverheen komt): daar hoeft geen huid getekend te worden
export function huid(k,{steun,T1=.15,TH=.36,contour=2.7,donker=false,buiten,dek=[],sneden={},kam1={},kamH={},min:mn=36,eps=.7,eiland=[150,230,260]}={}){
 const L=k.huid,t=L.t,R=L.rand,Z=30,af=new Uint8Array(k.N);if(buiten||dek.length)for(let i=0;i<k.N;i++)if(L.toon[i]>=0){const x=(i%k.w+.5)*k.stap,y=(Math.floor(i/k.w)+.5)*k.stap;if(buiten&&buiten(x,y)||dek.some(p=>binnen(p,x,y,3)))af[i]=1}
 const weg=i=>af[i],zn=sneden.zone||zoneGelaat;sneden={...sneden,zone:(p,id,x,y)=>{const i=k.ix(x,y);return af[i]||k.voor(i)?0:zn(p,id,x,y)}};
 const F=g=>i=>L.toon[i]<0?R[i]:weg(i)?-1:g(i),a=new Pad(),b=new Pad(),c=new Pad(),opt={min:mn,eps,glad:4},op1={...opt,min:eiland[0]},op2={...opt,min:eiland[1]},op3={...opt,min:eiland[2]};
 if(donker){k.vorm(F(i=>R[i]),{...opt,pad:a});k.vorm(F(i=>min(R[i]-contour,(t[i]-T1)*Z)),{...op2,pad:b});k.vorm(F(i=>min(R[i]-contour,(t[i]-TH)*Z)),{...opt,min:90,pad:c})}
 else{k.vorm(F(i=>min(R[i],(TH+.07-t[i])*Z)),{...op1,pad:a});k.vorm(F(i=>min(R[i]-contour*(t[i]<TH?1:0),(t[i]-T1)*Z,(TH+.05-t[i])*Z)),{...op2,pad:b});k.vorm(F(i=>min(R[i],(t[i]-TH)*Z)),{...op3,pad:c})}
 const d1=new Pad(),l1=new Pad(),dH=new Pad(),lH=new Pad();
 if(kam1)kam(k,T1,{donker:d1,licht:l1,...sneden,...kam1});if(kamH)kam(k,TH,{donker:dH,licht:lH,...sneden,...kamH});
 return V(INKT,a)+V(steun,b)+V(PAPIER,c)+V(steun,dH)+V(INKT,d1)+V(steun,l1)+V(PAPIER,lH)}
// deelvlak: zichtbaar silhouet van haar of hoofddeksel nr (of alle), voor zover het voor de huid zit
// zichtveld: >=0 waar het deel te zien is, daarbuiten min de afstand in beeldpunten
export function zichtveld(k,nr=-1){k.zv??={};if(k.zv[nr])return k.zv[nr];const D=k.deel,H=k.huid,{w,h,stap,N}=k,m=stap/2,f=new Float32Array(N).fill(-99);
 for(let i=0;i<N;i++)if(D.toon[i]>=0&&(nr<0||D.id[i]===nr)){const v=H.toon[i]<0?D.rand[i]:min(D.rand[i],(H.diep[i]-D.diep[i]+.012)*60);if(v>=0)f[i]=min(v,m)}
 // afstand naar buiten in twee doorgangen (chamfer)
 const s2=stap*1.414,g=(i,x,y,d)=>{if(x<0||y<0||x>=w||y>=h)return -99;const v=f[y*w+x];return v>=0?-(d-m):v-d};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(f[i]<0)f[i]=max(f[i],g(i,x-1,y,stap),g(i,x,y-1,stap),g(i,x-1,y-1,s2),g(i,x+1,y-1,s2))}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(f[i]<0)f[i]=max(f[i],g(i,x+1,y,stap),g(i,x,y+1,stap),g(i,x+1,y+1,s2),g(i,x-1,y+1,s2))}
 // aan de rand van het silhouet weet de straal het nauwkeuriger
 for(let i=0;i<N;i++)if(f[i]<0&&f[i]>-stap&&D.toon[i]<0&&H.toon[i]<0&&D.rand[i]>f[i])f[i]=D.rand[i];
 return k.zv[nr]=f}
export const deelvlak=(k,nr=-1,{pad=new Pad(),uit=0,eps=.45,glad:s=4,min:mn=30}={})=>{const f=zichtveld(k,nr);return k.vorm(i=>f[i]+uit,{pad,eps,glad:s,min:mn})};

// ---------------------------------------------------------------------------
// 5. GELAAT: beschreven in hoofdmaat, gelegd op het 3D-hoofd
// ---------------------------------------------------------------------------
export const lijnOp=(k,p,dz=.006)=>p.map(q=>{const a=k.op(q[0],q[1],dz);return[a[0],a[1],(q[2]||0)*k.S]});
export const vlakOp=(k,p,dz=.006)=>p.map(q=>{const a=k.op(q[0],q[1],dz);return[a[0],a[1],q[2]]});
const tussenOp=(pts,u)=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],c=pts[i+1],lo=min(a[0],c[0]),hi=max(a[0],c[0]);if(u>=lo&&u<=hi){const t=(u-a[0])/(c[0]-a[0]||1);return a[1]+(c[1]-a[1])*t}}return 0};
// lijnen op de huid (rimpels, plooien): lijst van [[x,y,dikte],...]
export const rimpels=(k,kleur,...l)=>{const pad=new Pad();for(const p of l)p.length<4?guts(p.length<3?[p[0],[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2,max(p[0][2],p[1][2])],p[1]].map(q=>lijnOp(k,[q])[0]):lijnOp(k,p),pad):lint(lijnOp(k,p),pad);return V(kleur,pad)};
// oog: s=-1 links in beeld, 1 rechts. blik = verschuiving van de iris (beeldrechts, omhoog)
export function oog(k,s,o={}){
 const P=k.P,{wit=PAPIER,inkt=INKT,ring=PAPIER,blik=[0,0],iris=.056,b=P.fisB*1.04,h=P.fisH,lid=.028,wimper=.12,plooi=.040,plooiDik=.014,onder=.013,zwaar=0,wal=0,walDik=.014,glim=[-.30,.36],top=.08}=o;
 const c=cos(P.schuin),d=sin(P.schuin),hh=h*.80,rb=P.oogR+P.lid;
 const opO=(x,y,dz=.004)=>{const dx=x-s*P.oogX,dy=y-P.oogY;return k.naarBeeld(x,y,P.oogZ+rb*sqrt(max(.10,1-(dx*dx+dy*dy)/(rb*rb*1.9)))+dz)};
 const ln=p=>p.map(q=>{const a=opO(q[0],q[1]);return[a[0],a[1],(q[2]||0)*P.S]}),vl=p=>p.map(q=>{const a=opO(q[0],q[1]);return[a[0],a[1],q[2]]});
 const L=(u,v,w)=>{const a=u*b,e=v>0?v*h:v*hh;return[s*(P.oogX+a*c-e*d),P.oogY+a*d+e*c,w]};
 const zv=v=>v*(1-zwaar*.42);
 const boven=[[-1,-.38],[-.74,zv(.30)],[-.34,zv(.86)],[top,zv(1.0)],[.56,zv(.78)],[1,-.02]],ondr=[[1,-.02],[.62,-.66],[.12,-.98],[-.40,-.86],[-.80,-.58],[-1,-.38]];
 const uit=[V(wit,vlak(vl([...boven.map((p,i)=>L(...p,i===0||i===5?1:0)),...ondr.slice(1,-1).map(p=>L(...p))])))];
 // iris, afgedekt door de leden
 const bv=punten(boven,.08),ov=punten(ondr,.08),bx=s*blik[0]/b,schijf=(r,dy=0)=>{const p=[];for(let i=0;i<12;i++){const a=i/12*PI*2,u=klem(bx+cos(a)*r/b,-.97,.97),y=blik[1]+dy+sin(a)*r;let v=y>0?y/h:y/hh;v=min(v,tussenOp(bv,u)+.04);v=max(v,tussenOp(ov,u)-.04);p.push(L(u,v))}return p};
 uit.push(V(inkt,vlak(vl(schijf(iris)))));
 if(ring){const p=[];for(const[a,r]of[[-.10,.78],[-.70,.84],[-1.35,.82],[-1.95,.74],[-1.35,.48],[-.70,.48]]){const u=bx+cos(a)*iris*r*s/b,y=blik[1]+sin(a)*iris*r;p.push(L(u,y>0?y/h:y/hh))}uit.push(V(ring,vlak(vl(p))))}
 {const q=opO(...L(bx,blik[1]>0?blik[1]/h:blik[1]/hh).slice(0,2)),r=iris*P.S,gx=q[0]+glim[0]*r,gy=q[1]-glim[1]*r*(1-zwaar*.6);uit.push(V(PAPIER,vlak([[gx-r*.32,gy+r*.04,1],[gx,gy-r*.30],[gx+r*.30,gy-r*.04,1],[gx,gy+r*.26]])))}
 // bovenlid als stevige snede, dun onderlid, plooi erboven, wal eronder
 const w=new Pad();
 lint(ln([L(-1.08,-.50,.004),L(-.74,zv(.36),lid*.60),L(-.34,zv(1.0),lid*.95),L(top+.04,zv(1.0)+.16,lid*1.1),L(.56,zv(.78)+.14,lid*1.2),L(1,.12,lid),L(1+wimper,-.12,.004)]),w);
 if(onder)lint(ln([L(1.03,-.06,onder*.9),L(.62,-.76,onder*1.1),L(.12,-1.10,onder),L(-.42,-1.0,.002)]),w);
 if(plooi){const q=plooi/h;lint(ln([L(-.92,.10+q*.5,.002),L(-.62,zv(.66)+q*.8,plooiDik*.9),L(-.10,zv(1.06)+q,plooiDik*1.1),L(.50,zv(.90)+q*1.05,plooiDik*1.2),L(1.02,.30+q*.95,plooiDik*.9),L(1.20,.02+q*.6,.002)]),w)}
 if(wal)lint(ln([L(-.80,-1.5-wal*.4,.002),L(-.35,-2.05-wal,walDik),L(.20,-2.1-wal,walDik*.95),L(.62,-1.6-wal,.002)]),w);
 uit.push(V(inkt,w));return uit.join('')}
// wenkbrauw: massa met enkele haren; p van binnen naar buiten [[x,y,dikte],...]; snij = kleur van ingesneden lichten
export function brauw(k,s,{p=[[.085,.135,.030],[.17,.180,.058],[.29,.222,.056],[.41,.215,.036],[.505,.150,.005]],kleur=INKT,snij=null,haren=0,lichten=3,dz=.012,lang=1.2}={}){
 const l=lijnOp(k,p.map(q=>[s*q[0],q[1],q[2]]),dz),pad=lint(l);
 const op=u=>{const v=u*(l.length-1),i=min(l.length-2,Math.floor(v)),t=v-i,a=l[i],b=l[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=hypot(dx,dy)||1;return[a[0]+dx*t,a[1]+dy*t,a[2]+(b[2]-a[2])*t,dx/L,dy/L]};
 for(let i=0;i<haren;i++){const u=(i+.35)/haren*.86,[x,y,w,ux,uy]=op(u),n=[uy,-ux],g=n[1]<0?1:-1,nx=n[0]*g,ny=n[1]*g,len=w*(lang-u*.4);
  guts([0,.25,.5,.75,1].map(t=>[x+ux*len*(t*.95-.3)+nx*w*(.18+t*.5),y+uy*len*(t*.95-.3)+ny*w*(.18+t*.5),w*.26]),pad)}
 let d=V(kleur,pad);
 if(snij){const q=new Pad();for(let i=0;i<lichten;i++){const u=(i+.7)/lichten*.80,[x,y,w,ux,uy]=op(u),n=[uy,-ux],g=n[1]<0?1:-1;guts([0,.25,.5,.75,1].map(t=>[x+ux*w*(t*1.3-.6)-n[0]*g*w*(.40-t*.62),y+uy*w*(t*1.3-.6)-n[1]*g*w*(.40-t*.62),max(1,w*.16)]),q)}d+=V(snij,q)}
 return d}
// neus: neusgaten en vleugellijnen
export function neus(k,{inkt=INKT,vleugels=[-1,1],dik=.024,gat=1,hoog=.026,onder=null}={}){
 const Q=k.P,nb=Q.vleugelX+Q.vleugel*.93,y0=Q.neusY,uit=new Pad(),w=Q.wip;
 const vloer=onder?V(onder,vlak(vlakOp(k,[[-nb-.004,y0-.050,1],[-nb*.55,y0-.066+w*.6],[0,y0-.060+w],[nb*.55,y0-.066+w*.6],[nb+.004,y0-.050,1],[nb-.030,y0-.104],[.055,y0-.116+w*.5],[0,y0-.128+w*.6],[-.055,y0-.116+w*.5],[-nb+.030,y0-.104]]))):'';
 for(const s of vleugels)lint(lijnOp(k,[[s*(nb+.012),y0+hoog,.002],[s*(nb+.018),y0-.012,dik*.8],[s*(nb+.010),y0-.054,dik*1.1],[s*(nb-.020),y0-.090,dik],[s*(nb-.062),y0-.099,.004]]),uit);
 if(gat)for(const s of[-1,1])vlak(vlakOp(k,[[s*.024,y0-.094+w,1],[s*.055,y0-.072+w*.8],[s*(nb-.052),y0-.074+w*.5],[s*(nb-.036),y0-.100+w*.4,1],[s*.060,y0-.110+w*.7]]),uit);
 return vloer+V(inkt,uit)}
// neusrug: omtrek van de neus tegen de verre wang, gevolgd in de dieptekaart
export function neusrug(k,{van=.07,tot=k.P.neusY-.045,dik=[.004,.012,.018,.022,.026,.024],zoek=.30,sprong=.05,kleur=INKT}={}){
 const L=k.huid,l=[],n=dik.length,z=k.P.gier<0?-1:1;
 for(let i=0;i<n;i++){const y=van+(tot-van)*i/(n-1),c=k.op(0,y,0),j=Math.floor(c[1]/k.stap);let bx=null;
  for(let q=0;q<zoek*k.S/k.stap;q++){const x=Math.floor(c[0]/k.stap)+z*q,a=L.diep[j*k.w+x],b=L.diep[j*k.w+x+z];if(b-a>sprong){bx=x;break}}
  if(bx!==null)l.push([(bx+.5+z*.5)*k.stap,c[1],dik[i]*k.S])}
 if(l.length<3)return'';l[0][2]=.3;const N=k.P,a=k.op(z*(N.punt*N.puntB*.62),N.neusY-.088+N.wip,.006),b=k.op(z*.03,N.neusY-.100+N.wip,.006);l.push([a[0],a[1],dik[n-1]*.8*k.S],[b[0],b[1],.4]);return V(kleur,lint(l))}
export function mond(k,{inkt=INKT,boven=INKT,onder,licht=PAPIER,b=k.P.mondB,y=k.P.mondY,hb=.060,ho=.080,krul=0,dik=.020,glans=1,schaduw=.018}={}){
 const L=(x,v,z)=>[x,y+v,z],uit=[];
 if(onder)uit.push(V(onder,vlak(vlakOp(k,[L(-b*.90,krul-.004,1),L(-b*.4,-.010),L(0,-.016),L(b*.4,-.010),L(b*.90,krul-.004,1),L(b*.55,-ho*.82),L(0,-ho),L(-b*.55,-ho*.82)]))));
 if(boven)uit.push(V(boven,vlak(vlakOp(k,[L(-b,krul,1),L(-b*.58,hb*.52),L(-.048,hb),L(0,hb*.76),L(.048,hb),L(b*.58,hb*.52),L(b,krul,1),L(b*.45,-.010),L(.05,-.006),L(0,-.018),L(-.05,-.006),L(-b*.45,-.010)]))));
 if(glans)uit.push(V(licht,lint(lijnOp(k,[L(-b*.62,-ho*.38,.003),L(-b*.30,-ho*.46,ho*.26*glans),L(-b*.02,-ho*.52,ho*.20*glans),L(b*.22,-ho*.46,.003)]))));
 const p=lint(lijnOp(k,[L(-b*1.10,krul+.006,.004),L(-b*.94,krul-.002,dik*1.1),L(-b*.45,-.004,dik*.7),L(-.05,-.004,dik*.8),L(0,-.014,dik*1.1),L(.05,-.004,dik*.8),L(b*.45,-.004,dik*.8),L(b*.94,krul-.002,dik*1.2),L(b*1.12,krul+.006,.004)]));
 if(schaduw)lint(lijnOp(k,[L(-b*.45,-ho*1.10,.003),L(0,-ho*1.30,schaduw),L(b*.38,-ho*1.18,schaduw*.8),L(b*.66,-ho*.88,.003)]),p);
 uit.push(V(inkt,p));return uit.join('')}
// oor: vlak en lijnen op de oorschelp (a naar voren, b omhoog, in oormaat)
export const oorPunt=(k,s,a,b,lift=.045)=>{const ca=cos(.24),sa=sin(.24),cb=cos(.42),sb=sin(.42),y2=b+.02,z2=a-.10,oy=ca*y2+sa*z2,z1=-sa*y2+ca*z2,ox=cb*lift-sb*z1,oz=sb*lift+cb*z1;return k.naarBeeld(s*(k.P.oorX+ox),oy-.14,oz-.10)};
export function oor(k,s,{kleur=INKT,dik=.022,vul=null,rand=0}={}){const Z=(a,b,w=0)=>{const q=oorPunt(k,s,a,b);return[q[0],q[1],w*k.S]},uit=[],om=[[.13,-.02],[.13,.15],[.04,.262],[-.08,.235],[-.145,.10],[-.13,-.06],[-.06,-.18],[.02,-.255],[.08,-.20]];
 if(vul)uit.push(V(vul,vlak(om.map(p=>Z(...p)))));
 const d=new Pad();
 lint([Z(.045,-.02,.002),Z(.10,.08,dik),Z(.075,.185,dik),Z(-.02,.215,dik),Z(-.10,.13,dik*1.1),Z(-.105,-.01,dik),Z(-.055,-.13,dik*.7),Z(-.02,-.19,.002)],d);
 lint([Z(.03,.13,.002),Z(-.035,.115,dik*.9),Z(-.055,.02,dik*1.1),Z(-.02,-.085,dik),Z(.045,-.115,.002)],d);
 vlak([[.075,-.015,1],[.035,.045],[-.015,.02],[-.01,-.05],[.045,-.085,1],[.05,-.04]].map(p=>{const q=Z(p[0],p[1]);return[q[0],q[1],p[2]]}),d);
 if(rand)lint([Z(.11,.17,.004),Z(.045,.262,rand),Z(-.08,.238,rand),Z(-.15,.10,rand),Z(-.135,-.06,rand),Z(-.06,-.19,rand),Z(.02,-.262,rand),Z(.085,-.20,.004)],d);
 uit.push(V(kleur,d));return uit.join('')}

// ---------------------------------------------------------------------------
// 6. HAAR EN BAARD: grote lokken met enkele sneden; een lok loopt langs een Bezier c = [x0,y0,x1,y1,x2,y2,x3,y3]
// ---------------------------------------------------------------------------
const splits=(c,t)=>{const l=(i,j)=>[c[i]+(c[j]-c[i])*t,c[i+1]+(c[j+1]-c[i+1])*t],m=(a,b)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];const a=l(0,2),b=l(2,4),d=l(4,6),e=m(a,b),f=m(b,d),g=m(e,f);return[[c[0],c[1],...a,...e,...g],[...g,...f,...d,c[6],c[7]]]};
export const deel=(c,t0,t1)=>{const r=t0>0?splits(c,t0)[1]:c;return t1<1?splits(r,(t1-t0)/(1-t0))[0]:r};
export const opB=(c,t)=>{const s=splits(c,t)[1];return[s[0],s[1]]};
const nrm=(ax,ay)=>{const l=hypot(ax,ay)||1;return[-ay/l,ax/l]},terug=c=>[c[6],c[7],c[4],c[5],c[2],c[3],c[0],c[1]];
const boog=(pad,c)=>pad.C(...c.slice(2));
// zijlijn op dwarsmaat u (-1..1, 1 = links van de looprichting) bij halve breedte b; wo/wp = breedte bij wortel en punt
export const zij=(c,u,b,wo=.6,wp=0)=>{const n0=nrm(c[2]-c[0],c[3]-c[1]),n1=nrm(c[4]-c[0],c[5]-c[1]),n2=nrm(c[6]-c[2],c[7]-c[3]),n3=nrm(c[6]-c[4],c[7]-c[5]),a=-u*b*wo,d=-u*b*1.24,e=-u*b*1.02,f=-u*b*wp;return[c[0]+n0[0]*a,c[1]+n0[1]*a,c[2]+n1[0]*d,c[3]+n1[1]*d,c[4]+n2[0]*e,c[5]+n2[1]*e,c[6]+n3[0]*f,c[7]+n3[1]*f]};
// snede langs een Bezier, spits aan beide kanten; kop/staart = dikte in eerste en tweede helft
export function snede(c,w,pad,kop=.8,staart=.8){const n1=nrm(c[4]-c[0],c[5]-c[1]),n2=nrm(c[6]-c[2],c[7]-c[3]),a=w*kop*.68,b=w*staart*.68,z=s=>[c[0],c[1],c[2]+n1[0]*a*s,c[3]+n1[1]*a*s,c[4]+n2[0]*b*s,c[5]+n2[1]*b*s,c[6],c[7]];pad.M(c[0],c[1]);boog(pad,z(1));boog(pad,terug(z(-1)));pad.Z();return pad}
export const strook=(A,B,pad)=>{pad.M(A[0],A[1]);boog(pad,A);if(hypot(A[6]-B[6],A[7]-B[7])>.3)pad.L(B[6],B[7]);boog(pad,terug(B));pad.Z();return pad};
// lok: vlak met binnenlijnen (plaatsen over de breedte) en een schaduwstrook [kant, deel van de breedte, kleur]
export function lok(c,b,{kleur=PAPIER,lijnen=[-.32,.28],lijnkleur=INKT,dik=2.2,schaduw=null,glans=null,wo=.6,wp=0,t0=.04,t1=.9}={}){
 let s=`<path fill="${kleur}" d="${strook(zij(c,1,b,wo,wp),zij(c,-1,b,wo,wp),new Pad())}"/>`;
 if(schaduw){const[k,f,kl]=schaduw;s+=V(kl,strook(zij(c,k,b,wo,wp),zij(c,k*(1-2*f),b,wo,wp),new Pad()),'stroke="none" ')}
 if(lijnen.length){const p=new Pad();for(const u of lijnen)snede(deel(zij(c,u,b,wo,wp),t0+tussen(0,.12),t1-tussen(0,.14)),dik*tussen(.85,1.25),p,.95,.7);s+=V(lijnkleur,p,'stroke="none" ')}
 if(glans){const[u,w,a=.06,e=.72,kl=PAPIER]=glans;s+=V(kl,snede(deel(zij(c,u,b,wo,wp),a,e),w,new Pad(),.9,.8),'stroke="none" ')}
 return s}
// lokken met een gezamenlijke inktrand
export const lokken=(inhoud,rand=2.3)=>`<g stroke="${INKT}" stroke-width="${rand*2*FAC}" stroke-linejoin="round" paint-order="stroke">${inhoud}</g>`;

// kroeshaar: korte gebogen sneden in rijen die de schedel volgen, alleen waar het licht valt
export function kroes(k,{kleur,dik=.055,hoog=.085,rijen=8,van=.20,tot=1.42,naast=.185,w=3,lang=11,licht=.20,as=[.10,.16],vrij=()=>true}={}){const P=k.P,p=new Pad(),D=k.deel,rx=P.schedelB+dik,ry=P.schedelH+hoog,rz=P.schedelZ+dik,ca=cos(as[1]),sa=sin(as[1]);
 const pt=(t,f)=>{let x=sin(t)*sin(f),y=cos(t),z=sin(t)*cos(f);[y,z]=[y*ca-z*sa,y*sa+z*ca];return k.naarBeeld(x*rx*1.01,.31+hoog*.5+y*ry*1.01,-.10+z*rz*1.01)};
 for(let j=0;j<rijen;j++){const t=van+(tot-van)*j/(rijen-1),n=max(3,Math.round(2*PI*sin(t)*rx/naast));for(let i=0;i<n;i++){const f=(i+(j%2)*.5+tussen(-.12,.12))/n*2*PI,a=pt(t,f),i0=k.ix(a[0],a[1]);if(i0<0||D.toon[i0]<0||D.rand[i0]<4||!k.voor(i0)||D.t[i0]<licht||!vrij(a[0],a[1],i0))continue;
   const b=pt(t,f+.05),c=pt(t+.05,f),l=hypot(b[0]-a[0],b[1]-a[1])||1,m=hypot(c[0]-a[0],c[1]-a[1])||1;if(abs(k.deel.pos[i0*3+2]-0)>9)continue;
   const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[(c[0]-a[0])/m,(c[1]-a[1])/m],g=klem((D.t[i0]-licht)/.35,.55,1.15),L=lang*tussen(.85,1.15)/2,W=w*g*tussen(.85,1.15);
   guts([-1,-.5,0,.5,1].map(q=>[a[0]+u[0]*q*L-v[0]*(1-q*q)*L*.42,a[1]+u[1]*q*L-v[1]*(1-q*q)*L*.42,W]),p)}}
 return V(kleur,p)}

// ---------------------------------------------------------------------------
// 7. STOF: vouwen langs gidskrommen
// ---------------------------------------------------------------------------
// vouwen: n brede lichte sneden, elk met smallere bijsneden in de steunkleur aan de schaduwkant (kant 1 of -1)
export function vouwen(gidsen,n,{w=[6,4],bij=2,licht=PAPIER,half,van=.04,tot=.96,kant=1,stap=.022,schok=.1,t0=[0,.05],t1=[.86,1],plekken}={}){const a=new Pad(),b=new Pad(),m=gidsen.length-1;
 const kr=u=>{const v=klem(u,0,1)*m,j=min(m-1,Math.floor(v)),f=v-j;return gidsen[j].map((p,q)=>[mix(p[0],gidsen[j+1][q][0],f),mix(p[1],gidsen[j+1][q][1],f)])};
 for(let i=0;i<n;i++){const u=plekken?plekken[i]:van+(tot-van)*(i+tussen(-schok,schok))/max(1,n-1),W=mix(w[0],w[1],i/max(1,n-1))*tussen(.8,1.2);
  for(let j=0;j<=bij;j++){const c=kr(u+kant*stap*j*(1+j*.12)),s=tussen(...t0)+j*tussen(.02,.08),e=tussen(...t1)-j*tussen(.04,.14),d=W*[1,.55,.38,.3][j];
   guts([0,.2,.4,.6,.8,1].map(q=>{const p=opKromme(c,s+(e-s)*q);return[p[0],p[1],d]}),j?b:a)}}
 return V(half,b)+V(licht,a)}
// omtrekvlak met een heel licht rafelige, vloeiende rand
export const snijvlak=(kleur,p,{stap=26,ruis=.5}={})=>{const q=punten(p,stap,false).map(a=>a[2]===1?a:[a[0]+tussen(-ruis,ruis),a[1]+tussen(-ruis,ruis)]);return V(kleur,vlak(q,new Pad(),.34))};
// silhouet met een uitgespaarde lijn eromheen, zodat het loskomt van wat erachter zit
export const uitgespaard=(p,rand,{kleur=INKT,dik=5}={})=>`<path fill="${kleur}" stroke="${rand}" stroke-width="${dik*2*FAC}" stroke-linejoin="round" paint-order="stroke" d="${vlak(p,new Pad(),.34)}"/>`;
// contour langs een open lijn, van dun naar dik naar dun
export const contour=(p,dik=2.8,pad=new Pad())=>{const q=punten(p,16),n=q.length-1;return lint(q.map((a,i)=>[a[0],a[1],max(.4,dik*Math.pow(sin(PI*klem(i/n,.03,.97)),.45))]),pad)};

// opengeslagen boek, midden van de rug op (cx,y0); b = breedte van een blad, h = hoogte, bol = welving van de bladen
//  geeft {svg, regel(kant,t0,t1,v): punten op het blad} zodat elke denker er iets eigens op kan snijden
export function boek(cx,y0,b,h,{steun,bol=9,zak=7,kaft=INKT,snede=2}={}){
 // punt op een blad: kant -1 links, 1 rechts; t = 0 bij de rug, 1 aan de buitenkant; v = 0 boven, 1 onder
 const op=(s,t,v)=>[cx+s*(t*b+v*t*3),y0+v*h+zak*(1-t)*(1-t)*(1-t)*1.6-bol*sin(PI*Math.pow(t,.72))+t*4];
 const rand=(s,v,n=6)=>Array.from({length:n+1},(_,i)=>op(s,i/n,v)),uit=[],blad=(s,p,dy=0)=>{const a=rand(s,0),c=rand(s,1).reverse();a[0][2]=a[6][2]=c[0][2]=c[6][2]=1;return vlak([...a,...c].map(q=>[q[0],q[1]+dy,q[2]]),p)};
 const k=new Pad(),e=[...rand(-1,0).reverse(),...rand(1,0).slice(1)],o=[...rand(1,1).reverse(),...rand(-1,1).slice(1)];
 uit.push(V(kaft,vlak([[cx-b-8,e[0][1]-4,1],...e.slice(1,-1).map(q=>[q[0],q[1]-4]),[cx+b+8,e[12][1]-4,1],[cx+b+11,o[0][1]+10,1],...o.slice(1,-1).map(q=>[q[0],q[1]+11]),[cx-b-11,o[12][1]+10,1]],k)));
 for(let i=snede;i>0;i--)uit.push(V(i%2?steun:PAPIER,blad(1,blad(-1,new Pad(),i*2.6),i*2.6)));
 uit.push(V(PAPIER,blad(1,blad(-1,new Pad()))));
 const r=new Pad();strook([...op(1,0,0),...op(1,.10,.3),...op(1,.10,.7),...op(1,0,1)],[...op(1,0,0),...op(1,0,.3),...op(1,0,.7),...op(1,0,1)],r);uit.push(V(steun,vlak([[...op(1,0,0),1],op(1,.12,0),[...op(1,.16,0),1],op(1,.11,.5),[...op(1,.17,1),1],op(1,.1,1),[...op(1,0,1),1]])));
 uit.push(V(INKT,lint([[...op(1,0,0),1.2],[...op(1,0,.5),3],[...op(1,0,1),1.6]])));
 return{svg:uit.join(''),op,
  // tekstregels: n regels tussen v0 en v1, van t0 tot t1, in korte sneden als woorden
  regels:(s,t0,t1,v0,v1,n,{kleur=INKT,dik=2.2,woord=[.14,.30],open=.045,laatste=.6}={})=>{const p=new Pad();for(let i=0;i<n;i++){const v=n>1?v0+(v1-v0)*i/(n-1):v0,e=i===n-1?t0+(t1-t0)*laatste:t1;let t=t0;while(t<e-.03){const u=min(e,t+tussen(...woord)*(t1-t0)*2);lint([[...op(s,t,v),dik*.8],[...op(s,(t+u)/2,v),dik],[...op(s,u,v),dik*.7]],p);t=u+open}}return V(kleur,p)}}}
// hoefijzerboog met gestreepte wigstenen op twee zuilen, zoals in de moskee van Cordoba; voet = hoogte van de dekplaten
export function hoefijzer(cx,cy,r,dik,voet,{kleur=PAPIER,lijn=INKT,n=25,lijndik=2.2,onder=486}={}){const p=new Pad(),q=new Pad(),R=r+dik,e=Math.asin((voet-cy)/r),f=Math.asin((voet-cy)/R),a0=PI-e,a1=2*PI+e,pt=(a,s)=>[cx+cos(a)*s,min(voet,cy+sin(a)*s)];
 for(let i=0;i<n;i+=2){const x=a0+(a1-a0)*(i+.08)/n,y=a0+(a1-a0)*(i+.92)/n,z=(x+y)/2,u=tussen(-.8,.8);p.M(...pt(x,r+2.6)).L(...pt(x,R-2.4+u)).Q(...pt(z,R-1.4),...pt(y,R-2.4-u)).L(...pt(y,r+2.6)).Q(...pt(z,r+3),...pt(x,r+2.6)).Z()}
 const bg=(s,w,h)=>{const l=[];for(let i=0;i<=12;i++){const a=PI-h+(PI+2*h)*i/12;l.push([cx+cos(a)*s,cy+sin(a)*s,w])}lint(l,q)};bg(r,lijndik,e);bg(R,lijndik*.8,f);
 for(const s of[-1,1]){const x=cx+s*(cos(e)*r+cos(f)*R)/2,b=(cos(f)*R-cos(e)*r)/2+4;
  poly([[x-b,voet],[x+b,voet],[x+b,voet+5],[x-b,voet+5]],q);poly([[x-b+1,voet+7],[x+b-1,voet+7],[x+b-6,voet+25],[x-b+6,voet+25]],p);poly([[x-b+5,voet+26],[x+b-5,voet+26],[x+b-5,voet+30],[x-b+5,voet+30]],q);
  poly([[x-b+7,voet+32],[x-1,voet+32],[x-1,onder],[x-b+7,onder]],p);poly([[x+2,voet+30],[x+b-7,voet+30],[x+b-7,onder],[x+2,onder]],q)}
 return V(kleur,p)+V(lijn,q)}
// penning met een Grieks profiel
export function penning(x,y,r,steun){const z=p=>p.map(q=>[x+q[0]*r,y+q[1]*r,q[2]]);
 return cirkel(steun,x,y,r)+cirkel(INKT,x,y,r,1.8)+V(INKT,vlak(z([[-.26,-.56],[-.40,-.26],[-.58,.04,1],[-.44,.10],[-.50,.24],[-.52,.46],[-.30,.74,1],[-.04,.56],[.04,.80],[.10,.88,1],[.50,.74,1],[.40,.42],[.52,.10],[.56,-.24],[.36,-.58],[.04,-.70]])))+V(PAPIER,snede([-.18,-.42,.10,-.44,.22,-.20,.06,.10].map((v,i)=>i%2?y+v*r:x+v*r),2.2,snede([-.22,.36,-.10,.44,.02,.36,.10,.20].map((v,i)=>i%2?y+v*r:x+v*r),2,new Pad())))}

// ---------------------------------------------------------------------------
// 8. ACHTERGROND: een krans van gelijke sneden om het hoofd
// ---------------------------------------------------------------------------
// n sneden op twee ovalen (cx,cy,rx,ry), van hoek a0 naar a1 (graden, 270 = boven); vrij(x,y) houdt plekken open
export function krans(kleur=PAPIER,{cx=200,cy=186,rx=134,ry=150,buiten=1.30,n=13,a0=158,a1=382,w=4.2,lang=[34,50],vrij=()=>true}={}){const pad=new Pad();
 for(let i=0;i<n;i++){const f=i%2?buiten:1,a=(a0+(a1-a0)*(i+.5+tussen(-.12,.12))/n)*PI/180,X=rx*f,Y=ry*(f>1?1+(f-1)*.72:1),L=tussen(...lang)*(f>1?1.12:1)/hypot(X*sin(a),Y*cos(a))/2;
  const p=[-1,-.5,0,.5,1].map(q=>[cx+X*cos(a+q*L),cy+Y*sin(a+q*L),w]);if(p.some(q=>q[0]<6||q[0]>394||q[1]<7||q[1]>474||!vrij(q[0],q[1])))continue;guts(p,pad)}
 return V(kleur,pad)}
