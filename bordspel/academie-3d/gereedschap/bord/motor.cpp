// Tekent de treden, de Bibliotheek en wat erop staat vanuit de camera van het spel. Elk beeldpunt krijgt afstand, richting,
// licht, schaduw in hoeken, een soort (hout, papier, blad ...) en een plaats voor patronen. schilder.py maakt er waterverf van.
// Dezelfde manier van werken als bij de portretten: vormen als afstandsfuncties, licht van linksboven.
//   ./motor camera.json uit.bin soort x0 y0 x1 y1 schaal     soort: 1 plekken, 2 tekenblad, 3 voorwerpen
#include <bits/stdc++.h>
#include <omp.h>
using namespace std; typedef float F;
struct V{F x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,F s){return{a.x*s,a.y*s,a.z*s};} static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};} static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline F len(V a){return sqrtf(dot(a,a));} static inline V eenh(V a){F l=len(a);return l>1e-9f?a*(1/l):V{0,0,0};}
static inline F klem(F v,F a,F b){return v<a?a:v>b?b:v;} static inline F mix(F a,F b,F t){return a+(b-a)*t;}
static inline F glad_(F a,F b,F v){F t=klem((v-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline F smin(F a,F b,F k){F h=k-fabsf(a-b);return h<=0?min(a,b):min(a,b)-h*h/k*.25f;}
static inline F smax(F a,F b,F k){return -smin(-a,-b,k);}
static inline F doos(V p,V c,V h,F r=0){V q{fabsf(p.x-c.x)-h.x+r,fabsf(p.y-c.y)-h.y+r,fabsf(p.z-c.z)-h.z+r};V m{max(q.x,0.f),max(q.y,0.f),max(q.z,0.f)};return len(m)+min(max(q.x,max(q.y,q.z)),0.f)-r;}
static inline F kap(V p,V a,V b,F ra,F rb){V q=b-a,w=p-a;F h=klem(dot(w,q)/dot(q,q),0,1);return len(w-q*h)-mix(ra,rb,h);}
static inline F cil(V p,F y0,F y1,F r){F a=sqrtf(p.x*p.x+p.z*p.z)-r,b=max(y0-p.y,p.y-y1);return min(max(a,b),0.f)+sqrtf(max(a,0.f)*max(a,0.f)+max(b,0.f)*max(b,0.f));}
static inline F ell(V p,V c,V r){V a{(p.x-c.x)/r.x,(p.y-c.y)/r.y,(p.z-c.z)/r.z};F k0=len(a);V b{a.x/r.x,a.y/r.y,a.z/r.z};F k1=len(b);return k1<1e-6f?-min(r.x,min(r.y,r.z)):k0*(k0-1)/k1;}
static inline V dY(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x+s*p.z,p.y,-s*p.x+c*p.z};} static inline V dX(V p,F a){F c=cosf(a),s=sinf(a);return{p.x,c*p.y-s*p.z,s*p.y+c*p.z};} static inline V dZ(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x-s*p.y,s*p.x+c*p.y,p.z};}
static inline uint32_t hs(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);} static inline F h1(int x,int y,int z){return (hs(x,y,z)&0xffffff)/16777216.f;}
static inline F ruis(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F x=p.x-X,y=p.y-Y,z=p.z-Z;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 F a=mix(mix(h1(X,Y,Z),h1(X+1,Y,Z),x),mix(h1(X,Y+1,Z),h1(X+1,Y+1,Z),x),y),b=mix(mix(h1(X,Y,Z+1),h1(X+1,Y,Z+1),x),mix(h1(X,Y+1,Z+1),h1(X+1,Y+1,Z+1),x),y);return mix(a,b,z)*2-1;}
// ---- maten van het bord, dezelfde als in src/scene/maten.js
const F STAP=1.15f,DIEP=2.15f,TUSSEN=2.42f,LI=-8.05f,RE=6.3f,HD=DIEP/2; static inline F rijY(int r){return(2-r)*STAP;} static inline F rijZ(int r){return(r-1)*DIEP;}
const V TOREN{8.55f,0,-2.75f}, BAK{8.55f,0,-.15f};
struct R{F d=9e9f;int id=0;F u=0,v=0;int deel=0;};
static inline void mn(R&a,F d,int id,F u=0,F v=0,int deel=0){if(d<a.d){a.d=d;a.id=id;a.u=u;a.v=v;a.deel=deel;}}
static int SOORT=1;
// soorten: 1-3 vloer per rij, 4-6 muur per rij, 7 hout, 8 donker hout, 9 binnenkant van een kast, 10-17 boekruggen, 20 lucht, 21 papier, 22 lichte steen,
// 23 loof, 24 licht loof, 25 inkt, 26 messing, 27 loper, 29 pot, 30 zee, 31 land, 32 lijst, 33 bord met de naam, 34 zijwand, 35 plint, 36 kussen, 37 veer, 38 zegel
// 50-52 rand van een naambord per rij, 40 torenmuur, 41 koepel, 42 dakje, 43 donkere poort, 44 rand van de bak, 45 bak, 46 plein, 47 glijbaan, 48 voet van de toren
static void boekenrij(R&a,V q,F half,F hoog,F zv,int zaad){ // q: x van -half tot half, y vanaf de plank, zv = voorkant
 F w=.054f;int i=floorf((q.x+half)/w);int n=(int)floorf(2*half/w);if(i<0||i>=n)i=klem(i,0,n-1);
 for(int k=max(0,i-1);k<=min(n-1,i+1);k++){uint32_t h=hs(k,zaad,7);F r1=(h&255)/255.f,r2=((h>>8)&255)/255.f,r3=((h>>16)&255)/255.f;if(r3<.07f)continue;F hh=hoog*(.70f+.26f*r1),x=-half+(k+.5f)*w;F sch=(r3>.90f&&k>0&&k<n-1)?.13f:0;V p=q-V{x,0,0};if(sch)p=dZ(p,sch);
  F d=doos(p,{0,hh*.5f,zv-.075f-.012f*r2},{w*.46f,hh*.5f,.075f},.008f);mn(a,d,10+(int)(r2*7.99f),p.x/w,p.y/hh,1000+zaad*64+k);}}
