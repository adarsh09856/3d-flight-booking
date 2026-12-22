import {journey} from './journey.js'
import './creator.js'
import * as T from 'three'
import QRCode from 'qrcode'
import {makeJet} from './jet.js'
import {cabin} from './room.js'
import {airports,letters,seats,fmt,dates,day,flights,bags,meals,code,taken,quote,validate} from './model.js'
const $=id=>document.getElementById(id),app=$('app'),canvas=document.querySelector('canvas'),vp=$('viewport'),dialog=$('dialog'),labels=$('labels')
const el=(q)=>document.querySelector(q)
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const city=c=>safe(airports[c][0])
const icon='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1c1.1 0 1.55 1.1 1.55 2.4v5.3l8.6 5v2.2l-8.6-2.7v5.65l2.8 2.04V23L12 21.65 7.65 23v-2.1l2.8-2.05V13.2l-8.6 2.7v-2.2l8.6-5V3.4C10.45 2.1 10.9 1 12 1Z"/></svg>'
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const record=window.__capture===true
const now=()=>record?window.frameTime:performance.now()
const offline=location.protocol==='file:'||document.body.hasAttribute('data-browser-booking')
const initial=()=>({from:'BOM',to:'SIN',date:dates(7),flight:0,premium:false,count:1,ids:[],bag:0,meal:0,names:[],email:'',request:crypto.randomUUID()})
let trip=initial(),state='boot',start=0,selected='12A',row=12,blocked=[],drag,ticket=null,history=[],saving=false,tipTimer
const pay=()=>quote(trip),money=()=>fmt(pay().grand)
const btn=(action,label,cls='',more='')=>'<button type="button" data-do="'+action+'" class="'+cls+'" '+more+'>'+label+'</button>'
const primary=(action,label,disabled=false)=>btn(action,label+' <i>→</i>','cta',disabled?'disabled':'')
const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>'
const route=s=>'<div class="route leg"><b>'+s.from+'</b><hr>'+icon+'<hr><b>'+s.to+'</b></div>'
const contact=action=>'<div class="pair contact"><project-info></project-info>'+action+'</div>'
const nav=()=>'<header><div class="pair">'+btn('home',icon,'icon','aria-label="Flight search"')+btn('replay','↻ <span>Takeoff</span>','pill','aria-label="Replay takeoff"')+'</div>'+contact(btn('trips','My trips ↗','pill'))+'</header>'
const heading=(label,name,back)=>'<div class="pad"><div class="line"><div><small>'+label+'</small><h2>'+name+'</h2></div>'+btn(back,'←','back','aria-label="Back"')+'</div></div>'
function notify(text){clearTimeout(tipTimer);$('notice').textContent=text;$('notice').hidden=false;tipTimer=setTimeout(()=>$('notice').hidden=true,3200)}
function local(){
 try{return JSON.parse(localStorage.getItem('flightRecords')||'[]')}catch{return []}
}
async function api(path,s){
 if(offline){
  const db=local()
  if(path==='/history')return db
  if(path.startsWith('/busy'))return db.filter(t=>code(t)===code(trip)).flatMap(t=>t.ids)
  if(path==='/cancel'){localStorage.setItem('flightRecords',JSON.stringify(db.filter(t=>t.id!==s.id)));return {ok:true}}
  const old=db.find(t=>t.request===s.request)
  if(old)return old
  const t={...validate(s),request:s.request,id:crypto.randomUUID()}
  if(db.some(b=>code(t)===code(b)&&b.ids.some(x=>t.ids.includes(x))))throw Error('A seat was just taken. Choose another seat.')
  localStorage.setItem('flightRecords',JSON.stringify([t,...db]));return t
 }
 const response=await fetch(path,s?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s)}:{})
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Please try again.')
 return data
}
let w,h,renderer,jet,room,last=0,request=0,cameraKind='',dirty=true
const duration={intro:6400,cut:7450,land:6000}
let leaving=false,searching=false,afterRise=null
const story=journey({state:()=>state,now,redraw,end(forward){
 if(state==='intro')home()
 else if(state==='land')showPass(ticket)
 else if(forward)seating(true)
 else if(leaving)extras()
 else results()
},advance(dir){
 if(saving||searching||afterRise)return
 if(dir<0){
  if(state==='home'&&!reduce.matches){cinematic('intro',.995,0);story.move(-155,true)}
  else if(state==='seats'){
   if(room.mode!=='top')cameraTo('top')
   else if(!reduce.matches){cinematic('cut',.995,0);story.move(-160,true)}
   else results()
  }else if(state==='pass'&&!reduce.matches){cinematic('land',.995,0);story.move(-150,true)}
  else if(state==='extras'&&!reduce.matches){cinematic('cut',0,0,true);story.move(-165,true)}
  else {const cmd={results:'home',extras:'seats',details:'extras',review:'details'}[state];if(cmd)action(cmd)}
  return
 }
 if(state==='results'){action('flight:'+trip.flight+':scroll').catch(e=>notify(e.message));return}
 if(state==='seats'){
  if(trip.ids.length===trip.count)action('extras:scroll')
  else if(room.mode==='top'&&row<18)scrollRow(1)
  else notify('Choose '+(trip.count-trip.ids.length)+' more seat'+(trip.count-trip.ids.length===1?'':'s')+' to continue.')
  return
 }
 if(state==='review')return notify('Confirm your demo booking to start landing.')
 const cmd={home:'search',extras:'details',details:'review'}[state]
 if(cmd)action(cmd).catch(e=>notify(e.message))
}})

