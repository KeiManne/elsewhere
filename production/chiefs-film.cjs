// Render the same uncut, 15-second camera move in each copy of the game.
// FFMPEG=/path/to/ffmpeg node production/chiefs-walk.cjs /tmp/chiefs --film
// --pour follows the game camera during an order and a reply.
// --scout writes a frame every third of a second without encoding.
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),{once}=require('node:events');
const {sin,cos,min,max}=Math;
// seconds, eye xyz, yaw, pitch, vertical field, distance to focus, aperture.
// The last two seconds follow the real doorway animation.
const keys=[
 [0,.498,1.428,.469,-.494,-.081,56,3.7,.32],
 [1.45,.878,1.482,1.386,-.49,-.111,59,3.9,.25],
 [2.15,1.056,1.524,1.87,-.399,-.104,60,3.9,.18],
 [3.12,1.112,1.554,2.409,.102,-.061,61,4.12,.19],
 [3.99,.634,1.555,2.33,.735,-.05,58,4.1,.21],
 [4.51,.043,1.544,2.198,.806,-.044,57,3.89,.24],
 [5.35,-1.223,1.518,1.78,.577,-.045,57,3.04,.25],
 [5.97,-2.209,1.499,1.21,.317,-.105,56,1.99,.28],
 [6.64,-2.85,1.419,.463,.283,-.227,53,1.093,.41],
 [7.18,-3.106,1.306,.005,.032,-.29,49,.497,.55],
 [7.78,-3.211,1.257,-.072,-.226,-.225,45,.418,.63],
 [8.81,-2.975,1.274,-.1,.376,-.259,44,.405,.59],
 [9.28,-2.879,1.329,.139,.382,-.247,47,.636,.49],
 [9.98,-3.008,1.478,.928,.259,-.085,57,1.727,.31],
 [10.61,-3.157,1.551,1.243,1.073,.021,60,1.8,.27],
 [11.31,-3.488,1.55,1.558,2.289,-.019,62,1.794,.19],
 [11.96,-3.846,1.492,2.102,2.995,-.109,62,1.665,.128],
 [12.67,-3.947,1.446,2.607,3.144,-.069,63,1.062,.09],
 [13,-3.932,1.45,2.695,3.135,-.062,65,1,0]
];
// Shape-preserving cubic interpolation avoids drifting through the lip of
// the counter when the path reverses. Angles are continuous past half a turn.
function pose(t){
 let i=0;
 while(i<keys.length-2&&keys[i+1][0]<t)i++;
 const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=max(0,min(1,(t-a[0])/h));
 const v=1-u;
 const interp=c=>{
   const slope=j=>(keys[j+1][c]-keys[j][c])/(keys[j+1][0]-keys[j][0]);
   const tangent=j=>{
     if(j===0)return slope(0);
     if(j===keys.length-1)return 0;
     const left=slope(j-1),right=slope(j);
     return left*right<=0?0:2*left*right/(left+right)
   };
   return a[c]*(1+2*u)*v*v+b[c]*(1+2*v)*u*u+h*u*v*(v*tangent(i)-u*tangent(i+1))
 };
 const [x,y,z,yaw,pitch,lens,focus,blur]=[1,2,3,4,5,6,7,8].map(interp);
 return [x,y,z,x-sin(yaw)*cos(pitch),y+sin(pitch),z-cos(yaw)*cos(pitch),lens,focus,blur]
}
// Start and end at the counter. Use the same choices and waits in the
// original and new builds, with no change to the player's lens.
async function meal(page,i,draw){
 return page.evaluate(({i,draw})=>{
   if(!i)window.course={action:0,age:0};
   const state=window.course,buttons=$('.supper');
   let advance=false;
   if(!state.action&&i===20){
     click('#interact');advance=true
   }else if(state.action===1||state.action===2){
     if(!buttons.hidden&&++state.age===44){
       buttons.children[state.action-1].click();advance=true
     }
   }else if(state.action===3&&prompted().includes('Eat the taco')&&++state.age===24){
     click('#interact');advance=true
   }
   if(advance){state.action++;state.age=0}
   step(1);
   test(at()==='taqueria','left early');
   const done=state.action===4&&++state.age>=139;
   return {image:draw||done?frame():null,done,advance}
 },{i,draw})
}

module.exports=async(page,out,supper=false)=>{
 const scout=process.argv.includes('--scout'),pour=process.argv.includes('--pour'),fps=60;
 const length=fps*(supper?25:pour?10:15);
 const {width,height}=await page.evaluate(([pour,supper])=>{
   const {width,height}=counter.renderer.domElement;
   if(supper)return {width,height};
   // Take a real order, then set the walking controls up at the door.
   const walk=(c,n)=>{key('Key'+c);step(n*3);key('Key'+c,false);step(6)};
   const use=code=>{key(code);key(code,false)};
   const approach=()=>{
     if(innerWidth<innerHeight)walk('L',5);
     walk('W',21);walk('A',41);step(9);
     test(prompted().includes('from Ren'),'bar '+prompted())
   };
   approach();
   if(pour)return {width:counter.renderer.domElement.width,height:counter.renderer.domElement.height};
   use('KeyE');step(705);use('KeyR');step(56);
   approach();walk('L',38);walk('W',17);walk('D',23);step(9);walk('W',21);
   test(prompted()==='Go downstairs','exit '+prompted());
   return {width,height}
 },[pour,supper]);
 console.log(width,height);
 const file=path.join(out,supper?'supper.mp4':pour?'serve.mp4':'walk.mp4');
 const ff=!scout&&spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe',
   '-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-threads','4','-preset','fast','-crf','15','-movflags','+faststart','-y',file],
   {stdio:['pipe','ignore','inherit']});
 const done=ff&&once(ff,'exit');
 try{
   let previous=-1;
   for(let i=0;i<length;i++){
     const anchor=i%20===0||i===length-1||i===780;
     const take=supper&&await meal(page,i,!scout||anchor);
     if(take?.advance)console.log('Course',i);
     if(scout&&!anchor&&!take?.done)continue;
     const row=supper?take.image:await page.evaluate(({lens,steps,launch})=>{
       if(launch){key('KeyE');key('KeyE',false)}
       step(steps);
       test(at()==='jazz','left early');
       return frame(lens)
     },{lens:!pour&&i<=780?pose(i/fps):null,steps:i-previous,launch:pour?i===20:previous===780});
     previous=i;
     const bytes=Buffer.from(row.split(',')[1],'base64');
     if(anchor)fs.writeFileSync(path.join(out,(supper?'meal':pour?'serve':'move')+String(i).padStart(3,'0')+'.jpg'),bytes);
     if(ff&&!ff.stdin.write(bytes))await once(ff.stdin,'drain')
     if(take?.done)break;
     if(supper&&i===length-1)throw Error('Meal incomplete')
   }
 }finally{if(ff)ff.stdin.end()}
 if(ff&&(await done)[0]!==0)throw Error('Encode failed');
 console.log(scout?'Scout frames in '+out:file)
};