static void stapel(R&a,V q,int n,int zaad,F b=.17f){F y=0;for(int i=0;i<n;i++){F h=.040f+.016f*h1(i,zaad,3),w=b*(1-.10f*i+.08f*h1(i,zaad,5));V p=dY(q-V{.02f*(h1(i,zaad,9)-.5f),y+h*.5f,0},.35f*(h1(i,zaad,11)-.5f));F d=min(doos(p,{0,h*.5f-.005f,0},{w,.005f,.085f},.003f),doos(p,{0,-h*.5f+.005f,0},{w,.005f,.085f},.003f));d=min(d,doos(p,{0,0,.080f},{w,h*.5f,.006f},.003f));mn(a,d,10+(int)(h1(i,zaad,1)*7.99f),0,0,3000+zaad*16+i);mn(a,doos(p,{0,0,-.006f},{w-.008f,h*.5f-.008f,.076f}),21,0,0,3008+zaad*16+i);y+=h;}}
static void lamp(R&a,V q){mn(a,min(cil(q,0,.025f,.075f),kap(q,{0,.02f,0},{0,.27f,0},.012f,.010f)),26,0,0,401);F r=sqrtf(q.x*q.x+q.z*q.z);F t=klem((q.y-.23f)/.14f,0,1);mn(a,smax((r-mix(.105f,.050f,t))*.85f,max(.23f-q.y,q.y-.37f),.01f),36,0,0,402);}
static void globe(R&a,V q,F R_){V c{0,R_*1.75f,0};F g=len(q-c)-R_;V v=dZ(q-c,.35f)*(1/R_);F n=ruis(v*2.1f+V{3,1,7})+.5f*ruis(v*4.3f+V{1,5,2});mn(a,g,n>.08f?31:30,atan2f(v.x,v.z),v.y,410);F rg=sqrtf((q.x-c.x)*(q.x-c.x)+(q.y-c.y)*(q.y-c.y))-R_*1.13f;mn(a,sqrtf(rg*rg+(q.z-c.z)*(q.z-c.z))-R_*.055f,26,0,0,411);mn(a,min(cil(q,0,R_*.14f,R_*.60f),kap(q,{0,R_*.1f,0},{0,R_*.62f,0},R_*.10f,R_*.08f)),7,0,0,412);}
static void veer(R&a,V q,F s){ // inktpot met een veer erin
 mn(a,min(smax(doos(q,{0,.045f*s,0},{.055f*s,.045f*s,.055f*s},.016f*s),-1.f,.01f),cil(q,.085f*s,.115f*s,.026f*s)),25,0,0,420);V A{0,.09f*s,0},B{.13f*s,.50f*s,-.03f*s};V d=eenh(B-A);F t=dot(q-A,d)/len(B-A);V m=A+(B-A)*klem(t,0,1);F buig=.03f*s*sinf(3.1416f*klem(t,0,1));V w=q-m-V{buig,0,0};F br=.040f*s*sinf(3.1416f*powf(klem((t-.22f)/.80f,0,1),.75f));
 V zij{d.y,-d.x,0};F a1=dot(w,zij),a2=w.z;mn(a,(sqrtf(powf(max(fabsf(a1)-br,0.f),2)+a2*a2)-.005f*s+max(0.f,(fabsf(t-.5f)-.5f)*.5f*s))*.8f,37,a1/(.04f*s),t,421);}
static void kaars(R&a,V q){mn(a,min(cil(q,0,.02f,.07f),cil(q,.02f,.05f,.030f)),26,0,0,430);mn(a,cil(q,.04f,.21f,.022f),21,0,0,431);V v=q-V{0,.245f,0};mn(a,ell(v,{0,0,0},{.014f,.034f,.014f}),36,0,0,432);}
static void struik(R&a,V q,F s,int zaad,F hoog=1){ // bolle struik of kroon van een boom
 F d=9;for(int i=0;i<7;i++){V c{s*.55f*(h1(i,zaad,2)-.5f)*2*.75f,s*hoog*(.35f+.62f*h1(i,zaad,3)),s*.30f*(h1(i,zaad,4)-.5f)};d=smin(d,ell(q,c,{s*(.36f+.14f*h1(i,zaad,5)),s*(.32f+.12f*h1(i,zaad,6)),s*.34f}),s*.10f);}F n=ruis(q*(9/s*.22f)+V{(F)zaad,0,0});d+=.030f*s*ruis(q*(26*.22f/s)+V{(F)zaad,3,1});mn(a,d*.8f,n+.6f*(q.y/s-.6f)>.10f?24:23,0,0,500+zaad);}
static void pot(R&a,V q,F s,int zaad){F r=mix(.62f,.95f,klem(q.y/(.9f*s),0,1))*s*.62f;mn(a,smax((sqrtf(q.x*q.x+q.z*q.z)-r)*.9f,max(-q.y,q.y-.82f*s),.01f),29,0,0,520+zaad);mn(a,cil(q,.72f*s,.90f*s,.64f*s),29,0,0,540+zaad);}
static void cipres(R&a,V q,F h){F t=klem(q.y/h,0,1);F r=h*.155f*powf(sinf(3.1416f*powf(klem(t*.93f+.05f,0,1),.62f)),.9f);F d=(sqrtf(q.x*q.x+q.z*q.z)-r)*.55f;d=max(d,max(-q.y,q.y-h));d+=.012f*ruis(q*14.f);mn(a,d,ruis(q*7.f)+1.2f*q.x/h>.12f?24:23,0,0,560);}
// ---- bord met de naam van de rij: een open boek, een vel op een schrijfplank of een tekstballon. p.y loopt langs het bord omhoog.
// Het wordt los getekend (naam0 tot naam2), want in het spel staat het voor de tekening.
const F BB=.865f,BH=1.28f;
static void naambord(R&a,V p,int r){
 F y=p.y-BH*.5f;F rand=.030f;
 if(r==0){ // open boek: twee bladzijden die naar de rug toe buigen
  F x=fabsf(p.x);F bol=.045f*sinf(3.1416f*klem(1-x/BB,0,1)*.9f)-.02f*(1-klem(x/.10f,0,1));F top=BH*.5f-.025f*sinf(3.1416f*klem(x/BB,0,1));F d2=max(x-BB,max(y-top,-BH*.5f+.012f-y+0*x));mn(a,smax(d2,fabsf(p.z-bol)-.022f,.006f)*.85f,33,p.x/BB,y/(BH*.5f),600);mn(a,doos(p,{0,BH*.5f-.01f,-.035f},{BB+.055f,BH*.5f+.04f,.020f},.03f),50,0,0,601);}
 else if(r==1){ // vel papier met een omgekrulde hoek op een schrijfplank
  F hk=(p.x-BB+.22f)+(BH*.5f-.22f-y)*-1.f;F bol=.018f*sinf(p.x*3.f)+.10f*powf(max(0.f,(p.x-BB+.30f)+(y-BH*.5f+.30f)),2)*1.6f;mn(a,smax(max(fabsf(p.x)-BB+.015f,fabsf(y)-BH*.5f+.03f),fabsf(p.z-.034f-bol)-.010f,.004f)*.8f,33,p.x/BB,y/(BH*.5f),610);mn(a,doos(p,{0,BH*.5f,0},{BB+.055f,BH*.5f+.04f,.022f},.03f),51,0,0,611);(void)hk;}
 else{ // tekstballon, uitgesneden uit papier, op een standaard
  V b{p.x,y-.03f,0};F d2=len(V{max(fabsf(b.x)-BB+.26f,0.f),max(fabsf(b.y)-BH*.5f+.28f,0.f),0})-.23f;F st=max(max((p.x+.44f)-.30f*(y+BH*.5f+.10f)-.10f,-(p.x+.56f)-.02f*(y)),-(y+BH*.5f+.07f));st=max(st,y+.30f);d2=smin(d2,st,.03f);mn(a,smax(d2,fabsf(p.z)-.022f,.008f),33,p.x/BB,y/(BH*.5f),620);mn(a,smax(d2-.052f,fabsf(p.z+.03f)-.018f,.008f),52,0,0,621);}
 (void)rand;}