function page(next,markup){
 $('notice').hidden=true
 if(dialog.open)dialog.close()
 afterRise=null;state=next;start=now();document.body.dataset.state=next
 app.innerHTML=markup;labels.replaceChildren();dirty=true
 vp.style.opacity=1
 resize();redraw()
}
function resize(){
 const changed=vp.clientWidth!==w||vp.clientHeight!==h
 w=vp.clientWidth;h=vp.clientHeight
 if(!renderer||!w||!h)return
 if(changed||!renderer.domElement.width){renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.sqrt(1220000/(w*h))))
  renderer.setSize(w,h,false)}
 if(room&&state==='seats')room.resize(w,h,now())
 dirty=true;redraw()
}
function redraw(){if(!record&&!request&&!document.hidden)request=requestAnimationFrame(frame)}
function frame(t){
 request=0
 if(!jet)return
 if(!record&&state==='home'&&!dirty&&!reduce.matches&&t-last<30){redraw();return}
 const p=duration[state]?story.tick(t):1
 if(p===null){if(record)frame(t);return}
 if(state==='seats'){
  room.draw(renderer,w,h,t,dirty,jet)
  if(dirty||room.moving||cameraKind!==room.mode||labels.hidden&&room.mode==='top'){
   cameraKind=room.mode;placeLabels()
  }
  dirty=false
  if(room.moving)redraw()
  else if(afterRise){const done=afterRise;afterRise=null;done()}
  return
 }
 jet.render(renderer,w,h,state,p,t/1000,t-last,reduce.matches?1000:t-start)
 if(duration[state]){
  const phase=state==='intro'?(p<.18?'Ready for takeoff':p<.66?'Taking off':'Above the clouds'):state==='cut'?(p<.26?'Cabin preview':p<.67?leaving?'Closing the roof':'Opening the roof':leaving?'Returning to flight':'Choose your seat'):(p<.61?'Arriving in '+city(ticket.to):p<.83?'Touchdown':'Welcome to '+city(ticket.to))
  if(state==='intro'){
   const loader=$('runup')
   loader.style.opacity=1-T.MathUtils.smoothstep(p,.12,.18)
   loader.style.setProperty('--launch',Math.min(1,p/.12)*100+'%')
   loader.querySelector('b').textContent=Math.round(Math.min(1,p/.12)*100)+'%'
  }
  if($('phase').textContent!==phase)$('phase').textContent=phase
  if(state==='cut'){
   const k=T.MathUtils.smootherstep(p,.56,1)
   $('approach').style.transform=innerWidth<=760&&!(innerHeight<=500&&innerWidth>innerHeight)?'translateY('+(100-k*100)+'%)':'translateX('+(100-k*100)+'%)'
   el('.flightUI').style.opacity=1-(record?1:0)*T.MathUtils.smoothstep(p,.54,.68)
   if(p>.68&&!record)el('.flightUI').style.opacity=1
   el('.flightUI').classList.toggle('compact',p>.68)
   if(record&&p>.68)el('.flightUI').style.opacity=0
  }
 }
 if(!reduce.matches&&(state==='home'||['results','extras','details','review','pass'].includes(state)&&t-start<920))redraw()
 last=t;dirty=false
}
function home(){
 jet.reset()
 const s=trip
 const field=(id,title,val)=>btn(id,'<span>'+title+'</span><strong>'+val+'</strong>','field')
 page('home',nav()+'<div class="hero"><h1>Where to<br>next<em>?</em></h1></div><div class="dock"><div class="actions"><div class="tools">'+btn('economy','Economy',!s.premium?'on':'')+btn('premium','Premium',s.premium?'on':'')+'</div><span class="hint">Drag to rotate · Scroll ↓</span></div><div class="search">'+field('from','From · '+s.from,city(s.from))+btn('swap','⇄','swap','aria-label="Swap airports"')+field('to','To · '+s.to,city(s.to))+field('date','Departure',day(s.date).slice(0,-5))+field('people','Travellers',s.count+' Adult'+(s.count>1?'s':''))+primary('search','Search flights')+'</div></div>')
}
function cinematic(view,value=0,dir=record?0:1,exit=false){
 const s=view==='land'?ticket:trip
 leaving=exit;document.body.dataset.exit=exit?'yes':'no'
 const hint='ontouchstart' in window?'Swipe to fly':'Scroll to fly'
 const sheet=view==='cut'?'<aside id="approach" inert>'+heading(s.from+' → '+s.to+' · '+flights[s.flight],'Choose seats','results')+'<div class="scroll"><p>Pick a seat to preview your view.</p></div></aside>':''
 const loader=view==='intro'?'<div id="runup"><div class="line"><small>Flight systems</small><b>0%</b></div><div class="runline">'+icon+'</div></div>':''
 page(view,sheet+loader+'<div class="flightUI"><header><div class="pill">'+icon+' '+s.from+' &nbsp;→&nbsp; '+s.to+'</div>'+contact(btn('skip',view==='intro'?'Search flights ↗':view==='land'?'View pass ↗':exit?'Extras ↗':'Seats ↗','pill'))+'</header><div class="bottom"><div><small class="dim">'+(view==='land'?'Booking confirmed':view==='cut'?'Cabin · 90 seats':'Flight preview')+'</small><h2 id="phase">Preparing your flight</h2></div><div class="rail"><div class="line"><span>↕ &nbsp;'+hint+'</span>'+btn('play','▶ Play','pill')+'</div><input type="range" id="scrub" aria-label="Flight progress" min="0" max="1000" value="0"></div></div></div>')
 story.begin(value,dir)
}
function popup(title,html){
 dialog.innerHTML='<div class="line"><h3>'+title+'</h3>'+btn('close','×','back','aria-label="Close"')+'</div>'+html
 if(!dialog.open)dialog.showModal()
}
const keys=Object.keys(airports),suggest=['BOM','SIN','DEL','DXB','BLR','GOI','LHR','HND','JFK','SYD']
function airport(side){
 popup(side==='from'?'Flying from':'Flying to','<input id="find" type="search" aria-label="City or airport" placeholder="City or airport code" autocomplete="off"><div class="results"></div>')
 function render(){
  const q=$('find').value.toLowerCase().trim()
  const results=(q?[q.toUpperCase(),...keys.filter(k=>k.toLowerCase().startsWith(q)||airports[k][0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))]:suggest)
  const list=[...new Set(results)].filter(k=>Object.hasOwn(airports,k)&&k!==trip[side==='from'?'to':'from']).slice(0,35)
  el('.results').innerHTML=list.map(k=>btn('airport:'+side+':'+k,'<b>'+k+'</b>'+city(k)+'<span>'+airports[k][1]+'</span>','option')).join('')||'<p>No airport found. Try a city or a three-letter code.</p>'
 }
 $('find').oninput=render;$('find').focus();render()
}
function panel(next,title,body,foot='',cls=''){
 page(next,'<div class="asideHero">'+nav()+'</div><aside class="'+cls+'">'+title+'<div class="scroll">'+body+'</div>'+foot+'</aside>')
}
function results(){
 const s=trip
 const fares=flights.map((time,i)=>{
  const {base,duration}=quote({...s,flight:i})
  return btn('flight:'+i,line('<b>'+time+'</b>',fmt(base))+'<div class="line muted"><span>'+['Morning','Afternoon','Evening'][i]+' · '+duration+'</span><span>per adult →</span></div>','fare'+(i===s.flight?' choice':''))
 }).join('')
 panel('results',heading('One way · '+day(s.date),'Select a flight','home'),route(s)+line(city(s.from),city(s.to))+'<p>'+s.count+' adult'+(s.count>1?'s':'')+' · '+(s.premium?'Premium':'Economy')+' · '+pay().km.toLocaleString('en-IN')+' km</p>'+fares+'<p>Scroll to preview the highlighted flight or pick a time. Demo fares and local departure times.</p>')
}
async function inventory(){
 const key=code(trip)
 const booked=await api('/busy?flight='+key)
 if(key!==code(trip))return false
 blocked=[...taken(trip),...booked]
 trip.ids=trip.ids.filter(id=>!blocked.includes(id))
 return true
}
function kind(id){return 'AF'.includes(id.at(-1))?'Window':'CD'.includes(id.at(-1))?'Aisle':'Middle'}
function seating(first=false){
 row=first?12:row
 if(first)selected='12A'
 const controls='<div class="viewUI"><header><h2 id="cameraName">Top view</h2>'+contact(btn('plane','Aircraft ↗','pill'))+'</header><div class="tools">'+btn('top','Top view','on')+btn('aisle','Row')+btn('view','Seat view')+btn('tour','Tour')+'</div></div>'
 page('seats',controls+'<aside class="seatpanel">'+heading(trip.from+' → '+trip.to+' · '+flights[trip.flight],'Choose seats','results')+'<div class="scroll" id="seatMenu"></div><footer id="seatFoot"></footer></aside>')
 room.row(row);room.go('top',selected,now()-2,true)
 showSelection();cameraUI('top')
}
function cameraUI(type){
 $('cameraName').textContent=type==='top'?'Top view':type==='tour'?'Cabin tour':type==='aisle'?'Row '+row:selected+' · '+kind(selected)
 el('.viewUI .tools').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.do===type))
}
function showSelection(){
 const s=trip
 const buttons=[...letters].map(c=>{
  const id=row+c
  return btn('seat:'+id,id,'seat'+(s.ids.includes(id)?' sel':'')+(selected===id?' preview':''),blocked.includes(id)?'disabled':'')
 }).join('')
 $('seatMenu').innerHTML='<div class="desk">'+route(s)+line(day(s.date),s.premium?'Premium':'Economy')+'<p>Pick a seat in the cabin or use the row buttons. Drag the top view to move along the aircraft.</p></div><div class="rows">'+btn('prev','−','',row===4?'disabled':'')+'<h3>Row '+row+' <span class="muted"> / 18</span></h3>'+btn('next','+','',row===18?'disabled':'')+'</div><div class="grid">'+buttons+'</div><div class="line muted"><span>Window</span><span>Aisle</span><span>Window</span></div><div class="desk"><p>Struck-through seats are taken. Tap another seat to change your view.</p><br><h3>Your seats</h3></div><div style="margin-top:6px">'+s.ids.map(id=>btn('remove:'+id,id+' ×','chip','aria-label="Remove '+id+'"')).join('')+'</div>'
 $('seatFoot').innerHTML=line(s.ids.length+' / '+s.count+' seats',money())+primary('extras','Continue',s.ids.length!==s.count)
 room.mark(s.ids,blocked)
 dirty=true;redraw()
}
function placeLabels(){
 labels.hidden=room.mode!=='top'||room.moving
 if(labels.hidden){labels.innerHTML='';return}
 const [a]=room.locate('12A'),[b]=room.locate('12B')
 labels.style.setProperty('--label',clamp((b-a)*w*.84,23,54)+'px')
 labels.innerHTML=seats.map(id=>{
  const [x,y,z]=room.locate(id)
  if(z>1||y*h<57||y*h>h-78)return ''
  return btn('seat:'+id,id,trip.ids.includes(id)?'sel':'','style="left:'+x*100+'%;top:'+y*100+'%" '+(blocked.includes(id)?'disabled':''))
 }).join('')
}
const clamp=T.MathUtils.clamp
function liftToMap(done){
 if(room.mode==='top'&&!room.moving&&row===12||reduce.matches){done();return}
 row=12;cameraTo('top','12'+selected.at(-1));afterRise=done
}
function cameraTo(type,id=selected,snap=false){
 afterRise=null
 if(type==='tour'){id='12A';row=12}
 selected=id;room.row(row);room.go(type==='view'?'seat':type,id,now(),snap)
 showSelection();cameraUI(type)
}
function choose(id){
 if(blocked.includes(id)){notify('This seat is taken.');return}
 const ids=trip.ids
 if(!ids.includes(id)){
  if(ids.length===trip.count)ids.splice(Math.max(0,ids.indexOf(selected)),1,id)
  else ids.push(id)
 }
 row=parseInt(id);cameraTo('view',id)
}
function scrollRow(d){
 row=clamp(row+d,4,18)
 cameraTo('top',row+selected.at(-1))
}
function foot(label,action){return '<footer>'+line('Total · '+trip.count+' adult'+(trip.count===1?'':'s'),money())+primary(action,label)+'</footer>'}
function extras(){
 const s=trip
 const select=(key,title,options)=>'<label>'+title+'<select id="'+key+'">'+options.map(([name,cost],i)=>'<option value="'+i+'" '+(s[key]===i?'selected':'')+'>'+name+' · '+(cost?fmt(cost):'Included')+'</option>').join('')+'</select></label>'
 panel('extras',heading('Optional extras','Make it yours','seats'),route(s)+line('Seats',s.ids.join(', '))+select('bag','Baggage',bags)+select('meal','Onboard meal',meals)+'<p>Prices apply to each traveller. A cabin bag is always included.</p><div id="extrasCost" class="bill"></div>',foot('Passenger details','details'))
 function refresh(){s.bag=+$('bag').value;s.meal=+$('meal').value;$('extrasCost').innerHTML=bill();el('footer .line b').textContent=money()}
 $('bag').onchange=$('meal').onchange=refresh;refresh()
}
function bill(){
 const q=pay()
 return line('Base fare',fmt(q.fare))+line('Extras',fmt(q.extras))+line('Demo tax · 5%',fmt(q.tax))
}
function details(){
 const s=trip
 panel('details',heading('Passenger details','Who’s flying?','extras'),'<form id="travellers">'+s.ids.map((id,i)=>'<label>Adult '+(i+1)+' · '+id+'<input id="name'+i+'" name="name'+i+'" placeholder="Full name" required maxlength="60" minlength="2" value="'+safe(s.names[i]||'')+'"></label>').join('')+'<label>Contact email<input id="email" name="email" type="email" required maxlength="120" placeholder="you@example.com" value="'+safe(s.email)+'"></label><p>Demo booking. Use sample details. No email will be sent.</p><button type="submit" hidden></button></form>',foot('Review trip','review'))
 $('travellers').oninput=()=>{s.names=s.ids.map((_,i)=>$('name'+i).value);s.email=$('email').value}
 $('travellers').onsubmit=e=>{e.preventDefault();s.names=s.ids.map((id,i)=>$('name'+i).value.trim());s.email=$('email').value.trim()
 try{validate(s);review()}catch(e){notify(e.message)}}
}
function review(){
 const s=trip
 panel('review',heading('Checkout','Review trip','details'),'<div class="summary">'+route(s)+line(day(s.date),flights[s.flight])+'<p>'+city(s.from)+' to '+city(s.to)+' · '+(s.premium?'Premium':'Economy')+'</p></div><div class="bill">'+s.names.map((n,i)=>line(safe(n),s.ids[i])).join('')+'<p>'+bags[s.bag][0]+' · '+meals[s.meal][0]+'</p></div>'+bill()+'<p>Simulated payment. No charge or live reservation will be made.</p>',foot('Confirm demo booking','book'))
}
async function book(){
 if(saving)return
 saving=true
 const b=el('[data-do="book"]');b.disabled=true
 try{
  const t=await api('/reserve',trip)
  ticket=t
  if(state==='review'){if(reduce.matches)showPass(t);else cinematic('land')}
 }catch(e){if(e.message.includes('taken')){await inventory();seating()}notify(e.message)}
 finally{saving=false;b.disabled=false}
}
function showPass(s){
 ticket=s
 const items=s.names.map((name,i)=>'<div class="pass">'+route(s)+line('<small>Passenger</small>'+safe(name),'<small>Seat</small>'+s.ids[i])+line('<small>Departure</small>'+day(s.date),flights[s.flight])+'<img id="qr'+i+'" alt="Demo pass QR code"><strong>'+s.id.slice(0,8).toUpperCase()+'</strong><p class="center">'+(s.premium?'Premium':'Economy')+' · Demo only</p></div>').join('')
 panel('pass',heading('Booking saved','Boarding pass','trips'),items+'<p>'+bags[s.bag][0]+' · '+meals[s.meal][0]+'</p>'+line('Demo total',fmt(s.amount))+'<br><div class="line noprint">'+btn('again','Replay landing','url')+btn('cancel','Cancel trip','danger')+'</div>','<footer>'+btn('print','Save or print pass','soft full')+primary('new','New trip')+'</footer>')
 s.ids.forEach((id,i)=>{const img=$('qr'+i);QRCode.toDataURL(['Demo only',s.id,s.from,s.to,s.date,flights[s.flight],id].join('|'),{margin:1,width:240}).then(url=>img.src=url)})
}
async function trips(){
 history=await api('/history')
 panel('history',heading('Saved on this device','My trips','new'),history.map((s,i)=>btn('ticket:'+i,route(s)+line(day(s.date),s.ids.join(', '))+'<p>'+flights[s.flight]+' · View pass →</p>','trip')).join('')||'<p>No trips yet. Start a search to book your first demo trip.</p>','<footer>'+primary('new','New trip')+'</footer>')
}

