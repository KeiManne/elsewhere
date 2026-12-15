// A real clock and simultaneous contacts. Keep the movement finger down
// as the other thumb switches from guarding to striking.
module.exports=async({p,c,touch,nap,use,wait})=>{
 const point=async(selector,id,yOffset=0)=>{
   const b=await p.locator(selector).boundingBox();
   if(!b)throw Error('Missing '+selector);
   return {x:b.x+b.width/2,y:b.y+b.height/2+yOffset,id}
 };
 const fingers=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
 const forward=async(text,timeout)=>{
   if(touch)await fingers('touchStart',await point('#joystick',31,-37));
   else await p.keyboard.down('w');
   try{await wait(text,timeout)}finally{
     if(touch)await fingers('touchEnd');else await p.keyboard.up('w')
   }
 };
 await forward('Go downstairs');
 await nap(380);await use();await wait('Back upstairs',7550);await nap(790);
 try{
   if(touch){
     const stick=await point('#joystick',31,-37),guard=await point('[data-control=jump]',32);
     const swing=await point('[data-control=swing]',33);
     await fingers('touchStart',stick);await nap(660);
     await fingers('touchStart',stick,guard);await nap(940);
     await fingers('touchEnd',guard);
     await fingers('touchStart',stick,swing)
   }else{
     await p.keyboard.down('w');await nap(660);await p.keyboard.down('Space');await nap(940);
     await p.keyboard.up('Space');await p.keyboard.down('x')
   }
   await wait('Take Daydream',10100)
 }finally{
   if(touch)await fingers('touchEnd');
   else for(const k of ['Space','w','x'])await p.keyboard.up(k)
 }
 await nap(500);await use();await wait('Carry upstairs');await nap(650);await use();
 await wait('Leave with the cooler',11500);await nap(590)
};