// ---- Lezen: leeszaal met hoge vensters tussen boekenkasten
static inline F boog(F u,F y,F b,F voet,F top){F c=top-b;return y<c?max(fabsf(u)-b,voet-y):sqrtf(u*u+(y-c)*(y-c))-b;}
static void lezen(R&a,V q,int zaad){
 F u0=(q.x)/TUSSEN;int bay=klem(roundf(u0),-3,2);F u=q.x-bay*TUSSEN;F ab=boog(u,q.y,.47f,.31f,1.02f);if(bay<-2)ab=9;
 mn(a,max(max(q.z+HD,-ab),max(q.y-1.15f,-q.z-HD-.30f)),4,q.x,q.y,4);if(bay>=-2){mn(a,max(max(q.z+HD+.14f,-q.z-HD-.24f),ab-.05f),20,u,q.y,20);mn(a,max(fabsf(ab-.012f)-.030f,max(q.z+HD-.030f,-q.z-HD-.13f)),32,0,0,41);F roe=min(fabsf(u),min(fabsf(q.y-.55f),fabsf(q.y-.80f)))-.011f;mn(a,max(max(roe,ab),fabsf(q.z+HD+.09f)-.012f),32,0,0,42);}
 mn(a,doos(q,{-.875f,1.115f,-HD+.03f},{7.18f,.035f,.055f},.012f),32,0,0,43);
 int j=klem(roundf((q.x+1.21f)/TUSSEN),-3,3);F bx=j*TUSSEN-1.21f;{F bh=.30f;V p=q-V{bx,0,0};F D=doos(p,{0,.53f,-HD+.12f},{bh,.53f,.12f},.008f);if(D>a.d)goto kastklaar;if(D>.06f){mn(a,D,7);goto kastklaar;}
  F y=p.y-.05f;int k=klem(floorf(y/.248f),0,3);F yy=y-k*.248f;F in=max(max(fabsf(p.x)-bh+.030f,fabsf(yy-.126f)-.110f),-(p.z+HD-.022f));mn(a,max(D,-in),7,p.x,p.y,70+j);if(in<.02f)mn(a,max(D,p.z+HD-.030f),9,0,0,80+j);R b;boekenrij(b,{p.x,yy-.016f,p.z},bh-.034f,.205f,-HD+.205f,40+j*4+k);if(b.d<a.d){b.d*=.75f;a=b;}
  mn(a,doos(p,{0,1.075f,-HD+.13f},{bh+.035f,.022f,.145f},.008f),7,0,0,90+j);}
 kastklaar:;
 if(bay>=-2){V p=q-V{bay*TUSSEN,0,0};F B=doos(p,{0,.13f,-HD+.12f},{.86f,.13f,.13f},.01f);mn(a,B,7,p.x,p.y,100+bay);mn(a,doos(p,{0,.268f,-HD+.125f},{.88f,.013f,.145f},.006f),7,0,0,110+bay);if(B<.5f){mn(a,doos(p,{0,.295f,-HD+.13f},{.50f,.022f,.105f},.02f),36,0,0,120+bay);F s=hs(bay,zaad,1)&1?1:-1;if((bay+4)%2)lamp(a,p-V{-s*.70f,.281f,-HD+.12f});else globe(a,p-V{s*.70f,.281f,-HD+.13f},.092f);}}
 if(q.x<-6.35f){V p=q-V{-7.15f,0,-HD+.12f};F y=p.y-.05f;int k=klem(floorf(y/.248f),0,3);F yy=y-k*.248f;F D=doos(p,{0,.53f,0},{.80f,.53f,.12f},.008f);F in=max(max(fabsf(p.x)-.77f,fabsf(yy-.126f)-.110f),-(p.z+.098f));mn(a,max(D,-in),7,0,0,130);if(in<.02f)mn(a,max(D,p.z+.09f),9,0,0,131);R b;boekenrij(b,{p.x,yy-.016f,p.z},.76f,.205f,.085f,140+k);if(b.d<a.d){b.d*=.75f;a=b;}}
 // loper op de vloer, waar de denkers voor staan
 mn(a,doos(q,{.03f,.004f,.62f},{5.86f,.010f,.34f},.006f),27,q.x-.03f,q.z-.62f,27);
}
// ---- Schrijven: atelier met vellen die te drogen hangen boven een lange schrijftafel
static void schrijven(R&a,V q){
 mn(a,q.z+HD,5,q.x,q.y,5);int bay=klem(roundf(q.x/TUSSEN),-3,2);F u=q.x-bay*TUSSEN;
 F yl=1.055f-.045f*(1-powf(u/1.21f,2));mn(a,(sqrtf(powf(q.y-yl,2)+powf(q.z+HD-.075f,2))-.006f)*.9f,8,0,0,200);
 for(int k=-1;k<2;k++){F c=k*.86f,b=k?.205f:.49f,o=k?.60f+.05f*h1(bay,k,1):.415f;F sch=.045f*(h1(bay,k,2)-.5f);V p=dZ(q-V{bay*TUSSEN+c,yl-.01f,-HD+.075f},sch);F golf=.016f*sinf(p.x*7+bay*2+k)*klem(-p.y*2,0,1)+.03f*powf(klem((-p.y-(yl-o)+.10f)*6,0,1),2);F H_=yl-o;mn(a,smax(max(fabsf(p.x)-b,fabsf(p.y+H_*.5f)-H_*.5f),fabsf(p.z-golf)-.005f,.003f)*.8f,21,p.x/b,-p.y/H_,210+(bay+3)*4+k);
  for(F s:{-1.f,1.f})mn(a,doos(p,{s*b*.72f,-.005f,.0f},{.011f,.030f,.013f},.004f),7,0,0,250);}
 F D=doos(q,{.03f,.325f,-HD+.17f},{6.12f,.018f,.175f},.008f);mn(a,D,7,q.x,q.z,260);mn(a,doos(q,{.03f,.262f,-HD+.13f},{6.05f,.045f,.125f},.004f),8,q.x,q.y,261);{F s=fabsf(fmodf(q.x+TUSSEN*10+.605f,1.21f)-.605f);mn(a,max(max(s-.026f,q.y-.23f),fabsf(q.z+HD-.27f)-.028f)*.9f,7,0,0,262);mn(a,max(max(s-.026f,q.y-.23f),fabsf(q.z+HD-.05f)-.028f)*.9f,8,0,0,263);}
 if(q.y<.95f&&q.z<-.55f){V p=q-V{bay*TUSSEN,.343f,-HD+.16f};mn(a,doos(dY(p-V{.0f,.004f,.03f},.06f),{0,0,0},{.27f,.004f,.10f}),21,.2f+p.x,.5f+p.z,270);veer(a,p-V{.63f,0,.01f},.92f);if((bay+4)%2){V w=dY(p-V{-.62f,.036f,.01f},.12f);mn(a,kap(w,{-.15f,0,0},{.15f,0,0},.034f,.034f),21,0,0,274);mn(a,max(sqrtf(w.y*w.y+w.z*w.z)-.038f,fabsf(w.x)-.016f),38,0,0,275);}else kaars(a,p-V{-.62f,0,0});}
 {int j=klem(roundf((q.x+1.21f)/TUSSEN),-2,3);V p=q-V{j*TUSSEN-1.21f,.343f,-HD+.16f};if(len(p)<1.f){if((j+4)%3==0)kaars(a,p-V{.05f,0,0});else if((j+4)%3==1){mn(a,doos(p,{0,.05f,0},{.12f,.05f,.085f},.01f),21,0,0,280);mn(a,doos(p,{0,.052f,.0f},{.028f,.054f,.090f},.006f),38,0,0,281);}else veer(a,p-V{-.03f,0,.02f},1.05f);}}
 if(q.x<-6.2f){V p=q-V{-7.55f,0,-.72f};mn(a,doos(p,{0,.36f,0},{.34f,.022f,.24f},.01f),7,0,0,290);for(F s:{-1.f,1.f})for(F t:{-1.f,1.f})mn(a,kap(p,{s*.28f,0,t*.18f},{s*.28f,.35f,t*.18f},.020f,.020f),7,0,0,291);veer(a,p-V{.02f,.382f,.02f},1.75f);}
}
// ---- Spreken: zuilengang met treden, uitkijkend op een tuin
static void spreken(R&a,V q){
 F z=q.z+HD;mn(a,max(z,q.y-.31f),6,q.x,q.y,6);mn(a,max(max(z,1.03f-q.y),-z-.3f),6,q.x,q.y,61);mn(a,max(z+.36f,.05f-q.y),20,q.x,q.y,21);mn(a,max(max(q.y-.09f,z+.02f),-z-.40f),19,q.x,q.z,19);
 mn(a,doos(q,{-.875f,.315f,-HD-.02f},{7.18f,.022f,.075f},.01f),22,0,0,300);mn(a,doos(q,{-.875f,1.085f,-HD+.02f},{7.18f,.062f,.075f},.012f),22,0,0,301);
 mn(a,doos(q,{.03f,.06f,-HD+.20f},{6.12f,.06f,.20f},.018f),6,q.x,q.z,302);mn(a,doos(q,{.03f,.16f,-HD+.10f},{6.12f,.055f,.10f},.016f),6,q.x,q.z,303);
 int j=klem(roundf((q.x+1.21f)/TUSSEN),-3,3);{V p=q-V{j*TUSSEN-1.21f,0,-HD+.09f};F r=sqrtf(p.x*p.x+p.z*p.z);if(r<.6f){F th=atan2f(p.x,p.z);F R_=.118f-.018f*klem(q.y,0,1)-.0075f*(.5f+.5f*cosf(th*14));mn(a,max((r-R_)*.8f,max(-q.y,q.y-.93f)),22,th,q.y,310+j);mn(a,cil(p,.20f,.25f,.150f),22,0,0,320+j);mn(a,cil(p,.25f,.285f,.136f),22,0,0,330+j);F t=klem((q.y-.90f)/.075f,0,1);mn(a,max((r-mix(.105f,.165f,t))*.7f,max(.90f-q.y,q.y-.975f)),22,0,0,340+j);mn(a,doos(p,{0,1.0f,0},{.175f,.028f,.115f},.006f),22,0,0,350+j);mn(a,doos(p,{0,.17f,0},{.17f,.035f,.12f},.006f),22,0,0,355+j);}else mn(a,r-.4f,22);}
 // tuin achter de zuilen
 {int bay=klem(roundf(q.x/TUSSEN),-3,2);V p=q-V{bay*TUSSEN,.08f,-HD-.22f};if(q.z<-HD+.05f){cipres(a,p-V{-.80f,0,.02f},.84f+.10f*h1(bay,8,1));if((bay+4)%2)cipres(a,p-V{.86f,0,-.02f},.70f);else struik(a,p-V{.80f,.10f,.0f},.36f,bay+40,1.1f);struik(a,p-V{.58f,.0f,.08f},.22f,bay+20,1.f);struik(a,p-V{-.52f,.0f,.09f},.17f,bay+30,.9f);}}
 {int bay=klem(roundf(q.x/TUSSEN),-3,2);F s=(bay+4)%2?1:-1;V p=q-V{bay*TUSSEN+s*.93f,0,-HD+.52f};if(len(p)<.9f&&bay>-3){pot(a,p,.155f,bay);struik(a,p-V{0,.13f,0},.150f,bay+5,1.05f);}}
 if(q.x<-6.2f){V p=q-V{-7.62f,0,-.60f};mn(a,smin(kap(p,{0,0,0},{.05f,.42f,0},.050f,.034f),kap(p,{.05f,.42f,0},{.22f,.70f,0},.030f,.018f),.03f),8,0,0,360);struik(a,p-V{.12f,.42f,0},.42f,71,.8f);}
 {int k=klem(roundf((q.x+1.21f)/TUSSEN),-3,3);V p=q-V{k*TUSSEN-1.21f+.17f,.80f,-HD+.12f};if(len(p)<.6f&&(k+4)%2)struik(a,V{p.x,p.y,p.z},.165f,k+60,1.2f);}
 // enkele bladeren op de stenen
 for(int i=0;i<9;i++){F x=-5.6f+1.38f*i+.6f*(h1(i,6,1)-.5f),zz=.30f+.62f*h1(i,6,2);V p=dY(q-V{x,.008f,zz},6.28f*h1(i,6,3));F w=.030f*(1-powf(p.x/.075f,2));mn(a,max(max(fabsf(p.z)-max(w,0.f),fabsf(p.x)-.075f),fabsf(p.y)-.004f)*.7f,23+(i%2),0,0,370+i);}
}
// ---- een kleed over een trede: achteraan hangt het in plooien, op de vloer ligt het glad, vooraan een zoom
static void kleed(R&a,V q,int r){F x=q.x+r*7.3f;F X=x*2.9f+1.3f*ruis({x*.62f,(F)r,0})+.25f*ruis({x*1.8f,q.y*.7f,1.f*r});F pl=1-powf(fabsf(cosf(X)),1.7f);F A=(.105f+.035f*ruis({x*.9f,2.f*r,3}))*(.72f+.28f*klem(1.15f-q.y,0,1))*(r?1-.94f*glad_(.62f,.98f,q.y):1);F w=(q.z+HD-A*pl)*.50f;w=max(w,q.y-(r?1.11f:1.15f));
 F vl=q.y-.010f-.008f*ruis({x*.7f,q.z*.9f,1})-.010f*powf(max(0.f,1-fabsf(ruis({x*.50f+q.z*.35f,q.z*.45f-x*.10f,9})*3.4f)),5);F d=smin(w,vl*.85f,.15f);d=smax(d,q.z-HD-.010f,.02f);mn(a,d,4+r,q.x,q.z<-HD+.30f?q.y:-q.z,4+r);
 F gz=.020f*sinf(x*2.6f+r)+.008f*sinf(x*6.1f+2*r);F zo=smax(fabsf(q.z-HD-.022f-gz*klem(-q.y*6,0,1))-.013f,max(q.y-.012f,-(q.y+.20f+.012f*sinf(x*1.7f+r))),.012f);mn(a,zo*.8f,4+r,q.x,-HD+q.y,50+r);}
