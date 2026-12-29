// Format a millisecond split delta cleanly (e.g. "-0.34 s", "+0.18 s", "0.00 s").
export function formatSplitDelta(ms){
 const d=Math.round(ms/10)*10;
 const sign=d>0?'+':d<0?'-':'';
 return sign+(Math.abs(d)/1000).toFixed(2)+' s'
}

// Log crossings at fixed track distances rather than once per frame, so a
// laptop and a phone produce equally small laps. Times are in milliseconds.
export function lapBook({T,scene,road,roadAt,length},storage,garage,drivers){
 const key='km.salt.splits.v1',n=512,step=length/n,quarter=n/4;
 const {min,max,abs,round,floor}=Math,lerp=(a,b,q)=>a+(b-a)*q;
 const mix=(a,b,s)=>min(1,max(0,(s-a)/(b-a)));
 let best=null;
 try{
   const b=JSON.parse(storage.getItem(key));
   if(Number.isInteger(b?.driver)&&b.driver>=0&&b.driver<drivers&&typeof b.bike==='boolean'
      &&Array.isArray(b.rows)&&b.rows.length===n+1&&b.rows.every((r,i,a)=>Array.isArray(r)&&r.length===4&&r.every(Number.isInteger)
      &&(i?r[0]>a[i-1][0]:r[0]===0)&&r[0]<86400000&&abs(r[1])<=630&&r[2]>=0&&r[2]<600&&abs(r[3])<=100))best=b
 }catch{}
 // Older laps have no animation track. A damaged animation must never
 // invalidate the line or the personal best it belongs to.
 const valid=m=>m===null||(Array.isArray(m)&&m.length===4&&m.every(Number.isInteger)&&
   abs(m[0])<=161&&abs(m[1])<=100&&m[2]>=0&&m[2]<=3&&(m[3]===0||m[3]===1));
 if(best&&(!Array.isArray(best.moves)||best.moves.length!==n+1||!best.moves.every(valid)))delete best.moves;
 let rows=[],moves=[],start=null,lap=0,ref=null,runUp=0,lastX=0,lastY=0,delta=null,newLap=false,model=null,pose='',enabled=true;
 let latestSplit=null,prevSectorMs=0;
 const times=[],splits=[];
 const ghostFrame=roadAt?{v:new T.Vector3(),f:new T.Vector3(),rot:new T.Quaternion(),right:new T.Vector3(),up:new T.Vector3(),bend:0}:null;
 const ghostPos=new T.Vector3();
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{fade:{value:1}},
   vertexShader:`
    varying float edge;
    varying float y;
    void main(){
      vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
      edge=1.-abs(dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(p.xyz)));
      y=p.y;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying float edge;
    varying float y;
    uniform float fade;
    void main(){
      float k=.56*edge+.13*smoothstep(.4,.7,sin(y*19.));
      gl_FragColor=vec4(.42+k,.78+k*.6,1.,fade*(.16+k));
    }`
 });
 function hide(){if(model)model.visible=false}
 function reset(){
   start=null;lap=0;ref=null;runUp=0;times.length=0;splits.length=0;
   rows=[];moves=[];delta=null;latestSplit=null;prevSectorMs=0;newLap=false;hide()
 }
 function cross(me,previous,clock,dt,lean,move=null){
   if(lap===2)return;
   let next=lap*length+rows.length*step;
   while(next<=me.s&&lap<2){
     const q=me.s>previous?mix(previous,me.s,next):1;
     const t=clock-dt*(1-q),x=round(100*lerp(lastX,me.x,q)),h=round(100*lerp(lastY,me.lift,q));
     if(start===null){ref=best;start=t;runUp=round(t*1000);prevSectorMs=0}
     const sample=[round(1000*(t-start)),x,h,round(lean*100)];
     const idx=rows.length;
     rows.push(sample);moves.push(move);
     // Record live quarter-lap checkpoint split deltas against the saved PB ghost.
     if(idx>0&&idx%quarter===0){
       const sector=idx/quarter,elapsed=sample[0],sectorMs=elapsed-prevSectorMs;
       if(ref){
         const refElapsed=ref.rows[idx][0];
         const refSectorMs=refElapsed-(idx>quarter?ref.rows[idx-quarter][0]:0);
         latestSplit={
           lap:lap+1,sector,elapsed,
           delta:elapsed-refElapsed,
           sectorMs,sectorDelta:sectorMs-refSectorMs,
           clock:t
         };
         splits.push(latestSplit)
       }
       prevSectorMs=elapsed
     }
     if(rows.length===n+1){
       const elapsed=sample[0];
       times.push(elapsed);
       if(!best||elapsed<best.rows[n][0]){
         best={rows,moves,driver:me.i,bike:me.bike,lap:lap+1};
         try{storage.setItem(key,JSON.stringify(best))}catch{}
         newLap=true
       }
       lap++;start=t;prevSectorMs=0;rows=[[0,x,h,sample[3]]];moves=[move];
       if(lap===1)ref=best
     }
     next=lap*length+rows.length*step
   }
   lastX=me.x;lastY=me.lift;
   if(ref&&lap<2){
     const u=max(0,me.s/step-lap*n),i=min(n-1,floor(u));
     delta=round((clock-start)*1000-lerp(ref.rows[i][0],ref.rows[i+1][0],u-i))
   }else delta=null
 }
 // Time trial playback and an in-race ghost must pass the same point
 // at the same time. Search the 513 saved splits, including after rewind.
 function sample(ms,record=best){
   const r=record.rows;
   let lo=0,hi=n;
   while(hi-lo>1){
     const mid=(lo+hi)>>1;
     if(r[mid][0]<=ms)lo=mid;else hi=mid
   }
   const a=r[lo],b=r[hi],q=mix(a[0],b[0],ms);
   const seconds=(b[0]-a[0])*.001;
   const move=record.moves?.[lo],next=record.moves?.[hi];
   // Don't wind the vehicle backwards when an air spin ends.
   const turn=move?.[1]||0,end=next?.[1]||0;
   const twist=turn&&Math.sign(turn)===Math.sign(end)?lerp(turn,end,q):turn;
   return {move,twist:twist*.01,s:(lo+q)*step,x:lerp(a[1],b[1],q)/100,h:lerp(a[2],b[2],q)/100,
     turn:lerp(a[3],b[3],q)/100,speed:min(60,step/seconds),vy:(b[2]-a[2])*.01/seconds}
 }
 // A first lap with no previous time still gets a ghost on lap two.
 // Prepare its instanced shader on the grid, before the first split.
 function prepare(driver,bike){
   const id=driver+'/'+bike;
   if(id===pose)return;
   if(model){
     scene.remove(model);model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   }
   // The echo shares the actual driver's geometry, never their physics.
   model=garage(driver,bike).body.clone();
   model.traverse(o=>{if(o.isInstancedMesh)o.material=material;else if(o.isMesh)o.visible=false});
   model.visible=false;scene.add(model);pose=id
 }
 function show(me,clock){
   hide();
   if(!enabled||!ref||lap===2||start===null)return;
   const ms=(clock-start)*1000,r=ref.rows;
   if(ms>=r[n][0])return;
   const {s,x,h,turn,twist,move}=sample(ms,ref);
   const v=roadAt?roadAt(s,x,h+.055,ghostFrame):road(s,x,h+.055);
   const gap=s+lap*length-me.s;
   const fade=mix(1.85,5.8,Math.hypot(gap,me.x-x))*mix(-1,3,gap)*mix(97,64,gap);
   if(fade>.015){
     prepare(ref.driver,ref.bike);
     model.visible=true;material.uniforms.fade.value=.83*fade;
     model.scale.setScalar(1);model.position.copy(v.v);model.quaternion.copy(v.rot);
     model.rotateY(-turn*.28-Math.sign(move?.[0]||0)*(ref.bike?.185:.337)+Math.PI*2*(twist>0?1-twist*twist:-twist));model.rotateZ(turn*(ref.bike?-.45:.058))
   }
   return ghostPos.copy(v.v)
 }
 return {cross,show,prepare,reset,times,splits,sample,get runUp(){return runUp},
   get finalLap(){return best?.lap===2},get driver(){return best?.driver},get bike(){return best?.bike},get enabled(){return enabled},toggle(){enabled=!enabled},
   get delta(){return enabled?delta:null},
   get latestSplit(){return latestSplit},
   get pbSplits(){return best?[best.rows[quarter][0],best.rows[quarter*2][0],best.rows[quarter*3][0],best.rows[n][0]]:null},
   get fastest(){return best?.rows[n][0]},get newLap(){return newLap}}
}
