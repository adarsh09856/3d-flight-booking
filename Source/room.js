import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function cabin(sky){
const v=(...a)=>new T.Vector3(...a)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.009,140)
scene.background=new T.Color(0xffd9af)
const clamp=T.MathUtils.clamp
const pi=Math.PI
const insert=new T.Group();scene.add(insert)
let seating=false
const roof=[],batches=new Map(),matrix=new T.Object3D()
const paint=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.6,...props})
const flat=color=>new T.MeshBasicMaterial({color})
const mesh=(geo,mat,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);scene.add(m);return m
}
const square=new T.BoxGeometry()
const round=new RoundedBoxGeometry(1,1,1,1,.16)
const soft=new RoundedBoxGeometry(1,1,1,1,.215)
const circle=new T.CylinderGeometry(1,1,1,18)
function add(mat,x,y,z,w,h,d,g=square,tilt=0,roll=0,angle=0){
 const above=y>=1.74
 const key=mat.uuid+g.uuid+above+seating
 if(!batches.has(key))batches.set(key,{mat,g,above,seating,instances:[]})
 matrix.position.set(x,y,z);matrix.rotation.set(tilt,angle,roll);matrix.scale.set(w,h,d);matrix.updateMatrix()
 batches.get(key).instances.push(matrix.matrix.clone())
}
function fabric(color,grain){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d'),buf=ctx.createImageData(256,256)
 for(let i=0;i<buf.data.length;i+=4){
   const k=225-Math.random()*grain
   buf.data.set([k,k,k,255],i)
 }
 ctx.putImageData(buf,0,0)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return paint(color,{map:tex,roughness:.65})
}
const midnight=fabric(0x223450,44),leather=fabric(0x19283b,32),floor=fabric(0x30303b,93),welt=paint(0x6f655e)
const edge=paint(0x101923),charcoal=paint(0x272d35),shell=paint(0x3e4955),alloy=paint(0xa5a4a5,{metalness:.33,roughness:.31})
const white=paint(0xf2ede6),trim=paint(0xbab2a7),cream=paint(0xfff4e1),seam=paint(0x827971)
const light=flat(0xffedc7),cove=flat(0xffcca0),tint=flat(0xff5d12),warm=flat(0xffdeb0)
scene.add(new T.HemisphereLight(0xfff5e9,0xa09a9d,1.43))
const sun=new T.DirectionalLight(0xffbf82,2.35);sun.position.set(-7,2.2,2.8);scene.add(sun)
const rim=new T.DirectionalLight(0xb1d8ff,.68);rim.position.set(2,4,-5);scene.add(rim)
// Scene-space shading makes the sunlight follow the geometry as the eye moves.
function illuminate(mat,kind){
 mat.customProgramCacheKey=()=>kind
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 xyz;varying vec3 localPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    xyz=(instanceMatrix*vec4(transformed,1.)).xyz;localPos=position;
    #include <project_vertex>`)
  shader.fragmentShader='varying vec3 xyz;varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float x=abs(xyz.x),h=xyz.y,z=xyz.z;
    float dz=abs(mod(z+.545,1.09)-.545);
    float lightPool=exp(-14.*dz*dz-6.*(h-1.12)*(h-1.12));
    float side=exp(-2.6*abs(x-1.93));
    float beam=mod(z+.545+.14*(xyz.x+2.),1.09)-.545;
    float stripe=exp(-33.*beam*beam)*exp(-8.*pow(abs(h-1.3+.155*(xyz.x+2.)),2.));
    float occlusion=mix(.26,1.,smoothstep(.12,1.23,h));
    vec3 warm=vec3(1.,.49,.19);
    float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    ${kind==='wall'?`
      outgoingLight*=.32+.38*occlusion+.36*lightPool;
      outgoingLight+=warm*(side*lightPool*.58+.61*exp(-10.*abs(h-1.77))*side+.45*exp(-22.*abs(x-.56))*smoothstep(1.87,2.26,h));
      outgoingLight+=warm*.21*exp(-10.*abs(h-1.82)-20.*dz*dz)*smoothstep(.72,1.25,x);
    `:`
      outgoingLight*=occlusion*(.83+.25*localPos.y);
      outgoingLight+=warm*stripe*(.038+.17*edge)*occlusion;
      outgoingLight+=edge*vec3(.081,.105,.15)*occlusion;
      outgoingLight+=vec3(.024,.019,.018)*smoothstep(.38,.5,localPos.y)*occlusion;
    `}
    #include <opaque_fragment>`)
 }
}
for(const mat of [midnight,leather,edge,charcoal,shell])illuminate(mat,'seat')
for(const mat of [white,trim,cream,seam])illuminate(mat,'wall')

