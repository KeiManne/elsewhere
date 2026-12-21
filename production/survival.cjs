// node production/vale.cjs <folder> --survival
// --expedition follows a fresh miner all the way back to the village with every guard active.
// --survival tests death, a return visit and crafting. First run starts empty.
// Second run loads a miner's return visit after clearing the guard rooms.
const assert=require('node:assert/strict');
module.exports=async({page,arrive,tick,drive,look,photo,use,saved,progress,tap})=>{
 const engage=async(reply=false)=>{await use(reply);await tick(4)};
 const count=async id=>(await saved()).stock.stock[id];
 const hp=async()=>Number(await page.locator('[data-stat=health]').getAttribute('aria-valuenow'));
 const floor=async(n)=>assert.equal(await page.locator('.v-level').textContent(),n?'↓ '+n:'');
 assert.equal(await hp(),20);
 await tick(40);await look(-187,-60);await drive('up',46);await look(-107,0);await photo('talk','Talk to Bea');
 await engage();await tick(34);await photo('bea');await engage(true);await tick(410);
 await look(-155,0);await drive('up',294);await photo('vein');await drive('primary',33);await drive('up',30);
 await photo('dig');assert.equal(await count(16),1);
 await look(448,0);await look(450,0);await drive('up',315);await look(-448,0);await look(-277,0);
 await photo('trade','Talk to Bea');
 await engage();await engage(true);await tick(89);await photo('pick');
 assert.equal(await count(13),1);assert.equal(await count(16),0);
 await look(-173,0);await tick(1);await drive('up',32);await photo('ride','Ride the mine cart');
 await engage();await tick(89);await photo('cart','Get out');
 const view=async()=>await page.locator('[data-control=view]').isVisible()?tap('[data-control=view]'):page.keyboard.press('v');
 await view();await tick(23);await photo('tunnel','Get out');
 await tick(22);await photo('chocks','Get out');await view();
 await tick(135);await photo('end','Ride to the village');
 if(process.argv.includes('--expedition')){
   await lowerMine(true);
   await engage();await tick(36);await floor(0);assert.ok(await hp()>0);
   assert.equal(await count(22),0);
   progress('fresh mine, all six chambers and the return lift under fire');
   return
 }
 await look(449,34);await drive('right',24);await photo('stairs');
 await drive('up',289);await photo('down');await drive('up',78);await photo('copper');
 await tick(92);await photo('closing');await tick(110);await photo('injured');
 assert.ok(await hp()>0&&await hp()<20);await floor(20);
 await tick(240);await photo('wasted');
 assert.equal(await page.locator('#loss strong').textContent(),'Wasted');
 await tick(218);await photo('reset');await floor(0);
 assert.equal(await hp(),20);assert.equal(await count(13),1);
 progress('Bea, sunstone, brass pick, cart and a fresh life');
 // Defeated mobs stay gone until dawn. Load a sample save, with no
 // crystal and no lift key. No camera hooks or teleport in this test.
 const cleared=['miner/-27/-11','huntsman/-21/-15','sentry/10/-11','pod/16/-15',
   'huntsman/10/21','miner/16/17','pod/-17/21','sentry/-11/17','miner/-13/23',
   'sentry/-17/-12','huntsman/-11/-16','pod/-13/-10','miner/11/-12','pod/17/-16'];
 await page.evaluate(ids=>{
   localStorage.setItem('km.vale.watch.v1',JSON.stringify(Object.fromEntries(ids.map(id=>[id,1]))));
   const bag=JSON.parse(localStorage.getItem('km.valley.inventory.v2'));
   bag.stock[6]=1;bag.slots[0]=6;bag.active=0;
   localStorage.setItem('km.valley.inventory.v2',JSON.stringify(bag))
 },cleared);
 await arrive();await tick(40);
 await look(-187,-60);await drive('up',46);await look(-262,0);
 await drive('up',34);await photo('ride2','Ride the mine cart');await engage();await tick(276);await photo('west');
 await lowerMine(false);
 async function lowerMine(fresh){
   await look(449,34);await drive('right',24);
   for(const [key,steps,label,d] of [['up',365,'copper2',20],['right',452,'mushroom',40],['down',390,'ice',58],['left',329,'black',74],['up',402,'vault',90]]){
     await drive(key,steps);await photo(label);await floor(d)
   }
   assert.equal(await count(22),0);
   // Aim level with the seam, above the spider at the foot of the wall.
   await look(0,-36);await photo('core');await drive('primary',25,3);
   await drive('up',15,22);await photo('taken');assert.equal(await count(22),1);
   await drive('down',15,8);await look(449,10);
   await drive('up',350);await photo('last');await floor(99);
   await look(365,0);
   if(fresh){
     assert.ok(await hp()>0&&await hp()<20);
     assert.ok(await page.locator('#conversation').isVisible());
     assert.match(await page.locator('#conversation').innerText(),/End of the line/)
   }else await tick(235);
   await photo('lift','Power the lift');
   await engage();await tick(36);await photo('level','Lift to the vault');await floor(0);
   assert.equal(await count(22),0);
   assert.ok((await saved()).found.includes('vale-vault'));
   await engage();await tick(37);await photo('downagain','Lift to the village');await floor(99)
 }
 const deep=await saved();assert.ok(deep.edits.some(([i,b])=>i<0&&!b));
 await arrive();await tick(40);assert.deepEqual((await saved()).edits,deep.edits);
 await drive('left',45);await photo('after-reload','Lift to the vault');
 await engage();await tick(259);await floor(99);
 assert.equal(await count(22),0);
 progress('all six chambers, star crystal, both lift directions and a reload');
 // A stocked bag. Deliberately place the workbench ingredients by hand,
 // then use suggested recipes and verify every output survives the trip.
 await page.evaluate(()=>{
   const stock=Array(44).fill(0);
   for(const [i,n] of [[2,16],[17,2],[6,1],[8,2],[20,9],[30,2],[41,4],[22,5],[21,2],[28,1],[5,3]])stock[i]=n;
   localStorage.setItem('km.valley.inventory.v2',JSON.stringify({stock,slots:Array(36).fill(0),active:0}))
 });
 await arrive();await tap('#bag');await tick(2);
 const select=async s=>{await page.locator(s).scrollIntoViewIfNeeded();await tap(s)};
 const make=async(n,id,v=1)=>{
   await select('.v-kinds button:nth-child('+n+')');await select('[data-product="'+id+'"]');
   await select('.v-make');assert.equal(await count(id),v)
 };
 await select('.v-form>button');await select('.v-pack [data-block="2"]');
 for(const n of [1,2,4,5])await select('.v-grid button:nth-child('+n+')');
 await select('.v-make');assert.equal(await count(42),1);await photo('bench');
 await make(3,35);await make(3,38);await photo('coat');await make(2,36);await make(2,32);
 await make(2,34,8);await make(2,39);await photo('blade');await make(4,37);await photo('tonic');
 await select('.v-foot button');await tick(3);
 const bag=(await saved()).stock;
 await arrive();assert.deepEqual((await saved()).stock,bag);
 progress('manual workbench, armour, crystal pick, lamp, bow, arrows, crystal blade and tonic')
}
