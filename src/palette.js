import {Color,Vector2,Vector3} from '../vendor/three.module.min.js'
export const worlds=[
 ['Champagne Gold','ffad47','fff0bf','e7aa54','fff2da','ffbe9b','064639','82abe6','273d73','e0ecff','6eb6cc','8078bb',.065,.81,.77],
 ['Frozen Wonderland','8edbff','ecfcff','c8e1ff','d9ffff','a5c7ff','0e5665','b9e8ff','28578c','bbebff','97ffff','7697e7',.16,.99,.94],
 ['Rose Gold Fantasy','ffa481','ffe9cd','ef8b6d','ffe4df','fe9ca9','304744','cfaee2','583568','ffd1c4','fe949e','b992f4',.19,.9,.79],
 ['Aurora Borealis','66f1cd','e1fcff','ad84ea','cdfff6','ffbeda','074b4d','9bbedc','25285b','acffde','40f4c4','9945ec',1.24,.94,.82],
 ['Midnight Diamond','c3d9ff','f6fcff','9cadd8','e9faff','999ce6','113449','9ebce4','101c43','d3e3ff','6d96ff','354bc9',.12,.61,.58]]
const keys=['flame','core','metal','pearl','rose','ever','snow','dusk','luna','veilA','veilB','curtain','exposure','bloom']
export function palette(){
  const u={}
  const pack=o=>Object.entries(o).forEach(([k,value])=>u[k]={value})
  pack({clock:0,intro:0,drift:0,yaw:0,bend:0,magic:100,flip:100,pulse:100,kind:0,density:1,
     origin:new Vector3(),screen:new Vector2(),moon:new Vector2(),foot:new Vector2(),pivot:new Vector2(),aspect:1,scale:1,px:1,nearZ:1,focusZ:13,zoom:1,lightTex:null,photo:null,woods:null,atlas:null,through:null})
  const values=worlds.map(w=>w.slice(1).map((x,i)=>i<11?new Color('#'+x):x))
  keys.forEach((k,i)=>u[k]={value:i<11?values[0][i].clone():values[0][i]})
  let from=values[0],to=values[0],start=-10
  const select=(n,t,init=false)=>{
    from=keys.map((k,i)=>i<11?u[k].value.clone():u[k].value);to=values[n];start=t-(init?1.85:0)
  }
  const update=t=>{
    const a=Math.max(0,Math.min(1,(t-start)/1.8)),s=a*a*(3-2*a)
    keys.forEach((k,i)=>{if(i<11)u[k].value.lerpColors(from[i],to[i],s);else u[k].value=from[i]+(to[i]-from[i])*s})
  }
  return {u,select,update}
}
