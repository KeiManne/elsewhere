// node production/chiefs-study.cjs <output directory> [--camera] [--supper|--checkout|--tea]
// Build the regular game with a local, throwaway save and start by the chosen counter.
// The camera hook is for matching angles on production walks and street studies only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const src=path.join(__dirname,'..'),camera=process.argv.includes('--camera');
const dest=path.resolve(process.argv[2]),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'chiefs-'));
const target=path.join(dir,'roam'),supper=process.argv.includes('--supper');
const checkout=process.argv.includes('--checkout'),tea=process.argv.includes('--tea');
const first=tea?'dunes':checkout?'city':supper?'taqueria':'jazz',name=tea?'Red Steps':checkout?'Afterglow Mart':supper?'Taqueria Sin Nombre':'Chiefs';
function patch(file,steps){
 const name=path.join(target,file);
 let text=fs.readFileSync(name,'utf8');
 for(const [key,to] of steps){
   const changed=text.replace(key,to);
   if(changed===text)throw Error('Missing '+key);
   text=changed
 }
 fs.writeFileSync(name,text)
}
const hook=`
 window.counter={
   kit:T,
   get eye(){return camera},get scene(){return scene},get renderer(){return renderer},
   get player(){return level.chart()},get area(){return id},
   render([x,y,z,a,b,c,fov=65,focus=0,blur=0]){
     camera.position.set(x,y,z);camera.lookAt(a,b,c);
     camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
     scene.userData.streetEye?.(camera.position);
     scene.userData.focusDepth=focus;scene.userData.focusAmount=blur;
     renderLevel()
   },
   draw(){renderLevel()},visit(place){enter(place);draw(0)}
 };`;
try{
 for(const name of ['assets','src','sun','node_modules'])fs.symlinkSync(path.join(src,name),path.join(dir,name),'dir');
 fs.cpSync(path.join(src,'roam'),target,{recursive:true,mode:fs.constants.COPYFILE_FICLONE,
   filter:f=>!['index.html','inline.html','node_modules','.git','Play report.command'].includes(path.basename(f))});
 fs.writeFileSync(path.join(target,'sessions.js'),"export function sessions(){return {start(){},send(){},tick(){},enabled:false,blocked:'',preference(input){input.checked=false;input.disabled=true}}}");
 if(camera&&checkout)patch('yarraLight.js',[
   [' return {shared,track}',` scene.userData.streetEye=p=>track(p,shared.time.value,false);
 return {shared,track}`]
 ]);
 if(camera&&checkout)patch('melbourne.js',[
   [' const tide=yield* ferries',` const follow=scene.userData.streetEye;
 scene.userData.streetEye=eye=>{follow(eye);walk(0,dusk.shared.time.value,eye);gallery.nearby(eye,0)};
 const tide=yield* ferries`]
 ]);
 if(camera&&checkout)patch('nyc.js',[
   [' function atTrain(){',` scene.userData.streetEye=eye=>{
   const t=light.shared.clock.value;
   crowd.update(0,t,eye,feet);traffic.step(0,t,eye,crowd.crossers,null)
 };
 function atTrain(){`]
 ]);
 if(camera&&checkout)patch('coast.js',[
   ['   track({x:0,z:12});',`   track({x:0,z:12});
   scene.userData.streetEye=p=>{track(p);ground.material.uniforms.visitor.value.set(p.x,p.z)};`]
 ]);
 if(checkout)patch('city.js',[
   [' }else if(api.arrival)arrive(api.arrival);',` }else if(api.arrival)arrive(api.arrival);
   else {p.set(3.31,0,shopDoor.z+.77);heading=yaw=-1.419}`]
 ]);
 if(tea)patch('dunes.js',[
   ['   delete api.camp.ridge;',`   delete api.camp.ridge;
   const x=-100.12,z=-76.05;
   player.set(x,h(x,z),z);heading=walkYaw=-.929;ride=false;hints();
   rideCamera(0,0,{x:0,z:0,lookX:0,lookY:0})`]
 ]);
 if(camera&&!supper&&!checkout&&!tea)patch('jazz.js',[
   ['const ren=bartender(T,scene,camera,api,room,cast);',`const count=scene.children.length,ren=bartender(T,scene,camera,api,room,cast);
   for(const o of scene.children.slice(count))if(!o.isLight)o.userData.service=true;`]
 ]);
 patch('players.js',[
   [/ const disk=[\s\S]*? function list/,` const scratch=new Map([['km.captions','on'],['km.elsewhere.v1','["dunes"${tea?',"water-errand","water-flask"':',"' + first + '"'}${checkout?',"jazz","altima","holdup","parcel","boss"':''}]']]);\n const disk=k=>scratch.get(k)??null,read=disk,write=(k,v)=>scratch.set(k,v),saved=()=>true;\n function list`],
   [/action.textContent=progress.has\('dunes'\)\?[^;]+;/,"action.textContent='"+(tea?'Visit Ama':'Go inside')+"';"]
 ]);
 const controls=camera&&!supper&&!checkout&&!tea&&fs.existsSync(path.join(target,'clubLight.js'));
 if(controls)patch('lateSet.js',[
   [' let rest=0',' window.band={soloist,listeners,hornBody};\n let rest=0']
 ]);
 if(controls)patch('bartender.js',[
   [' return {target,order,update,',' window.service={limbs,root,body,head,tumbler,bottle,last};\n return {target,order,update,']
 ]);
 patch('main.js',[
   [" enter('dunes');\n new ResizeObserver"," enter('"+first+"');draw(0);"+(camera?hook:'')+"\n new ResizeObserver"],
   ["if(first)guide.show(true);else opening();","api.note('');"],
   ["mail.render();enter('dunes')","mail.render();enter('"+first+"');draw(0)"]
 ]);
 patch('view.html',[
   ['<title>Elsewhere · Keith Menezes</title>','<title>'+name+' · Elsewhere</title>'],
   [/<link rel="stylesheet".*?>/,''],
   ['<h1>What’s the meaning <em>of life?</em></h1>','<h1><em>'+name+'</em></h1>'],
   ['<span>Loading…</span>','<span>Go inside</span>'],
   ['Explore Arrakis.','Visit '+name+'.'],
   ['<style>@@CSS@@</style>',`<style>@@CSS@@
 #stage.cover #signin label, #stage.cover #traveller, #stage.cover #saved, #stage.cover #dedication{display:none}
 #stage.cover #intro h1{color:#fff2d7;margin:0 0 .2em;${supper?'font-size:clamp(30px,7.2cqw,94px)':''}}
 #stage.cover #intro{padding:0 0 1vh 0}
 #stage.cover #ui{background:linear-gradient(0deg,rgba(12,9,11,.78),rgba(16,9,11,0) 52%)}
 #stage.cover nav>button:not(#sound),#stage.cover nav>a{display:none}
 </style>`]
 ]);
 if(tea)patch('view.html',[[/Go inside/g,'Visit Ama']]);
 cp.execFileSync(process.execPath,['roam/build.cjs'],{cwd:dir,stdio:'inherit'});
 fs.mkdirSync(dest,{recursive:true});
 const file=path.join(dest,camera?'camera.html':tea?'Elsewhere-Red-Steps.html':checkout?'Elsewhere-Afterglow.html':supper?'Elsewhere-Taqueria.html':'Elsewhere-Chiefs.html');
 fs.copyFileSync(path.join(target,'index.html'),file);console.log(file)
}finally{fs.rmSync(dir,{recursive:true,force:true})}
