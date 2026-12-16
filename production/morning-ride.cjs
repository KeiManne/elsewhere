// Run via sirocco-reel.cjs with morning-desk or morning-touch. This trip
// starts on the name screen. Never seed the save or reposition the player.
const assert=require('node:assert/strict');
const route=['city','valley','circuit','liner'];
const names=['Port Nami','Blossom Vale','Salt Circuit','Death Star'];
const stamps=(p,n)=>p.locator('#post[aria-label*="'+n+' of 4"]').waitFor({timeout:13000});
async function arrive(p,id){
 await p.locator('#stage:not(.cover)[data-place='+id+']').waitFor({timeout:8500});
 await p.locator('#arrival').waitFor({state:'hidden',timeout:8500});
 await p.waitForFunction(()=>!document.querySelector('#book').open&&!document.querySelector('#ui').inert);
 console.log('Entered',id)
}
async function checkNote(p){
 await p.locator('.answer [aria-label="42"]').waitFor();
 assert.match(await p.innerText('#booktop'),/Gus/);
 assert.equal(await p.locator('.scrap').evaluate(el=>el.scrollWidth>el.clientWidth+1),false,'answer fits')
}
exports.play=async input=>{
 const {p,c,hit,touch,press,nap,demo}=input;
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 const prompt=(text,timeout=5800)=>p.waitForFunction(text=>{
   const b=document.querySelector('#interact');
   return !b.hidden&&b.querySelector('span').textContent.includes(text)
 },text,{timeout});
 async function hold(key,button,fn){
   if(!touch){await p.keyboard.down(key);try{await fn()}finally{await p.keyboard.up(key)}return}
   const b=await p.locator('[data-control='+button+']').boundingBox();
   assert(b,button);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:8}]});
   try{await fn()}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 const post=async n=>{
   await hit('#post');await p.locator('#book.postbook[open]').waitFor();
   assert.equal(await p.locator('.postlist .stamped').count(),n);
   assert.equal(await p.locator('.parcel').count(),Number(n===4));
   await nap(n===4?2230:1580)
 };
 async function go(i){
   const id=route[i];
   if(i){await post(i);await hit('#destinations-link')}
   await p.locator('#departures').waitFor();
   const cards=p.locator('[data-depart]');
   assert.deepEqual(await cards.evaluateAll(els=>els.map(b=>b.dataset.depart)),route);
   assert.equal(await cards.evaluateAll(els=>els.filter(b=>b.classList.contains('earned')).length),i);
   assert.equal(new Set(await cards.locator('.source').allTextContents()).size,4);
   await cards.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   await nap(i?1350:3780);await hit('[data-depart='+id+']');
   await arrive(p,id);await stamps(p,i);await nap(560)
 }
 await nap(580);await hit('#start');await go(0);
 await p.locator('#switch span',{hasText:'Steal Altima'}).waitFor();
 if(touch)await hit('#switch');else await p.keyboard.press('f');
 await stamps(p,1);await nap(540);
 if(demo)await require('./room-ride.cjs')({...input,zone:'ocean'});
 else{await hold('w','drive',()=>nap(1380));await nap(380)}
 await go(1);
 if(demo){
   await require('./vale-ride.cjs')({...input,zone:'bank'});await stamps(p,2);
 }else{
   await hold('x','primary',()=>nap(610));await stamps(p,2);await nap(650);
   await press('w',890);await nap(560)
 }
 await go(2);
 if(demo){
   await require('./salt-ride.cjs')({...input,zone:'grid'});await stamps(p,3)
 }else{
   await hold('w','drive',async()=>{await stamps(p,3);await nap(1040)});
   await nap(570)
 }
 await go(3);await prompt('Take the blue');await use();await stamps(p,4);
 await nap(1550);await press('w',demo?3750:1030);await nap(demo?1200:420);
 await post(4);await hit('[data-job=house]');await arrive(p,'house');
 await prompt('Read the forwarding');await nap(680);await use();
 await p.locator('#book.notice[open] .address').waitFor();
 await nap(demo?3870:2480);await hit('.notice .action');
 await p.locator('#stage.airborne').waitFor();
 await nap(10650);await hit('.reverse');await nap(2210);await hit('.reverse');
 await prompt('Land on Alba',41000);await nap(770);await use();
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.place==='moon');
 await nap(7000);await press('w',3470);await prompt('Pick up the paper');await nap(730);
 if(demo){await nap(1590);return}
 await use();await checkNote(p);await nap(1910);await hit('.turnNote');await nap(1950);
 assert.deepEqual(await p.locator('.routeMarks .postmark').allTextContents(),names);
 await hit('#close');await nap(640);
 await press('s',2010);await press('a',545);await prompt('Fly back to Sirocco');await nap(250);
 await use();
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.place==='dunes'&&!document.querySelector('#stage').classList.contains('airborne'),null,{timeout:38000});
 await nap(1350);await post(4);await hit('[data-job=valley]');
 await arrive(p,'valley');await stamps(p,4);await nap(1490);
 assert.equal(await p.locator('.valley-belt canvas').count()>0,true,'block inventory survived');
 console.log('PASS delivery in visit order, flight home and return to the Vale')
};
exports.resume=async({p,hit})=>{
 await p.reload();assert.equal(await p.inputValue('#traveller'),'Gus');
 assert.match(await p.innerText('#saved'),/answer/);
 await hit('#start');await arrive(p,'dunes');await stamps(p,4);
 await hit('#post');await hit('[data-job=answer]');await checkNote(p);
 await hit('.turnNote');assert.deepEqual(await p.locator('.routeMarks .postmark').allTextContents(),names);
 await hit('#close');await p.reload();await p.fill('#traveller','Lena');await hit('#start');
 await p.locator('#departures').waitFor();
 assert.equal(await p.locator('[data-depart].earned').count(),0);
 console.log('PASS reload, reread, separate player')
};

