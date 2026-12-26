import * as T from '../vendor/three.module.min.js'
import {header} from './light.js'
export function ground(u,solid){
 const g=new T.PlaneGeometry(8,8,117,117)
 g.rotateX(-Math.PI/2)
 const a=g.attributes.position
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),r=Math.hypot(x,z)
   const mound=Math.exp(-Math.pow((r-2.14)*3.,2))
   const grain=Math.sin(x*5.+z*3.)*.023+Math.cos(z*5.-x*6.)*.026+Math.sin(13*x+4*z)*.016+Math.sin(z*16.-x*12.)*.017+Math.sin(35*z+9*x)*.006
   a.setY(i,.087+(.083+grain)*mound+grain*.7)
 }
 g.computeVertexNormals()
 const s=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:true,vertexShader:`
   varying vec3 p;varying vec3 n;
   void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
 `,fragmentShader:header+`
 varying vec3 p;varying vec3 n;
 void main(){
   float r=length(p.xz);
   float q=noise(p.xz*2.6)*.09+noise(p.xz*6.)*.047;
   float mask=(1.-smoothstep(2.29,3.76,r+q))*smoothstep(1.2,2.13,intro);
   if(mask<.008)discard;
   vec2 puv=vec2(.5+p.x*.13,.029+.026*sin(p.z*3.28+p.x*.7));
   vec3 grain=texture2D(photo,puv).rgb;
   float shade=.11+.89*smoothstep(1.64,2.52,r+q);
   float edge=bell((r-2.26)*2.65);
   float light=smoothstep(3.12,4.03,intro);
   float event=1.+.69*bell((magic-2.44-r*.14)*5.1)+bell((intro-5.79-r*.09)*6.);
   float micro=hash(floor(p.xz*370.));
   vec3 normal=normalize(n);
   float lambert=.7+dot(normal,normalize(vec3(.6,.53,-.54)))*.42;
   float occlusion=shade*(.54+.46*smoothstep(1.69,2.47,r+.21*cos(atan(p.z,p.x)*22.+yaw*22.)));
   vec3 color=snow*(.21+.45*grain.r+q)*occlusion;
   float gaps=.48+.52*noise(p.xz*3.34+vec2(sin(yaw),cos(yaw)));
   color+=mix(flame,core,.16)*light*event*(.06+.69*edge)*gaps*(.19+.81*occlusion);
   color*=lambert*(.89+.22*micro);
   color+=pearl*max(0.,micro-.988)*12.*edge;
   color+=core*bell((r-(magic-2.)*7.4)*3.)*.38;
   gl_FragColor=vec4(color,mask*(1.-drift*.7));
 }`})
 const mesh=new T.Mesh(g,s);solid.add(mesh)
}
// Rounded, irregular deposits on selected sprays. Scale, tilt and occlusion vary per instance.
export function snowcaps(u,tree,spots){
 const geometry=new T.SphereGeometry(1,13,8)
 const shader=new T.ShaderMaterial({uniforms:u,vertexShader:header+`
   varying vec3 pos,vn;varying float oc;
   void main(){
     vec3 v=position;
     vec3 a=instanceMatrix[3].xyz;
     float k=sin(a.z*31.+v.x*7.+v.z*3.)*.167+cos(a.x*9.+v.z*6.+v.y*4.)*.156;
     v.y+=k+.14*sin(v.x*14.+a.z*4.);
     v.xz*=1.+k*.49;
     pos=(instanceMatrix*vec4(v,1.)).xyz;
     vn=normalize(mat3(modelMatrix)*(mat3(instanceMatrix)*(normal/vec3(.94,.26,.55))));
     oc=.72+.26*sin(a.x*33.+a.z*10.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
   }`,fragmentShader:header+`
   varying vec3 pos,vn;varying float oc;
   void main(){
     float k=emerge(pos,.32)*(1.-smoothstep(.035,.96,drift));
     if(k<.999&&(k<.17||k<.17+.79*noise(pos.xy*9.51+pos.z*5.8)))discard;
     vec3 n=normalize(vn);
     float edge=noise(pos.xz*27.+pos.y*16.)*.44+noise(pos.xy*61.)*.16;
     if(n.y<edge-.42)discard;
     float slope=clamp(.52+.61*n.y,0.,1.);
     float cool=dot(n,normalize(vec3(.49,.77,-.26)))*.41+.54;
     float grain=hash(pos.xy*200.);
     float glow=noise(pos.xz*5.+pos.y)*.74+.26;
     vec3 c=snow*(.12+.8*cool)*slope*oc+pearl*.055;
     c+=mix(core,flame,.5)*lights(pos)*.34*glow*(.4+.60*(1.-slope));
     c*=.91+.17*grain;
     c+=pearl*slope*max(0.,grain-.978)*6.;
     gl_FragColor=vec4(c,1.);
   }`})
 const snow=new T.InstancedMesh(geometry,shader,spots.length)
 spots.forEach(([p,a,l],i)=>{
   const q=new T.Quaternion().setFromEuler(new T.Euler(0,a,0,'YXZ'))
   q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.19))
   const v=.76+.22*Math.sin(i*93.567)
   p.x*=.982;p.z*=.982
   snow.setMatrixAt(i,new T.Matrix4().compose(p,q,new T.Vector3(l*.158*v,l*.098*v,l*.386*v)))
 })
 tree.add(snow)
}
