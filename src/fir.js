import * as T from '../vendor/three.module.min.js'
import {surface} from './light.js'
import {ground,snowcaps} from './powder.js'
const {sin,cos,PI,hypot,sqrt,abs,max,min,pow,floor}=Math,twopi=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const radial=(a,r,y)=>V(r*sin(a),y,r*cos(a))
export function randomSource(n=8738){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
function strip(){
 const pos=[],uv=[],index=[],meta=[]
 return {
  v(p,x,y,m,n,c){pos.push(p.x,p.y,p.z);uv.push(x,y);meta.push(m,n,c)},
  get n(){return pos.length/3},
  connect(i,k){index.push(i,i+k,i+1,i+1,i+k,i+k+1)},
  make(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(meta,3))
    g.setIndex(index);g.computeVertexNormals()
    return g
  }
 }
}
function starMesh(){
 const pos=[],uv=[],meta=[]
 function tri(a,b,c){for(const p of [a,b,c]){pos.push(p.x,p.y,p.z);uv.push(.5+p.x,.5+p.y);meta.push(8,.58,0)}}
 const r=(i,z)=>{let a=i*PI/5;let t=i%2?.172:.399;return V(sin(a)*t,cos(a)*t,z)}
 for(const sign of [-1,1]){
   const c=V(0,0,.151*sign)
   for(let i=0;i<10;i++){
     const b=r(i,.019*sign),d=r(i+1,.019*sign),p=r(i,.019*sign).multiplyScalar(.86),q=r(i+1,.019*sign).multiplyScalar(.86)
     p.z=.054*sign;q.z=.054*sign
     tri(c,p,q);tri(p,b,d);tri(q,p,d)
     if(sign===1){tri(b,d,r(i,-.019));tri(r(i,-.019),d,r(i+1,-.019))}
   }
 }
 const g=new T.BufferGeometry()
 for(const [name,a,k] of [['position',pos,3],['color',meta,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
 g.computeVertexNormals();return g
}
export function build(u,solid,crystal,rand=randomSource(),mobile=false){
 const range=(a,b)=>a+(b-a)*rand(),tri=()=>rand()+rand()-1
 const leaves=strip(),fabric=strip(),bunches=[],bulbs=[],drops=[],clear=[],orbs=[],gild=[],beads=[],caps=[],filigree=[],snowPiles=[]
 const m=surface(u),firMat=surface(u,true)
 const tree=new T.Group(),ice=new T.Group()
 solid.add(tree);crystal.add(ice)
 const radius=y=>.108+2.076*pow(max(0,1-(y-.27)/7.27),.91)
 const lamp=(p,s,b=1)=>bulbs.push([p,s,rand(),b])
 function segment(a,b,w,mat=7,arr=filigree){
   const dir=b.clone().sub(a),len=dir.length()
   arr.push([a.clone().lerp(b,.5),V(w,len,w),mat,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())])
 }
 // Branch bases and fans are defined radially in world units.
 function branch(a,y,r,len,dip,row,w,ambient,curl,spin=0,plane=0){
   const c=cos(a),s=sin(a),phase=rand()*twopi
   const root=radial(a,r,y),tip=root.clone().add(radial(a+plane,len,-dip))
   const side=V(cos(a+plane),0,-sin(a+plane))
   const count=len>.64?7:5
   const k=leaves.n
   const top=[0,.273,.54,.784][row],bottom=[.265,.529,.785,.999][row]
   const shadeY=range(.82,1.12)
   const line=t=>root.clone().lerp(tip,t).addScaledVector(side,curl*sin(t*PI)).add(V(0,-sin(t*PI)*len*.078,0))
   const specs=[]
   for(let j=0;j<3;j++){
     const t=range(.49,1.01)
     const p=line(t).addScaledVector(side,tri()*w*.37);p.y+=tri()*w*.41
     specs.push(p)
   }
   for(let j=0;j<=count;j++){
     const t=j/count,b=line(t)
     const twist=spin+.24*sin(phase+3*t)
     for(let l=0;l<=3;l++){
       const a=l/3,h=.5-a,d=h*w*(.91+.13*sin(phase+t*4.2)),off=d*sin(twist)
       const p=b.clone().addScaledVector(side,off+sin(a*PI)*w*.12)
       p.y+=d*cos(twist)+sin(a*PI)*w*.07
       const val=specs.reduce((z,f)=>z+Math.exp(-p.distanceToSquared(f)*47),0)
       leaves.v(p,.003+.993*t,1-T.MathUtils.lerp(top,bottom,a),min(1,ambient*(.53+.46*t)*shadeY),min(1.3,val)*.29,phase)
       if(l<3&&j<count)leaves.connect(k+j*4+l,4)
     }
   }
   return {line,tip,side,specs}
 }
 for(let level=0;level<19;level++){
   const fy=level/18,y=.21+fy*7.03,inner=radius(y)
   const N=floor(24-fy*15)
   const start=rand()*twopi
   for(let j=0;j<N;j++){
     const a=start+(j+tri()*.20)*twopi/N
     const R=inner*range(.896,1.048),baseY=y+tri()*(.15+fy*.05)
     const dip=(.53-.34*fy)*range(.6,1.14)
     const main=branch(a,baseY+dip,R*.08,R*.91,dip,rand()>.43?2:3,.33+R*.24,.78,.13*tri(),range(-.55,.55))
     const sets=fy>.79?2:3
     for(let q=0;q<sets;q++){
       const t=.19+q*(.66/sets),r=R*t
       const len=(R-r)*range(.86,1.04)
       const h=baseY+(1-t)*dip+range(-.13,.12)
       const az=a+(q%2?-1:1)*range(.04,.20)
       const thick=q===sets-1||rand()<.42
       const w=min(.48+R*.04,len*.41+.105)
       const snow=branch(az,h+.06,r,len,dip*(1-t)*range(.54,1.16),thick?(rand()<.5?0:1):2,w,.95,.08*tri(),range(-.52,.52))
       if(q>0||j%2===1){
         branch(az-.044,h-.036,r,len*.98,dip*(1-t),rand()<.61?2:3,w*.99,.79,.074*tri(),1.0* (j%2?1:-1))
       }
       if(q>0){
         const x=snow.tip
         for(const sign of [-1,1]){
           const subLen=min(range(.23,.51),R*.54)
           const offset=sign*subLen*.56
           let p=x.clone().addScaledVector(snow.side,offset),r2=hypot(p.x,p.z)
           const aa=Math.atan2(p.x,p.z)
           branch(aa,x.y+range(.014,.185),r2-subLen,subLen,range(.01,.18),rand()<.46?1:2,subLen*.52,.97,offset*.13,sign*.73)
         }
         let p=snow.specs[1].clone()
         p.y-=.018
         if(rand()<.84)lamp(p,range(.016,.033),1)
       }
       if(q===sets-1)bunches.push([snow.tip,az])
     }
   }
 }
 // Opposing lateral shoots carry the upper snowdrifts. Their plan angles
 // keep the sprays visible in a frontal view right around the trunk.
 for(let layer=0;layer<16;layer++){
   const y=.34+.45*layer,rad=radius(y)
   const n=Math.floor(5+rad*4.35),off=rand()*twopi
   for(let j=0;j<n;j++){
     const a=off+twopi*(j+.21*tri())/n,dy=y+.125*tri()
     const len=Math.min(.52+rad*.24,rad*.72)*range(.78,1.09)
     const r=rad*range(.827,.961),high=range(.05,.19)
     for(const sign of [-1,1]){
       const q=sign*range(1.13,1.54),l=len*range(.65,1.07)
       const h=dy+high+.06*tri()
       const root=Math.min(r,Math.sqrt(Math.max(0,(rad+.07)**2-l*l))-.10)
       branch(a,h-.075,root,l*1.024,range(.13,.33),3,l*.4,.74,tri()*.06,sign*.6,q)
       const fan=branch(a,h,root,l,range(.03,.17),rand()<.65?0:1,l*.435,.97,tri()*.055,sign*.19,q)
       if((j*7+layer*5+sign*2)%5!==0){
         const v=fan.line(.46);v.y+=.091*l
         snowPiles.push([v,a+q,l*.92])
         if((j+layer)%3){
           const tip=fan.line(.74);tip.y+=.033*l
           snowPiles.push([tip,a+q+.31,l*.59])
         }
       }
     }
   }
 }
 const leavesGeo=leaves.make()
 tree.add(new T.Mesh(leavesGeo,firMat))
 snowcaps(u,tree,snowPiles);ground(u,solid)
 // Silk is a continuous scalloped band with rolled edges, finite width and a varying normal.
 const bands=4.35,sections=520
 for(let j=0;j<=sections;j++){
   const t=j/sections,theta=(bands*t+.095)*twopi,am=.35+.65*sqrt(t)
   const y=7.27-6.78*t+am*(.254*sin(theta*2.45+.42)+.09*cos(theta*1.74))
   const r=radius(y)*(.997+.036*sin(theta*2.45+.81))+.106
   const twist=.13+.96*sin(theta*1.8+.41)+.195*cos(theta*4.6)
   for(let k=0;k<=6;k++){
     let v=k/6,dy=(v-.5)*(.060+.113*am)
     let p=radial(theta,r+sin(twist)*dy+.024*sin(PI*v),y+cos(twist)*dy)
     fabric.v(p,t,v,6,.6,0)
     if(j<sections&&k<6)fabric.connect(j*7+k,7)
   }
 }
 tree.add(new T.Mesh(fabric.make(),m))
 // Strings follow the volume. Each bead is an individually phased light.
 for(let i=0;i<1830;i++){
   const t=(i+rand()*.45)/1830,a=t*twopi*26.7+.052*tri()
   const y=.31+t*7.16+sin(a*2.5)*.096+tri()*.104
   const r=radius(y)*range(.83,1.04)+.021
   lamp(radial(a,r,y),range(.012,.032),range(.49,1.52))
 }
 // Keep the larger pendants apart. Small secondary settings fill the gaps.
 for(let j=0;j<196;j++){
   const h=(j+.36)/197,y=.47+6.68*pow(h,1.38),r=radius(y)
   const a=j*2.399963+tri()*.16
   const size=(.065+min(1,r*.69)*.109)*range(.51,1.24)
   const p=radial(a,r*range(.86,.996)+size*.39,y)
   if(orbs.some(b=>b.p.distanceTo(p)<(b.s+size)*1.32))continue
   const type=[3,0,2,4,0,3,1,9,0,5,3,0][j%12]
   if(type===9&&r<.33)continue
   const s=type===5?size*.68:type===4?size*.85:size
   orbs.push({p,s,type})
   const top=p.clone()
   if(type===9){
     for(let n=0;n<6;n++){
       const tilt=n*PI/3
       const at=(l,b=0)=>p.clone().addScaledVector(V(cos(a),0,-sin(a)),s*(sin(tilt)*l+cos(tilt)*b)).addScaledVector(V(0,1,0),s*(cos(tilt)*l-sin(tilt)*b))
       segment(p,at(1.17),s*.061,9)
       for(const b of [-1,1])segment(at(.58),at(.87,b*.29),s*.039,9)
     }
     beads.push([p,V(s*.25,s*.25,s*.25),5]);top.y+=s*1.16
   }else if(type===4){
     drops.push([p,V(s*.78,s*1.39,s*.78),4]);top.y+=s*1.39
   }else{
     const set=type===3?clear:type===5?beads:gild
     set.push([p,V(s,s,s),type]);top.y+=s
   }
   caps.push([top,V(s*.29,s*.25,s*.29),0])
   const up=radial(a,max(.029,r*.901),top.y+.138)
   segment(top,up,.004,7)
 }
 // Hand-set pearl swags between branches.
 for(let j=0;j<433;j++){
   const t=j/433,a=t*twopi*4.63+1.94
   const y=6.92-t*6.15+sin(a*4.01)*.123
   let p=radial(a,radius(y)*1.026+.02,y),s=j%5===0?.032:.019
   beads.push([p,V(s,s,s),5])
 }
 const ball=new T.SphereGeometry(1,28,18)
 const placements=(geo,list,group=tree)=>{
   const inst=new T.InstancedMesh(geo,m,list.length)
   const mat=new T.Matrix4()
   list.forEach(([p,s,k,q],i)=>{
      inst.setMatrixAt(i,mat.compose(p,q||new T.Quaternion(),s))
      inst.setColorAt(i,new T.Color(k,rand(),s.x))
   })
   group.add(inst)
 }
 placements(ball,gild)
 placements(new T.SphereGeometry(1,12,8),beads)
 placements(new T.CylinderGeometry(.82,1,1,12),caps)
 placements(new T.CylinderGeometry(1,1,1,5),filigree)
 placements(ball,clear,ice)
 const cut=new T.LatheGeometry([[.001,-1.18],[.66,-.38],[.9,.01],[.82,.24],[.44,.77],[.12,1.08]].map(p=>new T.Vector2(...p)),9).toNonIndexed()
 cut.computeVertexNormals()
 placements(cut,drops,ice)
 const star=new T.Mesh(starMesh(),m);star.position.y=7.94;solid.add(star)
 return {tree,ice,star,bulbs,orbs,leavesGeo,radius}
}