// ---- Schetsboek: een gevouwen blad papier, met een zachte vouw onderaan de muur
static void papierblad(R&a,V q,int r){F w=q.z+HD-.006f*ruis({q.x*.7f,q.y*1.5f,(F)r});w=max(w,q.y-(r?1.11f:1.15f));F vl=q.y-.004f*ruis({q.x*.6f,q.z*.9f,(F)r+4});F d=smin(w,vl,.10f);mn(a,max(d*.95f,q.z-HD-.012f),4+r,q.x,q.z<-HD+.16f?q.y:-q.z,4+r);}
// ---- de Bibliotheek, het plein en de bak
static void toren(R&a,V w){V q=w-TOREN;F r=sqrtf(q.x*q.x+q.z*q.z);F grens=doos(w,{8.55f,1.7f,-.3f},{2.5f,2.0f,4.2f});if(grens>a.d)return;
 {F pl=max(q.y+.005f,max(fabsf(w.x-8.6f)-2.375f,fabsf(w.z)-3.975f));mn(a,pl,46,w.x,w.z,460);}if(grens>.4f){mn(a,grens,46,w.x,w.z,460);return;}
 {V b=w-BAK;F d2=len(V{max(fabsf(b.x)-1.85f,0.f),0,max(fabsf(b.z)-.42f,0.f)})-.30f;mn(a,max(d2,b.y-.055f)*.9f,44,0,0,440);F d3=len(V{max(fabsf(b.x)-1.80f,0.f),0,max(fabsf(b.z)-.37f,0.f)})-.24f;if(d3<0&&b.y<.075f)mn(a,max(d3,b.y-.062f),45,b.x,b.z,450);}
 if(r>2.6f&&q.y<3.8f)return;F th=atan2f(q.x,q.z);
 {F t=klem(q.y/.16f,0,1);mn(a,max((r-mix(1.72f,1.62f,t))*.95f,q.y-.16f),48,th,r,480);mn(a,max(r-1.45f,q.y-.24f),48,th,r,481);}
 const int N=14;F bt=6.2832f/N;int k=roundf(th/bt);F u=(th-k*bt)*1.28f;F ab=boog(u,q.y,.185f,.52f,1.52f);bool poort=abs(k)<=0;if(poort)ab=9;F muur=max((r-1.28f)*.95f,q.y-1.90f);mn(a,max(muur,-max(ab,1.17f-r)),40,u,q.y,400);
 if(!poort&&r<1.40f&&r>1.0f){mn(a,max(max(fabsf(ab-.010f)-.024f,r-1.305f),q.y-1.9f),32,0,0,403);F yy=q.y-.56f;int pl=klem(floorf(yy/.235f),0,3);R b;F y2=yy-pl*.235f;boekenrij(b,{u,y2-.012f,r-1.28f},.165f,.195f,-.035f,300+(k+20)*5+pl);if(ab<.02f){if(b.d<a.d){b.d*=.7f;a=b;}mn(a,max(max(ab,fabsf(y2-.226f)-.010f),r-1.245f),7,0,0,404);mn(a,max(ab,r-1.175f),9,0,0,405);}}
 F weg=(q.z>0&&q.y<1.30f)?.52f-fabsf(q.x):-9.f; // niet door de poort
 {F v=fabsf(fabsf(u)-bt*1.28f*.5f);mn(a,max(max(max(v-.038f,r-1.318f),q.y-1.9f),weg),22,0,0,406);}
 mn(a,max((r-1.40f)*.95f,fabsf(q.y-1.95f)-.065f),32,0,0,410);mn(a,max(r-1.335f,fabsf(q.y-1.775f)-.030f),42,0,0,411);mn(a,max(max(r-1.32f,fabsf(q.y-.40f)-.020f),weg),32,0,0,412);
 {V d{q.x/1.24f,(q.y-2.0f)/(1.24f*.72f),q.z/1.24f};F l=len(d);F rib=.012f*powf(fabsf(cosf(th*7)),14);mn(a,max((l-1-rib)*.86f,2.0f-q.y),41,th,(q.y-2.0f)/.893f,415);}
 mn(a,max(r-.28f,fabsf(q.y-3.0f)-.17f),32,0,0,416);{F t=fabsf(fmodf(th+6.2832f+.3f,.785f)-.39f);mn(a,max(max(t*.28f-.050f,r-.292f),fabsf(q.y-2.99f)-.085f),43,0,0,417);}
 mn(a,max((r-mix(.36f,.0f,klem((q.y-3.16f)/.36f,0,1)))*.7f,max(3.16f-q.y,q.y-3.54f)),42,0,0,418);mn(a,len(q-V{0,3.55f,0})-.045f,26,0,0,419);
 {V p=q-V{0,0,1.22f};F g=boog(p.x,p.y,.50f,.0f,1.26f),g2=boog(p.x,p.y,.375f,.0f,1.10f);mn(a,max(max(g,-g2),p.z-.085f),32,p.x,p.y,420);mn(a,max(g2-.01f,p.z-.070f),43,p.x,p.y,421);F st=fabsf(fmodf(atan2f(p.x,p.y-.76f)+3.14f+.11f,.224f)-.112f);(void)st;}
 {V p=dX(q-V{0,.2f,1.62f},-.3f);p=dX(q-V{0,.2f,1.62f},-.3f);mn(a,doos(p,{0,0,0},{.41f,.025f,.375f},.008f),47,p.x,p.z,470);}
}
static string LOS="";
// een lege plaats als voorwerp, voor Stof en papier: p.x van -1.08 tot 1.08, p.y van -.71 tot .71
static void vorm3(R&a,V p){
 if(LOS=="boek"){F x=fabsf(p.x);F bol=.085f*sinf(3.1416f*powf(klem(1-x/.99f,0,1),.62f))-.05f*(1-glad_(0,.13f,x));F top=.625f+.030f*sinf(3.1416f*klem(x/.99f,0,1)*.9f)-.012f*(1-klem(x/.08f,0,1)),ond=-.640f+.020f*sinf(3.1416f*klem(x/.99f,0,1));
  for(int i=0;i<4;i++){F u=i*.012f;mn(a,smax(max(x-.985f-u*.8f,max(p.y-top,ond-u*.9f-p.y)),fabsf(p.z-bol+.016f*i)-.007f,.004f)*.8f,i?22:21,p.x,p.y,700+i);}mn(a,doos(p,{0,-.008f,-.075f},{1.055f,.690f,.018f},.03f),11,0,0,710);}
 else if(LOS=="blad"){F hk=max(0.f,(p.x-.50f)+(-p.y-.20f));F bol=.012f*sinf(p.x*2.6f+.4f)+.55f*powf(max(0.f,hk-.30f),2);F d2=max(fabsf(p.x-.0f)-1.0f,fabsf(p.y)-.655f);d2+=.004f*ruis(p*14);mn(a,smax(d2,fabsf(p.z-bol-.02f)-.006f,.003f)*.75f,21,p.x,p.y,720);
  V q=dZ(p-V{.02f,-.035f,-.035f},.022f);mn(a,smax(max(fabsf(q.x)-1.02f,fabsf(q.y)-.655f)+.004f*ruis(q*13+V{3,1,2}),fabsf(q.z)-.006f,.003f),22,0,0,721);}
 else{V b{fabsf(p.x),fabsf(p.y-.06f),0};F d2=len(V{max(b.x-.80f,0.f),max(b.y-.36f,0.f),0})+min(max(b.x-.80f,b.y-.36f),0.f)-.255f;F st=max(max((p.x+.52f)-.42f*(p.y+.70f)-.06f,-(p.x+.72f)-.05f*(p.y+.7f)),-(p.y+.695f));st=max(st,p.y+.30f);d2=smin(d2,st,.05f);F bol=.030f*(1-powf(klem(len(V{p.x/1.1f,(p.y-.06f)/.66f,0}),0,1),2));mn(a,smax(d2,fabsf(p.z-bol)-.012f,.006f)*.85f,21,p.x,p.y,730);mn(a,smax(d2+.0f,fabsf(p.z+.03f)-.014f,.006f),22,0,0,731);}}
