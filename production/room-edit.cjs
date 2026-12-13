// FFMPEG=/path/to/ffmpeg node production/room-edit.cjs /path/to/recordings
// Keep the ambient mix, player camera and real timing in both aspect ratios.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=path.resolve(process.argv[2]),ff=process.env.FFMPEG||'ffmpeg';
const shots=['lastcall','latepress','bluecorner','roundtrip','gardentag','desk'];
const report={source:'Chromium offline with HUD, sound and screen recording. Intervals between animation callbacks in ms. Touch is emulated.',takes:{}};
for(const device of ['desk','touch']){
 const input=shot=>path.join(dir,shot+'-'+device);
 const data={};
 for(const shot of shots){
   const {trace,render,browser,sha256}=JSON.parse(fs.readFileSync(input(shot)+'.json'));
   if(report.sha256&&report.sha256!==sha256)throw Error('Mixed builds');
   report.sha256=sha256;report.browser=browser;
   data[shot]=trace;
   const gaps=trace.slice(1).map((row,i)=>[+(row[0]-trace[i][0]).toFixed(1),row[0],trace[i][5],row[5]]);
   const crossings=gaps.filter(r=>r[2]!==r[3]);
   gaps.sort((a,b)=>a[0]-b[0]);
   const [peak,when,from,to]=gaps.at(-1);
   report.takes[shot+'-'+device]={render,samples:gaps.length,p95:gaps[Math.floor(.95*gaps.length)][0],
     over50:gaps.filter(g=>g[0]>50).length,peak,atSeconds:when/1000,from,to,
     crossings:crossings.map(([ms,t,a,b])=>({ms,atSeconds:t/1000,from:a,to:b}))}
 }
 const cue=(scene,col,str)=>data[scene].find(r=>r[col]?.includes(str))[0]/1000;
 const hand=cue('lastcall',7,'Miles Davis'),keys=cue('latepress',3,'Lift the needle');
 const pads=cue('bluecorner',3,'Run outside'),back=cue('bluecorner',4,'put the pads');
 const returnBell=cue('roundtrip',3,'Spar again'),tag=cue('gardentag',4,'Building a beautiful garden');
 const cuts=[
   ['lastcall',1.05,cue('lastcall',3,'Put a record')+.3],
   ['latepress',keys-.53,keys+5.27],
   ['lastcall',hand-4.26,Infinity],
   ['bluecorner',1,4.41],
   ['roundtrip',1.27,9.45],
   ['roundtrip',returnBell-4.02,Infinity],
   ['bluecorner',4.41,pads+6.15],
   ['bluecorner',back-8.56,Infinity],
   ['desk',.31,Infinity],
   ['gardentag',1.73,tag+2.07]
 ];
 const args=[],filters=[],join=[];
 for(const [i,[shot,start,end]] of cuts.entries()){
   const length=Math.min(data[shot].at(-1)[0]/1000-.1,end)-start;
   if(!(length>.1))throw Error('Check '+shot);
   args.push('-threads','2','-ss',String(start),'-t',String(length),'-i',input(shot)+'.mp4');
   filters.push('['+i+':v]setpts=PTS-STARTPTS[v'+i+']',
     '['+i+':a]asetpts=PTS-STARTPTS,afade=t=in:d=0.018,afade=t=out:st='+(length-.06)+':d=0.06[a'+i+']');
   join.push('[v'+i+'][a'+i+']')
 }
 filters.push(join.join('')+'concat=n='+cuts.length+':v=1:a=1[v][a]');
 const file=path.join(__dirname,'Last-Orders'+(device==='touch'?'-touch':'')+'.mp4');
 execFileSync(ff,['-v','error','-y',...args,'-filter_complex_threads','2','-filter_complex',filters.join(';'),
   '-map','[v]','-map','[a]','-r','30','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',
   '-c:a','aac','-b:a','160k','-movflags','+faststart',file],{stdio:'inherit'});
 console.log(file)
}
fs.writeFileSync(path.join(__dirname,'last-orders-timings.json'),JSON.stringify(report,null,2)+'\n');

// The optional second folder holds the same inputs recorded on the earlier build.
if(process.argv[3])for(const device of ['desk','touch']){
 const views=[
   ['lastcall',5,'jazz',1.18],
   ['latepress',3,'Lift the needle',1.54],
   ['bluecorner',3,'Knock over Phil',-2.04],
   ['bluecorner',2,'Wasted',-3.32],
   ['desk',9,'Writing',.58],
   ['gardentag',3,'Look at the sunflower',1.93]
 ];
 const opts=[],layout=[],filters=[],inputs=[],touch=device==='touch';
 const width=touch?350:800,cols=touch?4:2;
 for(const [shot,index,text,delay] of views){
   for(const folder of [process.argv[3],dir]){
     const stem=path.resolve(folder,shot+'-'+device),i=inputs.length;
     const {trace}=JSON.parse(fs.readFileSync(stem+'.json'));
     const at=trace.find(row=>row[index]?.includes(text));
     if(!at)throw Error('Missed '+text+' in '+stem);
     opts.push('-threads','1','-ss',String(at[0]/1000+delay),'-i',stem+'.mp4');
     filters.push('['+i+':v]trim=end_frame=1,setpts=PTS-STARTPTS,scale='+width+':-2[v'+i+']');
     inputs.push('[v'+i+']');
     layout.push([Array(i%cols).fill('w0').join('+')||'0',Array(Math.floor(i/cols)).fill('h0').join('+')||'0'].join('_'))
   }
 }
 filters.push(inputs.join('')+'xstack=inputs='+inputs.length+':layout='+layout.join('|'));
 execFileSync(ff,['-v','error','-y',...opts,'-filter_complex_threads','2','-filter_complex',filters.join(';'),
   '-frames:v','1',path.join(__dirname,'Last-Orders'+(touch?'-touch':'')+'.png')],{stdio:'inherit'})
}
