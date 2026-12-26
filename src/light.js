// All radiance is accumulated in linear space. Only the final pass writes display colour.
import * as T from '../vendor/three.module.min.js'
export const header=`
uniform float clock,intro,drift,yaw,bend,magic,flip,pulse,kind,density,curtain,exposure,bloom,aspect,scale,px,focusZ,zoom;
uniform vec3 flame,core,metal,pearl,rose,ever,snow,dusk,luna,veilA,veilB,origin;
uniform vec2 screen,moon,foot,pivot;
uniform sampler2D atlas,woods,photo,through;
const float PI=3.14159265359;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float bell(float x){return exp(-x*x);}
float lights(vec3 p){
 float h=p.y/8.;
 float base=smoothstep(3.15+h*2.25,3.58+h*2.25,intro);
 float surge=bell((magic-.52-(1.-h)*1.95)*4.3);
 float touch=bell((length(p-origin)-pulse*5.)*2.)*max(0.,1.-pulse*.53);
 float change=bell((flip-h*1.32)*4.);
 return base*(.91+2.8*surge+2.7*touch+change*1.34+1.3*bell((intro-5.8)*3.7));
}
float emerge(vec3 p,float extra){
 float f=intro-1.43-p.y*.303-extra;
 return smoothstep(-.29,.46,f);
}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
`
const vert=`
varying vec2 vUv;
varying vec3 vP,vN,vW,vInfo,vC;
void main(){
 vUv=uv;
 vec3 p=position,n=normal;
 #ifdef USE_INSTANCING
   p=(instanceMatrix*vec4(p,1.)).xyz;
   n=mat3(instanceMatrix)*normal;
   vInfo=instanceColor;
   vC=instanceMatrix[3].xyz;
 #else
   vInfo=color;
   vC=p;
 #endif
 vP=p;
 vec4 w=modelMatrix*vec4(p,1.);
 vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);
 gl_Position=projectionMatrix*viewMatrix*w;
}
`
const common=`
varying vec2 vUv;
varying vec3 vP,vN,vW,vInfo,vC;
void dissolve(float extra){
 float k=emerge(vC,extra)*(1.-smoothstep(.035,.96,drift));
 if(k<.999 && (k<.135 || k<.135+.842*noise(vP.xy*9.51+vP.z*5.8)))discard;
}
vec3 reflectEnv(vec3 d,float shine,float offset){
 vec2 uv=vec2(atan(d.x,d.z)/6.283185+.5,asin(d.y)/PI+.5);
 vec3 env=texture2D(woods,vec2(uv.x,clamp(uv.y*.89+.06,.001,.999)),(1.-shine)*3.).rgb;
 env*=mix(snow,vec3(1.),.42)*1.8;
 vec3 other=texture2D(photo,vec2(fract(uv.x*2.3+offset),uv.y),(1.-shine)*4.+.4).rgb;
 env+=other*(.15+.46*shine)*mix(core,vec3(1.),.23);
 env+=snow*bell((d.y-.13)*11.)*.24;
 env+=core*pow(max(dot(d,normalize(vec3(-.65,.72,.44))),.0),10.+120.*shine)*3.;
 env+=luna*pow(max(dot(d,normalize(vec3(.8,.5,-.3))),.0),21.+135.*shine)*3.7;
 env+=pearl*bell((d.x+.46)*23.)*smoothstep(.19,.62,d.y)*.93;
 env+=flame*pow(sat(-d.y),3.)*.82;
 vec2 cell=uv*vec2(42.,26.)+offset;
 vec2 dd=fract(cell)-.5;
 float g=hash(floor(cell));
 env+=mix(flame,core,g)*step(.50,g)*exp(-dot(dd,dd)*(80.+65.*shine))*shine*4.2;
 return env;
}
`
const needles=`
void main(){
 vec4 leaf=texture2D(atlas,vUv);
 if(leaf.a<.47)discard;
 dissolve(.08);
 vec3 n=normalize(vN);
 float scatter=dot(n,normalize(vec3(.65,.88,.22)))*.26+.74;
 float m=smoothstep(.148,.375,leaf.b);
 float local=vInfo.x;
 float grain=hash(vUv*912.);
 float wrapped=lights(vP);
 float wave=sin(vInfo.z+clock*2.1)*.14+.97;
 float glow=wrapped*(vInfo.y*wave+.018);
 float occl=(.16+.84*local)*(.91+.09*vInfo.z/6.3);
 float bright=max(leaf.g,.007);
 vec3 green=ever*(.112+bright*2.12)*(scatter+.16)+leaf.rgb*vec3(.044,.086,.082);
 vec3 frost=snow*pow(max(leaf.rgb,vec3(.01)),vec3(1.28))*vec3(1.32,1.11,.97)*(scatter+.22);
 vec3 col=mix(green,frost,m)*occl;
 col+=glow*(flame*.81+core*.19)*(.017+bright*.62)*(.35+local);
 col+=m*local*core*max(0.,grain-.981)*14.*pow(.5+.5*sin(clock*1.3+vP.x*88.),8.);
 col+=glow*flame*.021;
 col+=core*.85*(1.-smoothstep(.22,.87,emerge(vP,.08)));
 gl_FragColor=vec4(col,1.);
}`
const jewel=`
void main(){
 float style=floor(vInfo.x+.1);
 if(style!=8.)dissolve(.62);
 vec3 n=normalize(vN);
 if(!gl_FrontFacing)n=-n;
 vec3 eye=normalize(cameraPosition-vW);
 float facing=max(dot(n,eye),0.);
 vec3 d=reflect(-eye,n);
 float f=pow(1.-facing,4.);
 float rnd=vInfo.y;
 float light=lights(vC);
 vec3 key=normalize(vec3(-.4,.78,.63));
 float nl=sat(dot(n,key));
 float micro=hash(vUv*197.);
 vec3 color=vec3(0.);
 if(style==8.){
   float k=smoothstep(4.12,5.31,intro);
   float fl=bell((intro-5.81)*4.85)+bell((magic-.48)*6.);
   vec3 env=reflectEnv(d,.9,0.);
   float facet=pow(sat(dot(d,normalize(vec3(.15,.45,.72)))),5.);
   color=metal*(env*.53+.05)+k*(flame*(.13+.56*nl)+core*(facet*.71+.04+f*.35));
   color+=core*.89*(1.-smoothstep(.02,.11,abs(sin(atan(vP.x,vP.y)*5.))));
   color*=.95+.10*sin(clock*2.22);
   color+=core*(fl*3.+.43*bell((magic-.25)*9.));
 }else if(style==6.){
   vec3 tint=mix(metal,pearl,.49);
   float satin=sin(vUv.x*30.-vUv.y*2.+1.1)*.25+.65;
   float pleat=.56+.44*pow(sin(vUv.y*6.5+.9),2.);
   float selvedge=step(.94,abs(vUv.y*2.-1.));
   float weave=sin(vUv.y*401.)*.042+sin(vUv.x*941.)*.021;
   color=tint*(.028+.35*nl+.08*satin+.13*light)*pleat;
   color+=core*(pow(sat(dot(d,key)),12.)*.89+f*.26+selvedge*.44+weave*.37);
   color+=metal*bell((dot(n,vec3(.6,.3,-.27))+.17)*7.)*.24;
 }else if(style==7.){
   color=metal*(.11+nl*.45+light*.12);
 }else if(style==3.||style==4.){
   vec2 uv=gl_FragCoord.xy/screen;
   vec3 refr=refract(-eye,n,.681);
   vec2 bendN=(viewMatrix*vec4(refr+eye,0.)).xy;
   vec2 off=bendN*(style==3.?.024:.033)*vec2(1./aspect,1.)*zoom;
   vec3 inside=vec3(texture2D(through,uv+off*1.025).r,texture2D(through,uv+off).g,texture2D(through,uv+off*.975).b);
   vec3 env=reflectEnv(d,.97,rnd);
   float glint=pow(max(0.,dot(d,normalize(vec3(-.5,.72,.46)))),42.);
   color=mix(inside*vec3(.83,.86,.92),env,.069+f*.61);
   color+=pearl*(.006+f*.64+glint*1.9+pow(sat(dot(n,vec3(.4,-.85,.2))),22.)*.77);
   if(style==4.){
      float cut=.5+.5*cos(11.*vUv.y+.65*sin(55.*vUv.x));
      color=color*.44+mix(pearl,luna,.42)*(.113+cut*.22+glint+pow(abs(dot(n,eye)),4.)*.11)+env*.21;
      color+=core*.38*(1.-smoothstep(.0,.048,abs(fract(vUv.x*9.+.5)-.5)));
   }
 }else{
   bool matte=style==1.;
   vec3 tint=style==2.?rose:(style==5.?pearl:metal);
   float rough=matte?.68:(style==5.?.25:.09);
   vec3 env=reflectEnv(normalize(d+rough*.13*(micro-.5)),1.-rough,rnd);
   vec3 h=normalize(eye+key);
   float spec=pow(sat(dot(n,h)),mix(177.,15.,rough));
   float rim=pow(sat(dot(n,normalize(vec3(.84,.61,.2)))),10.);
   float horizon=1.-.83*bell((d.y+.05)*3.);
   color=tint*(env*(.87-rough)*horizon+(.009+.046*nl)*(1.+rough));
   color+=core*(f*.15+spec*1.6+rim*.46);
   if(matte)color+=tint*(.17*nl+micro*.099+.017);
   if((style==0.||style==2.)&&rnd>.57&&vInfo.z>.072){
     float band=sin(vUv.y*PI);
     float petal=abs(sin(vUv.x*PI*10.+sin(PI*vUv.y)*.89));
     float engraving=1.-smoothstep(.028,.097,abs(petal-.78*band));
     float ridge=1.-smoothstep(.01,.03,abs(band-.69));
     color*=.82+.18*petal;
     color+=mix(core,tint,.58)*(.44*engraving+.3*ridge);
   }
   if(style==5.)color+=tint*(nl*.32+.07+f*.22);
   if(style==9.)color+=pearl*(.18+light*.28+f);
 }
 if(style!=8.)color*=(.71+.34*light);
 gl_FragColor=vec4(color,1.);
}`
export function surface(u,foliage=false){
 return new T.ShaderMaterial({uniforms:u,vertexShader:header+vert,fragmentShader:header+common+(foliage?needles:jewel),side:T.DoubleSide,vertexColors:true})
}
export const quad=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const sky=header+`
varying vec2 vUv;
void main(){
 vec2 q=vUv-.5;
 vec2 uv=vec2(q.x*aspect/max(aspect,1.05),q.y)/vec2(1.+(zoom-1.)*.086)+.5;
 uv.x=clamp(uv.x-(pivot.x-.5)*.045,.0001,.9999);
 uv.y=clamp(uv.y-(pivot.y-.5)*.045,.0001,.9999);
 vec3 forest=texture2D(woods,uv).rgb;
 float g=dot(forest,vec3(.22,.59,.19));
 vec3 col=mix(forest*(snow*.56+vec3(.76)),dusk*g*vec3(6.,4.,2.),.31);
 float air=smoothstep(.25,.74,uv.y);
 col+=dusk*(.018+.037*noise(uv*8.+vec2(clock*.015,0.)))*air;
 col*=.76;
 float ribbon=0.;
 for(int i=0;i<3;i++){
   float it=float(i);
   float phase=uv.x*6.+clock*.066+it*.91;
   float y=.788+sin(phase)*.072+.035*cos(phase*2.1+it)+it*.034;
   float high=uv.y-y;
   float rays=noise(vec2(uv.x*102.+it+high*9.+clock*.19,clock*.06))* .58+.51;
   float val=exp(-abs(high)*mix(30.,10.,step(0.,high)))*rays;
   col+=mix(veilA,veilB,.48+.44*sin(phase*1.7+clock*.079))*val*.132*curtain*air;
 }
 vec2 m=(vUv-moon)*vec2(aspect,1.);
 float md=length(m);
 col+=luna*(.13*exp(-md*14.)+.56*exp(-md*53.));
 vec2 moonuv=vec2(788./936.,1.-116./1664.)+m*vec2(1.39,.782);
 if(md<.03){
   vec3 disk=texture2D(photo,moonuv).rgb;
   col=mix(col,luna*disk*1.48,smoothstep(.029,.019,md));
 }
 float mist=noise(vec2(q.x*6.+clock*.037,uv.y*13.));
 float beam=.49+.27*cos(m.x*26.-m.y*15.+.07*clock)+.24*cos(m.x*54.-m.y*35.);
 col+=luna*.056*beam*mist*bell((m.x-.54*m.y)*3.)*smoothstep(.04,.71,uv.y);
 col+=luna*.049*mist*bell((uv.y-.34)*9.);
 vec2 p=(vUv-foot)*vec2(aspect,1.)/scale;
 float yard=length(p*vec2(1.,4.85));
 float night=smoothstep(-.25,1.45,intro);
 float warmth=smoothstep(2.95,4.56,intro);
 col*=1.-.76*exp(-yard*yard*22.);
 col+=flame*warmth*exp(-yard*yard*7.4)*(.067+g*1.85)*(1.-.3*drift);
 col+=core*warmth*exp(-yard*yard*15.)*g*.48;
 float ripple=bell((length(vec2(p.x,p.y*4.))-max(0.,intro-5.66)*1.44)*9.)*smoothstep(5.6,5.85,intro);
 ripple+=bell((length(vec2(p.x,p.y*4.))-max(0.,magic-2.05)*1.17)*10.)*smoothstep(2.04,2.2,magic);
 col+=flame*ripple*.24*(1.-smoothstep(.02,.24,p.y));
 col*=.15+.85*night;
 col+=core*.058*bell((intro-5.96)*4.);
 gl_FragColor=vec4(col,1.);
}`