// schetsen voor het Schetsboek: q staat met zijn voet op y=0 en is ongeveer 1 hoog. Op de tweede en de vierde plaats van een rij staat ook
// een ruilbalk. Daar komen smalle voorwerpen. Er staat niets bij dat op een boek of een kaart uit het spel lijkt.
static F balon(V q,V m,V h,F r,F sx){V p=q-m;F d2=len(V{max(fabsf(p.x)-h.x+r,0.f),max(fabsf(p.y)-h.y+r,0.f),0})-r;F st=max(max(sx*(p.x)+.10f+.55f*(p.y+h.y),-sx*p.x-.34f-.10f*(p.y+h.y)),-(p.y+h.y+.20f));st=max(st,p.y+h.y*.4f);return smin(d2,st,.03f);}
static inline F maan(F x,F y,F r1,F y2,F r2){return max(sqrtf(x*x+y*y)-r1,r2-sqrtf(x*x+(y-y2)*(y-y2)));} // een sikkel
static void schets(R&a,V q){const string&k=LOS;
 if(k=="s00"){F x=fabsf(q.x);V p=dX(q-V{0,.12f,0},.62f);F bol=.13f*sinf(3.1416f*powf(klem(1-x/.82f,0,1),.62f))-.05f*(1-glad_(0,.12f,x));for(int i=0;i<3;i++)mn(a,smax(max(x-.82f-.012f*i,fabsf(p.y-.44f)-.50f),fabsf(p.z-bol+.035f*i)-.012f,.004f)*.7f,21,q.x/.82f,(p.y-.44f)/.50f,1+i);mn(a,doos(p,{0,.44f,-.12f},{.89f,.56f,.02f},.03f),11,0,0,5);}
 else if(k=="s01"){V p=q*(1/3.3f);R b;lamp(b,p);b.d*=3.3f;a=b;}
 else if(k=="s02"){V p=q*(1/1.50f);R b;globe(b,p,.31f);b.d*=1.50f;a=b;}
 else if(k=="s03"){F r=sqrtf(q.x*q.x+q.z*q.z),h=fabsf(q.y-.54f);mn(a,max((r-(.050f+.255f*powf(klem(h/.40f,0,1),.80f)))*.62f,h-.42f),20,q.x,q.y,1);mn(a,min(cil(q,0,.075f,.37f),cil(q,1.005f,1.08f,.37f)),7,0,0,2);for(F s:{-1.f,1.f})mn(a,kap(q,{s*.315f,.04f,.06f},{s*.315f,1.04f,.06f},.027f,.027f),7,0,0,3);}
 else if(k=="s04"){V c{-.20f,.66f,0};F r=sqrtf(powf(q.x-c.x,2)+powf(q.y-c.y,2));mn(a,sqrtf(powf(r-.42f,2)+q.z*q.z)-.058f,26,0,0,1);mn(a,kap(q,{.13f,.33f,0},{.60f,-.10f,0},.062f,.085f),7,0,0,2);mn(a,max(r-.38f,fabsf(q.z)-.012f),20,0,0,3);}
 else if(k=="s10"){mn(a,smax(doos(q,{0,.26f,-.06f},{.76f,.24f,.36f},.09f),(q.z*.55f+q.y-.60f)*.8f,.05f),13,0,0,1);mn(a,kap(q,{-.82f,.62f,-.18f},{.82f,.62f,-.18f},.090f,.090f),25,0,0,2);mn(a,doos(q,{0,.92f,-.24f},{.50f,.36f,.008f},.004f),21,q.x/.5f,(q.y-.96f)/.32f,3);for(int i=0;i<2;i++)for(int j=0;j<6;j++)mn(a,len((q-V{-.50f+.20f*j+.04f*i,.40f-.12f*i,.22f+.12f*i})*V{1,1.4f,1})-.066f,32,0,0,10+i*8+j);}
 else if(k=="s11"){V p=(q-V{-.20f,0,0})*(1/2.55f);R b;veer(b,p,.92f);b.d*=2.55f;a=b;}
 else if(k=="s12"){mn(a,smax(doos(q,{0,.55f,0},{.54f,.46f,.012f},.01f),-9.f,.01f),21,q.x/.54f,(q.y-.55f)/.46f,1);for(F y:{.06f,1.04f}){mn(a,kap(V{q.x,q.y,q.z},{-.58f,y,.03f},{.58f,y,.03f},.085f,.085f),21,9,9,y>.5f?2:3);mn(a,kap(q,{-.76f,y,.03f},{.76f,y,.03f},.042f,.042f),7,0,0,y>.5f?4:5);}}
 else if(k=="s13"){V p=dZ(q-V{.02f,.54f,0},-1.22f);mn(a,doos(p,{-.02f,0,0},{.44f,.092f,.092f},.02f),12,0,0,1);F t=klem((p.x-.42f)/.26f,0,1);mn(a,max((sqrtf(p.y*p.y+p.z*p.z)-.098f*(1-t))*.8f,max(.42f-p.x,p.x-.68f)),16,0,0,2);mn(a,max(sqrtf(p.y*p.y+p.z*p.z)-.036f*(1-klem((p.x-.60f)/.085f,0,1))-.006f,fabsf(p.x-.645f)-.05f),25,0,0,3);mn(a,doos(p,{-.50f,0,0},{.055f,.100f,.100f},.02f),26,0,0,4);mn(a,doos(p,{-.60f,0,0},{.065f,.090f,.090f},.04f),36,0,0,5);}
 else if(k=="s14"){mn(a,doos(q,{0,.50f,0},{.80f,.50f,.02f},.012f),21,9,9,1);F x=fabsf(q.x);F kl=-(q.y-.98f)-.66f*(1-x/.80f);mn(a,max(max(kl,q.y-.97f),fabsf(q.z-.030f)-.012f)*.6f,22,0,0,2);mn(a,max(sqrtf(powf(q.x,2)+powf(q.y-.36f,2))-.155f-.010f*sinf(atan2f(q.x,q.y-.36f)*9),fabsf(q.z-.055f)-.026f)*.8f,38,0,0,3);}
 else if(k=="s20"){mn(a,smax(balon(q,{-.20f,.72f,0},{.66f,.38f,0},.20f,1),fabsf(q.z)-.03f,.012f),21,9,9,1);for(int i=0;i<3;i++)mn(a,doos(q,{-.22f+(i==2?-.12f:0),.86f-.15f*i,.034f},{i==2?.28f:.42f,.026f,.008f},.004f),25,0,0,2+i);V w=(q-V{.56f,.34f,0})*1.75f;mn(a,smax(balon(w,{0,0,0},{.62f,.40f,0},.22f,-1)*(1/1.75f),fabsf(q.z+.10f)-.03f,.012f),22,9,9,6);}
 else if(k=="s21"){V v=q-V{0,.96f,0};F kc=doos(v,{0,0,0},{.215f,.275f,.13f},.125f);mn(a,kc+.014f*(.5f+.5f*cosf(v.y*46))*(fabsf(v.x)<.17f?1.f:0.f),14,0,0,1);mn(a,doos(v,{0,-.02f,.010f},{.225f,.034f,.135f},.02f),26,0,0,2);{F r=sqrtf(v.x*v.x+(v.y+.02f)*(v.y+.02f));mn(a,v.y<-.02f?sqrtf(powf(r-.315f,2)+v.z*v.z)-.030f:len(V{fabsf(v.x)-.315f,v.y+.02f,v.z})-.030f,26,0,0,3);}mn(a,min(cil(q,0,.07f,.30f),kap(q,{0,.03f,0},{0,.64f,0},.040f,.040f)),25,0,0,4);}
 else if(k=="s22"){V c{0,.58f,0};F r=sqrtf(powf(q.x,2)+powf(q.y-c.y,2)),th=atan2f(q.x,-(q.y-c.y));mn(a,.1f+r*.01f,8);if(fabsf(th)<2.75f){mn(a,sqrtf(powf(r-.48f,2)+q.z*q.z)-.018f,8,0,0,1);F st=.36f;int k2=roundf(th/st);for(int g=-1;g<2;g++)for(int s=-1;s<2;s+=2){F t0=(k2+g)*st;if(fabsf(t0)>2.6f)continue;V m{sinf(t0)*.48f,c.y-cosf(t0)*.48f,0};V ri{cosf(t0),sinf(t0),0};F sg=t0>=0?1:-1;V p=q-m;F al=(p.x*ri.x+p.y*ri.y)*sg,dw=(p.x*sinf(t0)-p.y*cosf(t0));F hoek=.66f*s;F X=al*cosf(hoek)+dw*sinf(hoek),Y=-al*sinf(hoek)+dw*cosf(hoek);F b=.075f*sinf(3.1416f*powf(klem(X/.30f,0,1),.8f));mn(a,max(max(fabsf(Y)-b,max(-X,X-.30f)),fabsf(q.z)-.012f)*.7f,s>0?23:24,0,0,10+(k2+g+20)*2+(s>0));}}}
 else if(k=="s23"){V v=dY(q,.62f);F t=klem((v.y-.10f)/.80f,0,1);mn(a,doos(v,{0,.045f,0},{.37f,.045f,.31f},.015f),7,0,0,1);mn(a,max(max(fabsf(v.x)-mix(.215f,.275f,t),fabsf(v.z)-mix(.165f,.215f,t)),fabsf(v.y-.48f)-.42f)*.9f,8,0,0,2);V p=dX(v-V{0,.98f,.02f},-.42f);mn(a,doos(p,{0,0,0},{.44f,.045f,.33f},.02f),7,0,0,3);mn(a,doos(p,{0,.058f,.01f},{.30f,.010f,.22f},.004f),21,9,9,4);mn(a,kap(v,{.20f,1.06f,-.18f},{.10f,1.34f,-.02f},.018f,.018f),25,0,0,5);mn(a,ell(v,{.08f,1.37f,.01f},{.055f,.055f,.075f}),25,0,0,6);}
 else if(k=="s24"){for(F s:{1.f,-1.f}){V p=dZ(q-V{s*.40f,.62f+.09f*s,-.14f*s},s*.16f);F e=max(ell(p,{0,0,0},{.375f,.50f,.24f}),-p.z-.02f);mn(a,e*.8f,s>0?32:14,0,0,s>0?1:2);F op=fabsf(e)-.022f;int d=s>0?10:20;for(F t:{-1.f,1.f})mn(a,max(s>0?maan(p.x-t*.155f,p.y-.10f,.095f,-.050f,.095f):max(sqrtf(powf((p.x-t*.155f)*.8f,2)+powf(p.y-.07f+t*(p.x-t*.155f)*.55f,2)*3.2f)-.062f,-9.f),op)*.7f,25,0,0,d+(t>0));
   mn(a,max(s>0?maan(p.x,p.y+.115f,.215f,.105f,.235f):maan(p.x,p.y+.365f,.200f,-.110f,.215f),op)*.7f,25,0,0,d+4);}}
 mn(a,9,0);}
