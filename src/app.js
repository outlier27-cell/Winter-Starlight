import {Score} from './score.js'
const $=id=>document.getElementById(id),canvas=$('stage'),world=$('world')
let engine,index=0,timeout,notifier,hint,first=true,isOpening=true
const sound=new Score()
const names=['Champagne Gold','Frozen Wonderland','Rose Gold Fantasy','Aurora Borealis','Midnight Diamond']
const themes=['champagne','frozen','rose','aurora','diamond']
index=Math.max(0,themes.indexOf(new URL(location.href).searchParams.get('theme')))
const colors=[['#ffe3a7','#8a4417'],['#d7ffff','#2f7aa6'],['#ffd8c2','#a94d5b'],['#6effd9','#6038a7'],['#e6faff','#24356a']]
const swatches=colors.map(([c,d],i)=>{
  const el=document.createElement('button')
  el.dataset.i=i;el.setAttribute('aria-label',names[i]);el.style.setProperty('--c',c);el.style.setProperty('--d',d)
  el.onclick=()=>choose(i)
  $('swatches').append(el)
  return el
})
function label(el,a){el.setAttribute('aria-label',a);el.title=a}
function reflect(i){
  swatches.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  $('tone').textContent=names[i];document.documentElement.style.setProperty('--gold',colors[i][0])
}
function choose(i){
  index=i;engine?.theme(i);reflect(i)
  status(names[i]);awake()
  setTimeout(()=>{if(index===i)menu(false)},850)
}
function status(message){$('announce').textContent=message}
function toast(message){
  status(message);$('announce').classList.add('show')
  clearTimeout(notifier);notifier=setTimeout(()=>$('announce').classList.remove('show'),2100)
}
function menu(yes){
  $('themes').hidden=!yes;$('palette').setAttribute('aria-expanded',String(yes))
  if(yes)world.classList.remove('guided')
  awake()
}
function awake(){
  if(isOpening)return
  world.classList.add('awake');clearTimeout(timeout)
  timeout=setTimeout(()=>{
    if(!$('themes').hidden)$('themes').hidden=true
    $('palette').setAttribute('aria-expanded','false')
    world.classList.remove('awake','guided')
  },3700)
}
function intro(yes){
  isOpening=yes
  world.classList.toggle('intro',yes);$('skip').hidden=!yes
  if(!yes){
    awake()
    if(first){
      first=false
      try{if(localStorage.getItem('ws-guide'))return;localStorage.setItem('ws-guide','1')}catch{}
      $('hint').textContent='拖动旋转　轻点星星　双指或滚轮缩放'
      world.classList.add('guided')
      clearTimeout(hint);hint=setTimeout(()=>world.classList.remove('guided'),3400)
    }
  }else world.classList.remove('guided','awake')
}
function soundIcon(){
  const b=$('music')
  label(b,sound.on?'关闭声音':'开启声音')
  b.setAttribute('aria-pressed',String(sound.on))
}
async function toggleAudio(){
  try{
    const yes=!sound.on,load=sound.enable(yes),n=sound.request
    soundIcon()
    await load
    if(yes&&sound.on&&sound.request===n)sound.play('ice')
  }catch{soundIcon();toast('请再次轻触开启声音')}
}
function save(blob){
  if(!blob){toast('浏览器未能保存画面');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob)
  a.download='Winter Starlight — '+names[index]+'.png'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  toast('已生成高清画面')
}
const api={status,sound,save,choose,initial:index,next(){choose((index+1)%5)},intro}
$('share').onclick=async()=>{
  const link=new URL(location.pathname,location.origin)
  link.searchParams.set('theme',themes[index])
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){
    try{await navigator.share({title:'Winter Starlight · '+names[index],url:link.href});return}
    catch(err){if(err.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(link.href);toast('已复制当前夜色的链接')}
  catch{window.prompt('复制当前夜色的链接',link.href)}
}
$('music').onclick=toggleAudio
$('skip').onclick=()=>engine?.skip()
$('replay').onclick=()=>{menu(false);engine?.replay()}
$('capture').onclick=()=>{try{engine?.capture()}catch{toast('浏览器未能保存画面')}}
$('palette').onclick=()=>menu($('themes').hidden)
const inFull=()=>document.fullscreenElement||document.webkitFullscreenElement
function fsLabel(){label($('expand'),inFull()?'退出全屏':'全屏欣赏')}
$('expand').onclick=async()=>{
 try{
   if(inFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await (world.requestFullscreen||world.webkitRequestFullscreen).call(world)
 }catch{toast('此浏览器不支持全屏，可添加到主屏幕欣赏')}
}
document.addEventListener('fullscreenchange',fsLabel)
document.addEventListener('webkitfullscreenchange',fsLabel)
document.addEventListener('visibilitychange',()=>{
 if(sound.on&&sound.ctx){if(document.hidden)sound.ctx.suspend();else sound.ctx.resume()}
})
world.addEventListener('pointermove',awake,{passive:true})
world.addEventListener('pointerdown',e=>{
  world.classList.remove('guided')
  if(!$('tools').contains(e.target))menu(false)
  awake()
},{passive:true})
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='Tab'){awake();return}
 if(e.target.closest('button')&&(e.key===' '||e.key==='Enter'))return
 const actions={' ':'star','ArrowLeft':'left','ArrowRight':'right','Enter':'home','+':'in','=':'in','-':'out'}
 if(e.key==='Escape'){menu(false);if(isOpening)engine?.skip();else engine?.act('home')}
 else if(e.key.toLowerCase()==='m')api.next()
 else if(e.key.toLowerCase()==='s')toggleAudio()
 else if(actions[e.key]){e.preventDefault();if(isOpening)engine?.skip();engine?.act(actions[e.key])}
 else return
 awake()
})
reflect(index)
for(const b of document.querySelectorAll('#tools>button,#skip'))b.title=b.getAttribute('aria-label')
function unveil(){$('prelude').style.opacity='0'}
async function fallback(){
  if($('fallback'))return
  engine?.stop();canvas.hidden=true;canvas.style.display='none'
  $('presented')?.remove()
  const holder=document.createElement('div');holder.id='fallback';world.prepend(holder)
  const mod=await import('./fallback.js');engine=await mod.start(holder,api)
  if(index)engine.theme(index)
  unveil();intro(false)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true})
try{
 // Keep the latest complete frame for WebKit's compositing path.
 const webkit=/AppleWebKit/i.test(navigator.userAgent)&&!/Chrome\/|Chromium\/|Edg\//i.test(navigator.userAgent)
 const recording=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('studio')
 const context=canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance',antialias:false,stencil:false,preserveDrawingBuffer:webkit||recording})
 if(!context)await fallback()
 else{
   const preload=document.createElement('link')
   preload.rel='preload';preload.as='image';preload.crossOrigin='anonymous';preload.href='./assets/needles.webp'
   document.head.append(preload)
   const mod=await import('./engine.js')
   engine=await mod.start(canvas,api,context,webkit&&!recording);unveil()
 }
}catch(e){console.warn('Switching to the lightweight renderer.',e);await fallback()}
