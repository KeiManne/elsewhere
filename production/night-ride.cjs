// The local recorder runs against a fresh profile with ordinary controls.
module.exports=async function ride({zone,p,hit,touch,press,nap}){
 const swing=()=>touch?hit('[data-control=swing]'):p.keyboard.press('x');
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 if(zone==='band'){
   await nap(3050);
   for(let i=0;i<3;i++){await swing();await nap(296)}
   await nap(4950);
   await press('w',825);await nap(470);await press('a',556);await nap(470);
   if((await p.locator('#interact span').textContent()).includes('Wake'))await use();
   await nap(2730);await press('d',559);await nap(400);await press('s',1670);await nap(900)
 }else{
   await use();await nap(1440);await use();await nap(1220);await press('w',4820);await nap(2960)
 }
}