sky.colorSpace=T.SRGBColorSpace
const out=new T.MeshBasicMaterial({map:sky,side:T.DoubleSide})
for(const sign of [-1,1]){
 const plane=mesh(new T.PlaneGeometry(148,58),out,sign*43,1,7.4)
 plane.rotation.y=-sign*pi/2
 const w=new T.BufferGeometry()
 w.setAttribute('position',new T.Float32BufferAttribute([sign*1.99,.16,-.65,sign*1.99,.16,3.65,sign*15,1.04,4.4,sign*15,1.04,3.35],3))
 w.setIndex([0,1,2,0,2,3]);w.computeVertexNormals()
 mesh(w,paint(0xb8b1aa,{side:T.DoubleSide,roughness:.49}))
 for(const f of [.04,.58,.78,.97]){
   const a=v(sign*1.99,.165,-.65+4.3*f),b=v(sign*15,1.045,3.35+1.05*f)
   mesh(new T.TubeGeometry(new T.LineCurve3(a,b),1,.007,4),alloy)
 }
 const tip=new T.BufferGeometry()
 tip.setAttribute('position',new T.Float32BufferAttribute([sign*15,1.04,3.35,sign*15,1.04,4.4,sign*15.45,2.06,4.58,sign*15.45,2.05,4.28],3))
 tip.setIndex([0,1,2,0,2,3]);tip.computeVertexNormals()
 mesh(tip,paint(0x243455,{side:T.DoubleSide}))
 add(tint,sign*15.45,2.06,4.47,.073,.072,.26,soft)
}
const below=sky.clone();below.needsUpdate=true;below.repeat.set(.72,.32)
const under=mesh(new T.PlaneGeometry(160,120),new T.MeshBasicMaterial({map:below}),0,-45,0)
under.rotation.x=-pi/2
const pitch=1.09
const windowCut=(w,h)=>{
 const path=new T.Path()
 for(let i=0;i<=32;i++){
  const angle=i*pi/16,x=Math.cos(angle),y=Math.sin(angle)
  path[i?'lineTo':'moveTo'](Math.sign(x)*Math.pow(Math.abs(x),.75)*w/2,Math.sign(y)*Math.pow(Math.abs(y),.75)*h/2)
 }
 return path
}
function panel(w,h,wi,hi,isFrame){
 const shape=new T.Shape()
 if(!isFrame){
   shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);shape.lineTo(-w/2,h/2);shape.closePath()
 }else shape.curves=windowCut(w,h).curves
 shape.holes.push(windowCut(wi,hi))
 const g=new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSegments:1,bevelThickness:.009,bevelSize:.006})
 g.rotateY(pi/2);return g
}
const wall=panel(pitch-.013,2.52,.51,.689,false),frame=panel(.504,.685,.428,.614,true),liner=panel(.43,.619,.392,.572,true)
const glassRim=panel(.399,.574,.377,.554,true)
add(floor,0,-.04,-1,4.12,.08,19)
add(charcoal,0,1.15,-9.33,4.22,2.95,.11)
add(white,0,1.15,7.01,4.22,2.95,.11)
for(let i=-16;i<=16;i++)add(midnight,i*.127,1.13,-9.19,.134,2.36,.14,soft)
add(cream,0,2.335,-1,3.85,.09,18.3)
for(const sign of [-1,1]){
 add(welt,.321*sign,.003,-1,.012,.006,18.3)
 add(warm,.312*sign,.003,-1,.004,.005,18.3)
 add(light,.543*sign,2.27,-1,.08,.03,18.3)
 add(cove,1.637*sign,1.844,-1,.065,.025,18.3)
 add(trim,1.935*sign,.33,-1,.12,.70,18,soft,0,-sign*.21)
 add(white,1.84*sign,1.93,-1,.19,.80,18,soft,0,sign*.47)
 for(let r=-8;r<=6;r++){
  const z=r*pitch
  for(const [g,m,x] of [[wall,white,1.987],[frame,cream,1.977],[liner,trim,2.006],[glassRim,seam,2.036]]){
   add(m,x*sign,1.22,z,1,1,1,g)
  }
  add(seam,1.99*sign,1.14,z-.545,.012,2.36,.01)
  add(white,1.152*sign,2.1,z,1.09,.46,1.084,round,0,-sign*.071)
  add(trim,1.205*sign,1.842,z,.79,.045,1.078,soft)
  add(seam,.693*sign,1.997,z,.024,.048,.19,soft)
  add(white,.68*sign,2.011,z,.02,.03,.162,soft)
  for(let j=-1;j<=1;j++){
   add(seam,sign*(1.186+j*.156),1.811,z,.048,.014,.048,circle)
   add(light,sign*(1.186+j*.156),1.8,z,.034,.009,.034,circle)
  }
  if(sign===1){
   add(trim,0,2.286,z,.97,.015,.002)
   add(light,0,2.282,z,.046,.014,.046,circle)
  }
 }
}
seating=true
const pick=[]
for(const side of [-1,1])for(let r=-8;r<=6;r++)for(let n=0;n<3;n++){
 const x=(1.624-n*.536)*side,z=r*pitch

 const detail=edge
 {

  const box=new T.Mesh(square);box.position.set(x,.876,z+.15);box.scale.set(.505,.967,.38);box.updateMatrixWorld();box.name=String(12+r)+'ABCDEF'[side<0?n:5-n];pick.push(box)
 }
 add(edge,x,.23,z,.292,.449,.36,soft)
 add(charcoal,x,.385,z,.467,.102,.525,soft)
 add(midnight,x,.47,z-.036,.49,.137,.501,round)
 add(detail,x,.439,z-.038,.495,.013,.489,soft)
 add(edge,x,.896,z+.248,.49,.915,.145,round,.108)
 add(midnight,x,.876,z+.18,.455,.807,.135,round,.113)
 for(const q of [-1,1]){
  add(leather,x+q*.19,.848,z+.12,.082,.736,.172,round,.14)
  add(detail,x+q*.229,.875,z+.115,.007,.73,.013,soft,.136)
 }
 for(let h=0;h<3;h++)add(edge,x,.661+h*.144,z+.09+h*.016,.32,.002,.004)
 add(detail,x,1.335,z+.266,.438,.013,.093,soft)
 add(midnight,x,1.205,z+.158,.406,.198,.161,round,.12)
 add(leather,x,1.21,z+.14,.325,.205,.15,round,.12)
 add(shell,x,.817,z+.339,.414,.365,.041,soft,.108)
 add(edge,x,1.128,z+.361,.386,.235,.042,soft,.108)
 add(charcoal,x,1.128,z+.383,.358,.204,.013,soft,.108)
 add(alloy,x,.955,z+.368,.083,.026,.02,soft)
 for(const sign of n===0?[1,-1]:[-1]){
   const a=x+side*.268*sign
   add(shell,a,.513,z+.025,.057,.242,.441,soft)
   add(alloy,a,.638,z-.013,.063,.039,.518,soft)
   add(edge,a,.669,z-.011,.068,.048,.53,soft)
 }
}
for(const {mat,g,above,seating,instances} of batches.values()){
 const m=new T.InstancedMesh(g,mat,instances.length)
 instances.forEach((m4,i)=>m.setMatrixAt(i,m4));
 (seating?insert:scene).add(m);if(above)roof.push(m)
}

