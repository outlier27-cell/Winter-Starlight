import * as T from '../vendor/three.module.min.js'
import {header} from './light.js'
import {randomSource} from './fir.js'
const VS=header+`
attribute vec4 aSeed;
uniform vec3 gust;
uniform vec2 wind;
varying vec3 energy;
varying float mode;
void main(){
 vec3 p=position;
 vec4 r=aSeed;
 float s=0.,br=1.;
 mode=0.;
 float t=clock;
 vec3 tint=core;
 #ifdef LAMP
  float dim=lights(p);
  float k=sin(r.y*444.+clock*(1.+r.y*1.64)+p.x*.56);
  float flare=pow(.5+.5*k,8.);
  br=(.54+.22*k+.68*flare)*r.z*dim*(1.-drift*.69);
  tint=mix(flame,core,.02+.71*r.y*r.y);
  s=r.x*(6.+3.*flare)*min(1.42,1.+dim*.09);
  mode=1.;
  if(r.y>.88)mode=2.;
 #endif
 #ifdef STARDUST
  float h=sat(p.y/7.94);
  float x=intro-.81;
  float wf=smoothstep(h*2.43-.58,h*2.43+.96,x);
  float enter=1.-wf;
  float swirl=sin(drift*PI);
  float stretch=drift*.08+swirl*.32;
  float spread=stretch*(.14+r.y*r.y)*(.52+.53*sin(r.z*41.+clock*1.37));
  p.xz*=1.+spread;
  p.xz=rot((r.z-.45)*spread*2.4+swirl*(.3+h*2.47)+bend*drift*(r.y-.48)*.36)*p.xz;
  p.y+=swirl*(r.z-.54)*1.02+drift*(.053*sin(t*1.57+r.w*56.)+.036*cos(t*1.7+r.z*97.));
  if(enter>.0){
    float a=t*3.2-h*14.+r.z*1.83;
    float R=(.3+r.y*2.7)*(1.-h*.42);
    vec3 start=vec3(sin(a)*R,.13+h*(.16+r.y),cos(a)*R);
    p=mix(p,start,enter);
    p.xz=rot(enter*4.2)*p.xz;
  }
  float fan=smoothstep(.05,.95,x)* (1.-smoothstep(2.2+h*2.36,3.35+h*2.36,intro));
  float wave=smoothstep(.01,.81,drift);
  br=max(fan*.47,wave*.34)*(.89+.69*sin(t*(1.4+r.y)+r.z*57.));
  br*=mix(.31,1.,smoothstep(-1.5,.8,(modelMatrix*vec4(p,1.)).z));
  tint=mix(mix(flame,core,r.x*r.x),mix(snow,pearl,r.z),step(.84,r.w));
  s=(.009+.021*r.y*r.y)*density;
  if(r.x>.981){s*=4.4;mode=2.;}
  if(r.w>.96){s*=2.2;mode=1.;}
 #endif
 #ifdef THREAD
  float f=r.x;
  float a=f*PI*10.3+.42+sin(clock*.45)*.21;
  float y=7.46-f*7.13+sin(a*2.31)*.164;
  float R=(.21+2.117*pow(f,.96)+r.y*.075);
  p=vec3(R*sin(a),y+.085*(r.w-.5),R*cos(a));
  vec3 w=(modelMatrix*vec4(p,1.)).xyz;
  br=smoothstep(.31,.99,drift)*(.14+.86*smoothstep(-.11,.55,w.z))*(.46+.54*r.y);
  s=(.022+.026*r.z)*density;
  tint=mix(flame,core,r.z);
  if(r.w>.956){mode=2.;s*=4.;}
 #endif
 #ifdef AIR
  p.y=mod(p.y-clock*(.124+r.z*.356),14.)-2.5;
  p.x+=.21*sin(.61*clock+r.w*153.)+.18*sin(t*.91+r.x*21.);
  p.z+=.085*sin(t*.67+r.y*61.);
  vec2 move=p.xy-gust.xy;
  float affect=exp(-dot(move,move)*1.61)*gust.z;
  p.xy+=affect*(wind+rot(1.24)*move*.84+move*.41);
  s=(.009+.056*r.x*r.x);
  float f=smoothstep(3.2,7.,p.z);
  float k=length(p.xz);
  tint=mix(luna,core,(1.-smoothstep(1.25,3.35,k))*.75);
  br=(.13+.77*r.y)*(.79+.31*sin(t*1.3+r.y*199.))*(1.-f*.56);
  mode=3.;
  if(r.w>.95){mode=4.;s*=1.64;}
  if(r.w<.025){mode=2.;s*=2.95;}
  s*=1.+2.77*f;
 #endif
 #ifdef FAIRY
  float f=fract(clock*(.11+r.z*.21)+r.x);
  float a=f*5.+r.w*231.;
  p=vec3(sin(a)*(.18+f*.96)*r.y,7.95+(.49-r.w)*f*2.1+sin(f*6.)*.05,cos(a)*f);
  br=sin(PI*f)*smoothstep(4.2,5.5,intro)*.88;
  s=.008+.028*r.z*r.z;
  tint=mix(flame,core,r.x);
  mode=r.x>.88?2.:0.;if(mode>1.)s*=3.;
 #endif
 #ifdef EVENTS
  s=r.x;mode=r.y;br=r.z;
  tint=mix(mix(flame,core,sat(r.w)),mix(luna,pearl,fract(r.w)),step(1.,r.w));
 #endif
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 float size=s*screen.y*projectionMatrix[1][1]*.5/max(.1,-mv.z);
 gl_PointSize=clamp(size,1.,screen.y*.46);
 energy=tint*max(br,0.)*min(1.,size+.16);
}`
const FS=`
varying vec3 energy;varying float mode;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=length(p);
 if(r>1.)discard;
 float v=exp(-r*r*4.66)*1.8;
 if(mode>.5&&mode<2.5){
   v=exp(-r*r*213.)*5.2+exp(-r*6.)*.89+exp(-r*3.94)*.19;
   if(mode>1.5){
     p=mat2(.98,.2,-.2,.98)*p;
     v+=exp(-min(abs(p.x),abs(p.y))*84.-r*4.2)*1.3;
   }
 }else if(mode>2.5&&mode<3.5)v=exp(-r*r*4.1)*.86;
 else if(mode>3.5&&mode<4.5)v=(1.-smoothstep(.55,.92,r))*.39;
 else if(mode>4.5){
   float a=atan(p.y,p.x);
   v=(1.-smoothstep(.79,.99,r))*pow(abs(cos(a*3.)),9.)+.33*exp(-r*3.);
 }
 gl_FragColor=vec4(energy*v,1.);
}`
export function sparkles(u,scene,f,small){
 const rand=randomSource(89109)
 function points(kind,n,place,depth=true){
   const pos=new Float32Array(n*3),params=new Float32Array(n*4)
   for(let i=0;i<n;i++)place(i,pos,params)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(pos,3))
   g.setAttribute('aSeed',new T.BufferAttribute(params,4))
   const mat=new T.ShaderMaterial({uniforms:u,defines:{[kind]:1},vertexShader:VS,fragmentShader:FS,transparent:true,depthTest:depth,depthWrite:false,blending:T.AdditiveBlending})
   const cloud=new T.Points(g,mat);cloud.frustumCulled=false;scene.add(cloud)
   return cloud
 }
 const bulbs=points('LAMP',f.bulbs.length,(i,pos,a)=>{
   const [p,s,r,b]=f.bulbs[i];p.toArray(pos,i*3);a.set([s,r,b,0],i*4)
 })
 const verts=f.leavesGeo.attributes.position
 const dust=points('STARDUST',small?49000:93000,(i,pos,a)=>{
   let j=Math.floor(rand()*verts.count),w=rand()
   const k=j+1>=verts.count||j%4===3?j-1:j+1
   for(let h=0;h<3;h++)pos[i*3+h]=verts.array[j*3+h]*(1-w)+verts.array[k*3+h]*w+(rand()-.5)*.102
   a.set([rand(),rand(),rand(),rand()],i*4)
 })
 const weather=points('AIR',small?1760:3800,(i,pos,a)=>{
   pos.set([(rand()-.5)*(small?13:26),rand()*14,rand()*14-6.84],i*3)
   a.set([rand(),rand(),rand(),rand()],i*4)
 })
 const crown=points('FAIRY',240,(i,p,a)=>a.set([rand(),rand(),rand(),rand()],i*4))
 const band=points('THREAD',3190,(i,p,a)=>a.set([i/3190,rand(),rand(),rand()],i*4))
 const events=points('EVENTS',12500,()=>{},false)
 const A=events.geometry.attributes
 A.position.setUsage(T.DynamicDrawUsage);A.aSeed.setUsage(T.DynamicDrawUsage)
 let count=0,stroke=[],bursts=[],past=0
 const {cos,sin,PI,sqrt,exp,min,max}=Math
 function dot(x,y,z,r,mode,e,k){
   if(e<=.002||count>=12500)return
   A.position.setXYZ(count,x,y,z);A.aSeed.setXYZW(count++,r,mode,e,k)
 }
 function explode(x,y,z,n,power,frost,start,mode=0){
   const group=[]
   for(let i=0;i<n;i++){
     const angle=rand()*2*PI,D=rand()*2-1
     const v=power*(.36+.66*sqrt(rand())),q=sqrt(1-D*D)
     group.push([cos(angle)*v*q,sin(angle)*v*q,D*v,.9+rand()*1.55,.013+rand()*.047,(frost?1:0)+rand()*.96,rand()])
   }
   bursts.push({group,x,y,z,start,mode});if(bursts.length>11)bursts.shift()
 }
 function fire(type,p,t){
   if(type==='star'){
     explode(0,7.95,.04,580,2.12,false,t+.45,1)
   for(let j=0;j<4;j++){
       const a=j%2?-1:1
       explode(a*(1.05+.46*j),6.23+.8*sin(j*4.),-.57,218,2.06,j===2,t+1.03+.47*j,3)
     }
   }else{
     const snow=type==='ice'||type==='flake'||type==='moon'
     explode(p.x,p.y,p.z,164,type==='moon'?1.8:1.35,snow,t,type==='flake'?2:0)
   }
 }
 const step=(t,yaw,quality)=>{
   bulbs.rotation.y=dust.rotation.y=band.rotation.y=yaw
   band.visible=u.drift.value>.31
   crown.visible=u.intro.value>4.
   const drag=u.drift.value,op=u.intro.value
   bulbs.visible=op>3.1
   dust.visible=drag>.001||op<5.79
   dust.geometry.setDrawRange(0,Math.floor(dust.geometry.attributes.position.count*quality))
   u.density.value=1/sqrt(quality)
   weather.geometry.setDrawRange(0,Math.round(weather.geometry.attributes.position.count*(.4+.6*quality)))
   count=0
   past=t
   // The falling comet and its long, asymmetric train.
   if(op<2.4){
     for(let j=0;j<421;j++){
       const a=j/421,e=(op-.13-a*.94)/1.42
       if(e<=0||e>=1.0)continue
       const b=(1-e)*(1-e),x=-b*6.95+sin(e*4.83)*b*3.,y=1.24+7.8*(1-e*e)
       dot(x+a*.109*sin(j*3.54),y+a*.126*cos(j*14.2),.18,j===0?1.63:.027+.039*a,j===0?2:0,(1-a)*.87,j%4===0?1.:.52)
     }
   }
   let magic=u.magic.value
   if(magic<5.2){
     const e=max(0,magic-.43)
     for(let j=0;j<1900;j++){
       const a=j/1900,phase=(e-a*1.33)/2.14
       if(phase<0||phase>1)continue
       const angle=phase*20.9+a*.32,r=.20+phase*2.38
       const z=r*cos(angle),fuzz=a*a*.20
       dot(sin(angle)*r+sin(j*47.)*fuzz,7.91-7.64*phase+cos(j*32.)*fuzz,z,.017+.032*(1-a),j%11?0:2,(1-a)*(z>0?1.21:.18),j%6?.4:1.8)
     }
     if(e>0&&e<1.66)for(let k=0;k<730;k++){
       const a=k*2.39996,R=5.*(1.-exp(-1.78*e))+.036*sin(k*43.)
       dot(sin(a)*R,7.91+cos(a)*R*.66,.15,.028+k%5*.007,0,exp(-e*2.81),.49)
     }
     if(e>1.28)for(let j=0;j<650;j++){
       let y=9.1-(e-1.28)*(1.14+2.12*(.5+.5*sin(j*53.)))+cos(j*22.)*2.5
       dot(6.75*cos(j*5.8)+sin(e+j)*.2,y,.4+sin(j)*1.65,j%12?.031:.135,j%12?0:2,.54*max(0.,1.-(e-1.28)/3.33),j%3?.49:1.19)
     }
   }
   bursts=bursts.filter(g=>t-g.start<2.55)
   for(const b of bursts){
     const age=t-b.start;if(age<0)continue
     const scale=(1-exp(-age*1.6))/1.38
     if(b.mode===3){
       const cnt=32
       for(let j=0;j<cnt;j++){
         const a=2*PI*(j+.24*sin(j*4.1))/cnt,L=1.16+.42*sin(j*14.8)+.38*cos(j*7.)
         for(let k=0;k<18;k++){
           const v=k/18,lag=age*(1.-v*.47),r=L*(1.-exp(-lag*2.77))
           const x=b.x+cos(a)*r,y=b.y+sin(a)*r-.69*lag*lag
           const strength=max(0,1.-age/1.83)**2*(1-v)
           dot(x,y,b.z,.043-.02*v,0,strength,k%5?.34:1.23)
           if(k===0&&j%3===0)dot(x,y,b.z,.215,2,strength*.75,.52)
         }
       }
     }
     for(const [dx,dy,dz,life,r,clr,key] of b.group){
       const u=age/life;if(u>1)continue
       const x=b.x+dx*scale,y=b.y+dy*scale-.72*age*age,z=b.z+dz*scale
       const a=(1-u)**1.65*(1.03+.25*sin(key*113.+age*18.))
       dot(x,y,z,r*(b.mode===2?2.88:1),b.mode===2?5:0,a,clr)
       if(key>.89)dot(x,y,z,r*4.45,2,a*.51,clr)
       if(b.mode===1&&key>.4)dot(x-dx*.038,y-dy*.038+.056*age,z,.021,0,.43*a,clr)
     }
   }
   stroke=stroke.filter(b=>t-b.t<1.14)
   for(const b of stroke){
     let f=t-b.t
     for(let j=0;j<9;j++){
       const a=b.q+j*2.4+f*3.8,r=(.041+f*.215)*sin(a*1.24)
       dot(b.x+cos(a)*r,b.y+sin(a)*r-.22*f*f,b.z,j%4?.024:.08,j%4?0:2,.82*(1-f/1.14)**2,j%4?.58:1.52)
     }
   }
   for(let i=0;i<=140;i++){
     const e=(t%19.7)-8.35-i*.0037
     if(e>0&&e<1.08)dot(4.46-6.1*e,8.43-2.48*e,-4.,.026,0,sin(e*2.9)*(.95-i/148),1.32)
   }
   events.geometry.setDrawRange(0,count)
   for(const a of [A.position,A.aSeed]){a.clearUpdateRanges();if(count)a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true}
 }
 const trail=(p,t)=>{
   const last=stroke.at(-1),n=last&&t-last.t<.12?min(19,Math.ceil(p.distanceTo(last)/.055)):1
   for(let i=1;i<=n;i++){
     let q=i/n
     stroke.push({x:last?last.x+(p.x-last.x)*q:p.x,y:last?last.y+(p.y-last.y)*q:p.y,z:p.z,q:rand()*6.28,t})
   }
   if(stroke.length>288)stroke.splice(0,stroke.length-288)
 }
 return {step,fire,trail}
}
