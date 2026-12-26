// Run with sirocco-reel.cjs, e.g. /tmp/grid kart-desk bike-touch.
// The same throttle, turn and drift holds also drive the old build.
async function pedals(p,c,touch){
 const active=new Map();
 return async (key,down=true)=>{
   if(!touch)return p.keyboard[down?'down':'up'](key);
   const id={w:1,Space:2,d:3,a:3,e:4}[key];
   const target={w:'[data-control=drive]',Space:'[data-control=jump]',e:'#interact'};
   if(!down&&!active.has(id))return;
   if(down){
     const rect=await p.locator(target[key]||'#joystick').boundingBox();
     if(!rect)throw Error('Missing control '+key);
     const offset=key==='a'?-32:key==='d'?32:0;
     active.set(id,{x:rect.x+rect.width/2+offset,y:rect.y+rect.height/2,id})
   }
   await c.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:[active.get(id)]})
   if(!down)active.delete(id);
   // Start is a tap. Free ride and older builds still have a held Go pedal.
   if(key==='w'&&down&&await p.locator('#thumbs[data-mode=racing]').count()){
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[active.get(id)]});
     active.delete(id)
   }
 }
}
module.exports=async function ride({zone,p,c,hit,touch,nap}){
 if(zone==='regatta'){
   await hit('#map');await hit('[data-go=circuit]');await p.waitForSelector('#arrival button');
   await p.waitForSelector('#arrival button',{state:'hidden',timeout:7600});
   await nap(1700);if(touch)await hit('#garage .ride button:last-child');await nap(510)
 }
 const hold=await pedals(p,c,touch);
 const tap=async k=>{await hold(k);await nap(70);await hold(k,false)};
 if(zone==='freeride'){
   if(touch)await hit('#garage .ride button:last-child');
   await nap(640);await hit('#interact');await nap(650);
   await hold('w');await nap(13770);await hold('w',false);await nap(2420);
   if(touch){
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:7,x:70,y:410}]});
     for(let i=1;i<=37;i++){
       await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:7,x:70+7*i,y:410}]});
       await nap(24)
     }
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }else{await p.keyboard.down('l');await nap(915);await p.keyboard.up('l')}
   await nap(1690);await hold('w');await nap(4480);await hold('w',false);await nap(6400);await hold('w');await nap(3690);await hold('w',false);await hit('#interact');await nap(910);return
 }
 if(zone==='bike'||(zone==='finish'&&touch))await hit('#garage .ride button:last-child');
 if(zone==='finish'){
   await hit('#garage button[aria-label="Next driver"]');await nap(720);
   await hit('#garage button[aria-label="Previous driver"]')
 }
 await nap(570);
 await hold('w');await nap(1310);await tap('Space');
 await nap(2390);
 if(await p.locator('#interact').isVisible())await tap('e');
 await nap(75);await hold('Space');await nap(160);
 await hold('d');await nap(240);await hold('d',false);await nap(580);await hold('Space',false);
 await nap(1510);await hold('a');await nap(650);await hold('a',false);
 await nap(960);
 if(await p.locator('#interact').isVisible())await tap('e');
 if(zone==='grid'){await nap(1020);await hold('w',false);await nap(420);return}
 await nap(2950);
 if(zone==='finish'){
   const start=Date.now();
   let spun=false;
   for(;;){
     const state=await p.evaluate(()=>({
       done:document.querySelector('#racehud').classList.contains('done'),
       item:document.querySelector('#interact span').textContent,
       air:document.querySelector('#racehud .effect').textContent.startsWith('Tap ')
     }));
     if(state.done||state.item==='Race again')break;
     if(Date.now()-start>115000)throw Error('Race did not finish');
     if(state.air&&!spun)await tap('Space');
     else if(state.item&&await p.locator('#interact').isVisible())await tap('e');
     spun=state.air;
     await nap(76)
   }
   await hold('w',false);await nap(3780);
   await hit('.summary .watch');await nap(3160);
   await hit('#interact');await nap(1270);await hit('#interact');await nap(2010);
   await hit('.backgrid');await nap(1650);await hit('#exit');await nap(2160)
 }else{
   await nap(3080);await hold('Space');await nap(890);await hold('Space',false);await nap(3690);await hold('w',false);
   await nap(720);if(zone==='regatta'){await hit('#exit');await nap(1860)}
 }
};
module.exports.pedals=pedals;