const overlays=new Map()
for(const box of pick){
 const m=mesh(round,flat(0xff601e),box.position.x,1.34,box.position.z+.1)
 m.scale.set(.423,.034,.133)
 insert.add(m);m.visible=false;overlays.set(box.name,m)
}
let motion=null,mode='top',row=12,active='12A',yaw=0,tilt=0,dirty=true
const look=v(0,.1,-.03),ray=new T.Raycaster()
const attitude=(eye,target)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,target,v(0,1,0)))
let tweenRotation=null
camera.position.set(0,10,0)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
function pose(kind,id,aspect){
 const seat=pick.find(b=>b.name===id)
 const {x}=seat.position,z=(Number.parseInt(id)-12)*pitch
 const side=Math.sign(x)
 if(kind==='top'){
  const h=Math.max(8,1.25+4.68/aspect)
  return [v(0,h,(row-12)*pitch),v(0,.4,(row-12)*pitch-.012),54]
 }
 if(kind==='aisle')return [v(-side*.08,1.56,Math.max(-8.99,z-.65)),v(side*1.13,1.05,z+.1),aspect<1?88:69]
 const eye=v(x,1.24,z-.08)
 let target=Math.abs(x)>1.4?v(side*2.28,1.195,z+.01):Math.abs(x)>.9?v(side*2.27,1.17,z):v(-side*.81,1.16,z-2.3)
 if(z<-7.7&&Math.abs(x)<.9)target=v(-side*1.1,1.2,z-.2)
 return [eye,target,aspect<1?84:70]
}
function go(kind,id,t,snap=false){
 const was=mode
 mode=kind;active=id||active
 const [p,d,f]=pose(mode,active,camera.aspect)
 const start=camera.position.clone(),pos=[start],gaze=[look.clone()]
 let duration=kind==='top'&&was==='top'?520:1750
 if(kind==='tour'){
  const entry=camera.position.clone(),rotation=camera.quaternion.clone()
  camera.position.set(.01,1.57,5.45)
  look.set(-.1,1.24,-5)
  mode='aisle';active='12A'
  const [end,finish,endF]=pose(mode,active,camera.aspect)
  motion={entry:rotation,p:new T.CatmullRomCurve3([entry,v(0,Math.max(2.5,entry.y*.52),4.5),camera.position.clone(),v(0,1.62,3.2),v(0,1.59,.87),v(.05,1.57,-.178),end]),l:new T.CatmullRomCurve3([v(0,0,entry.z),v(0,1,1),look.clone(),v(0,1.31,-3.2),v(-.4,1.24,-1.73),v(-1.13,1.1,-.58),finish]),t,duration:reduced.matches?1:4600,f:endF,old:camera.fov,yaw:0,tilt:0}
  return
 }
 if(kind!=='top'&&was==='top'){
  pos.push(v(0,Math.max(3.22,start.y*.58),p.z+.33),v(0,1.703,p.z-.31))
  gaze.push(v(p.x*.7,.63,p.z),v(p.x,.98,p.z+.21))
  duration=2200
 }else if(kind==='top'&&was!=='top'){
  pos.push(v(start.x*.58,1.65,start.z-.12),v(0,3.14,p.z))
  gaze.push(v(start.x*.78,1.06,start.z+.014),v(.01,.4,p.z-.02))
 }else if(kind!=='top'){
  if(Math.abs(start.z-p.z)>1.1){
   pos.push(v(.01,1.53,start.z),v(.01,1.59,p.z-.22))
   gaze.push(v(start.x*.25,1.2,p.z),v(p.x*.56,1.02,p.z+.11))
   duration=2150
  }else{
   pos.push(v((start.x+p.x)*.5,1.484,p.z-.13))
   gaze.push(look.clone().lerp(d,.45))
  }
 }
 pos.push(p);gaze.push(d)
 motion={q0:camera.quaternion.clone(),q1:attitude(p,d),p:new T.CatmullRomCurve3(pos),l:new T.CatmullRomCurve3(gaze),t,duration:snap||reduced.matches?1:duration,f,old:camera.fov,yaw,tilt}
 dirty=true
}
function draw(renderer,w,h,t,force=false,jet){
 if(!dirty&&!motion&&!force)return
 camera.aspect=w/h
 if(motion){
  const m=motion,q=clamp((t-m.t)/m.duration,0,1),e=q*q*(3-2*q)
  m.p.getPoint(e,camera.position);m.l.getPoint(e,look)
  yaw=m.yaw*(1-e);tilt=m.tilt*(1-e)
  tweenRotation=m.q0?m.q0.clone().slerp(m.q1,e):m.entry?m.entry.clone().slerp(attitude(camera.position,look),T.MathUtils.smoothstep(e,0,.34)):null
  camera.fov=T.MathUtils.lerp(m.old,m.f,e)
  if(q===1)motion=null
 }
 for(const obj of roof)obj.visible=camera.position.y<1.77
 camera.updateProjectionMatrix()
 if(tweenRotation){camera.quaternion.copy(tweenRotation);tweenRotation=null}
 else{camera.lookAt(look);camera.rotateY(yaw);camera.rotateX(tilt)}
 camera.updateMatrixWorld()
 if(jet&&camera.position.y>2.17)jet.overhead(renderer,camera)
 else{scene.add(insert);insert.position.y=0;renderer.render(scene,camera)}
 dirty=false
}
return {insert,go,draw,
 resize(w,h,t){camera.aspect=w/h;go(mode,active,t,true)},
 row(n){row=clamp(n,4,18)},
 mark(ids,busy){for(const [id,m] of overlays){m.visible=ids.includes(id)||busy.includes(id);m.material.color.setHex(ids.includes(id)?0xff580c:0x685f61)}dirty=true},
 turn(x,y){if(!motion){yaw=clamp(yaw+x,-2.9,2.9);tilt=clamp(tilt+y,-1.14,1.18);dirty=true}},
 locate(id){const obj=pick.find(b=>b.name===id);const p=obj.position.clone();p.y=1.25;p.project(camera);return [(1+p.x)*.5,(1-p.y)*.5,p.z]},
 pick(x,y){ray.setFromCamera({x:x*2-1,y:1-y*2},camera);return ray.intersectObjects(pick,false)[0]?.object.name},
 get mode(){return mode},get moving(){return !!motion},get dirty(){return dirty}}
}
