// Offline QA for the actual MP3 cuts. Run directly with EW_BROWSER=webkit
// to exercise whole-frame MP3 decoding, or as part of node roam/audio.cjs.
const assert=require('node:assert/strict');
const {effects}=require('./build.cjs');
const {buildSync}=require('esbuild');

async function check(page){
 const code=buildSync({stdin:{resolveDir:__dirname,contents:
   "export {sampleBank,rooms} from './samples.js';export {effects,cues,floors} from './foley.js'"},
   bundle:true,write:false,format:'esm',target:'es2021'}).outputFiles[0].contents;
 const result=await page.evaluate(async ({src,urls,sprites})=>{
   const {sampleBank,rooms,effects,cues,floors}=await import(src);
   const rate=24000,ctx=new OfflineAudioContext(1,1,rate),sizes={};
   // Only the test holds the entire catalogue to render every cue in turn.
   const bank=sampleBank(ctx,urls,Infinity);
   bank.enable(true);
   let seed=4191;
   const random=Math.random;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   try{
     let cuts=0;
     for(const [id,names] of Object.entries(sprites)){
       const entry=await bank.warm(id);
       if(!entry||entry.buffer.sampleRate!==rate)throw Error('Decode '+id);
       sizes[id]=entry.size;
       for(const [name,marks] of Object.entries(names)){
         const offsets=new Set(),prints=new Set();
         for(let k=0;k<marks.length;k+=2){
           const {buffer,offset,length}=bank.hit(name);
           const i=Math.round(offset*rate),x=buffer.getChannelData(0).subarray(i,i+Math.round(length*rate));
           let peak=0,power=0,dc=0;
           for(const v of x){peak=Math.max(peak,Math.abs(v));power+=v*v;dc+=v}
           if(!(peak<.99&&power/x.length>.0002&&Math.abs(dc/x.length)<.002))
             throw Error('Bad cut '+name+' '+JSON.stringify({peak,power,dc}));
           if(Math.abs(x[0])>.01||Math.abs(x.at(-1))>.01)throw Error('Cut edge '+name+' '+[x[0],x.at(-1)]);
           offsets.add(offset);prints.add(peak);cuts++
         }
         if(offsets.size!==marks.length/2||prints.size!==offsets.size)throw Error('Repeated take '+name)
       }
     }
     // Measure the distribution of energy in 20 Hz bands over successive
     // 50 ms windows. A sustained pure note or a wash of hiss stands out.
     const n=1200,coeff=Array.from({length:n/2},(_,i)=>2*Math.cos(i*2*Math.PI/n));
     const hann=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(i*2*Math.PI/n));
     const frame=new Float64Array(n);
     function spectrum(x,end){
       const power=new Float64Array(n/2);
       let total=0,hiss=0,spike=0;
       for(let at=0;at<end;at+=n){
         for(let i=0;i<n;i++)frame[i]=x[at+i]*hann[i];
         for(let k=0;k<coeff.length;k++){
           const c=coeff[k];let p=0,q=0;
           for(let i=0;i<n;i++){const y=frame[i]+c*p-q;q=p;p=y}
           power[k]+=p*p+q*q-c*p*q
         }
       }
       for(let k=0;k<power.length;k++){
         const hz=k*rate/n;
         total+=power[k];
         if(hz>=1000&&hz<=4000)spike=Math.max(spike,power[k]);
         if(hz>=7000)hiss+=power[k]
       }
       return {spike:spike/total,hiss:hiss/total}
     }
     const all={...cues,...floors,running:1,boards:1,corona:1,laneReturn:1};
     const results={},grain=ctx.createBuffer(1,rate*3,rate);
     for(const name of Object.keys(all)){
       const render=new OfflineAudioContext(1,rate*4,rate);
       effects(render.destination,grain,bank)(name);
       const pcm=(await render.startRendering()).getChannelData(0);
       let peak=0,end=0,dc=0,power=0;
       for(let i=0;i<pcm.length;i++){
         const x=pcm[i];peak=Math.max(peak,Math.abs(x));power+=x*x;dc+=x;
         if(Math.abs(x)>.0004)end=i+1
       }
       const rms=Math.sqrt(power/end);
       results[name]={peak,rms,dc:Math.abs(dc/end),end:end/rate,...spectrum(pcm,end)}
     }
     const cache=Math.max(...Object.values(rooms).map(ids=>['objects',...ids].reduce((n,id)=>n+sizes[id],0)));
     return {results,cuts,cache}
   }finally{Math.random=random}
 },{src:'data:text/javascript;base64,'+Buffer.from(code).toString('base64'),
   urls:effects(b=>'data:audio/mpeg;base64,'+b.toString('base64')),sprites:require('./sfx/sprites.json')});
 const {results,cuts,cache}=result;
 assert.ok(cache<=4*1024*1024,'Room exceeds 4 MiB');
 for(const [name,{peak,rms,dc,end,spike,hiss}] of Object.entries(results)){
   assert.ok(peak<.5&&rms>.0008&&dc<.001&&end>.03&&end<3.5&&spike<.1&&hiss<.1,name+' '+JSON.stringify(results[name]))
 }
 assert.ok(results.laptop.end<.2&&results.lid.end>.6);
 assert.ok(results.starter.end>.4&&results.starter.end<1&&results.ignition.end>1.25);
 console.log('PASS',cuts,'MP3 cuts,',Object.keys(results).length,'effects, largest room',cache,'bytes')
}
module.exports=check;
if(require.main===module)(async()=>{
 const browser=await require('playwright')[process.env.EW_BROWSER||'chromium'].launch();
 try{await check(await browser.newPage())}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
