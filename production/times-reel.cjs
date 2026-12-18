// node production/times-reel.cjs folder-with-the-X-exports
// Fastlane's Claude for Ads, Jev for Marketing and self-learning ads launches.
// https://x.com/UseFastlane/status/2114554988374720913 is the office master.
// Keep the clips silent, including in the downloadable standalone game.
const path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=path.resolve(__dirname,'../roam/surfaces');
const films=[path.join(dir,'launch.mp4'),...['2101504381682340332','2117766670790099424'].map(id=>path.join(process.argv[2],id+'.mp4'))];
const cuts=[[0,3.31,6.19],[0,15.36,18.62],[1,47.07,51.67],[1,63.03,71.82],[2,10.07,15.24],[2,28.71,38.63]];
const edit=cuts.map(([i,start,end],j)=>`[${i}:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,fps=24,scale=640:360:flags=lanczos,setsar=1[v${j}]`);
edit.push(cuts.map((_,j)=>`[v${j}]`).join('')+`concat=n=${cuts.length}:v=1:a=0[out]`);
execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y',
 ...films.flatMap(f=>['-i',f]),'-filter_complex',edit.join(';'),'-map','[out]','-map_metadata','-1','-an',
 '-pix_fmt','yuv420p','-c:v','libx264','-preset','slow','-g','48','-crf','26','-movflags','+faststart',path.join(dir,'broadway.mp4')]);