static R veld(V w){R a;
 if(!LOS.empty()){if(LOS[0]=='s'){schets(a,w*(1/.84f)-V{0,.0f,0});a.d*=.84f;}else if(LOS[0]=='n')naambord(a,w,LOS[4]-'0');else vorm3(a,w);return a;}
 // treden
 F xd=max(LI-w.x,w.x-RE);
 if(w.x<7.5f)for(int r=0;r<3;r++){V q=w-V{0,rijY(r),rijZ(r)};F bx=doos(q,{(LI+RE)/2,SOORT==3?.45f:.55f,0},{(RE-LI)/2,SOORT==3?.74f:.62f,HD+.62f});if(bx>a.d)continue;
  // lichaam van de trede
  if(SOORT==1)mn(a,max(max(xd,max(q.y,-q.y-.10f)),max(q.z-HD,-q.z-HD)),1+r,q.x,q.z,1+r);
  if(bx>.35f){mn(a,bx,SOORT==1?1+r:4+r);continue;}
  if(SOORT!=3)mn(a,doos(q,{(LI+RE)/2,.005f,HD+.01f},{(RE-LI)/2,.035f,.03f},.01f),32,0,0,30+r);
  R b;if(SOORT==1){if(r==0)lezen(b,q,1);else if(r==1)schrijven(b,q);else spreken(b,q);}
  else{if(SOORT==3)kleed(b,q,r);else papierblad(b,q,r);}
  if(q.y>1.15f&&r>0)b.d=max(b.d,q.y-1.15f);if(xd>-.001f)b.d=max(b.d,xd);if(b.d<a.d)a=b;}
 // muur achter de bovenste rij, plint vooraan, zijwanden
 {F y=w.y-rijY(0),z=w.z-rijZ(0)+HD;if(SOORT==2)mn(a,doos(w,{(LI+RE)/2,rijY(0)+1.15f,rijZ(0)-HD},{(RE-LI)/2,.035f,.04f},.01f),32,0,0,33);}
 mn(a,max(max(xd,max(w.y,-w.y-.34f)),fabsf(w.z-rijZ(2)-HD+.05f)-.05f),35,w.x,w.y,35);
 for(F s:{0.f,1.f}){F c=s?RE+.05f:LI-.05f;if(fabsf(w.x-c)>a.d+.06f)continue;for(int r=0;r<3;r++)mn(a,doos(w,{c,(rijY(r)+.22f-.34f)*.5f,rijZ(r)},{.05f,(rijY(r)+.22f+.34f)*.5f,HD+.001f},.012f),34,w.z,w.y,340+(int)s);mn(a,doos(w,{c,rijY(0)+.55f,rijZ(0)-HD-.05f},{.05f,.62f,.06f},.012f),34,w.z,w.y,344+(int)s);}
 toren(a,w);return a;}
