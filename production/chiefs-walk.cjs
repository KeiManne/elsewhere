// node production/chiefs-walk.cjs <folder with camera.html> [--touch] [--film] [--supper]
// Measured in metres, looking at a point in the room. The order itself
// uses the game's perspective, follow camera and timing without overrides.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),setup=require('../roam/smoke.cjs');
const folder=path.resolve(process.argv[2]),touch=process.argv.includes('--touch');
const flat=process.argv.includes('--flat'),low=process.argv.includes('--performance');
const angles={
 entry:[.42,1.61,2.62,.25,1.35,-.52,65],
 room:[1.63,1.56,2.512,-2.35,1.381,-.976,57],
 bar:[-2.529,1.535,1.755,-2.829,1.41,-1.19,56],
 seat:[-1.451,1.27,.569,-1.86,1.442,-1.6,54],
 wall:[-3.06,1.55,.817,-4.308,1.528,-.516,54],
 booth:[1.644,1.414,.445,3.129,1.116,-1.607,57],
 note:[1.85,1.379,-.206,2.435,.823,-.692,55],
 door:[-3.89,1.54,2.52,-3.991,1.468,3.715,60],
 back:[1.392,1.467,-1.643,-1.358,1.42,3.076,62],
 amp:[-.555,1.64,-1.72,-1.421,1.482,-2.72,57],
 label:[-1.747,1.571,-.002,-1.432,1.278,-.707,46],
 bottles:[-3.74,1.629,1.05,-4.32,1.553,.371,47],
 window:[.501,1.61,.512,2.108,1.356,-2.852,56]
};
const served={
 customer:[-3.02,1.563,.723,-3.102,1.312,-.991,52],
 drink:[-2.902,1.322,-.089,-3.101,1.167,-.472,42],
 top:[-3.125,1.52,.028,-3.096,1.144,-.515,38],
 across:[-2.701,1.253,-.346,-3.118,1.167,-.47,42]
};
const shots={24:'reach',51:'tilt',83:'stream',113:'finish',148:'set',165:'pass',180:'catch',193:'land',212:'raise',251:'listen',308:'hold'};
async function run(){
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 const errors=[],out=path.join(folder,(touch?'phone':'wide')+(flat?'-direct':low?'-low':''));
 const meter=process.argv.includes('--memory'),reduced=process.argv.includes('--reduce');
 fs.mkdirSync(out,{recursive:true});
 let written=0;
 const write=(file,str)=>{
   fs.writeFileSync(path.join(out,file+'.jpg'),Buffer.from(str.split(',')[1],'base64'));
   written++
 };
 try{
   const page=await b.newPage({offline:true,viewport:touch?{width:390,height:844}:{width:1600,height:900},deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch});
   await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
   page.on('pageerror',e=>{console.log(e.message.slice(0,260));errors.push(e.message.slice(0,300))});
   page.on('console',m=>{if(/shader error|gl_invalid|invalid_operation|framebuffer is incomplete|context lost|THREE\.WebGLProgram/i.test(m.text())){console.log(m.text().slice(0,1400));errors.push(m.text().slice(0,420))}});
   await page.addInitScript(setup);
   if(flat)await page.addInitScript(()=>{
     const proto=WebGL2RenderingContext.prototype,original=proto.getExtension;
     proto.getExtension=function(key){
       return key.toLowerCase()==='ext_color_buffer_float'?null:original.call(this,key)
     }
   });
   if(meter)await page.addInitScript(require('./allocations.cjs'));
   await page.addInitScript(()=>{
     let seed=722;
     Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
     window.step=n=>tick(n,1000/60);
     window.frame=pose=>{
       window.drawNow=true;
       if(pose)counter.render(pose);else counter.draw();
       const url=counter.renderer.domElement.toDataURL('image/jpeg',.967);
       window.drawNow=false;
       return url
     }
   });
   await page.goto(pathToFileURL(path.join(folder,'camera.html')).href);
   await page.waitForFunction(()=>window.counter,{polling:40,timeout:4800});
   await page.evaluate(()=>{click('#start');step(53);if($('#sound').getAttribute('aria-pressed')==='true')click('#sound')});
   if(low)await page.evaluate(()=>{
     click('#map');
     const control=$('#graphics');
     control.value='performance';control.dispatchEvent(new Event('change'));
     click('#close');step(6);
     test(counter.scene.userData.lowPower,'performance mode')
   });
   await page.waitForTimeout(750);
   if(process.argv.includes('--supper')){
     await require('./supper.cjs')(page,write,touch,reduced,out);
     if(errors.length)throw Error(errors[0]);
     console.log('PASS',touch?'touch':'desktop',written,'stills');
     return
   }
   await page.evaluate(()=>{step(15);frame();test(at()==='jazz','Chiefs')});
   if(flat)await page.evaluate(()=>test(!counter.renderer.extensions.has('EXT_color_buffer_float'),'fallback colour'));
   console.log(await page.evaluate(()=>[counter.area,counter.player.x,counter.player.z,counter.renderer.domElement.width,counter.renderer.domElement.height,counter.renderer.info.memory]));
   if(process.argv.includes('--film')){
     await require('./chiefs-film.cjs')(page,out);
     if(errors.length)throw Error(errors[0]);
     return
   }
   if(process.argv.includes('--band')){
     const stats=await page.evaluate(()=>{
       const {soloist,hornBody,listeners}=band,{Vector3}=counter.kit;
       const face=soloist.head.children.find(o=>o.geometry?.attributes.muscle);
       const a=face.geometry.attributes.position;
       const upper=new Vector3().fromBufferAttribute(a,13),lower=new Vector3().fromBufferAttribute(a,14);
       const lips=new Vector3(),tip=new Vector3(),finger=new Vector3();
       const atTable=[listeners[1].limbs[0],listeners[2].limbs[1]];
       function clearance(part){
         const mesh=part.children.find(o=>o.isMesh),p=mesh.geometry.attributes.position;
         let gap=Infinity;
         for(let i=0;i<p.count;i++){
           finger.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
           if(Math.hypot(finger.x-2.506,finger.z+.79)<.683)gap=Math.min(gap,finger.y-.738)
         }
         return gap
       }
       const {head,limbs}=listeners[1],{wrist,elbow:sleeve}=limbs[1];
       const line=new Vector3(),dial=new Vector3(),aim=new Vector3(),along=new Vector3();
       let d=0,high=0,hits=0,up=false,read=0,miss=0,tilt=0,bend=0;
       // One turn through all 32 beats of the tune at 61 bpm.
       for(let i=0;i<1889;i++){
         step(1);counter.scene.updateMatrixWorld(true);
         const train=counter.scene.userData.localTrain.value;
         if(train>8&&train<37){
           for(const part of [wrist,limbs[1].fingers,sleeve]){
             const gap=clearance(part);
             test(gap>-.001,'watch hand met the edge at '+i+' by '+gap)
           }
         }
         if(train>18&&train<26){
           read++;
           line.set(.042,0,0).applyMatrix4(wrist.matrixWorld);
           line.sub(dial.set(0,.117,-.126).applyMatrix4(head.matrixWorld)).normalize();
           aim.set(0,0,-1).transformDirection(head.matrixWorld);
           miss=Math.max(miss,line.angleTo(aim));
           dial.set(1,0,0).transformDirection(wrist.matrixWorld);
           tilt=Math.max(tilt,dial.angleTo(line.negate()));
           along.set(0,-1,0).transformDirection(wrist.matrixWorld);
           bend=Math.max(bend,along.angleTo(aim.set(0,-1,0).transformDirection(sleeve.matrixWorld)))
         }
         for(const {elbow,fingers} of atTable){
           const h=clearance(fingers);
           test(h>-.001&&h<.021&&clearance(elbow)>-.001,'table contact at '+i);
           if(fingers===atTable[1].fingers){
             if(h>.012)up=true;
             if(up&&h<.003){hits++;up=false}
           }
         }
         lips.lerpVectors(upper,lower,.5).applyMatrix4(face.matrixWorld);
         tip.set(.104,.624,0).applyMatrix4(hornBody.matrixWorld);
         d=Math.max(d,lips.distanceTo(tip));high=Math.max(high,Math.abs(lips.y-tip.y))
       }
       test(read>60&&miss<.28&&tilt<.46&&bend<.46,'watch '+[read,miss,tilt,bend]);
       test(d<.006&&high<.0025,'mouthpiece lost contact '+d+' '+high);
       test(hits>=15&&hits<=16,'beats two and four, got '+hits+' taps');
       return {taps:hits,mouthpieceMm:[d,high].map(m=>Math.round(m*1e4)/10),watchFrames:read,
         gazeDialWristDegrees:[miss,tilt,bend].map(a=>Math.round(a*1800/Math.PI)/10)}
     });
     if(errors.length)throw Error(errors[0]);
     console.log('PASS band and window seats, 1889 frames',stats);return
   }
   if(meter){
     const info=[];
     for(let i=0;i<7;i++){
       const place=i%2?'city':'jazz';
       if(i)await page.evaluate(id=>{counter.visit(id);step(22)},place);
       await page.waitForTimeout(540);
       const row=await page.evaluate(views=>{
         window.drawNow=true;step(7);
         for(const pose of views)counter.render(pose);
         window.drawNow=false;
         const r=counter.renderer;
         return {place:counter.area,programs:r.info.programs.length,...r.info.memory,...allocation()}
       },place==='jazz'?[...Object.values(angles),...Object.values(served)]:[]);
       info.push(row);
       console.log(place,row.geometries,row.textures,row.programs,Math.round(row.live/10485.76)/100,'MiB',row.unknown);
     }
     fs.writeFileSync(path.join(out,'lifetime.json'),JSON.stringify(info,null,2));
     if(errors.length||info.some(r=>r.unknown.length))throw Error(errors[0]||'Unknown allocation');
     const visits=info.filter(r=>r.place==='jazz');
     if(visits.length!==4||visits.some(r=>r.live>visits[0].live+65536||r.textures!==visits[0].textures))
       throw Error('Chiefs grew on return');
     if(touch&&Math.max(...info.map(r=>r.peak))>160*1024*1024)throw Error('Phone memory budget exceeded');
     return
   }
   const pick=async list=>{
     for(const [name,pose] of Object.entries(list)){
       const lens=pose.slice();
       if(touch)lens[6]=Math.min(88,lens[6]*1.3);
       write(name,await page.evaluate(x=>frame(x),lens));
     }
   };
   if(process.argv.includes('--booth')){
     await pick({
       pair:angles.booth,
       crewCut:[2.631,1.441,-1.65,3.364,1.355,-1.277,32],
       shirt:[2.581,1.463,-.127,3.217,1.345,-.549,34],
       supper:[2.708,1.383,-.883,3.338,1.327,-1.281,33],
       nape:[3.364,1.501,.242,3.193,1.346,-.556,32],
       side:[2.938,1.362,-2.379,3.401,1.128,-1.53,55],
       knees:[2.706,1.09,-2.613,3.393,.76,-1.322,64],
       fromBar:[.928,1.564,-.825,3.562,.989,-.891,44],
       backs:[3.398,1.391,-2.537,3.496,1.094,-1.305,55]
     });
     for(let n=0;n<=11;n++){
       await page.evaluate(()=>step(16));
       await pick({['time'+n]:[2.314,1.426,-1.938,3.379,1.118,-1.267,42]});
       if(n===4){
         await pick({clock:[3.142,1.407,-1.54,3.036,1.029,-1.191,46],
           palm:[2.519,1.328,-.842,3.191,1.105,-1.233,40]})
       }
     }
     if(errors.length)throw Error(errors[0]);
     return
   }
   await pick(angles);
   if(process.argv.includes('--detail'))await pick({
     bin:[-.331,1.544,2.327,-.441,1.25,3.23,48],
     boothSeat:[2.518,1.373,-2.629,3.532,1.049,-1.787,52],
     mic:[-1.233,1.482,-1.92,-1.455,.982,-2.72,54],
     hardware:[-3.976,1.227,3.128,-3.675,1.098,3.626,47],
     shelf:[-3.48,1.428,1.268,-4.242,1.24,.79,47],
     band:[-.55,2.03,-1.68,-2.048,2.266,-2.78,51],suit:[-1.284,2.377,-2.07,-2.043,2.37,-2.812,52],
     third:[-2.618,1.144,.216,-3.685,1.32,.021,59],tables:[2.059,1.266,-2.25,3.329,1.083,-.852,62]
   });
   await page.evaluate(()=>{
      counter.eye.fov=innerWidth<innerHeight?78:65;counter.eye.updateProjectionMatrix();
     if(innerWidth<innerHeight){key('KeyL');step(15);key('KeyL',false)}
     for(const [code,frames] of [['KeyW',63],['KeyA',123]]){
       key(code);step(frames);key(code,false);step(4)
     }
     step(6);test(prompted().includes('from Ren'),'reach Ren');
     key('KeyE');key('KeyE',false)
   });
   if(process.argv.includes('--hands')){
     const frames=await page.evaluate(()=>{
       const {limbs,root,tumbler,bottle,last}=service,rows=[];
       const regular=band.listeners[0],reach=regular.limbs[1];
       const point=new counter.kit.Vector3(),inverse=new counter.kit.Matrix4();
       for(const round of [1,2])for(let frame=1;frame<=223;frame++){
         if(round===2&&frame===1){
           step(479);test(prompted()==='Order another from Ren','reorder');
           key('KeyE');key('KeyE',false)
         }
         step(1);root.updateMatrixWorld(true);
         regular.root.updateMatrixWorld(true);
         const row={round,frame};
         // Project both the rim and the foot on every tick, not just
         // when a still happens to be taken. Test the moving drink.
         // On a reorder the camera follows the regular until frame 146.
         if(frame>=(round===2?146:67)&&frame<=192){
           const {eye}=counter;
           eye.updateMatrixWorld();
           let extent=0;
           for(const h of [0,.175])for(let i=0;i<12;i++){
             const angle=i*Math.PI/6;
             point.set(.077*Math.cos(angle),h,.077*Math.sin(angle)).add(tumbler.position).project(eye);
             extent=Math.max(extent,Math.abs(point.x),Math.abs(point.y))
           }
           row.extent=extent
         }
         test(last.visible===(round===2&&frame<=116),'second glass on frame '+frame);
         if(round===2&&frame===112){
           const {x,y,z}=last.position;
           test(Math.abs(x+3.232)<.03&&Math.abs(z+.133)<.02&&y<.72&&y>.6,'glass missed the bag')
         }
         for(const limb of last.visible?[...limbs,reach]:limbs){
           const {s,wrist,fingers,thumb}=limb;
           const prop=limb===reach?last:s>0?bottle:tumbler;
           prop.updateMatrixWorld(true);inverse.copy(prop.matrixWorld).invert();
           // Use the turned profile, including the shoulder of the bottle.
           // A cylinder misses the thumb as the hand rolls over the neck.
           const profile=prop.children.find(o=>o.geometry?.isLatheGeometry||o.geometry?.type==='LatheGeometry').geometry.parameters.points;
           const tip=wrist.getWorldPosition(point).applyMatrix4(inverse).toArray();
           let height=Infinity;
           const contact=group=>{
             let d=Infinity;
             for(const o of group.children)if(o.isMesh){
               const attr=o.geometry.attributes.position;
               for(let i=0;i<attr.count;i++){
                 point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
                 height=Math.min(height,Math.max(point.y-1.075,-1.355-point.z,point.z+.273));
                 point.applyMatrix4(inverse);
                 let gap=0;
                 for(let j=1;j<profile.length;j++){
                   const a=profile[j-1],b=profile[j];
                   if(point.y>=a.y&&point.y<b.y)gap=Math.max(gap,a.x+(b.x-a.x)*(point.y-a.y)/(b.y-a.y))
                 }
                 if(gap)d=Math.min(d,Math.hypot(point.x,point.z)-gap)
               }
             }
             return Number.isFinite(d)?d:null
           };
           row[limb===reach?'regular':s>0?'bottle':'cup']=[...tip,contact(wrist),contact(fingers),contact(thumb),height].map(m=>m==null?null:Math.round(m*1000))
         }
         rows.push(row)
       }
       return rows
     });
     fs.writeFileSync(path.join(out,'contacts.json'),JSON.stringify(frames,null,1));
     for(const {round,frame,bottle,cup,regular} of frames)for(const hand of [bottle,cup,regular].filter(Boolean)){
       const held=hand===regular?frame>=33&&frame<=96:hand===bottle?frame>=22&&frame<=146:frame>=(round===2?22:32)&&frame<=151;
       const grip=hand.slice(3,6);
       if(hand[6]<0||grip.some(v=>v!=null&&v< -2||held&&(v===null||v>3)))
         throw Error('Hand contact on round '+round+', frame '+frame+' '+hand.join('/'))
     }
     for(const round of [1,2]){
       const worst=frames.filter(f=>f.round===round&&f.extent).sort((a,b)=>b.extent-a.extent)[0];
       if(worst.extent>.93)throw Error('Glass cropped on round '+round+', frame '+worst.frame);
       console.log('Glass',round,worst.frame,worst.extent)
     }
     console.log('PASS',frames.length,'frames of hand contact');return
   }
   if(process.argv.includes('--inspect')){
     const cdp=touch?await page.context().newCDPSession(page):null;
     const use=async()=>{
       if(touch){
         const rect=await page.locator('#interact').boundingBox();
         await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
       }else await page.keyboard.press('e');
       await page.evaluate(()=>step(46))
     };
     const drag=async(x,y)=>{
       if(touch){
         const emit=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:1,x,y}]});
         await emit('touchStart',191,360);await emit('touchMove',191+x/1.75,360+y/1.75);await emit('touchEnd')
       }else{
         await page.mouse.move(615,321);await page.mouse.down();await page.mouse.move(615+x,321+y,{steps:4});await page.mouse.up()
       }
       await page.evaluate(()=>step(4))
     };
     const [dx,dy]=await page.evaluate(()=>{
       step(1080);
       const {eye}=counter,v=service.tumbler.position.clone().sub(eye.position);
       const pitch=Math.atan2(v.y+.086,Math.hypot(v.x,v.z));
       return [(eye.rotation.y-Math.atan2(-v.x,-v.z))/.0032,(eye.rotation.x-pitch)/.0032]
     });
     console.log('View to glass',Math.round(dx),Math.round(dy));
     await drag(dx,dy);
     await page.evaluate(()=>test(prompted()==='Look at the glass','aim at served drink'));
     await use();
     const shot=async label=>{
       write(label,await page.evaluate(()=>{
         test(prompted()==='Step back','retained close view');
         test(counter.eye.position.distanceTo(service.tumbler.position)<.49,'close to drink');
         return frame()
       }))
     };
     await shot('inspect');await drag(-196,63);await shot('turn');
     await use();await page.evaluate(()=>test(prompted()==='Look at the glass','back from close view'));
     await use();await page.keyboard.press('Escape');await page.evaluate(()=>{step(43);test(prompted()==='Look at the glass','escape')});
     await use();
     await page.evaluate(()=>{key('KeyS');step(4);key('KeyS',false);step(36);test(prompted()!=='Step back','walk away')});
     await drag(0,-dy);
     await page.evaluate(()=>test(prompted()==='Order another from Ren','second order'));
     await use();
     await page.evaluate(()=>test(!prompted(),'second pour'));
     if(errors.length)throw Error(errors[0]);
     console.log('PASS',touch?'touch':'mouse',reduced?'reduced':'full','drink, orbit, cancel, reorder');return
   }
   let previous=0;
   const detail=process.argv.includes('--detail');
   if(detail)Object.assign(shots,{9:'around',21:'grip',69:'amber',146:'release',153:'push',156:'push2',162:'push3',225:'face',243:'eye'});
   for(const n of Object.keys(shots)){
     write(shots[n],await page.evaluate(count=>{step(count-1);window.drawNow=true;step(1);const url=frame();return url},n-previous));
     if(detail){
       const x=+n<58?-3.41:-3.128;
       const pose=+n>215?[-2.987,1.639,-.935,-3.107,1.695,-1.47,46]:[x+.392,1.47,-.669,x,+n>45&&+n<129?1.351:1.223,-1.211,42];
       write(shots[n]+'-detail',await page.evaluate(p=>{const url=frame(p);counter.eye.fov=65;counter.eye.updateProjectionMatrix();return url},pose))
     }
     previous=n
   }
   await page.evaluate(()=>step(426));
   await pick(served);
   if(errors.length)throw Error(errors[0]);
   console.log('PASS',touch?'touch':'desktop',written,'stills')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
