// Reduced renderer adapted from Winter Starlight, first edition.
export async function start(world,api){
world.insertAdjacentHTML("afterbegin","<div id=\"eve-crystal\">\n  <button class=\"eve-art cursor-interaction\" type=\"button\" aria-label=\"雪夜圣诞树。点星星洒下金光，点月亮切换灯色，左右拖动旋转星尘。键盘空格点亮，方向键旋转，M 键切换灯色。\">\n    <img class=\"eve-poster\" alt=\"\" draggable=\"false\" src=\"./assets/tree.webp\">\n    <img class=\"eve-woods\" alt=\"\" hidden draggable=\"false\" src=\"./assets/woods.webp\">\n    <canvas class=\"eve-land\" aria-hidden=\"true\"></canvas>\n    <canvas class=\"eve-tree\" aria-hidden=\"true\"></canvas>\n    <canvas class=\"eve-fx\" aria-hidden=\"true\"></canvas>\n  </button>\n  <span class=\"eve-voice\" aria-live=\"polite\"></span>\n</div>\n<style>\n  #eve-crystal{isolation:isolate;position:relative;width:100%;height:100%;overflow:hidden;border-radius:0;color-scheme:dark;line-height:0;background:var(--background,transparent)}\n  #eve-crystal .eve-art{position:absolute;inset:0;display:block;box-sizing:border-box;margin:0;padding:0;width:100%;height:100%;border:none;border-radius:inherit;background:transparent;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;cursor:grab}\n  #eve-crystal .eve-art:active{cursor:grabbing}\n  #eve-crystal .eve-art.eve-hot:not(:active){cursor:var(--cursor-interaction,pointer)}\n  #eve-crystal .eve-poster,#eve-crystal canvas{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}\n  #eve-crystal .eve-poster{background:var(--background,transparent)}\n  #eve-crystal .eve-fx{mix-blend-mode:screen}\n  #eve-crystal .eve-voice{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n</style>\n");
const root=document.getElementById('eve-crystal')
const $=q=>root.querySelector('.eve-'+q)
const ui=$('art'),photo=$('poster'),forest=$('woods'),ground=$('land'),fir=$('tree'),voice=$('voice')
let film=$('fx')
const dark=matchMedia('(prefers-color-scheme:dark)'),quiet=matchMedia('(prefers-reduced-motion:reduce)')
const PI=Math.PI,TAU=2*PI,{abs,cos,sin,sqrt,exp,pow,min,max,floor,hypot}=Math
const clamp=(n,a=0,b=1)=>min(b,max(a,n)), mix=(a,b,t)=>a+(b-a)*t
function sstep(a,b,x){let f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
let seed=412720
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed*2.3283064365386963e-10}
const span=(a,b)=>mix(a,b,rand()),tri=()=>rand()+rand()-1
const cx=468,cy=832,starX=472,starY=160
let W=936,H=1664,L=0,T=0,ratio=1,mx=788,my=116
let warm,ice,skyStar,moon,ready=false,visible=true,now=0,last=0,frame=0
let turning=0,hold=-1,angle=0,spin=0,tilt=0,wishTilt=0,iceLevel=0,iceOn=false
let daybreak=-100,freeze=-100,quietUntil=0,breeze=0
let paused=false,limitMotion=quiet.matches
let shadowLevel=-1,storedTone=-1,storedAlpha=-1
let tier=0,load=0,settle=.55
const pointer={x:-2000,y:-2000,vx:0,vy:0,t:-20,down:false,drag:false,id:-1}
const glass=[[431,372,20],[488,402,25],[387,454,23],[490,529,19],[550,514,24],[357,572,27],[422,577,21],[632,615,15],[455,730,44],[547,700,22],[601,764,23],[659,751,21],[242,808,19],[287,864,29],[372,850,37],[564,852,20],[490,978,18],[618,932,45],[713,915,22],[412,1039,52],[258,998,18],[184,1100,42],[300,1103,27],[609,1045,20],[543,1017,23],[673,1080,17],[768,1092,22],[567,1234,46],[395,1253,28],[127,1326,28],[272,1376,55],[580,1424,31],[749,1393,22],[836,1315,15],[740,1302,31]]
const lights=[],airy=[],dust=[],waves=[],snow=[]
function layer(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
function wash(g,x,y,rx,ry,stops){
  g.save();g.translate(x,y);g.scale(rx,ry)
  const c=g.createRadialGradient(0,0,0,0,0,1)
  for(const [p,a] of stops)c.addColorStop(p,a)
  g.fillStyle=c;g.fillRect(-1,-1,2,2);g.restore()
}
function sample(){
  warm=layer(936,1664);ice=layer(936,1664)
  const c=warm.getContext('2d',{willReadFrequently:true}),f=ice.getContext('2d')
  c.drawImage(photo,0,0,936,1664)
  const img=c.getImageData(0,0,936,1664),cold=f.createImageData(936,1664)
  const a=img.data,b=cold.data
  const original=(x,y,w,h)=>{
    const t=layer(w,h);t.getContext('2d').drawImage(photo,x,y,w,h,0,0,w,h)
    return t
  }
  moon=original(669,0,240,232)
  skyStar=original(282,0,380,300)
  function radialMask(k,x,y,inner,outer){
    const z=k.getContext('2d'),d=z.createRadialGradient(x,y,inner,x,y,outer)
    d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(1,'rgba(255,255,255,0)')
    z.globalCompositeOperation='destination-in';z.fillStyle=d;z.fillRect(0,0,k.width,k.height)
  }
  radialMask(moon,120,116,40,114)
  radialMask(skyStar,190,160,75,145)
  const candidates=[]
  for(let y=0;y<1664;y++){
    const broad=clamp((y-184)*.325+31,15,445)
    const foot=sstep(1120,1350,y),end=1-sstep(1502,1642,y)
    const crown=sstep(179,228,y)
    for(let x=0,i=y*936*4;x<936;x++,i+=4){
      let r=a[i],g=a[i+1],u=a[i+2],d=abs(x-cx)
      const key=sstep(-25,-3,r-u),inside=1-sstep(broad*.57,broad*.94,d)
      let v=max(inside,key)*(1-sstep(broad+4,broad+52,d))
      if(y>1120){
        const pad=1-sstep(298,461,d+.314*max(0,y-1414))
        const tips=(1-sstep(75,141,g))*sstep(-19,20,r-u)*(1-sstep(1419,1462,y))
        const cover=max(pad,tips,sstep(80,155,r-u))
        v=mix(v,max(v*cover,pad*.88),foot)
        v*=1-sstep(451,467,d)
      }
      v*=crown*end
      a[i+3]=b[i+3]=255*v
      const value=.50*r+.41*g+.09*u,metal=sstep(10,112,r-u)
      b[i]=value*(.81-.26*metal)
      b[i+1]=value*(.974-.053*metal)+4
      b[i+2]=value*1.16+metal*22+12
      if(y>235&&y<1496&&v>.67&&r>=246&&g>=161&&r-u>18&&r>=a[i+4]&&r>=a[i-4]&&g>=a[i-3743]&&g>=a[i+3745]){
        candidates.push([x,y,g+rand()*28])
      }
    }
  }
  candidates.sort((a,b)=>b[2]-a[2])
  const taken=new Set()
  for(const [x,y] of candidates){
    const k=floor(x/21)+floor(y/19)*60
    if(taken.has(k)||lights.some(j=>abs(j[0]-x)<10&&abs(j[1]-y)<11))continue
    taken.add(k)
    lights.push([x,y,rand()*TAU,span(1,3.5),span(.5,1.2),rand()])
    if(lights.length===345)break
  }
  c.putImageData(img,0,0);f.putImageData(cold,0,0)
}
function layout(){
  if(!ready||!ui.clientWidth||!ui.clientHeight)return
  const w=ui.clientWidth,h=ui.clientHeight
  const unit=min(w/936,h/1664)
  W=w/unit;H=h/unit;L=cx-W/2;T=cy-H/2
  ratio=min((window.devicePixelRatio||1)*unit*1.18,1.45,sqrt(3950000/(W*H)))
  mx=clamp(788+max(W-936,0)*.238,788,cx+W/2-107)
  my=116+max(0,W-936)*.026+min(0,T)*.35
  for(const el of [ground,fir]){
    el.width=Math.round(W*ratio);el.height=Math.round(H*ratio)
  }
  fitLights()
  storedTone=-1;storedAlpha=-1;shadowLevel=-1
  plantForest();paintTree(true);snowField();draw(0)
}
function fitLights(){
  const capPx=gl?[3050000,1180000,685000][tier]:[750000,475000,292000][tier]
  const detail=min(ratio,sqrt(capPx/(W*H)),gl?1.45:.5)
  film.width=Math.round(W*detail);film.height=Math.round(H*detail)
}
// Preserve both photographic layers at full resolution under a heavy graphics load.
function adapt(dt){
  if(tier>=2||now<settle||dt<=0||limitMotion||paused)return
  load=clamp(load+(dt>.032?1:dt<.023?-1:0),0,6)
  if(load===6){
    tier++;load=0;settle=now+.55
    fitLights()
  }
}
function basis(el){
  const g=el.getContext('2d'),kx=el.width/W,ky=el.height/H
  g.setTransform(kx,0,0,ky,-L*kx,-T*ky)
  return g
}
function plantForest(){
  const g=basis(ground),w=max(1740,W),h=max(1664,H),base=cy-h/2
  const exposure=dark.matches?.89:.96
  g.globalCompositeOperation='source-over';g.globalAlpha=1
  g.fillStyle='rgb(4,12,29)';g.fillRect(L,T,W,H)
  g.globalAlpha=exposure
  const horizon=1150,cut=forest.naturalHeight*.697
  g.drawImage(forest,0,0,forest.naturalWidth,cut,cx-w/2,base,w,horizon-base+.3)
  g.drawImage(forest,0,cut,forest.naturalWidth,forest.naturalHeight-cut,cx-w/2,horizon,w,T+H-horizon)
  g.globalAlpha=1
  wash(g,cx,cy,W*.75,H*.76,[[0,'rgba(5,12,40,0)'],[.5,'rgba(5,12,35,.04)'],[1,'rgba(2,9,26,.50)']])
  g.drawImage(moon,mx-120,my-116)
  wash(g,cx,1435,680,132,[[0,'rgba(3,9,27,.78)'],[.52,'rgba(5,10,28,.37)'],[1,'rgba(8,22,37,0)']])
  g.globalCompositeOperation='screen'
  wash(g,mx,my,225,213,[[0,'rgba(208,226,255,.37)'],[.39,'rgba(166,206,255,.10)'],[1,'rgba(131,193,255,0)']])
  g.globalCompositeOperation='source-over'
  g.drawImage(skyStar,282,0)
}
function paintTree(force){
  const f=Math.round(iceLevel*46)/46
  if(force||f!==storedTone){
    const g=basis(fir)
    g.clearRect(L-2,T-2,W+4,H+4)
    g.globalCompositeOperation='source-over';g.globalAlpha=1
    const tint=(r,s,t,a)=>'rgba('+Math.round(mix(r,130,f))+','+Math.round(mix(s,190,f))+','+Math.round(mix(t,255,f))+','+a+')'
    wash(g,cx,1418,784,224,[[0,tint(255,188,118,.88)],[.43,tint(255,186,127,.66)],[.6,tint(255,195,143,.43)],[.85,tint(255,213,176,.07)],[1,tint(254,216,174,0)]])
    if(f<1){g.globalAlpha=1-f;g.drawImage(warm,0,0)}
    if(f>0){
      g.globalCompositeOperation=f<1?'lighter':'source-over'
      g.globalAlpha=f;g.drawImage(ice,0,0)
    }
    g.globalAlpha=1;g.globalCompositeOperation='source-over'
    storedTone=f
  }
  const alp=1-sstep(.08,.93,turning)
  if(storedAlpha!==alp){fir.style.opacity=alp;storedAlpha=alp}
  const tone=Math.round(turning*42)/42
  if(shadowLevel!==tone){
    ground.style.filter=tone>0?'brightness('+(1-.39*tone)+') saturate('+(1+.17*tone)+')':'none'
    shadowLevel=tone
  }
}
// One atlas for the whole optical system. Each sprite is lit in linear depth order.
const BEAD=0,HALO=1,GLINT=2,FLAKE=3,DISC=4,PEARL=5,FOG=6,JEWEL=7,DROP=8,FLASH=9,SMALL=10,RING=11
function optics(){
  const a=layer(512,512),g=a.getContext('2d',{willReadFrequently:true})
  for(let k=0;k<12;k++){
    g.save();g.translate(64+128*(k%4),64+128*floor(k/4))
    g.beginPath();g.rect(-64,-64,128,128);g.clip()
    const soft=(r,stops,x=0,y=0)=>wash(g,x,y,r,r,stops.map(([p,i])=>[p,'rgba(255,255,255,'+i+')']))
    const line=(x,y,X,Y,w,t)=>{
      g.beginPath();g.strokeStyle='rgba(255,255,255,'+t+')';g.lineWidth=w;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    }
    if(k===BEAD)soft(63,[[0,1],[.19,.99],[.42,.69],[.68,.18],[1,0]])
    if(k===HALO)soft(63,[[0,1],[.055,.93],[.14,.6],[.31,.27],[.60,.064],[1,0]])
    if(k===FOG)soft(64,[[0,.88],[.22,.74],[.42,.43],[.68,.14],[1,0]])
    if(k===SMALL)soft(63,[[0,1],[.48,.99],[.72,.76],[.9,.28],[1,0]])
    if(k===GLINT||k===FLASH){
      soft(59,[[0,.98],[.17,.36],[.55,.044],[1,0]])
      g.rotate(k===GLINT?.18:-.04)
      for(let j=0;j<8;j++){
        g.rotate(PI/4)
        const l=j%2?((j===3||j===7)?60:48):k===GLINT?20:36
        const r=g.createLinearGradient(0,0,l,0)
        r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.2,'rgba(255,255,255,.66)');r.addColorStop(1,'rgba(255,255,255,0)')
        g.fillStyle=r;g.beginPath();g.moveTo(-2,-(k===FLASH?4:6));g.quadraticCurveTo(6,-1,l,0);g.quadraticCurveTo(7,1,-2,k===FLASH?4:6);g.fill()
      }
      soft(12,[[0,1],[.33,.98],[1,0]])
    }
    if(k===FLAKE){
      soft(64,[[0,.59],[.7,.16],[1,0]])
      g.rotate(.32)
      for(let n=0;n<6;n++){
        g.rotate(TAU/6);line(0,0,54,0,4,.99)
        for(const r of [27,39])for(const s of [-1,1])line(r,0,r+12,12*s,3.6,.87)
      }
    }
    if(k===DISC)soft(63,[[0,.83],[.49,.81],[.70,.86],[.81,.74],[.94,.12],[1,0]])
    if(k===RING)soft(63,[[0,0],[.7,.005],[.87,.06],[.952,.42],[.965,.81],[1,0]])
    if(k===PEARL||k===JEWEL||k===DROP){
      const gold=k===JEWEL
      g.save();if(k===DROP)g.scale(.67,1)
      soft(49,[[0,.035],[.58,.083],[.78,.35],[.92,.58],[.96,.91],[1,0]],0,6)
      if(gold)soft(48,[[0,.22],[.45,.42],[.82,.82],[1,0]],0,6)
      g.beginPath();g.arc(0,6,47,0,TAU);g.clip()
      if(gold){
        for(let j=-4;j<=4;j++){
          g.beginPath();g.moveTo(0,-42);g.bezierCurveTo(j*16,-33,j*16,43,0,54);g.lineWidth=1.3;g.strokeStyle='rgba(255,255,255,.62)';g.stroke()
        }
      }
      for(let i=0;i<24;i++){
        const q=span(0,TAU),r=span(22,45)
        soft(span(1,4.5),[[0,1],[.38,.66],[1,0]],r*cos(q),6+r*sin(q))
      }
      soft(29,[[0,.84],[.53,.27],[1,0]],-21,-27)
      soft(12,[[0,1],[.52,.94],[1,0]],-22,-22)
      soft(19,[[0,1],[.34,.88],[1,0]],17,43)
      g.restore()
      g.fillStyle='rgba(255,255,255,.9)';g.fillRect(-10,-49,20,9)
      g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.beginPath();g.arc(0,-54,5,0,TAU);g.stroke()
    }
    g.restore()
  }
  return a
}
const atlas=optics(),cap=74000,vertices=new Float32Array(cap*8)
let count=0,gl=null,sw=null,program,locRes,locSize,buffer,atlasTex,maxPoint=255
const ivory=[1,.93,.75],amber=[1,.56,.17],white=[1,.99,.95],arctic=[.57,.78,1],frost=[.8,.94,1],pine=[.17,.64,.54],cham=[1,.78,.43],coral=[1,.38,.088],deep=[.10,.39,.63]
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
let gold=cham,sun=amber,pearl=ivory
function renderer(force=true){
  if(!force)try{
    gl=film.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false})
    if(!gl)throw Error('software')
    const G=gl
    program=G.createProgram()
    function stage(type,src){
      const s=G.createShader(type)
      G.shaderSource(s,src);G.compileShader(s)
      if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s))
      G.attachShader(program,s);G.deleteShader(s)
    }
    stage(G.VERTEX_SHADER,`
      attribute vec4 pt;
      attribute vec4 tint;
      uniform vec4 bounds;
      uniform vec2 dims;
      varying vec4 col;
      varying vec2 offset;
      void main(){
        vec2 p=(pt.xy-bounds.xy)*bounds.zw;
        gl_Position=vec4(p.x-1.0,1.0-p.y,0.0,1.0);
        gl_PointSize=clamp(pt.z*dims.x,1.0,dims.y);
        offset=vec2(mod(pt.w,4.0),floor(pt.w*.25))*.25;
        col=tint;
      }`)
    stage(G.FRAGMENT_SHADER,`
      precision mediump float;
      uniform sampler2D sprites;
      varying vec4 col;
      varying vec2 offset;
      void main(){
        float a=texture2D(sprites,offset+gl_PointCoord*.25).a*col.a;
        gl_FragColor=vec4(col.rgb*a,a);
      }`)
    G.linkProgram(program)
    if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program))
    G.useProgram(program);G.disable(G.DEPTH_TEST);G.enable(G.BLEND);G.blendFunc(G.ONE,G.ONE)
    maxPoint=G.getParameter(G.ALIASED_POINT_SIZE_RANGE)[1]
    locRes=G.getUniformLocation(program,'bounds');locSize=G.getUniformLocation(program,'dims')
    buffer=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,buffer);G.bufferData(G.ARRAY_BUFFER,vertices.byteLength,G.DYNAMIC_DRAW)
    ;['pt','tint'].forEach((key,i)=>{
      let loc=G.getAttribLocation(program,key);G.enableVertexAttribArray(loc);G.vertexAttribPointer(loc,4,G.FLOAT,false,32,i*16)
    })
    atlasTex=G.createTexture();G.bindTexture(G.TEXTURE_2D,atlasTex)
    G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,atlas)
    G.generateMipmap(G.TEXTURE_2D)
    G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR)
    G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR)
    G.uniform1i(G.getUniformLocation(program,'sprites'),0)
    film.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer(true);layout()},{once:true})
    return
  }catch(e){}
  if(gl){
    const other=film.cloneNode(false)
    film.replaceWith(other);film=other;gl=null
  }
  sw=film.getContext('2d',{alpha:false,willReadFrequently:true})
}
// On devices without WebGL, composite into a single light buffer per frame.
const stamps=[],ink=layer(240,240).getContext('2d',{willReadFrequently:true})
let surface=null
function stamp(k,n){
  const key=k*256+n
  if(stamps[key])return stamps[key]
  ink.clearRect(0,0,n,n)
  ink.imageSmoothingQuality='medium'
  ink.drawImage(atlas,(k%4)*128,floor(k*.25)*128,128,128,0,0,n,n)
  const src=ink.getImageData(0,0,n,n).data,mask=new Uint8Array(n*n)
  for(let i=0;i<mask.length;i++)mask[i]=src[4*i+3]
  return stamps[key]=mask
}
function renderSoftware(){
  const w=film.width,h=film.height,z=w/W
  if(!surface||surface.width!==w||surface.height!==h)surface=sw.createImageData(w,h)
  const p=surface.data
  p.fill(0)
  for(let i=0;i<count*8;i+=8){
    const sz=vertices[i+2]*z
    const n=sz<22?max(1,Math.round(sz)):sz<80?Math.round(sz*.5)*2:min(240,Math.round(sz/8)*8)
    const mask=stamp(vertices[i+3],n),a=vertices[i+7]
    const x=Math.round((vertices[i]-L)*z-n*.5),y=Math.round((vertices[i+1]-T)*(h/H)-n*.5)
    const red=vertices[i+4]*a,green=vertices[i+5]*a,blue=vertices[i+6]*a
    const x0=max(0,-x),x1=min(n,w-x),y0=max(0,-y),y1=min(n,h-y)
    for(let yy=y0;yy<y1;yy++){
      let d=((yy+y)*w+x+x0)*4,b=yy*n+x0
      for(let xx=x0;xx<x1;xx++,d+=4){
        const value=mask[b++]
        if(value){
          p[d]+=red*value;p[d+1]+=green*value;p[d+2]+=blue*value;p[d+3]=255
        }
      }
    }
  }
  sw.putImageData(surface,0,0)
}
function dot(x,y,r,k,c,v){
  if(v<=.007||r<=0||count>=cap||x<L-r*.5||x>L+W+r*.5||y<T-r*.5||y>T+H+r*.5)return
  const i=count++*8
  vertices[i]=x;vertices[i+1]=y;vertices[i+2]=r;vertices[i+3]=k
  vertices[i+4]=c[0];vertices[i+5]=c[1];vertices[i+6]=c[2];vertices[i+7]=v
}
function render(){
  if(gl){
    gl.viewport(0,0,film.width,film.height)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform4f(locRes,L,T,2/W,2/H);gl.uniform2f(locSize,film.width/W,maxPoint)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,count*8))
    gl.drawArrays(gl.POINTS,0,count)
  }else renderSoftware()
}
// Sprays of needles branch from each curved bough of the 3D fir.
const points=[],baubles=[]
function makeFir(){
  function point(r,a,y,size,tint,power,kind=0){
    points.push({x:sin(a)*r,y,z:cos(a)*r,size,tint,power,kind,p:rand()*TAU,v:span(.8,3.2),fly:rand()})
  }
  for(let j=0;j<20;j++){
    const h=(j+.7)/20,origin=201+h*1144,R=13+393*pow(h,.98)
    const n=floor(7+h*23),rot=rand()*TAU
    for(let k=0;k<n;k++){
      const side=rot+(k+tri()*.18)*TAU/n
      const len=R*span(.86,1.035),arch=span(.75,1.1)*(39+h*97),sag=tri()*14,curve=tri()*.22
      for(let i=0;i<(gl?103:40);i++){
        const t=pow(rand(),.57),leaf=tri()*(1-t*.78),r=len*t+span(-8,8)
        const a=side+curve*t+leaf*TAU*.93/n+tri()*.037
        const top=rand()<.29,off=top?-13:8
        const y=origin+arch*(1.5*t-.51*t*t*t)+sag+tri()*18-abs(leaf)*26+off
        const tone=top?(rand()>.47?0:1):rand()<.59?2:rand()<.6?3:4
        point(r,a,y,span(2.3,6.7),tone,span(.39,.89)*(.48+.52*t))
      }
      for(let m=0;m<3;m++){
        const t=span(.75,1.03)
        point(t*len,side+curve*t+tri()*.14,origin+arch*t+sag+tri()*23,span(6.3,11.6),m===1?0:3,span(.64,1.12),2)
      }
    }
  }
  for(let j=0;j<(gl?6800:2700);j++){
    const t=rand(),q=t*TAU*5.43+.64
    const a=q+tri()*.014,r=30+t*405+sin(q*2.2)*3+tri()*8
    const y=263+t*1160+sin(q*2+.6)*24+tri()*10+sin(5*q)*4
    point(r,a,y,span(2.1,5.5),rand()>.45?3:5,span(.51,1.08),1)
  }
  for(let j=0;j<62;j++){
    const t=pow((j+.8)/62,.76),a=j*2.39996+.53,y=283+t*1108
    const r=22+t*399,rad=(12+t*18)*span(.67,1.25)
    baubles.push({x:sin(a)*r,z:cos(a)*r,y,size:rad*2,tint:j%4,kind:[PEARL,JEWEL,PEARL,DROP][j%4],phase:rand()*TAU})
  }
  for(let j=0;j<1250;j++){
    const t=rand(),r=span(.96,1.35)*(44+t*375)
    point(r,t*TAU*5.7+tri()*.54,219+t*1184+tri()*33,span(1.7,5.7),j%2,span(.15,.77),3)
  }
  for(let j=0;j<970;j++){
    const a=rand()*TAU,r=span(333,514)
    point(r,a,1437+tri()*13,span(1.5,5),j%4,span(.25,.69),4)
  }
}
function constellation(){
  if(turning<=.001)return
  const yv=sin(tilt),yc=cos(tilt),sa=sin(angle),ca=cos(angle)
  const cloud=sin(turning*PI),alpha=sstep(0,.78,turning)
  const palette=[pearl,arctic,blend(pine,deep,iceLevel*.61),gold,sun,white]
  const sizeFactor=(gl?1.0:1.39)*[1,1.14,1.37][tier]
  const glimmer=now*1.47,force=min(1,abs(spin)*.068)
  for(let i=0;i<points.length;i++){
    const p=points[i]
    if(tier&&p.kind!==2&&p.fly<(tier===2?.44:.2))continue
    let u=p.x*ca+p.z*sa,z=p.z*ca-p.x*sa
    if(tier&&z<-40&&p.kind!==2&&(i%3)<tier)continue
    const sweep=cloud*(.23+p.fly*p.fly*.75)+force*p.fly*p.fly*.136
    if(sweep>.002){
      const wind=sweep*(.53+p.fly)*(.76+.35*sin(p.p+now))
      const x=u+wind*z
      z=z-wind*u;u=x
    }
    const up=p.y-cy-sweep*123*(1+cos(p.p))
    const dep=yc*z+yv*up,zoom=3620/(3620-dep)
    const x=cx+u*zoom,y=cy+(yc*up-yv*z)*zoom
    const f=.28+.72*sstep(-115,225,dep),flash=.5+.5*sin(glimmer*p.v+p.p)
    const glow=(.63+.37*flash)*p.power*alpha*f
    const k=p.kind,color=palette[p.tint]
    if(k===2){
      if(!tier||dep>0)dot(x,y,p.size*(tier===2?4.4:5.7),HALO,sun,glow*.65)
      dot(x,y,p.size,BEAD,pearl,min(1.45,glow*1.8))
      if(flash>.92)dot(x,y,48,GLINT,white,glow*(flash-.92)*10)
    }else{
      dot(x,y,p.size*zoom*sizeFactor*(k===1?1.13:1),SMALL,color,glow*(k===1?1.24:1))
      if(k===1&&i%7===2)dot(x,y,27,HALO,gold,glow*.38)
      if(k===0&&i%21===5&&flash>.83&&tier<2)dot(x,y,18,GLINT,white,(flash-.83)*glow*6)
    }
  }
  for(const b of baubles){
    const u=b.x*ca+b.z*sa,z=b.z*ca-b.x*sa,h=b.y-cy
    const dep=yc*z+yv*h,zoom=3620/(3620-dep)
    const swing=sin(now*1.86+b.phase)*3
    const x=cx+(u+swing)*zoom,y=cy+(yc*h-yv*z)*zoom
    const a=alpha*(.1+.9*sstep(-15,99,dep)),sz=b.size*zoom
    dot(x,y,sz*2.6,HALO,gold,a*.37)
    dot(x,y,sz,b.kind,b.kind===JEWEL?gold:pearl,a*1.09)
    dot(x-sz*.17,y-sz*.15,sz*.71,GLINT,white,a*(.51+.46*sin(b.phase+now*3)))
  }
  dot(starX,starY,268,HALO,sun,.34*alpha)
  dot(starX,starY,151,FLASH,pearl,.69*alpha)
  for(let i=0;i<5;i++)dot(156+i*153,1422,457,FOG,gold,.125*alpha)
}
function snowField(){
  snow.length=0;airy.length=0
  const n=min(1240,floor(W*H*.000322))
  for(let i=0;i<n;i++){
    const z=span(-1300,1550),focus=2410/(2410-z)
    const size=span(.88,3.8)*focus
    snow.push({x:(span(L-35,L+W+35)-cx)/focus,y:(span(T-42,T+H+42)-cy)/focus,z,f:focus,
      speed:span(19,69),size,a:rand()*TAU,s:span(.35,1.25),vx:0,vy:0,
      shape:rand(),start:span(.17,.94)})
  }
  for(let i=0;i<clamp(W/44,18,60);i++){
    airy.push({x:span(L-26,L+W+26),y:span(T,T+H),v:span(7,33),r:span(11,66),p:rand()*TAU,k:rand()})
  }
  for(let i=0;i<5;i++){
    const r=airy[i]
    r.x=L+W*[.075,.126,.922,.05,.893][i];r.y=T+H*[.081,.047,.198,.921,.965][i]
    r.r=[45,64,44,60,35][i];r.k=.1
  }
}
function snowfall(dt){
  const motion=limitMotion||paused?0:dt
  const active=now-pointer.t<.46,influence=exp(-dt*3.15)
  breeze*=exp(-dt*1.7)
  for(let i=0;i<snow.length;i++){
    const s=snow[i],f=s.f
    const x=cx+s.x*f,y=cy+s.y*f
    if(active){
      const dx=x-pointer.x,dy=y-pointer.y,ds=dx*dx+dy*dy
      if(ds<82400){
        const weight=(1-ds/82400)**2*motion/f
        s.vx+=weight*(pointer.vx*2.5+dx*6-dy*5)
        s.vy+=weight*(pointer.vy*2.4+dy*6+dx*5)
      }
    }
    s.vx*=influence;s.vy*=influence
    s.y+=(s.speed+s.vy+5*sin(now*s.s+s.a))*motion
    s.x+=(s.vx+sin(now*s.s+s.a)*14+sin(now*.43+s.z*.002)*16-5+breeze)*motion
    if(y>T+H+46){s.y=(T-cy-41)/f;s.x=(span(L,L+W)-cx)/f}
    if(x<L-49)s.x+=(W+90)/f
    if(x>L+W+49)s.x-=(W+90)/f
    const radial=abs(x-cx),width=(y-177)*.324
    if(s.z<0&&y>200&&y<1478&&radial<width*(.97-.20*turning))continue
    const shine=radial<width+85&&y>136&&y<1540&&s.shape>.51
    const color=shine?pearl:frost
    const size=s.size*(1+.05*sin(now*2+s.a)),a=s.start*(.64+.3*sin(now*s.s*1.72+s.a))
    if(f>1.93){
      dot(x,y,size*2.6,FOG,color,a*.71)
      if(size>4)dot(x,y,size*1.5,DISC,color,a*.25)
    }else{
      dot(x,y,size*(s.shape<.08?3.5:2.27),s.shape<.08?FLAKE:BEAD,color,a)
      if(s.shape>.935)dot(x,y,18,GLINT,white,a*.6)
    }
  }
  for(const b of airy){
    b.y+=b.v*motion;b.x+=(5*sin(now*.45+b.p)+breeze*.14)*motion
    if(b.y>T+H+b.r){b.y=T-b.r*.45;b.x=span(L,L+W)}
    if(b.x<L-b.r)b.x=L+W+b.r
    if(b.x>L+W+b.r)b.x=L-b.r
    const x=b.x+sin(now*.5+b.p)*16
    const d=max(abs(x-cx)/(W*.49),abs(b.y-cy)/(H*.48))
    const a=(.05+.23*sstep(.49,.95,d))*(.71+.28*sin(now*.92+b.p))
    dot(x,b.y,b.r*1.52,HALO,b.k<.52?gold:arctic,a*.78)
    dot(x,b.y,b.r,DISC,b.k<.52?gold:arctic,a)
  }
}
function burst(x,y,n,power,theme=0){
  if(limitMotion)n=min(n,15)
  for(let j=0;j<n;j++){
    const a=rand()*TAU,v=power*pow(rand(),.52),z=span(-.85,1),f=sqrt(1-z*z)
    dust.push({x,y,z:0,dx:cos(a)*v*f,dy:sin(a)*v*f-v*.43,dz:z*v,wind:span(.55,1.8),
      grav:span(112,320),age:0,life:span(.52,1.78),size:span(2.6,8),t:rand(),hue:theme||floor(rand()*4),tail:power<98})
  }
  if(dust.length>2400)dust.splice(0,dust.length-2400)
}
function motes(dt){
  const drag=exp(-dt*1.32)
  for(let i=dust.length-1;i>=0;i--){
    const p=dust[i]
    p.age+=dt
    const k=p.age/p.life
    if(k>=1){dust[i]=dust[dust.length-1];dust.pop();continue}
    p.dx*=drag;p.dz*=drag;p.dy=p.dy*drag+p.grav*dt
    p.x+=p.dx*dt+sin(p.age*6+p.t*8)*dt*12;p.y+=p.dy*dt;p.z+=dt*p.dz
    const z=1700/(1700-p.z),x=cx+(p.x-cx)*z,y=cy+(p.y-cy)*z,a=(1-k*k)*(.68+.31*cos(p.wind*13*k))
    const col=p.hue===4?arctic:p.hue===1?pearl:p.hue===3?white:gold
    const d=p.size*z*(p.tail?.8:1)
    dot(x,y,d,BEAD,col,a*1.36)
    if(p.t>.88)dot(x,y,d*5,GLINT,pearl,a)
    if(p.t>.52)dot(x,y,d*5.6,HALO,col,a*.54)
  }
}
function pulse(x,y){
  let v=0
  for(const w of waves){
    const age=now-w.t
    const m=w.apex?(y-starY)*.94:hypot(w.x-x,w.y-y)
    const j=abs(m-age*w.v)/(w.apex?159:131)
    if(j<1)v+=w.power*(1-j*j)**2*(1-sstep(w.apex?1.8:.45,w.apex?2.44:1.54,age))
  }
  if(now-pointer.t<1.15){
    const d=((x-pointer.x)**2+(y-pointer.y)**2)/23716
    if(d<1)v+=.9*(1-d)**2*(1-sstep(.23,1.15,now-pointer.t))
  }
  return v
}
function radiant(){
  const t=now-daybreak,mt=now-freeze
  const star=exp(-t*1.72),near=pulse(starX,starY),nearMoon=pulse(mx,my)
  const v=.4+.19*sin(now*2.1)+star+.32*near
  dot(starX,starY,465+25*v,FOG,gold,.06+.094*v)
  dot(starX,starY,300+80*v,HALO,gold,.23+.35*v)
  dot(starX,starY,248+93*v,FLASH,pearl,.31+.24*v)
  dot(starX,94,71,GLINT,pearl,.41+.38*sin(now*2.27))
  dot(starX-54,149,57,GLINT,white,.32+.23*cos(now*3))
  dot(mx,my,207,HALO,arctic,.11+.035*sin(now*1.41)+nearMoon*.33)
  if(mt<2.3){
    dot(mx,my,230+mt*470,HALO,frost,exp(-mt*1.85)*.95)
    dot(mx,my,84+mt*290,RING,frost,.63*exp(-mt*2.1))
  }
  while(waves.length&&now-waves[0].t>2.55)waves.shift()
  for(const w of waves){
    const age=now-w.t,b=exp(-age*3.75)
    dot(w.x,w.y,115+185*age,GLINT,white,.89*b)
    dot(w.x,w.y,260+340*age,HALO,gold,.89*b)
    if(!w.apex&&age<.92)dot(w.x,w.y,35+225*age,RING,pearl,.39*b)
  }
  if(turning>.99)return
  const still=(1-turning)**1.6
  for(let i=0;i<lights.length;i++){
    const [x,y,p,rate,r,key]=lights[i]
    const wave=pulse(x,y),twinkle=(.5+.5*sin(now*rate+p+.4*sin(now+key*9)))**4
    const a=(.18+.55*twinkle+.59*wave)*still
    dot(x,y,(48+34*wave+41*twinkle)*r,HALO,sun,a*.72)
    dot(x,y,12*r+5*wave,BEAD,pearl,a*.91)
    if(key>.77||wave>.39&&key>.45)dot(x,y,36*r+31*twinkle+31*wave,GLINT,white,a*(.32+.43*twinkle))
  }
  for(let i=0;i<glass.length;i++){
    const [x,y,r]=glass[i],q=now*.62+i*4.93
    const highlight=pow(.5+.5*sin(q*1.65),7)
    const wave=pulse(x,y)
    const m=clamp((pointer.x-x)*.002,-.4,.4)*(1-sstep(.1,1.15,now-pointer.t))
    const xx=x+r*(-.48+.26*sin(q)+m),yy=y-r*(.53+.13*cos(q))
    dot(xx,yy,r*.9+25+wave*55,GLINT,pearl,(highlight*.86+.11+wave)*still)
    dot(x+r*.26,y+r*.74,r*.61,HALO,white,(highlight*.58+wave*.66)*still)
    if(wave>.01){
      dot(x,y,r*2.17,RING,pearl,wave*.68*still)
      dot(x,y,r*4.4,HALO,gold,wave*.64*still)
    }
  }
}
function cascade(){
  const t=now-daybreak
  if(t<0||t>4.35||limitMotion)return
  const head=t/2.68
  const n=(gl?1510:937)/(1+.32*tier)
  for(let i=0;i<n;i++){
    const u=i/n,age=u*.405,p=head-age
    if(p<0||p>1)continue
    const a=TAU*(3.23*p+.045),z=cos(a),width=26+pow(p,.83)*434
    const x=cx+sin(a)*width,y=starY+p*1280+z*width*.16
    const k=1-u
    const size=(i%8===0?7:3.7)*(.93+.24*z)
    const jitter=u*(11+65*u)
    const xx=x+sin(i*2.403+t*.9)*jitter,yy=y+cos(i*55.329+t*.5)*jitter*(i%4?.42:1)+age*age*250
    const a1=k**1.5*(.08+.92*sstep(-.61,.11,z))*(1-sstep(.91,1,p))
    dot(xx,yy,size,BEAD,i%3?gold:white,a1*1.32)
    if(i%6===0)dot(xx,yy,32,HALO,sun,a1*.21)
    if(i%29===0)dot(xx,yy,35,GLINT,white,a1*.93)
    if(i===0){
      dot(x,y,166,HALO,sun,a1*.89)
      dot(x,y,107,GLINT,white,a1)
    }
  }
  if(t>2.37){
    let g=t-2.37
    for(let i=0;i<600;i++){
      const a=i*2.4,l=cos(i*74.33),r=95+pow(g,.79)*453+41*l
      const b=sin(a)*r,dep=cos(a)
      dot(cx+b,1442+dep*r*.144-g*57*(1+l),3.9+2*l,BEAD,i%2?white:gold,(1-sstep(.32,1.7,g))*sstep(0,.43,g))
    }
  }
}
function illuminate(x,y,apex=false){
  api.sound.play(apex?'star':'gold');if(apex){daybreak=now;voice.textContent='星光沿着树枝洒落'}
  else voice.textContent='枝头的灯光亮起'
  waves.push({x,y,t:now,power:apex?1.24:1,v:apex?575:849,apex})
  if(waves.length>5)waves.shift()
  burst(x,y,apex?514:148,apex?404:236)
  if(apex)for(let j=0;j<5;j++){
    const a=j*TAU/5
    burst(x+sin(a)*56,y-cos(a)*56,38,214)
  }
}
function draw(dt){
  const rotate=pointer.drag||now<hold
  const old=turning
  turning=clamp(turning+(rotate?dt*2.16:-dt*1.08))
  if(!pointer.drag){
    if(turning>.001){
      angle+=dt*(spin+(limitMotion?0:.23))
      spin*=exp(-dt*2.28)
    }
    wishTilt*=exp(-dt*2.7)
  }else spin*=exp(-dt*4)
  tilt+=(wishTilt-tilt)*(1-exp(-dt*6.1))
  if(old>0&&turning===0){
    voice.textContent='星尘聚回了圣诞树'
    spin=0;angle=angle%TAU
    if(!limitMotion)waves.push({t:now,x:cx,y:1260,v:900,power:.67})
  }
  iceLevel=clamp(iceLevel+(iceOn?1:-1)*dt*1.23)
  const tone=sstep(0,1,iceLevel)
  gold=blend(cham,arctic,tone);sun=blend(amber,[.31,.69,1],tone);pearl=blend(ivory,frost,tone)
  paintTree(false)
  count=0
  constellation();radiant();cascade();snowfall(dt);motes(dt)
  render()
}
function run(stamp){
  frame=0
  if(!visible||!ready||document.hidden)return
  const dt=last?clamp((stamp-last)/1000,0,.125):0
  last=stamp
  now+=dt
  adapt(dt)
  draw(dt)
  if((!paused&&!limitMotion)||now<quietUntil||pointer.down||turning>0)frame=requestAnimationFrame(run)
  else last=0
}
function wake(s=3.1){
  quietUntil=now+s
  if(!frame&&ready&&visible&&!document.hidden)frame=requestAnimationFrame(run)
}
function persist(){}
function moonlight(){
  iceOn=!iceOn;freeze=now
  voice.textContent=iceOn?'月光银蓝':'香槟暖金'
  burst(mx,my,157,230,iceOn?4:0)
  waves.push({x:mx,y:my,t:now,power:.86,v:1120})
  if(waves.length>5)waves.shift()
  persist();wake()
}
function where(e){
  const r=ui.getBoundingClientRect()
  return [L+(e.clientX-r.left)*W/r.width,T+(e.clientY-r.top)*H/r.height]
}
const onMoon=(x,y)=>hypot(x-mx,y-my)<85
const onStar=(x,y)=>hypot(x-starX,y-starY)<114
function touchAt(x,y){
  if(onMoon(x,y))api.next()
  else if(onStar(x,y))illuminate(starX,starY,true)
  else{
    const orb=glass.find(b=>hypot(b[0]-x,b[1]-y)<max(46,b[2]*1.21))
    if(orb&&turning<.5)illuminate(orb[0],orb[1])
    else illuminate(x,y)
  }
  wake(4.4)
}
ui.addEventListener('pointerdown',e=>{
  if(!ready||!e.isPrimary||e.button!==0)return
  visible=true
  const [x,y]=where(e)
  Object.assign(pointer,{x,y,vx:0,vy:0,ox:x,oy:y,drag:false,t:now,stamp:e.timeStamp,id:e.pointerId,down:true,origin:angle})
  ui.setPointerCapture(e.pointerId)
  if(!limitMotion)burst(x,y,20,76)
  wake()
})
ui.addEventListener('pointermove',e=>{
  if(!ready||!e.isPrimary||pointer.down&&e.pointerId!==pointer.id)return
  const [x,y]=where(e),p=pointer
  const gap=clamp((e.timeStamp-(p.stamp||0))*.001,.006,.22)
  const prev=now-p.t<.31
  const dx=prev?x-p.x:0,dy=prev?y-p.y:0,len=hypot(dx,dy)
  const oldX=p.x,oldY=p.y
  p.vx=clamp(dx/gap,-2250,2250);p.vy=clamp(dy/gap,-2250,2250)
  p.x=x;p.y=y;p.t=now;p.stamp=e.timeStamp
  ui.classList.toggle('eve-hot',onMoon(x,y)||onStar(x,y))
  if(!limitMotion&&prev&&len>1.1&&len<680){
    const n=min(32,1+floor(len/7))
    for(let j=0;j<n;j++)burst(oldX+dx*j/n,oldY+dy*j/n,2,68)
  }
  if(p.down){
    if(!p.drag&&hypot(x-p.ox,y-p.oy)>16){
      p.drag=true;voice.textContent='星尘树随着你的手势转动'
      if(!limitMotion)burst(p.ox,p.oy,80,186)
    }
    if(p.drag){
      angle=p.origin+(x-p.ox)*.0089
      wishTilt=clamp((p.oy-y)*.00053,-.17,.17)
      spin=mix(spin,clamp(p.vx*.0089,-7,7),.39)
      breeze=clamp(p.vx*.13,-160,160)
    }
  }
  if(!limitMotion||p.down)wake(2.3)
})
function release(e){
  const p=pointer
  if(!p.down||e.pointerId!==p.id)return
  if(p.drag)hold=now+(limitMotion?.55:1.56)
  else if(e.type==='pointerup')touchAt(p.ox,p.oy)
  p.down=p.drag=false;p.id=-1
  if(ui.hasPointerCapture(e.pointerId))ui.releasePointerCapture(e.pointerId)
  wake(4.4)
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(name,release)
ui.addEventListener('click',e=>{if(e.detail===0&&ready)touchAt(starX,starY)})
ui.addEventListener('contextmenu',e=>{if(pointer.down)e.preventDefault()})
ui.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!ready)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    spin=e.key==='ArrowLeft'?-3.5:3.5
    hold=now+2;voice.textContent='星尘树旋转'
  }else if(e.key==='m'||e.key==='M')return
  else if(e.key==='Escape'){hold=-1;spin=0}
  else if(e.key==='p'||e.key==='P'){
    paused=!paused
    voice.textContent=paused?'飘雪已暂停':'飘雪已恢复'
    persist()
  }else return
  wake(paused?.17:4)
  e.preventDefault()
})
quiet.addEventListener('change',e=>{limitMotion=e.matches;wake(.1)})
dark.addEventListener('change',()=>{if(ready){plantForest();wake(.1)}})
document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)wake(.1)})
function loaded(image){
  return image.complete&&image.naturalWidth?Promise.resolve():new Promise((ok,no)=>{
    image.addEventListener('load',ok,{once:true});image.addEventListener('error',no,{once:true})
  })
}
await Promise.all([loaded(photo),loaded(forest)]);{
  sample();renderer();makeFir()
  ready=true;layout();photo.style.visibility='hidden'
  new ResizeObserver(layout).observe(ui)
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;last=0
    if(visible)wake(.11)
  }).observe(root)
  wake(.1)
}
let z=1
ui.addEventListener('wheel',e=>{e.preventDefault();z=clamp(z*Math.exp(-.001*e.deltaY),1,2.5);ui.style.transform='scale('+z+')'},{passive:false})
function theme(i){
 if(iceOn!==[1,3,4].includes(i))moonlight()
 ui.style.filter=['none','none','hue-rotate(-33deg) saturate(.93)','hue-rotate(-42deg)','saturate(.45) brightness(.85)'][i]
 api.sound.play('moon')
}
ui.style.transition='filter 1.35s,transform .4s'
function capture(){
 const c=layer(ground.width,ground.height),g=c.getContext('2d');g.filter=ui.style.filter||'none'
 g.drawImage(ground,0,0);g.globalAlpha=+fir.style.opacity;g.drawImage(fir,0,0);g.globalAlpha=1
 g.globalCompositeOperation='screen';g.drawImage(film,0,0,c.width,c.height);c.toBlob(api.save)
}
return {theme,capture,skip(){},replay(){illuminate(starX,starY,true);wake(4.5)},act(k){
 if(k==='star')touchAt(starX,starY)
 if(k==='home'){z=1;ui.style.transform='none'}
 if(k==='left'||k==='right'){spin=k==='left'?-3:3;hold=now+2;wake()}
}}
}
