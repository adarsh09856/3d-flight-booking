// Single progress value for pointer scrubbing, wheel input, keyboard, playback and capture.
export function journey({state,now,redraw,end,advance}){
 let p=0,goal=0,rate=0,last=0,priming=false,ignore=0,delta=0,stamp=0,back=false
 const times={intro:6400,cut:7450,land:6000}
 const clamp=x=>Math.max(0,Math.min(1,x))
 const meter=()=>document.getElementById('scrub')
 const button=()=>document.querySelector('[data-do=play]')
 function ui(){
  if(meter())meter().value=Math.round(p*1000)
  if(button())button().textContent=rate?'Ⅱ  Pause':'▶  Play'
 }
 function play(dir){priming=false;rate=dir;if(dir)back=dir<0;last=now();goal=p;ui();redraw()}
 function begin(value=0,dir=0){
  p=goal=value;last=now();back=dir<0;ignore=0
  play(dir)
  meter().oninput=e=>{rate=0;goal=e.target.value/1000;back=goal<p&&state()==='cut';redraw()}
 }
 function tick(t){
  const dt=Math.max(0,Math.min(64,t-last));last=t
  if(priming&&p>=.18){priming=false;rate=0}
  if(rate)goal=p=clamp(p+rate*dt/times[state()])
  else p+=(goal-p)*(1-Math.exp(-dt/143))
  if(Math.abs(p-goal)<.001)p=goal
  ui()
  if(p>=1&&goal===1||p===0&&back&&goal===0){
   rate=0;ignore=t+330;end(p===1);return null
  }
  if(rate||goal!==p)redraw()
  return p
 }
 function move(d,force=false){
  const t=now(),s=state()
  if(!d||s==='boot'||(!force&&t<ignore))return
  if(times[s]){
   priming=false
   if(rate)goal=p
   if(s==='cut'&&document.body.dataset.exit==='yes')d=-d
   rate=0;back=d<0
   goal=clamp(goal+d/(s==='cut'?1370:1120))
   if(back&&s!=='cut')back=false
   ui();redraw();return
  }
  if(t-stamp>220||delta*d<0)delta=0
  delta+=d;stamp=t
  if(force||Math.abs(delta)>=88){ignore=t+380;delta=0;advance(Math.sign(d))}
 }
 function wheel(e){
  if(e.ctrlKey||document.querySelector('dialog[open]')||e.target.closest('select'))return
  const pane=e.target.closest('.scroll')
  if(pane&&pane.scrollHeight>pane.clientHeight+2){
   if(e.deltaY>0?pane.scrollTop+pane.clientHeight<pane.scrollHeight-2:pane.scrollTop>2)return
  }
  e.preventDefault()
  move(e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?650:1))
 }
 window.addEventListener('wheel',wheel,{passive:false})
 let touch
 document.addEventListener('touchstart',e=>{
  touch=null
  if(e.touches.length!==1||e.target.closest('dialog,select,input,.scroll'))return
  const {clientX:x,clientY:y}=e.touches[0]
  touch={x,y,s:state(),axis:''}
 },{passive:true})
 document.addEventListener('touchmove',e=>{
  if(!touch||touch.s!==state()||e.touches.length!==1)return
  const {clientX:x,clientY:y}=e.touches[0]
  const dy=touch.y-y
  if(!touch.axis&&Math.abs(dy)+Math.abs(touch.x-x)>6)touch.axis=Math.abs(dy)>Math.abs(touch.x-x)?'y':'x'
  if(touch.axis==='y'){
   if(e.cancelable)e.preventDefault()
   move(dy*2.05);touch.y=y
  }
 },{passive:false})
 window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.matches('input,select,textarea,button'))return
  const dy={ArrowDown:145,ArrowUp:-145,PageDown:465,PageUp:-465}[e.key]
  if(dy){e.preventDefault();move(dy,true)}
  if(e.code==='Space'&&times[state()]){e.preventDefault();play(rate?0:document.body.dataset.exit==='yes'?-2:1)}
 })
 return {prime(){priming=true},begin,tick,move,toggle(){play(rate?0:document.body.dataset.exit==='yes'?-2:1)},seek(x){p=goal=clamp(x);back=x<=0&&document.body.dataset.exit==="yes";rate=0;ui()},get vertical(){return touch?.axis==='y'}}
}

