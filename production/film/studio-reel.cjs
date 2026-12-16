// FFMPEG=... node production/film/studio-reel.cjs first.mp4 dining-room.mp4 out
// Use the two original launch downloads in publication order. Keep the
// six-second Lyrebird master beside the other game textures.
const path=require('node:path'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const [first,restaurant,out]=process.argv.slice(2);
if(!first||!restaurant||!out)throw Error('Supply both films and an output folder');
const ff=(...args)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y',...args],{stdio:'inherit'});
fs.mkdirSync(out,{recursive:true});
const clips=['launch','restaurant','ferry'].map(name=>path.join(out,name+'.mp4'));
for(const [i,source] of [first,restaurant].entries()){
 ff('-i',source,'-map','0:v:0','-map','0:a:0','-map_metadata','-1',
    '-vf','scale=960:540:flags=lanczos,setsar=1','-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-preset','slow',
    '-threads','2','-g','72','-c:a','aac','-b:a','80k','-ac','2','-ar','44100','-movflags','+faststart',clips[i])
}
const ferry=path.resolve(__dirname,'../../roam/surfaces/ferry.mp4');
if(ferry!==path.resolve(clips[2]))fs.copyFileSync(ferry,clips[2]);
const stills=clips.flatMap((file,j)=>['-ss',String([4,60,4.74][j]),'-i',file]);
ff(...stills,'-filter_complex',clips.map((_,i)=>
  '['+i+':v]scale=480:270:flags=lanczos,setsar=1,setpts=PTS-STARTPTS['+i+'p]').join(';')+
  ';[0p][1p][2p]vstack=inputs=3[stills]','-map','[stills]','-frames:v','1','-q:v','2',path.join(out,'stills.jpg'));
