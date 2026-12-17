// The direct study and the ordinary trip in river-tour.cjs use the same
// counter. Only the detail views below move the camera off the player.
module.exports=async function supper(page,write,touch,reduced,out){
 const step=n=>page.evaluate(n=>step(n),n);
 const snap=async(name,eye)=>{
   if(process.env.EW_SHOTS&&!process.env.EW_SHOTS.split(',').includes(name))return;
   write(name,await page.evaluate(p=>{
     const cam=counter.eye;
     if(!p)return frame();
     const pose=cam.clone(),image=frame(p);
     cam.copy(pose);
     return image
   },eye))
 };
 const press=key=>page.evaluate(key=>click(key),'#'+key);
 const choice=async(num,text)=>{
   await page.evaluate(([n,label])=>{
     const buttons=$('.supper');
     for(let i=0;i<600&&buttons.hidden;i++)step(1);
     test(!buttons.hidden&&buttons.textContent.includes(label),label);
     buttons.children[n-1].click()
   },[num,text])
 };
 const until=txt=>page.evaluate(txt=>{
   for(let i=0;i<600&&($('#interact').hidden||!prompted().includes(txt));i++)step(1);
   test(!$('#interact').hidden&&prompted().includes(txt),txt)
 },txt);
 const snapshot=async label=>{
   console.log(label,await page.evaluate(()=>{
     const r=counter.renderer,mem=window.allocation?.();
     test(!mem?.unknown.length,'Unknown allocation');
     return {size:[r.domElement.width,r.domElement.height],...r.info.memory,
       memory:mem&&[mem.live,mem.peak,mem.texture,mem.buffer,mem.renderbuffer].map(v=>+(v/1048576).toFixed(2))}
   }))
 };
 await step(19);
 await page.evaluate(()=>test(at()==='taqueria','Entrance'));
 await snap('entrance');
 await snap('left',[-2.915,1.52,-2.081,-1.31,1.399,-5.5,55]);
 await snap('line',[2.984,1.64,-3.313,.124,1.354,-5.213,59]);
 await snap('deck',[-.476,1.482,-5.032,-.207,1.227,-5.505,42]);
 await snap('prep',[-1.647,1.68,-5.008,-1.329,1.37,-7.59,51]);
 if(process.env.EW_SHOTS){
   await snap('grill',[.026,1.677,-5.701,.761,1.327,-7.855,38]);
   await snap('fry',[-.58,1.637,-7.011,.586,1.337,-7.7,44]);
   await snap('wire',[1.16,1.48,-6.903,2.14,1.284,-7.572,49]);
   await snap('tables',[-.319,1.591,-2.604,3.89,1.19,-4.664,49]);
   await snap('sip',[-1.952,1.566,-5.934,-2.935,1.417,-4.542,37])
 }
 await snapshot('door');
 if(process.argv.includes('--room'))return;
 const turn=require('./turn.cjs')({p:page,c:await page.context().newCDPSession(page),touch,nap:()=>step(1)});
 await turn(68);
 await page.evaluate(()=>{
   for(const [k,n] of [['KeyA',54],['KeyW',55]]){key(k);step(n);key(k,false)}
   step(19);test(prompted().includes('Sit at'),'Stool')
 });
 if(process.argv.includes('--film'))return require('./chiefs-film.cjs')(page,out,true);
 await snap('bar');
 for(const second of [false,true]){
   await press('interact');
   await step(97);
   await snap(second?'again':'order');
   if(!second){
     await snap('portrait',[-.925,1.672,-5.127,-.891,1.6,-5.94,36]);
     if(process.env.EW_SHOTS){
       await snap('temple',[-1.469,1.69,-5.851,-.866,1.614,-5.984,31]);
       await snap('cheek',[-.197,1.64,-5.573,-.863,1.607,-5.972,28]);
       await snap('bib',[-1.155,1.521,-5.481,-.883,1.409,-5.944,37])
     }
     await step(78);
     await snap('listen')
   }
   await choice(second?2:1,'Al pastor');
   await step(116);
   if(!second)await snap('kitchen');
   await step(90);
   if(!second)await snap('pass');
   if(!second&&process.env.EW_SHOTS){
     await snap('edge',[-1.29,1.31,-5.219,-1.154,1.231,-5.497,46]);
     await snap('above',[-.977,1.924,-5.33,-1,1.16,-5.381,52])
   }
   await page.evaluate(()=>{
     for(let i=0;i<600&&$('.supper').hidden;i++)step(1);
     test(!$('.supper').hidden,'dressing');step(44)
   });
   await snap(second?'mushroom':'pork');
   await snap(second?'mushroom-side':'pork-side',[-.685,1.205,-4.94,-.832,1.111,-5.098,37]);
   if(!second){
     await snap('drink',[-.616,1.263,-4.982,-.626,1.147,-5.177,44]);
     await snap('close',[-.842,1.236,-4.976,-.829,1.099,-5.092,39])
   }
   await choice(second?1:2,'Squeeze lime');
   await step(39);
   await snap(second?'lime':'spoon');
   await step(6);
   await snap(second?'squeeze':'pour');
   await until('Eat the taco');
   await snap(second?'dressed':'salsa');
   await snapshot('tray');
   await press('interact');
   await step(20);
   await snap(second?'pick':'fold');
   await step(12);
   await snap(second?'lift':'grip');
   if(!second&&process.env.EW_SHOTS){
     await snap('elbow',[-.84,1.62,-5.09,-.84,1.13,-5.087,48]);
     await snap('knuckle',[-.615,1.257,-5.34,-.737,1.154,-5.076,54]);
     await snap('fingers',[-.731,1.174,-5.371,-.733,1.144,-5.084,43])
   }
   await step(11);
   await snap(second?'take':'bite');
   await step(84);
   await snap(second?'end':'thanks');
   await press('switch');await step(82);await until('Sit at');
 }
}