// Continue on the same save and in the same tab, with sound and ordinary
// input. Finish the last circuit before reloading to check both profiles.
exports.repeat=async(input,minutes)=>{
 const {p,hit,nap,touch,press}=input;
 const start=performance.now(),turn=require('./turn.cjs')(input);
 const elapsed=()=>Math.round((performance.now()-start)/1000);
 const edits=()=>p.evaluate(()=>localStorage.getItem('km.valley.v1'));
 const stop=async id=>{
   await p.locator('#stage[data-place='+id+']').waitFor();
   if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
   await arrive(p,id);await nap(640)
 };
 const travel=async id=>{await hit('#map');await hit('[data-go='+id+']');await stop(id)};
 for(let lap=1;elapsed()<minutes*60;lap++){
   console.log('Circuit',lap,elapsed(),'seconds');
   if(lap===1){await hit('#exit');await stop('dunes')}
   if(touch){await hit('#map');await hit('#rescue')}else await p.keyboard.press('r');
   await nap(710);await turn(60);await nap(360);await press('w',24300);
   await stop('city');await press('w',6470);await nap(410);
   await travel('valley');
   const before=await edits();
   await require('./vale-ride.cjs')({...input,zone:'brook'});
   const after=await edits();
   if(lap===1)assert.notEqual(after,before,'the river bank changed on this save');
   await travel('circuit');
   await require('./salt-ride.cjs')({...input,zone:'finish'});
   await stop('dunes');
   assert.equal(await edits(),after,'river edits survived the race');
   await require('./flight-ride.cjs')({...input,zone:'shelf',returning:lap>1});
   await hit('#launch');
   await p.locator('#stage:not(.airborne)[data-place=dunes]').waitFor({timeout:39000});
   await nap(1120);await stamps(p,4);
   assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');
   assert.equal(await p.evaluate(()=>window.tapBus.context.state),'running');
   console.log('PASS race, edits, Vesper and return',lap,elapsed(),'seconds')
 }
};
