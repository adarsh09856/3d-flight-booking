import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const v=(...x)=>new T.Vector3(...x),pi=Math.PI,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const smooth=(x,a,b)=>T.MathUtils.smootherstep(x,a,b)
export function makeJet(sky,clouds,insert){
 const scene=new T.Scene(),plane=new T.Group(),gear=new T.Group(),runway=new T.Group()
 scene.add(plane,runway);plane.add(gear)
 const cam=new T.PerspectiveCamera(38,1,.12,2000)
 const a=new T.HemisphereLight(0xfff6ee,0x525b78,1.42);scene.add(a)
 const key=new T.DirectionalLight(0xffc18e,2.1);key.position.set(5,2,1);scene.add(key)
 const rim=new T.DirectionalLight(0xc1d7ff,1.15);rim.position.set(-2,3,-3);scene.add(rim)
 const env=sky.clone();env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
 const mat=(color,metalness=.18,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,envMap:env,envMapIntensity:.59})
 const white=mat(0xe7eaf2,.39,.235),navy=mat(0x12213c),glass=mat(0x12202c,.6,.14),rubber=mat(0x101219,.04),metal=mat(0x90959c,.65),steel=mat(0x4b515b),shine=mat(0xf5f3ee,.5,.21)
 const flat=color=>new T.MeshBasicMaterial({color}),yellow=flat(0xffdb92),whiteLamp=flat(0xfff5db)
 function add(g,m,x=0,y=0,z=0,parent=plane){
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const box=(m,x,y,z,w,h,l,parent)=>add(new T.BoxGeometry(w,h,l),m,x,y,z,parent)
 const cyl=(m,x,y,z,r,R,d,parent)=>add(new T.CylinderGeometry(r,R,d,36),m,x,y,z,parent)
 
 function shell(m,profile,x=0,y=0,z=0){
  const g=new T.LatheGeometry(profile.map(([d,r])=>new T.Vector2(r,d)),64)
  g.rotateX(pi/2)
  const p=g.attributes.position
  profile.forEach(([,r,offset=0],j)=>{for(let i=j;i<p.count;i+=profile.length)p.setY(i,p.getY(i)+offset)})
  g.computeVertexNormals()
  return add(g,m,x,y,z)
 }
 shell(white,[[-18.95,.02,-.47],[-18.83,.48,-.47],[-18.46,.89,-.45],[-17.8,1.26,-.37],[-17,1.55,-.27],[-16.1,1.82,-.11],[-15,1.98,0],[-13,2.04],[-9.45,2.04]])
 shell(white,[[7.15,2.04],[9,2.04],[11,1.98,.05],[13,1.74,.24],[15,1.33,.55],[17,.85,.88],[18.7,.39,1.15],[19.23,.24,1.18],[19.24,0,1.18]])
 // Continuous pressure shell split at the window line. Each segment has a metal return lip.
 const canopy=new T.Group(),deck=new T.Group()
 plane.add(canopy,deck)
 const arc=1.276
 function skin(parent,begin,end,steps){
  const profile=new T.Shape()
  for(const r of [2.04,1.975]){
   for(let i=0;i<=steps;i++){
    const theta=mix(begin,end,r>2?i/steps:1-i/steps)
    profile[r>2&&i===0?'moveTo':'lineTo'](Math.sin(theta)*r,Math.cos(theta)*r)
   }
  }
  profile.closePath()
  const body=new T.ExtrudeGeometry(profile,{depth:16.6,bevelEnabled:false})
  // Smooth the curved exterior without softening the machined edges.
  const {position,normal}=body.attributes
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),dot=x*normal.getX(i)+y*normal.getY(i)
   if(Math.abs(dot)>1.5){const k=Math.sign(dot)/Math.hypot(x,y);normal.setXYZ(i,x*k,y*k,0)}
  }
  add(body,white,0,0,-9.45,parent)
 }
 skin(canopy,-arc,arc,40);skin(plane,arc,2*pi-arc,56)
 for(const z of [-9.45,7.15])add(new T.CircleGeometry(2.016,64),steel,0,0,z,deck)
 box(navy,0,-.723,-1.15,3.87,.085,16.59,deck)
 for(const s of [-1,1]){
  box(yellow,s*.31,-.675,-1.15,.018,.008,16.55,deck)
  box(shine,s*1.938,-.04,-1.15,.04,1.27,16.59,deck)
  box(flat(0xff8948),s*1.915,.603,-1.15,.039,.025,16.56,deck)
  box(steel,s*1.911,.62,-1.15,.05,.057,16.57,canopy)
 }
 function poly(m,verts,idx=[0,1,2,0,2,3]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setIndex(idx);g.computeVertexNormals();return add(g,m)
 }
 function foil(m,stations){
  const vs=[],idx=[]
  for(const [x,y,z,w,h] of stations){
   for(let k=0;k<20;k++){
    const f=k*pi/10
    vs.push([x,y+h*Math.sin(f)*(1-.45*Math.cos(f)),z+w*(1+Math.cos(f))*.5])
   }
  }
  for(let i=0;i<stations.length-1;i++)for(let j=0;j<20;j++){
   const b=i*20+j,c=i*20+(j+1)%20;idx.push(b,c,b+20,b+20,c,c+20)
  }
  return poly(m,vs,idx)
 }
 function line(m,start,end,r=.015){add(new T.TubeGeometry(new T.LineCurve3(v(...start),v(...end)),1,r,5),m)}
 const fans=[]
 for(const s of [-1,1]){
  for(let i=0;i<36;i++){
   if([0,16,17,34].includes(i))continue
   const z=-13.24+i*.674
   for(const [x,w,h,m] of [[2.014,.201,.329,metal],[2.035,.159,.28,glass]]){
    const panel=add(new T.SphereGeometry(1,10,7),m,s*x,.28,z);panel.scale.set(.03,h/1.5,w/1.34)
   }
  }
  for(const z of [-13.3,9.7]){
   const corners=[[-.91,-.42],[.95,-.42],[.95,.42],[-.91,.42],[-.91,-.42]]
   for(let k=1;k<5;k++){
    const [h,d]=corners[k-1],[l,f]=corners[k]
    for(let j=0;j<8;j++){
     const pos=t=>{const y=mix(h,l,t);return [s*Math.sqrt(4.17-y*y),y,z+mix(d,f,t)]}
     line(metal,pos(j/8),pos((j+1)/8),.012)
    }
   }
  }
  const windshield=[[.04,.35,-18.53],[.94,.35,-18.03],[1.42,.34,-17.27],[1.66,.31,-16.46]]
  const cap=[[.04,.91,-17.72],[.83,.9,-17.46],[1.31,.86,-16.98],[1.56,.74,-16.35]]
  for(let i=0;i<3;i++){
   const section=[windshield[i],windshield[i+1],cap[i+1],cap[i]].map(([x,y,z])=>[x*s,y,z])
   poly(glass,section);line(shine,section[0],section[3],.028)
  }
  foil(white,[[s*1.965,-.87,-4.9,9.51,.51],[s*6.3,-.82,-2.18,5.24,.325],[s*16.9,.68,3.44,1.33,.096],[s*17.6,.98,3.88,.86,.043]])
  foil(navy,[[s*17.59,.98,3.88,.86,.044],[s*18.21,2.67,4.8,.32,.024]])
  line(metal,[s*6.3,-.82,-2.18],[s*16.9,.68,3.44],.048)
  line(metal,[s*6.3,-.56,1.88],[s*16.9,.757,4.46],.014)
  for(let k=0;k<3;k++)shell(white,[[-1,.02],[0,.164],[1.4,.089],[1.69,0]],s*(6.7+k*2.51),-.98+k*.38,2.38+k*.39)
  foil(white,[[s*1,1,12.91,4.45,.23],[s*6.65,2.12,16.9,1.1,.055]])
  const x=s*6.18
  box(white,x,-1.18,-2.04,.28,.82,2.26).rotation.x=-.14
  shell(white,[[-2.22,1.28],[-2.1,1.34],[-1,1.402],[.22,1.35],[1.45,1.14],[1.54,1.04]],x,-2.18,-3.32)
  shell(shine,[[-2.01,1.08],[-2.29,1.13],[-2.31,1.23],[-2.22,1.286],[-2.07,1.345]],x,-2.18,-3.32)
  shell(rubber,[[-2.25,1.11],[-1.3,1.06],[-1.28,0],[1.66,0],[1.64,1.02],[1.52,1.09]],x,-2.18,-3.32)
  shell(steel,[[0,.8],[.84,.71],[1.38,.51],[1.4,0]],x,-2.18,-1.74)
  const rotor=new T.Group();rotor.position.set(x,-2.18,-4.9);plane.add(rotor);fans.push(rotor)
  for(let i=0;i<22;i++){
   const rot=i*2*pi/22;const blade=box(steel,Math.cos(rot)*.655,Math.sin(rot)*.655,0,.91,.119,.05,rotor)
   blade.rotation.set(.65,0,rot,'ZYX')
  }
  shell(metal,[[-.48,.021],[-.26,.22],[.21,.285]],x,-2.18,-4.9)
  const tip=add(new T.SphereGeometry(.088,8,6),flat(s===1?0x72ffbe:0xff3511),s*17.6,1.04,3.94)
  for(const [tx,z,h,r] of [[s*3.24,1.93,-4.06,.58],[s*.235,-13.24,-4.2,.437]]){
   cyl(metal,tx,(h-1)/2,z,.108,.118,-h-1,gear)
   for(const off of Math.abs(tx)<1?[0]:[-.32,.32]){
    const part=cyl(rubber,tx+off,h,z,r,r,.356,gear);part.rotation.z=pi/2
    cyl(metal,tx+off,h,z,r*.52,r*.52,.38,gear).rotation.z=pi/2
   }
  }
 }
 shell(steel,[[19.18,.242,1.18],[19.48,.19,1.195],[19.49,.09,1.195]])
 const fin=foil(navy,[[1,0,8.86,8.95,.293],[2.6,0,11.94,5.96,.24],[8.34,0,16.67,1.96,.086]])
 fin.rotation.z=pi/2
 // Batch fixed aircraft components, keeping the wheels and fan rotors separate.
 for(const root of [plane,gear,...fans]){
  const buckets=new Map()
  for(const obj of [...root.children]){
   if(!obj.isMesh)continue
   const m=obj.material
   if(!buckets.has(m))buckets.set(m,[])
   obj.updateMatrix();const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
   g.deleteAttribute('uv');buckets.get(m).push(g.applyMatrix4(obj.matrix));root.remove(obj)
  }
  for(const [m,geo] of buckets)add(mergeGeometries(geo),m,0,0,0,root)
 }
 const cloudDeck=clouds.clone();cloudDeck.needsUpdate=true;cloudDeck.repeat.set(.38,.33);cloudDeck.offset.set(.16,0)
 const under=add(new T.PlaneGeometry(1100,1100),new T.MeshBasicMaterial({map:cloudDeck,transparent:true,depthWrite:false}),0,-153,0,scene)
 under.rotation.x=-pi/2
 const ground=new T.ShaderMaterial({transparent:true,uniforms:{offset:{value:0},shadow:{value:1},fade:{value:1}},vertexShader:`
 varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform float offset;uniform float shadow;uniform float fade;
 void main(){
 float x=abs(p.x),z=p.z-offset;
 float l=abs(mod(z+8.,16.)-8.);
 float grain=fract(sin(dot(floor(vec2(x*26.,z*9.)),vec2(13.1,17.43)))*8467.);
 float d=length(cameraPosition-p);
 vec3 rgb=mix(vec3(.118,.135,.165),vec3(.056,.068,.084),smoothstep(24.,24.2,x));
 rgb+=.052*grain+.07*exp(-abs(x-6.)*.2);
 float paint=max((1.-smoothstep(.16,.29,x))*step(l,4.7),1.-smoothstep(.09,.2,abs(x-22.)));
 rgb+=paint*.41;
 rgb+=vec3(1.,.47,.17)*exp(-abs(x-18.)*.15)*.31;
 float bulb=length(vec2(abs(x-21.)*.94,l*1.8));
 rgb+=vec3(1.,.59,.27)*(.93*exp(-bulb*1.35)+.4*exp(-abs(x-21.)*2.1-l*.2));
 rgb*=1.-shadow*.82*exp(-abs(p.z)*.084-x*.117);
 gl_FragColor=vec4(mix(rgb,vec3(.91,.60,.44),smoothstep(60.,470.,d)),fade*(1.-smoothstep(132.,500.,d)));
 }`})
 add(new T.PlaneGeometry(1600,1600),ground,0,-4.64,0,runway).rotation.x=-pi/2
 const lamps=new T.InstancedMesh(new T.SphereGeometry(.112,8,5),whiteLamp,100)
 runway.add(lamps)
 const coords=new T.Matrix4()
 scene.background=sky
 let angle=0,pitch=0
 function render(renderer,w,h,state,t,time,delta,elapsed=1000){
  const parked=state==='pass'
  if(parked)t=1
  const portrait=w<h,landing=state==='land'||parked,depart=state==='intro',cut=state==='cut'
  const climb=depart?smooth(t,.31,.94):landing?1-smooth(t,.03,.78):1
  const spin=depart?smooth(t,.015,.985):landing?1:0
  const fly=climb**1.6,alt=fly*124
  const groundTime=landing?t*418-78*t*t:depart?t*t*287:0
  ground.uniforms.fade.value=1-smooth(climb,.23,.76);ground.uniforms.offset.value=groundTime;ground.uniforms.shadow.value=1-smooth(climb,0,.25)
  for(let k=0;k<100;k++)lamps.setMatrixAt(k,coords.makeTranslation(k%2?21:-21,-4.48,(Math.floor(k/2)-24)*16+groundTime%16))
  lamps.instanceMatrix.needsUpdate=true
  runway.position.y=-alt;runway.visible=climb<.82
  const f=smooth(climb,.095,.76),panel=!(depart||state==="home")
  scene.background=sky
  const aspect=w/h
  sky.repeat.set(Math.min(.94,.62*Math.min(1,aspect/1.65)),mix(.50,portrait?.95:.92,f))
  sky.offset.set(.61-sky.repeat.x/2+.045*Math.sin(time*.052),0)
  const homeAngle=4.01
  const rot=cut?smooth(t,0,.43):0,over=cut?smooth(t,.42,.86):0
  const rise=cut?smooth(t,.23,.51):0,slide=cut?smooth(t,.39,.75):0
  const approach=cut?smooth(t,.56,1):0,arrive=landing?smooth(t,0,.84):0
  const easing=smooth(elapsed,0,860)
  const drift=state==='details'?.45*easing:state==='review'?.45+.40*easing:0
  const panelAmount=state==='results'?easing:panel?1:0
  const theta=depart?mix(2.74,homeAngle,spin):landing?mix(homeAngle+angle+.85,6.15,arrive):homeAngle+angle+drift+.14*Math.sin(time*.235)
  const up=depart?mix(.016,.31,spin)+.14*Math.sin(spin*pi):landing?mix(.31+pitch,.056,arrive)+.08*Math.sin(arrive*pi):.31+pitch+.038*Math.sin(time*.35)
  const base=(portrait?Math.max(53,35/aspect):43*Math.max(1,1.41/aspect))
  const distance=base*(portrait?1:1+.24*panelAmount*(1-arrive))
  under.visible=cut&&over>0;under.material.opacity=smooth(over,0,.77)
  const near=portrait?Math.max(30,18/aspect):29
  const dist=mix(distance,near,rot)
  const a=mix(mix(theta,5.24,rot),2*pi,over),b=mix(mix(up,.69,rot),pi/2-.0016,over)
  canopy.position.set(13*slide,4.75*rise+4*slide,0)
  canopy.rotation.z=-.26*rise-.53*slide
  canopy.visible=slide<1
  deck.visible=cut&&rise>0
  if(deck.visible){deck.add(insert);insert.position.y=-.68}
  const sw=w<=760?(h<=500&&w>h?w*.46:0):clamp(w*.31,352,510)
  const sh=sw===0?Math.min(324,h*.43):0
  const width=w-sw*approach,height=h-sh*approach
  const endY=Math.max(8,1.25+4.68/(width/height))-.68
  cam.position.set(Math.sin(a)*Math.cos(b)*dist*(1-approach),mix(Math.sin(b)*dist+1.4,endY,approach),Math.cos(a)*Math.cos(b)*dist*(1-approach))
  cam.fov=mix(portrait?52:43,54,approach)
  const shiftX=portrait?0:mix(-.114,.18,panelAmount),shiftY=portrait?mix(.088,.321,panelAmount):.077
  cam.setViewOffset(width,height,w*shiftX*f*(1-rot)*(1-arrive)+sw*approach/2,h*shiftY*f*(1-rot)*(1-arrive)+sh*approach/2,w,h)
  if(parked)cam.setViewOffset(w,h,portrait?0:.177*w*easing,h*(portrait?.33:.04)*easing,w,h)
  cam.lookAt(0,mix(1,-.28,approach),-.012*approach)
  plane.rotation.x=((landing?.105:.167)*Math.sin(pi*climb)+.055*climb)*(1-rot)
  plane.rotation.z=(.13+.035*Math.sin(time*.51))*climb*(1-rot)
  plane.position.y=.5*Math.sin(time*.52)*f*(1-rot)
  gear.scale.y=1-smooth(climb,.17,.72);gear.visible=gear.scale.y>.08
  fans.forEach(obj=>obj.rotation.z=time*10)
  lamps.visible=climb<.45;renderer.render(scene,cam)
 }
 function overhead(renderer,view){
  plane.position.set(0,0,0);plane.rotation.set(0,0,0)
  canopy.visible=gear.visible=runway.visible=false
  under.visible=true;under.material.opacity=1;deck.visible=true;deck.add(insert);insert.position.y=-.68
  cam.copy(view);cam.position.y-=.68;cam.far=2000;cam.updateProjectionMatrix()
  renderer.render(scene,cam)
 }
 return {render,overhead,turn(dx,dy){angle+=dx;pitch=clamp(pitch+dy,-.59,.91)},reset(){angle=pitch=0}}
}