function handleClick(e){
 const b=e.target.closest('[data-do]');if(!b||b.disabled||saving)return
 action(b.dataset.do).catch(e=>notify(e.message))
}
async function action(value){
 const [a,x,y]=value.split(':')
 const s=trip
 switch(a){
 case 'play':story.toggle();break
 case 'skip':if(state==='cut'&&leaving)extras();else if(state==='cut')seating(true);else if(state==='land')showPass(ticket);else home();break
 case 'home':if(['pass','history'].includes(state))trip=initial();home();break
 case 'new':trip=initial();home();break
 case 'replay':jet.reset();cinematic('intro');break
 case 'economy':case 'premium':s.premium=a==='premium';home();break
 case 'from':case 'to':airport(a);break
 case 'swap':[s.from,s.to]=[s.to,s.from];home();break
 case 'airport':s[x]=y;home();break
 case 'close':dialog.close();break
 case 'people':popup('Travellers',[1,2,3,4].map(n=>btn('count:'+n,n+' adult'+(n===1?'':'s'),'option'+(s.count===n?' choice':''))).join(''));break
 case 'count':s.count=Number(x);home();break
 case 'date':popup('Departure date','<label>Choose a future date<input type="date" id="leave" min="'+dates(1)+'" max="'+dates(365)+'" required value="'+s.date+'"></label>'+primary('setDate','Apply date'));break
 case 'setDate':if($('leave').reportValidity()){s.date=$('leave').value;home()}break
 case 'search':if(s.from===s.to)return notify('Choose a different destination.');s.ids=[];s.request=crypto.randomUUID();results();break
 case 'results':if(state==='seats'&&!reduce.matches)liftToMap(()=>cinematic('cut',.999,-1.6));else results();break
 case 'flight':
  if(searching)return
  searching=true
  try{
   s.flight=Number(x);s.ids=[];s.request=crypto.randomUUID()
   if(await inventory()&&state==='results'){
    room.mark([],blocked)
    if(reduce.matches)seating(true)
    else if(y==='scroll'){cinematic('cut',0,0);story.move(140,true)}
    else cinematic('cut')
   }
  }finally{searching=false}
  break
 case 'seats':seating();break
 case 'plane':if(reduce.matches)results();else liftToMap(()=>cinematic('cut',.999,-1.6));break
 case 'prev':scrollRow(-1);break
 case 'next':scrollRow(1);break
 case 'seat':choose(x);break
 case 'top':case 'aisle':case 'tour':case 'view':cameraTo(a);break
 case 'remove':s.ids=s.ids.filter(id=>id!==x);showSelection();break
 case 'extras':
  if(s.ids.length===s.count){
   if(state==='seats'&&!reduce.matches){
    if(afterRise)return
    liftToMap(()=>{
     cinematic('cut',.999,y==='scroll'||record?0:-2.06,true)
     if(y==='scroll')story.move(155,true)
    })
   }else extras()
  }
  break
 case 'details':details();break
 case 'review':$('travellers').requestSubmit();break
 case 'book':await book();break
 case 'trips':await trips();break
 case 'ticket':showPass(history[Number(x)]);break
 case 'print':window.print();break
 case 'again':cinematic('land');break
 case 'cancel':popup('Cancel this demo trip?','<p>The seats will become available again.</p><br>'+btn('delete','Cancel trip','cta')+'<br>'+btn('close','Keep booking','soft full'));break
 case 'delete':await api('/cancel',{id:ticket.id});await trips();break
 }
}
document.addEventListener('click',handleClick)
canvas.addEventListener('webglcontextrestored',()=>{dirty=true;redraw()})
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,total:0,scroll:0}
}
canvas.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.total+=Math.abs(dx)+Math.abs(dy)
 if(e.pointerType==='touch'&&story.vertical)return
 if(state==='seats'){
  if(room.mode==='top'){drag.scroll+=dy;if(Math.abs(drag.scroll)>h*.12){scrollRow(-Math.sign(drag.scroll));drag.scroll=0}}
  else room.turn(dx/w*3.5,dy/h*2.2)
 }else if(!duration[state]){jet.turn(dx/w*4,dy/h*2);dirty=true}
 redraw()
}
canvas.onpointerup=e=>{
 if(drag&&drag.total<6&&state==='seats'&&!room.moving&&room.mode!=='seat'){
  const id=room.pick(e.clientX/w,e.clientY/h)
  if(id)choose(id)
 }
 drag=null
}
canvas.onpointercancel=()=>drag=null
window.onkeydown=e=>{if(state==='seats'&&!dialog.open&&e.key==='Escape')cameraTo('top')}
window.onresize=resize
document.addEventListener('visibilitychange',()=>{if(!document.hidden){dirty=true;redraw()}})
async function boot(){
 let loaded=0
 function progress(){loaded++;$('percent').textContent=loaded*20+'%';el('progress').value=loaded*20}
 const texture=async uri=>{const t=await new T.TextureLoader().loadAsync('data:image/jpeg;base64,'+uri);t.colorSpace=T.SRGBColorSpace;progress();return t}
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:record})
 const [sky,clouds]=await Promise.all([texture('SKY_IMAGE'),texture('CLOUDS_IMAGE'),document.fonts.ready])
 room=cabin(clouds);progress()
 jet=makeJet(sky,clouds,room.insert);progress()
 resize()
 jet.render(renderer,w,h,'intro',0,0,0);progress()
 if(reduce.matches)home();else cinematic('intro',0,record?0:1)
 if(!record&&!reduce.matches)story.prime()
 if(record)window.studio={seek:story.seek,frame(t){window.frameTime=t;frame(t)},get state(){return state},get trip(){return trip},action}
}
boot().catch(e=>{console.error(e);app.innerHTML='<div class="load">3D graphics could not start. Enable hardware acceleration and reload.</div>'})

