import * as T from '../vendor/three.module.min.js'
import {cameraRig} from './lens.js'
import {build,randomSource} from './fir.js'
import {sparkles} from './magic.js'
import {palette} from './palette.js'
const {min,max,abs,sin,cos,exp,hypot,PI,sqrt}=Math
const sat=(x,a=0,b=1)=>max(a,min(x,b)),smooth=x=>sat(x)**2*(3-2*sat(x))
const follow=(a,b,k)=>a+(b-a)*(1-exp(-k))
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const UP=V(0,1,0)
const studio=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('studio')
async function maps(u){
 const loader=new T.TextureLoader()
 await Promise.all([['woods','woods'],['photo','tree'],['atlas','needles']].map(async([id,name])=>{
   const tex=await loader.loadAsync('./assets/'+name+'.webp')
   tex.colorSpace=T.SRGBColorSpace
   if(id==='atlas')tex.anisotropy=2
   u[id].value=tex
 }))
}
export async function start(canvas,api,context,copyFrame=false){
 const {u,select,update}=palette()
 u.gust={value:V()};u.wind={value:new T.Vector2()}
 const small=matchMedia('(pointer:coarse)').matches||innerWidth<580
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches&&!studio
 const rig=cameraRig(canvas,u,context)
 // A WebKit compositor can present transparent frames despite a valid GL buffer.
 // Copy the same GPU-rendered frame without changing the picking or export surface.
 let display=null
 if(copyFrame){
   const mirror=document.createElement('canvas')
   mirror.id='presented';mirror.setAttribute('aria-hidden','true')
   canvas.after(mirror)
   display=mirror.getContext('2d')
   if(!display)mirror.remove()
 }
 let shaderError=false
 rig.renderer.debug.onShaderError=(g,p,v,f)=>{shaderError=true;console.error(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))}
 await maps(u)
 const solid=new T.Scene(),glass=new T.Scene(),lights=new T.Scene()
 const camera=new T.PerspectiveCamera(36,1,.3,73)
 const fir=build(u,solid,glass,randomSource(34275),small)
 const fx=sparkles(u,lights,fir,small)
 const cursor=new T.Vector2(),anchor=new T.Vector2(),crown=new T.Vector2(),touches=new Map()
 const goal=V(0,4.09,0),aim=goal.clone()
 let quality=small?.76:1,ratio=1,base=1,t=0,w=0,h=0
 let angle=-.29,pitch=.0,speed=0,tilt=0,zoom=1,zoomTo=1,drift=0,holding=false,slide=0
 let lastInteraction=0,pointerTime=-4,focused=false,pinch=0,lastPoint=null,moving=false,downX,downY,saved=0
 let open=!reduce,startTime=reduce?-9:0,starAt=-100,hitAt=-100,flipAt=-100,releaseAt=-10
 let active=true,old=0,stalled=0,performanceSum=0,samples=0,measuredAt=1
 let spun=false,wasDust=false,wasOpen=false,lastZoom=0
 const status=api.status
 function resize(capture=false){
    w=canvas.clientWidth||innerWidth;h=canvas.clientHeight||innerHeight
    const aspect=w/h
    base=min(.923,aspect/.555)
    const tall=aspect<.68
    const limit=small?1480000:2840000
    ratio=studio?1:capture?min(4096/max(w,h),min(5.5,max(1.2,2560/max(w,h)))):min(devicePixelRatio*1.13,sqrt(limit/(w*h)))*sqrt(quality)
    rig.size(Math.round(w*ratio),Math.round(h*ratio))
    camera.aspect=u.aspect.value=aspect
    u.px.value=ratio
    u.moon.value.set(tall?.831:.786,tall?.87:.876)
    camera.updateProjectionMatrix()
 }
 function project(p,out=new T.Vector2()){
   const a=p.clone().project(camera);return out.set(a.x*.5+.5,a.y*.5+.5)
 }
 function point(x,y,z=0){
    const p=V(x*2-1,y*2-1,.45).unproject(camera),dir=p.sub(camera.position).normalize()
    return camera.position.clone().addScaledVector(dir,(z-camera.position.z)/dir.z)
 }
 const local=p=>p.clone().applyAxisAngle(UP,-angle)
 const global=p=>p.clone().applyAxisAngle(UP,angle)
 function theme(i,initial=false){
    select(i,t,initial)
    if(!initial){flipAt=t;fx.fire('moon',point(u.moon.value.x,u.moon.value.y),t);api.sound.play('moon',.63)}
 }
 function replay(){
    open=true;wasOpen=false;startTime=t;angle=-.29;lastInteraction=t
    speed=0;holding=false;drift=0;pitch=tilt=0;zoom=zoomTo=1
    goal.set(0,4.09,0);aim.copy(goal);hitAt=flipAt=starAt=-100
    api.intro(true)
 }
 function skip(){
    if(!open)return
    open=false;startTime=t-8.2;lastInteraction=t;api.intro(false)
 }
 function feedback(type,p){
    fx.fire(type,p,t);hitAt=t
    u.origin.value.copy(local(p))
    api.sound.play(type,(project(p).x-.5)*1.73)
    const label={ice:'水晶折光',gold:'金色星尘',flake:'冰花绽放',wave:'流光沿着枝头蔓延'}
    status(label[type])
 }
 function star(){
    skip();starAt=t
    fx.fire('star',V(0,7.94,0),t);api.sound.play('star')
    status('金星点亮了整片森林')
 }
 function distance(a,x,y){return hypot((a.x-x)*w,(a.y-y)*h)}
 function tap(x,y){
    if(distance(u.moon.value,x,y)<max(30,h*.061)){api.next();return}
    if(distance(crown,x,y)<max(36,h*.076*u.scale.value)){star();return}
    let best,nearest=Infinity
    for(const gem of fir.orbs){
      const p=global(gem.p)
      if(p.z<-.01)continue
      const d=distance(project(p),x,y),r=gem.s*u.scale.value*h/8.2
      if(d<max(14,r*1.27)&&d-.42*r<nearest){nearest=d-.42*r;best={gem,p}}
    }
    if(best){
      const k=best.gem.type
      feedback(k===3||k===4?'ice':k===9?'flake':'gold',best.p)
    }else feedback('wave',point(x,y,1.092))
 }
 function detail(){
    goal.set(.13,3.34,0);zoomTo=2.33
 }
 function home(){goal.set(0,4.09,0);zoomTo=1;tilt=0;pitch=0}
 function zoomBy(x,y,f){
    const p=point(x,y)
    zoomTo=sat(zoomTo*f,1,3.06)
    const maxX=(1-1/zoomTo)*2.16,maxY=(1-1/zoomTo)*4.15
    const f1=1-1/zoomTo
    if(f>1){goal.x=sat(p.x*f1,-maxX,maxX);goal.y=sat(4.09+(p.y-4.09)*f1,4.09-maxY,4.09+maxY)}
    else{goal.x=sat(goal.x,-maxX,maxX);goal.y=sat(goal.y,4.09-maxY,4.09+maxY)}
    if(zoomTo<1.045)home()
    lastInteraction=t
 }
 function turn(delta){
    if(!holding){api.sound.play('turn');wasDust=true}
    holding=true;angle+=delta;lastInteraction=t
 }
 function release(){
   holding=false;releaseAt=t;lastInteraction=t
   if(zoomTo<1.04)tilt=0
 }
 function coord(e){return [e.clientX/w,1-e.clientY/h]}
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();if(open)skip()
   const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1)
   zoomBy(...coord(e),exp(-sat(d,-430,430)*.00194))
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   if(open)skip()
   const [x,y]=coord(e)
   canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[x,y])
   lastInteraction=t;speed=0
   if(touches.size===1){moving=false;downX=x;downY=y;lastPoint={x,y,time:e.timeStamp}}
   if(touches.size===2){
     moving=true;pinch=gap()
     if(holding)release()
   }
 })
 function gap(){
   const [a,b]=[...touches.values()];return max(9,hypot((a[0]-b[0])*w,(a[1]-b[1])*h))
 }
 canvas.addEventListener('pointermove',e=>{
   const [x,y]=coord(e)
   if(open)return
   lastInteraction=t;cursor.set(x-.5,y-.5)
   const loc=point(x,y,1.2),since=t-pointerTime
   if(since<.135){
     u.wind.value.set(loc.x-u.gust.value.x,loc.y-u.gust.value.y).multiplyScalar(3.4).clampLength(0,1.22)
   }else u.wind.value.set(0,0)
   u.gust.value.set(loc.x,loc.y,1)
   if(!reduce)fx.trail(loc,t)
   pointerTime=t
   canvas.classList.toggle('hot',distance(crown,x,y)<max(h*.074*u.scale.value,32)||distance(u.moon.value,x,y)<max(29,h*.05))
   if(!touches.has(e.pointerId))return
   const prev=touches.get(e.pointerId);touches.set(e.pointerId,[x,y])
   if(touches.size>=2){
     const n=gap(),[a,b]=[...touches.values()]
     zoomBy((a[0]+b[0])*.5,(a[1]+b[1])*.5,n/pinch);pinch=n;return
   }
   if(!moving&&hypot((x-downX)*w,(y-downY)*h)<6)return
   moving=true
   const delta=(x-prev[0])*w/min(w,h*.78)*4.93
   const dt=max(.011,(e.timeStamp-lastPoint.time)*.001)
   speed=sat(speed*.59+.41*delta/dt,-4.25,4.25)
   tilt=sat(tilt-(y-prev[1])*.63,-.16,.16)
   lastPoint={x,y,time:e.timeStamp}
   turn(delta)
 })
 function end(e){
   if(!touches.has(e.pointerId))return
   touches.delete(e.pointerId)
   if(!touches.size){
     if(!moving&&e.type==='pointerup')tap(...coord(e))
     if(holding)release()
     lastInteraction=t;moving=false
   }else{const [x,y]=[...touches.values()][0];lastPoint={x,y,time:e.timeStamp}}
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end)
 canvas.addEventListener('dblclick',()=>{if(zoomTo>1.07)home()})
 function draw(dt){
   const k=sat(t-startTime,0,8.15)
   if(open&&k>=7.16){open=false;api.intro(false);lastInteraction=t}
   if(open&&!wasOpen&&k>5.57){wasOpen=true;api.sound.play('star')}
   update(t)
   const idle=reduce||studio?0:smooth((t-lastInteraction-12)/6)
   const photo=smooth((k-4.42)/2.72)
   if(!holding){
     speed*=exp(-dt*3.24)
     angle+=dt*(speed+.039*idle)
   }else speed*=exp(-dt*2.32)
   if(open)angle+=dt*.064*(1.-photo)
   const target=holding||t-releaseAt<.32?1:0
   drift=follow(drift,target,dt*(target?5.32:3.29))
   if(drift<.004&&!holding)drift=0
   if(wasDust&&!holding&&t-releaseAt>.54){wasDust=false;api.sound.play('return')}
   if(abs(speed)>.045||holding||drift>.02){api.sound.flow(max(drift*.45,abs(speed)*.35));spun=true}
   else if(spun){spun=false;api.sound.flow(0)}
   pitch=follow(pitch,tilt,dt*5.2)
   zoom=follow(zoom,zoomTo,dt*5.2)
   aim.lerp(goal,1-exp(-dt*4.62))
   anchor.lerp(cursor,1-exp(-dt*3))
   const eyeX=anchor.x*(reduce?0:.34)+.29*idle*sin(t*.23)
   camera.position.set(eyeX,3.56+pitch*12.8+.21*idle*sin(t*.19)+anchor.y*.23,14.67)
   camera.zoom=base*zoom*(1+.093*(1-photo)+.029*idle*(1+sin(t*.19))+.013*exp(-((t-starAt-.55)**2)*9))
   camera.lookAt(aim.x,aim.y-.23+.1*(1-photo),0)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   u.zoom.value=zoom;u.scale.value=camera.zoom
   u.clock.value=reduce?t*.15:t;u.intro.value=k;u.drift.value=drift;u.yaw.value=angle;u.bend.value=speed
   u.gust.value.z=1-smooth((t-pointerTime)/.77)
   u.pulse.value=t-hitAt;u.magic.value=t-starAt;u.flip.value=t-flipAt
   u.focusZ.value=camera.position.distanceTo(aim)-1.15
   fir.tree.rotation.y=fir.ice.rotation.y=angle
   fir.tree.visible=fir.ice.visible=drift<.955&&k>1.15
   glass.visible=fir.ice.visible
   fir.star.rotation.y=.28*sin(angle)+.085*sin(t*.47);fir.star.visible=k>4.32
   fir.star.scale.setScalar(.002+.998*smooth((k-4.32)/1.18))
   project(fir.star.position,crown);project(V(0,.04,0),u.foot.value);project(V(0,4.09,0),u.pivot.value)
   fx.step(t,angle,quality)
   rig.draw(camera,solid,glass,lights,crown,quality)
   if(display){
     const target=display.canvas
     if(target.width!==canvas.width||target.height!==canvas.height){
       target.width=canvas.width;target.height=canvas.height
     }
     display.drawImage(canvas,0,0)
   }
 }
 function capture(){
    const before=quality;quality=1
    resize(true);draw(0)
    canvas.toBlob(blob=>api.save(blob),'image/png')
    quality=before;resize();draw(0)
 }
 function animate(stamp){
   if(!active||studio)return
   if(document.hidden){old=0;requestAnimationFrame(animate);return}
   const dt=old?min(.24,(stamp-old)*.001):0;old=stamp
   t+=dt;draw(dt)
   if(t>measuredAt&&dt>0){
     samples++;performanceSum+=dt
     if(samples>=20){
       const cost=performanceSum/samples
       let next=quality
       if(cost>.031)next=max(.32,quality*.73)
       else if(cost<.019&&!holding&&t>11)next=min(small?.76:1,quality+.061)
       if(abs(next-quality)>.036){quality=next;resize()}
       samples=0;performanceSum=0;measuredAt=t+1.45
     }
   }
   requestAnimationFrame(animate)
 }
 function act(name,arg){
    lastInteraction=t
    if(name==='turn')turn(arg)
    if(name==='release')release()
    if(name==='star')star()
    if(name==='theme')api.choose(arg)
    if(name==='detail')detail()
    if(name==='gem')tap(.514,.51)
    if(name==='home')home()
    if(name==='left'||name==='right'){turn(name==='left'?-.3:.3);speed=name==='left'?-2.21:2.21;release()}
    if(name==='in'||name==='out')zoomBy(.5,.5,name==='in'?1.26:1/1.26)
 }
 const resizeStage=()=>{if(active){resize();draw(0)}}
 window.addEventListener('resize',resizeStage)
 theme(api.initial,true);resize();draw(0)
 if(shaderError)throw Error('The scene could not be compiled')
 if(studio){
   quality=1
   window.studio={act,step(seconds){
     const dt=sat(seconds-t,0,.15);t=seconds;draw(dt);return canvas.toDataURL('image/jpeg',.971)
   }}
 }else requestAnimationFrame(animate)
 api.intro(open)
 return {theme,capture,replay,skip,act,stop(){active=false;window.removeEventListener('resize',resizeStage)}}
}