int main(int c,char**v){
 ifstream f(v[1]);string s((istreambuf_iterator<char>(f)),{});auto lees=[&](string n,int m){vector<double>u;size_t p=s.find("\""+n+"\":[")+n.size()+4;stringstream t(s.substr(p,m*26));for(int i=0;i<m;i++){double x;char k;t>>x>>k;u.push_back(x);}return u;};
 auto PR=lees("proj",16),MW=lees("wereld",16);size_t pb=s.find("\"b\":");double SB=atof(s.c_str()+pb+4);double SH=atof(s.c_str()+s.find("\"h\":")+4);
 SOORT=atoi(v[3]);double x0=atof(v[4]),y0=atof(v[5]),x1=atof(v[6]),y1=atof(v[7]),sc=atof(v[8]);int W=lround((x1-x0)*sc),H=lround((y1-y0)*sc),K=13;vector<F>buf((size_t)W*H*K,0.f);double t0=omp_get_wtime();
 V L=eenh({-.52f,.72f,.62f});const int NZ=getenv("ZON")?atoi(getenv("ZON")):5,NH=getenv("HEMEL")?atoi(getenv("HEMEL")):10;vector<V>zon,hemel;{mt19937 r(5);uniform_real_distribution<F>u(-1,1);while((int)zon.size()<NZ){V q{u(r),u(r),u(r)};if(len(q)<1)zon.push_back(eenh(L+q*.16f));}while((int)hemel.size()<NH){V q{u(r),u(r),u(r)};F l=len(q);if(l<1&&l>.1f)hemel.push_back(q*(1/l));}}
 V oog{(F)MW[12],(F)MW[13],(F)MW[14]};if(c>9)LOS=v[9];const bool los=!LOS.empty();const F kn=LOS[0]=='s'?.30f:0.f; // los stuk: x0..y1 zijn dan de grenzen in eigen maat
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){double px=x0+(i+.5)/sc,py=y0+(j+.5)/sc;double nx=2*px/SB-1,ny=1-2*py/SH;
  // omgekeerde projectie: P is een gewone perspectiefmatrix met verschuiving
  double vx=(nx+PR[8])/PR[0],vy=(ny+PR[9])/PR[5];V dc{(F)vx,(F)vy,-1.f};V d{(F)(MW[0]*dc.x+MW[4]*dc.y+MW[8]*dc.z),(F)(MW[1]*dc.x+MW[5]*dc.y+MW[9]*dc.z),(F)(MW[2]*dc.x+MW[6]*dc.y+MW[10]*dc.z)};d=eenh(d);V O=oog;if(los){d={0,-sinf(kn),-cosf(kn)};V op_{0,cosf(kn),-sinf(kn)};O=V{(F)px,0,0}+op_*(F)-py+V{0,LOS[0]=='s'?.5f:0.f,0}-d*4.f;}
  F t=los?0.f:17.f;R r;bool raak=false;for(int k=0;k<240;k++){V p=O+d*t;r=veld(p);if(r.d<.0014f){raak=true;break;}t+=max(r.d*.82f,.0008f);if(t>42)break;}
  F*b=&buf[(size_t)(j*W+i)*K];if(!raak)continue;V p=O+d*t;const F e=.0022f;auto g=[&](V q){return veld(q).d;};F a1=g({p.x+e,p.y-e,p.z-e}),b1=g({p.x-e,p.y-e,p.z+e}),c1=g({p.x-e,p.y+e,p.z-e}),u0=g({p.x+e,p.y+e,p.z+e});V n=eenh({a1-b1-c1+u0,-a1-b1+c1+u0,-a1+b1-c1+u0});if(dot(n,d)>0)n=n*-1;
  V ps=p+n*.012f;auto vrij=[&](V z,F ver,int st){F u=.012f,s_=1;for(int k=0;k<st;k++){F q=veld(ps+z*u).d;if(q<.0015f)return 0.f;s_=min(s_,10*q/u);u+=max(.014f,q*.9f);if(u>ver)break;}return klem(s_,0,1);};
  F li=0;for(V&z:zon){F q=dot(n,z);if(q>0)li+=q*vrij(z,2.2f,18);}li/=zon.size();F ao=0,ag=0;for(V z:hemel){if(dot(z,n)<0)z=z*-1;F q=dot(z,n);ag+=q;ao+=q*vrij(z,.34f,7);}ao/=ag;
  b[0]=t;b[1]=n.x;b[2]=n.y;b[3]=n.z;b[4]=li;b[5]=ao;b[6]=r.id;b[7]=p.x;b[8]=p.y;b[9]=p.z;b[10]=r.deel;b[11]=r.u;b[12]=r.v;}
 ofstream o(v[2],ios::binary);int kop[4]={W,H,K,0};o.write((char*)kop,16);o.write((char*)buf.data(),buf.size()*4);fprintf(stderr,"soort %d %dx%d in %.1f s\n",SOORT,W,H,omp_get_wtime()-t0);}
