// Public creator settings only. Never put API credentials in this file.
(() => {
 // Paste a public link between the corresponding quotes. Empty = coming soon.
 const supportURL = '' // https://... optional coffee / tip page
 const contactURL = '' // https://... business profile or mailto:...
 const instagramURL = 'https://www.instagram.com/swe_adarsh_nule/'
 const chat=document.body.hasAttribute('data-whatsapp')
 const project = '3D Flight Booking'
 const accent = '#ff9b68'
 const credit = '© 2026 Adarsh Nule'
 const icons = {
  instagram:'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17.3 6.7h.1',
  work:'M3 18l2-5L17 1l5 5L10 18l-7 2zM14 4l5 5M15 21h7',
  cup:'M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M6 2v2m4-2v2m4-2v2',
  share:'M12 16V2m-5 5 5-5 5 5M4 12v9h16v-9',
  close:'M5 5l14 14M5 19 19 5'
 }
 const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
 const host=document.createElement('div')
 document.body.append(host)
 const shadow=host.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
  *{box-sizing:border-box}dialog{--accent:${accent};font:14px/1.45 system-ui,sans-serif;color:#f9f8f4;background:linear-gradient(145deg,#202631,#101319 64%);border:1px solid #ffffff29;padding:24px;border-radius:25px;width:min(416px,calc(100% - 26px));max-height:90dvh;overflow:auto;overscroll-behavior:contain;box-shadow:0 24px 100px #0008;margin:auto}
  dialog::backdrop{background:#06081299;backdrop-filter:blur(7px)}
  h2{font-size:26px;margin:11px 0 0;letter-spacing:-1px;font-weight:600;line-height:1.14}
  p{margin:8px 0 19px;color:#c8ccd3;font-size:13px}
  a,button{display:flex;align-items:center;gap:13px;font:inherit;color:inherit;text-decoration:none;background:transparent;border:0;cursor:pointer;text-align:left;padding:0}
  svg{width:19px;height:19px;flex-shrink:0}
  a:focus-visible,button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
  .exit{width:36px;height:36px;background:#ffffff12;border-radius:50%;justify-content:center}
  .by{display:flex;align-items:center;justify-content:space-between}
  .by span{color:var(--accent);font-size:11px;letter-spacing:1.5px;font-weight:700;text-transform:uppercase}
  .pending{display:flex;gap:13px;align-items:center}
  .pending em{display:block;margin-left:auto;color:#bfc7d1;font-weight:500;font-size:10px;line-height:1.2;text-align:right;max-width:48px;font-style:normal}
  .pending.item:hover{color:inherit}
  .item{border-top:1px solid #ffffff1f;width:100%;padding:16px 0}
  .item:hover,.exit:hover{color:var(--accent)}
  .item>svg{color:var(--accent);height:21px;width:21px}
  .item strong{display:block;font-size:15px;font-weight:600}
  .item small{display:block;font-size:12px;color:#bdc4d0;margin-top:3px}
  i{margin-left:auto;font-style:normal;font-size:18px;color:var(--accent)}
  footer{color:#afb6c2;border-top:1px solid #ffffff1f;padding-top:16px;font-size:11px}
  footer b{color:#e5e7ec;display:block;font-size:12px;margin-bottom:4px}
  input{width:100%;font:inherit;color:white;background:#131720;border:1px solid #ffffff3d;padding:10px;margin-bottom:12px;border-radius:10px}
  [hidden]{display:none}
 </style>
 <dialog aria-labelledby="heading">
 <div class="by"><span>By Adarsh Nule</span><button class="exit" aria-label="Close">${icon('close')}</button></div>
 <h2 id="heading">${project}</h2>
 <p>Open the flight booking reel on @swe_adarsh_nule’s Instagram profile.</p>
 <div id="actions"></div>
 <button class="item" id="share" hidden>${icon('share')}<span><strong>Copy demo link</strong><small role="status">Share this interactive website</small></span></button>
 <input readonly hidden aria-label="Demo URL">
 <footer><b>${credit}</b>Original design and code. Third-party assets and libraries belong to their respective owners.</footer>
 </dialog>`
 const find=q=>shadow.querySelector(q)
 const panel=find('dialog')
 function link(name,title,detail,url){
  let active=false
  if(url)try{
   const dest=new URL(url)
   active=(name==='work'&&chat&&dest.origin===location.origin&&dest.pathname==='/hire')||(dest.protocol==='https:'&&!dest.username&&!dest.password&&!/(^|\.)github(usercontent)?\.com$/i.test(dest.hostname))||
     (name==='work'&&dest.protocol==='mailto:'&&dest.pathname.includes('@'))
  }catch{}
  const row=document.createElement(active?'a':'div')
  row.className=active?'item':'item pending'
  if(active){row.href=url;row.rel='noopener noreferrer';row.target='_blank'}
  row.innerHTML=icon(name)+'<span><strong>'+title+'</strong><small>'+detail+'</small></span>'+(active?'<i>↗</i>':'<em>Coming soon</em>')
  row.id=name;find('#actions').append(row)
 }
 link('instagram','Request code on Instagram','Comment FLIGHT for the code',instagramURL)
 link('cup','Buy me a coffee','Support this project',supportURL)
 link('work',chat?'Hire me via WhatsApp':'Hire me',chat?'Discuss your project on WhatsApp':'Websites and interactive 3D',chat?new URL('/hire',location.origin).href:contactURL||instagramURL)
 const share=find('#share')
 if(location.protocol==='https:'&&!/^(localhost|127\.|\[::1\]|0\.0\.0\.0|github\.com$)/i.test(location.hostname)){
  const url=location.origin+location.pathname
  share.hidden=false
  share.onclick=async()=>{
   try{await navigator.clipboard.writeText(url);find('#share small').textContent='Demo link copied'}
   catch{const field=find('input');field.hidden=false;field.value=url;field.select();find('#share small').textContent='Select and copy the link below'}
  }
 }
 find('.exit').onclick=()=>panel.close()
 panel.onclick=e=>{
  const r=panel.getBoundingClientRect()
  if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()
 }
 panel.addEventListener('close',()=>{find('input').hidden=true;find('#share small').textContent='Share this interactive website'})
 for(const type of ['wheel','touchstart','touchmove','keydown','click'])shadow.addEventListener(type,e=>e.stopPropagation())
 customElements.define('project-info',class extends HTMLElement{
  connectedCallback(){
   if(this.shadowRoot)return
   const root=this.attachShadow({mode:'open'})
   root.innerHTML=`<style>
    :host{display:inline-flex;pointer-events:auto;flex-shrink:0}
    button{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:40px;border:1px solid #ffffff57;padding:0 15px;height:42px;background:#101722a8;color:#fff;cursor:pointer;font:600 13px system-ui,sans-serif;backdrop-filter:blur(12px);white-space:nowrap}
    svg{height:18px;width:18px;color:${accent}}
    button:hover{background:#1a2333}button:focus-visible{outline:2px solid ${accent};outline-offset:3px}
    @media(max-width:1100px){button{width:37px;height:37px;padding:0}span{display:none}}
    @media print{:host{display:none}}
   </style><button type="button" aria-label="Get code, support or hire Adarsh Nule" title="Get code, support or hire Adarsh Nule" aria-haspopup="dialog">${icon('instagram')}<span>Code &amp; contact</span></button>`
   const open=name=>{
    if(panel.open)return
    for(const item of find('#actions').children)item.style.background=''
    if(name)find('#'+name).style.background='linear-gradient(90deg,#ff9b681c,transparent)'
    panel.showModal()
   }
   if(['intro','home'].includes(document.body.dataset.state)){
    this.setAttribute('expanded','')
    const buttons=[['instagram','Get code'],['cup','Buy me a coffee'],['work','Hire me']]
    root.querySelector('button').remove()
    root.querySelector('style').textContent+=`
     :host{border:1px solid #ffffff52;border-radius:28px;background:#0f1b2bbd;backdrop-filter:blur(18px);padding:3px;box-shadow:0 5px 25px #060d1a26}
     button,a{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;width:auto;padding:0 13px;white-space:nowrap;color:white;background:none;border:0;backdrop-filter:none;font:600 13px DM,system-ui,sans-serif;text-decoration:none;border-radius:22px}
     button:hover,a:hover{background:#ffffff1c}
     a:focus-visible{outline:2px solid ${accent};outline-offset:2px}
     svg{width:16px;height:16px}
     @media(max-width:890px){button,a{font-size:12px;padding:0 8px;gap:5px}}
     @media(max-width:760px){
      :host{position:absolute;top:calc(100% - 14px);left:50%;transform:translateX(-50%);width:min(94vw,390px);box-sizing:border-box}
      button,a{flex:1;height:33px;padding:0 4px}
     }
     @media(max-width:360px){button,a{font-size:11px;padding:0 3px;gap:4px}svg{height:14px;width:14px}}
    `
    for(const [name,text] of buttons){
     const row=find('#'+name)
     const direct=name!=='instagram'&&row.tagName==='A'
     const item=document.createElement(direct?'a':'button')
     if(direct){if(name==='work'&&chat){item.title='Hire me via WhatsApp';item.setAttribute('aria-label',item.title)}item.href=row.href;item.target='_blank';item.rel='noopener noreferrer'}
     else{item.type='button';item.setAttribute('aria-haspopup','dialog');item.onclick=()=>open(name)}
     item.innerHTML=icon(name)+text
     root.append(item)
    }
   }else root.querySelector('button').onclick=()=>open()
  }
 })
})()
