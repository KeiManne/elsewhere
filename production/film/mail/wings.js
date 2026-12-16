import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
// The post has its own escort. Each short-range cutter consists of an enamel pressure pod
// carried on three beams between two tip turbines, with an amber lamp in each brow.
const sat=x=>Math.min(1,Math.max(0,x))
const ease=x=>sat(x)**2*(3-2*sat(x))
function cutter(number) {
 const ship=new T.Group(),all=[]
 const paint=(color,gloss=.45,metal=.3)=>{const m=new T.MeshStandardMaterial({color,roughness:gloss,metalness:metal});all.push(m);return m}
 const body=paint(0xa19680),bone=paint(0xf4ebe1,.32,.24),seam=paint(0x201e26,.36,.53),sun=paint(0xcd381f,.27,.26),fin=paint(0x353d4b,.31,.58),cap=paint(0x1d5262,.17,.76)
 const lit=new T.MeshBasicMaterial({color:new T.Color(3.8,1.6,.46)}),ice=new T.MeshBasicMaterial({color:new T.Color(1.1,2.22,3.43)})
 const add=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);ship.add(o);return o}
 const box=(x,y,z,w,h,d,m,r=.02)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 const disc=(x,y,z,r,l,m,end=r)=>{
   const piece=add(new T.CylinderGeometry(end,r,l,16),m,x,y,z)
   piece.rotation.x=Math.PI/2;return piece
 }
 // Transverse stations of a loft, wide amidships, tapering to the mail slot.
 function station(x,y,m,rings){
  const v=[],idx=[]
  for(const [z,hw,hh,cy] of rings){
   const k=v.length/3
   for(let i=0;i<10;i++){
    const a=(i+.5)*Math.PI/5, j=k+i
    v.push(x+hw*Math.cos(a),y+cy+hh*Math.sin(a),z)
    if(k>0){const q=k+(i+1)%10;idx.push(j-10,q-10,j,q-10,q,j)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();m.side=T.DoubleSide;add(g,m)
 }
 station(0,.11,bone,[[-2.15,.26,.23,0],[-1.86,.57,.42,0],[-1.33,.72,.57,0],[.61,.67,.51,-.06],[1.41,.51,.359,-.128],[2.04,.39,.27,-.185],[2.47,.27,.097,-.215],[2.582,0,0,-.211]])
 station(0,.16,cap,[[-.96,.23,.09,.35],[-.54,.56,.41,.427],[.217,.534,.369,.41],[1.46,.43,.14,.114],[1.62,.11,.02,.031]])
 box(0,.996,-.107,.053,.049,1.04,body,.018).rotation.x=.082
 box(0,-.362,.39,1.287,.187,1.71,fin,.083)
 disc(0,.087,-2.219,.329,.295,seam);disc(0,.087,-2.379,.289,.056,ice)
 for(const s of [-1,1]){
  for(const [z,w,h,y,tilt] of [[1.105,.196,.111,-.12,.361],[-.102,.823,.18,.037,-.101],[-1.173,.265,.113,.12,-.504]]){
   const beam=box(1.61*s,y,z,2.321,h,w,body);beam.rotation.order='YXZ';beam.rotation.y=s*tilt;beam.rotation.z=-.148*s
  }
  box(s*1.663,.151,-.073,1.97,.063,.264,sun).rotation.y=-.101*s
  const x=s*2.616
  station(x,-.141,fin,[[-2.121,.25,.264,0],[-1.585,.37,.381,0],[-.42,.457,.422,.023],[1.046,.381,.34,.041],[1.623,.25,.199,.052],[1.811,.072,.089,.055],[1.849,0,0,.065]])
  box(x,.227,.048,.52,.174,2.213,bone,.075)
  box(x,.331,.568,.51,.071,.38,sun)
  const wing=box(x+.233*s,.46,-1.131,.098,1.24,.768,sun,.043)
  wing.rotation.z=-s*.398;wing.rotation.x=-.442
  const edge=box(x+.45*s,.949,-1.366,.107,.14,.743,bone,.016);edge.rotation.copy(wing.rotation)
  for(let j=0;j<3;j++)disc(x,-.14,-1.54-.138*j,.39-j*.016,.079,seam)
  disc(x,-.14,-2.029,.3,.414,body,.323);disc(x,-.14,-2.24,.283,.065,ice)
  box(x,-.099,1.612,.354,.079,.178,lit)
  box(x,-.367,.057,.802,.081,1.262,sun)
  for(let j=0;j<5;j++)box(x,-.432,j*.163-.291,.54,.067,.094,seam)
  for(let j=0;j<number+1;j++)box(.594*s,-.167,j*.162-.023,.248,.243,.081,sun,.008)
  box(.44*s,-.215,1.348,.148,.109,.487,lit)
  const lamp=new T.Sprite(new T.SpriteMaterial({map:glint(),blending:T.AdditiveBlending,depthWrite:false,transparent:true,color:0xffae52}))
  lamp.position.set(x,-.133,1.887);lamp.scale.set(1.513,.782,1);ship.add(lamp)
 }
 const light=new T.Sprite(new T.SpriteMaterial({map:glint(),blending:T.AdditiveBlending,depthWrite:false,transparent:true,color:0xa7dfff}))
 light.position.set(0,.09,-2.461);light.scale.set(4.13,1.61,1);ship.add(light)
 const hues=all.map(m=>m.color.clone())
 return {ship,shade:k=>{for(const [j,m]of all.entries())m.color.copy(hues[j]).multiplyScalar(k)}}
}
let grain
function glint(){
 if(grain)return grain
 const a=document.createElement('canvas');a.width=a.height=192
 const c=a.getContext('2d'),g=c.createRadialGradient(96,96,.5,96,96,96)
 for(const [p,s]of [[0,1],[.117,.682],[.27,.311],[.645,.063],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+s+')')
 c.fillStyle=g;c.fillRect(0,0,192,192);grain=new T.CanvasTexture(a);return grain
}
export function runners(scene,beyond=false){
 const rig=new T.Group()
 scene.add(rig)
 const wing=Array.from({length:beyond?1:3},(_,i)=>cutter(i))
 for(const {ship} of wing)rig.add(ship)
 const flash=new T.Sprite(new T.SpriteMaterial({map:glint(),blending:T.AdditiveBlending,depthWrite:false,transparent:true,color:0xbee9ff}))
 if(beyond)rig.add(flash)
 return (cam,t)=>{
   rig.position.copy(cam.position);rig.quaternion.copy(cam.quaternion)
   wing.forEach(({ship,shade},i)=>{
     if(beyond){
       const k=ease((t-.64)/.33)
       ship.position.set(8.71-9.019*t,2.292-2.193*t,-13.35+10.32*t)
       ship.rotation.set(-.036,Math.PI-.138,1.083-t*.663);shade(.8)
       flash.position.set(1.74-1.83*t,.03,-1.4)
       flash.material.opacity=k*1.95
       flash.scale.set(1.8+7.42*k,.45+3.18*k,1)
     }else{
       const turn=[.585,.771,.979][i], u=t/turn, r=[1,-1,1][i]
       const z=-52+39*u+13*u*u, v=-z
       const x=[-.51,.51,.128][i]*v+[5.626,-4.926,.181][i]*u*u
       const y=[.073,.173,.119][i]*v+[.78,-.67,1.983][i]*u*u
       ship.visible=v>-4
       ship.position.set(x,y,z)
       ship.rotation.order='YXZ'
       ship.rotation.set(.175-.079*u,[.285,-.318,-.042][i]+.04*u,r*(.27-.83*ease(u)))
       shade(.224+1.66*ease((u-.217)/.563))
     }
   })
 }
}
