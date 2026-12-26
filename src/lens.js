import * as T from '../vendor/three.module.min.js'
import {header,sky,quad} from './light.js'
const bright=`
uniform sampler2D image;
uniform vec2 delta;
uniform float cut;
varying vec2 vUv;
void main(){
 vec3 a=texture2D(image,vUv).rgb*.2;
 a+=texture2D(image,vUv+delta*vec2(1.,1.)).rgb*.2;
 a+=texture2D(image,vUv+delta*vec2(1.,-1.)).rgb*.2;
 a+=texture2D(image,vUv+delta*vec2(-1.,1.)).rgb*.2;
 a+=texture2D(image,vUv-delta).rgb*.2;
 a*=mix(1.,smoothstep(.47,1.46,max(a.r,max(a.g,a.b))),cut);
 gl_FragColor=vec4(min(a,vec3(8.)),1.);
}`
const finish=header+`
varying vec2 vUv;
uniform sampler2D image,nearGlow,middleGlow,farGlow,depths;
uniform vec2 star;
uniform float soft;
float ray(vec2 p,float k){
 return exp(-abs(p.x)*k-abs(p.y)*15.)+exp(-abs(p.y)*k-abs(p.x)*12.);
}
vec3 film(vec3 v){
 vec3 x=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);
 return pow(clamp(x,0.,1.),vec3(.455));
}
void main(){
 vec2 uv=vUv;
 vec3 a=texture2D(image,uv).rgb;
 if(soft>0.){
   float z=texture2D(depths,uv).x;
   float depth=(.3*73.)/(73.-z*72.7);
   float b=min(2.35,abs(depth-focusZ)*.23+.04)*soft;
   vec2 s=vec2(b)/screen;
   vec3 blurred=(texture2D(image,uv+s).rgb+texture2D(image,uv-s).rgb+texture2D(image,uv+s*vec2(1.,-1.)).rgb+texture2D(image,uv+s*vec2(-1.,1.)).rgb)*.25;
   a=mix(a,blurred,min(.76,b*.82));
 }
 vec2 cell=vec2(.57)/screen;
 vec3 lt=texture2D(image,uv+cell).rgb,rt=texture2D(image,uv-cell).rgb;
 vec3 mb=texture2D(image,uv+vec2(cell.x,-cell.y)).rgb,mt=texture2D(image,uv+vec2(-cell.x,cell.y)).rgb;
 float edge=smoothstep(.08,.45,length(lt-rt)+length(mb-mt));
 a=mix(a,(lt+rt+mb+mt)*.25,edge*.47);
 vec3 shine=texture2D(nearGlow,uv).rgb*.36+texture2D(middleGlow,uv).rgb*.38+texture2D(farGlow,uv).rgb*.54;
 vec2 p=(uv-star)*vec2(aspect,1.)/scale;
 float gate=smoothstep(4.69,5.62,intro);
 float peak=bell((intro-5.84)*3.8)+bell((magic-.47)*6.);
 float starPulse=(.86+.14*sin(clock*2.14))*(1.+peak*2.58);
 float d=length(p);
 float diffraction=ray(rot(.12)*p,891.)*.39+ray(rot(.91)*p,650.)*.26+ray(rot(.39)*p,260.)*.071;
 float phi=atan(p.y,p.x);
 float rays=pow(.5+.5*cos(phi*23.+clock*.11+sin(phi*36.)*1.7),7.)*exp(-d*15.);
 a+=gate*starPulse*(core*(diffraction*.72+exp(-d*61.)*.4)+flame*(.14*exp(-d*10.)+.086*rays));
 a+=shine*bloom;
 float lens=length((uv-.5)*vec2(1.,.94));
 vec3 tone=film(max(a,vec3(0.))*exposure*(1.-smoothstep(.3,.84,lens)*.34));
 tone+=.014*(hash(uv*screen+floor(clock*12.))-.5);
 gl_FragColor=vec4(tone,1.);
}`
export function cameraRig(canvas,u,context){
 const renderer=new T.WebGLRenderer({canvas,context,alpha:false,powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:context.getContextAttributes().preserveDrawingBuffer,stencil:false})
 renderer.autoClear=false;renderer.setPixelRatio(1)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 function rt(depth=false){return new T.WebGLRenderTarget(8,8,{type,depthBuffer:depth,stencilBuffer:false,generateMipmaps:false})}
 const frame=rt(true),prev=rt(),a=rt(),b=rt(),c=rt()
 frame.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType)
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function pass(shader,map){
   const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:map,vertexShader:quad,fragmentShader:shader,depthWrite:false,depthTest:false}))
   plane.frustumCulled=false
   return plane
 }
 const landscape=pass(sky,u)
 const copy=pass('uniform sampler2D image;varying vec2 vUv;void main(){gl_FragColor=texture2D(image,vUv);}',{image:{value:frame.texture}})
 const map={image:{value:null},delta:{value:new T.Vector2()},cut:{value:0}}
 const blur=pass(bright,map)
 const star={value:new T.Vector2()},soft={value:0}
 const output=pass(finish,{...u,image:{value:frame.texture},depths:{value:frame.depthTexture},nearGlow:{value:a.texture},middleGlow:{value:b.texture},farGlow:{value:c.texture},star,soft})
 function size(w,h){
    renderer.setSize(w,h,false);frame.setSize(w,h);prev.setSize(w,h);u.screen.value.set(w,h)
    for(const [target,n] of [[a,2],[b,4],[c,9]])target.setSize(Math.ceil(w/n),Math.ceil(h/n))
 }
 const show=(scene,target)=>{renderer.setRenderTarget(target);renderer.render(scene,cam)}
 function glow(src,dst,dist,cut=0){
    map.image.value=src.texture;map.delta.value.set(dist/src.width,dist/src.height);map.cut.value=cut;show(blur,dst)
 }
 function draw(camera,solid,glass,lights,position,quality){
   const glassEnabled=glass.visible&&u.intro.value>1.5
   renderer.setRenderTarget(frame);renderer.clear()
   renderer.render(landscape,cam);renderer.render(solid,camera)
   if(glassEnabled){
     if(quality>.42){show(copy,prev);u.through.value=prev.texture}
     else u.through.value=u.woods.value
     renderer.setRenderTarget(frame);renderer.render(glass,camera)
   }
   renderer.render(lights,camera)
   glow(frame,a,1.39,1);glow(a,b,1.52);glow(b,c,1.57)
   star.value.copy(position)
   soft.value=quality<.55?0:Math.min(1.28,.19+Math.max(0,u.zoom.value-1)*.68)
   show(output,null)
 }
 return {renderer,size,draw,hdr}
}
