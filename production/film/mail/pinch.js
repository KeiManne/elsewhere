import * as T from 'three'
import {RoundedBoxGeometry as Bevel} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))


// Units are metres. Shape the glove around the pinch, starting with the two contact patches.
function equipment(){
 const hand=new T.Group()
 function material(col,r=.83,met=0){
  return new T.MeshStandardMaterial({color:col,roughness:r,metalness:met,side:T.DoubleSide})
 }
 const cloth=material(0xe5dcca), rib=material(0xaaa28e), trim=material(0x70675f),pad=material(0x545056),
       shell=material(0xf5eee0,.51,.08),red=material(0x993027,.65,.19),metal=material(0x575960,.24,.64)
 const weave=document.createElement('canvas');weave.width=weave.height=256
 const brush=weave.getContext('2d'),cells=brush.createImageData(256,256)
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
   const r=(i*91319+j*33469)%107
   const n=(Math.sin(i*Math.PI/5+j*Math.PI/11)+Math.cos((i-j)*Math.PI/4))*5
   const v=235+n+r*.13-11*Math.pow(Math.sin(i*Math.PI/8),6)
   cells.data.set([v,v,v,255],4*(i+j*256))
 }
 brush.putImageData(cells,0,0)
 const pattern=new T.CanvasTexture(weave);pattern.wrapS=pattern.wrapT=T.RepeatWrapping;pattern.anisotropy=6
 for(const m of [cloth,pad,trim,rib]){m.map=m.bumpMap=pattern;m.bumpScale=.00019}
 for(const m of [trim,pad])m.emissive.setHex(0x151418)
 const add=(p,g,m,x=0,y=0,z=0)=>{
   const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);o.castShadow=o.receiveShadow=true;return o
 }
 // Radial cross sections, for the palm, the backs of the fingers, and the folded cuff.
 function cuff(p,m,profiles,bend=0,round=.83){
  const seg=28,vertices=[],index=[],uv=[]
  const shape=v=>Math.sign(v)*Math.abs(v)**round
  for(let i=0;i<profiles.length;i++){
    const [x,y,h,w,z=0]=profiles[i]
    for(let j=0;j<=seg;j++){
     const a=2*Math.PI*j/seg, b=shape(Math.cos(a)),c=shape(Math.sin(a))
     const sag=bend*Math.sin(7*a+53*x)
     vertices.push(x,y+b*(h+sag),z+c*(w+sag));uv.push(x*12,a*.482)
     if(j>0&&i>0){
       const k=vertices.length/3-1, l=k-seg-1;index.push(l-1,l,k,l-1,k,k-1)
     }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  g.computeVertexNormals();return add(p,g,m)
 }
 const ring=(p,x,h,w,len,m,k=0)=>{
    const a=len/2
    return cuff(p,m,[[x-a,0,h*.93,w*.93],[x-a*.81,0,h,w],[x,0,h*1.027,w*1.031],[x+a*.81,0,h,w],[x+a,0,h*.928,w*.95]],k)
 }
 const pipe=(p,m,r,pts)=>add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),28,r,6,false),m)
 const capsule=(p,m,x,y,z,w,h,d,r)=>add(p,new Bevel(w,h,d,3,r),m,x,y,z)
 // Sleeve, locking ring and knitted joint.
 cuff(hand,cloth,[[-.457,.11,.108,.086],[-.26,.051,.083,.081],[-.197,.033,.079,.072],[-.192,.03,.083,.074],[-.168,.026,.074,.067],[-.137,.016,.08,.073],[-.099,.011,.069,.062],[-.077,.006,.071,.063],[-.059,0,.059,.058]],.00141,.91)
 ring(hand,-.073,.068,.066,.012,trim)
 ring(hand,-.056,.064,.066,.026,red);ring(hand,-.044,.061,.063,.006,shell)
 ring(hand,-.038,.063,.061,.006,metal)
 for(let i=0;i<8;i++)ring(hand,-.032+i*.005,.054-i*.0017,.057-i*.00134,.007,i%2?trim:pad)
 cuff(hand,cloth,[[-.01,0,.04,.046],[.018,0,.038,.047],[.054,-.004,.035,.055],[.086,-.003,.038,.054],[.106,-.008,.03,.051],[.118,-.011,.016,.048],[.12,-.016,0,0]],.00051)
 for(let i=0;i<4;i++){
  const x=.073+.018*Math.cos((i-1.5)*1.02),z=(i-1.5)*.023
  capsule(hand,shell,x,.022-.003*Math.abs(i-1.5),z,.038,.019,.021,.008).rotation.z=-.16
  pipe(hand,rib,.0016,[[.009,.031,z*.78],[.028,.032,z*.867],[.059,.028,z*.98],[x,.025,z]])
 }
 capsule(hand,red,.035,.0356,0,.029,.004,.037,.002)
 capsule(hand,shell,.036,.0385,0,.018,.002,.004,.001)
 const follow=[]
 for(let i=0;i<4;i++){
   const p=new T.Group()
   p.position.set(.093-[0,0,.005,.014][i],-.013,-.034+.023*i);hand.add(p)
   p.scale.x=[1,.976,.889,.787][i]
   p.rotation.y=[-.087,-.163,-.131,-.072][i]
   cuff(p,cloth,[[-.014,-.001,.014,.014],[.017,.001,.016,.013],[.031,.002,.014,.012],[.04,0,.016,.012],[.055,-.002,.013,.012],[.067,-.011,.011,.011],[.071,-.013,0,0]],.00022)
   ring(p,.039,.0158,.0127,.005,rib)
   capsule(p,shell,.025,.015,0,.029,.006,.018,.0027)
   cuff(p,trim,[[.056,-.003,.012,.011],[.066,-.007,.014,.012],[.079,-.014,.013,.011],[.087,-.016,.011,.01],[.092,-.017,.007,.008],[.094,-.017,0,0]])
   pipe(p,rib,.00068,[[.005,.002,-.0129],[.033,.003,-.0124],[.049,.002,-.0122],[.058,-.001,-.0108]])
   follow.push(p)
 }
 const thumb=new T.Group()
 thumb.position.set(.056,-.001,-.032);hand.add(thumb)
 cuff(thumb,cloth,[[-.019,-.009,.018,.019],[.012,.002,.025,.022,-.016],[.053,.002,.021,.021,-.023],[.068,.006,.019,.02,-.022],[.089,.013,.018,.017,-.014],[.105,.016,.016,.014,-.007],[.111,.016,0,0,-.004]],.00045)
 cuff(thumb,trim,[[.086,.01,.017,.016,-.017],[.097,.012,.0175,.017,-.011],[.114,.009,.018,.016,-.006],[.123,.006,.015,.015,-.003],[.129,.004,.012,.012],[.134,.004,.007,.008],[.135,.004,0,0]])
 capsule(thumb,shell,.078,.029,-.02,.029,.006,.023,.003).rotation.z=.22
 pipe(thumb,rib,.00085,[[.003,.019,-.022],[.036,.022,-.028],[.058,.024,-.027],[.084,.024,-.017],[.096,.022,-.012]])
 for (let i=0;i<3;i++)pipe(thumb,pad,.00112,[[.099+.004*i,.023,-.015],[.103+.004*i,.027,-.009],[.106+.004*i,.025,-.002]])
 return {hand,thumb,follow}
}
export function reach(scene){
 let page
 scene.traverse(o=>{const image=o.material?.map?.image
 if(image?.width===480&&image.height===400&&o.geometry?.attributes.position.count===625)page=o})
 if(!page)throw Error('No letter on the rock')
 const {hand,thumb,follow}=equipment()
 page.add(hand)
 const q=page.geometry.attributes.position, start=Float32Array.from(q.array)
 const tint=[],ink=[]
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),z=q.getZ(i)
  tint.push(1,1,1);ink.push(smooth((-.318-x-z)/.195))
 }
 const light=new T.Float32BufferAttribute(tint,3);page.geometry.setAttribute('color',light);page.material.vertexColors=true;page.material.needsUpdate=true
 return (cam,t,alone)=>{
  const move=smooth((t-.061)/.519), close=smooth((t-.374)/.233), raise=smooth((t-.576)/.422)
  hand.visible=!alone;const lift=alone?.23*(.84+.16*Math.cos(t*6.28)):raise;const d=.004*Math.sin(7.26*t)
  const finger=new T.Vector3(-.296-.36*(1-move), .017+.017+.084*(1-move)+.052*raise, -.208-.178*(1-move)+.018*raise)
  hand.rotation.set(-.483+.691*close,-.592+.159*raise,.048+.021*raise-.16*(1-move),'YXZ')
  thumb.rotation.z=.538*(1-close)-.037
  follow[0].rotation.z=-.108*(1-close)-.073
  for(let i=1;i<4;i++)follow[i].rotation.z=-.483-.237*i-.11*move+.342*raise
  const thumbTip=new T.Vector3(.122,.006,-.003).applyEuler(thumb.rotation).add(thumb.position)
  const tip=new T.Vector3(.083,-.016,0).applyEuler(follow[0].rotation).add(follow[0].position)
  const grip=thumbTip.lerp(tip,.375).applyEuler(hand.rotation)
  hand.position.copy(finger).sub(grip);hand.position.y+=d*(1-close)-.026
  for(let i=0;i<q.count;i++){
    const x=start[i*3], z=start[i*3+2], h=ink[i]*lift
    q.setY(i,start[3*i+1]+h*.052)
    q.setZ(i,z+h*.018)
    const u=x-finger.x, v=z-finger.z
    const shade=alone?1:1-.482*Math.exp(-314*(u*u+v*v))*close
    light.setXYZ(i,shade,shade,shade)
  }
  light.needsUpdate=true;q.needsUpdate=true;page.geometry.computeVertexNormals()
 }
}
