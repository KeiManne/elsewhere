// An ordinary drag across the 1280 px player view, or several shorter swipes.
module.exports=({p,c,touch,nap})=>async function turn(dx,dy=0){
   if(!touch){
     await p.mouse.move(640-dx/2,360-dy/2);await p.mouse.down();
     await p.mouse.move(640+dx/2,360+dy/2,{steps:23});await p.mouse.up();return
   }
   const {width=390,height=844}=p.viewportSize?.()||{};
   const gain=Math.max(1.65,Math.min(2.3,870/width));
   const n=Math.ceil(Math.max(Math.abs(dx)/464,Math.abs(dy)/642));
   for(let i=0;i<n;i++){
     const point=t=>[{x:width/2+dx/(n*gain)*(t-.5),y:Math.min(390,height/2)+dy/(n*1.65)*(t-.5),id:24}];
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(0)});
     for(let j=1;j<=22;j++){
       await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(j/22)});await nap(13)
     }
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
 };
