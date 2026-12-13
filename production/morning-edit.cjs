// FFMPEG=/path/to/ffmpeg node production/morning-edit.cjs /path/to/recordings
// Use the recorded HUD to find each cut. Keep game sound and stop before the reveal.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=path.resolve(process.argv[2]),ff=process.env.FFMPEG||'ffmpeg';
const report={source:'Offline Chromium. Wall clock and audio from the game. Touch uses a 390 × 844 emulated viewport. Frame intervals in ms with recording enabled.',takes:{}};
for(const device of ['touch','desk']){
 const stem=path.join(dir,'morning-'+device),src=stem+'.mp4';
 const {render,trace,browser,sha256}=JSON.parse(fs.readFileSync(stem+'.json'));
 if(report.sha256&&report.sha256!==sha256)throw Error('Mixed builds');
 report.sha256=sha256;report.browser=browser;
 function cue(column,part){
   const row=trace.find(r=>r.at(column)?.includes(part));
   if(!row)throw Error('Missing '+part);
   return row[0]/1000
 }
 const gaps=trace.slice(1).map((r,i)=>({ms:+(r[0]-trace[i][0]).toFixed(1),at:r[0]/1000,from:trace[i][5],to:r[5]}));
 const switches=gaps.filter(g=>g.from!==g.to);
 // The long frame often follows the change in place by one callback.
 for(const s of switches){
   s.worstNearby=Math.max(...gaps.filter(g=>Math.abs(g.at-s.at)<.5).map(g=>g.ms))
 }
 gaps.sort((a,b)=>a.ms-b.ms);
 const stamps=['1/4','2/4','3/4','Mail'].map(mark=>cue(-3,mark));
 const [car,block,race,ship]=stamps;
 const guide=cue(-1,'moon'),post=cue(-2,'4 of 4'),notice=cue(-2,'Delivery');
 const lift=cue(-3,'Alba'),land=cue(3,'Land on Alba'),paper=cue(3,'Pick up the paper'),answer=cue(-3,'Delivered');
 const cuts=[
   [0,guide+3.35],[cue(5,'city')+.6,cue(5,'city')+3.05],[car-1.86,car+2.37],
   [cue(5,'valley')+.65,cue(5,'valley')+2.85],[block-1.02,block+2.05],
   [race-4.1,race+1.73],[ship-1.54,ship+2.9],[post+.09,post+2.05],
   [notice-1.24,notice+2.21],[lift+3.3,lift+7.9],[land-3.55,land+4.68],
   [paper-3.05,Math.min(paper+.82,answer-.27)]
 ];
 const args=[],filters=[],join=[];
 for(const [i,[start,end]] of cuts.entries()){
   const length=end-start;
   if(length<.25||end>=answer)throw Error('Check cut '+i);
   args.push('-threads','1','-ss',String(start),'-t',String(length),'-i',src);
   filters.push('['+i+':v]setpts=PTS-STARTPTS[v'+i+']',
     '['+i+':a]asetpts=PTS-STARTPTS,afade=t=in:d=0.018,afade=t=out:st='+(length-.06)+':d=0.06[a'+i+']');
   join.push('[v'+i+'][a'+i+']')
 }
 filters.push(join.join('')+'concat=n='+cuts.length+':v=1:a=1[v][a]');
 const out=path.join(__dirname,'Morning'+(device==='touch'?'-touch':''));
 execFileSync(ff,['-v','error','-y',...args,'-filter_complex_threads','2','-filter_complex',filters.join(';'),
   '-map','[v]','-map','[a]','-r','30','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',
   '-c:a','aac','-b:a','160k','-movflags','+faststart',out+'.mp4'],{stdio:'inherit'});
 fs.copyFileSync(src,out+'-full.mp4');
 report.takes[device]={render,stamps,notice,land,paper,answer,end:trace.at(-1)[0]/1000,
   samples:gaps.length,p95:gaps[Math.floor(.95*gaps.length)].ms,over50:gaps.filter(g=>g.ms>50).length,
   peak:gaps.at(-1),switches};
 console.log(out+'.mp4',JSON.stringify(report.takes[device].peak))
}
fs.writeFileSync(path.join(__dirname,'morning-timings.json'),JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(4):v,2)+'\n');
