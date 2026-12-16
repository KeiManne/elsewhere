// Combine the car shoot (pole.cjs --take), four Salt Circuit masters
// and the three 6s waterfront spots (boardwalk frames at 15 fps).
// FFMPEG=... node production/film/palms-reel.cjs car master waterfront out
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [car,circuit,pier,out]=process.argv.slice(2).map(p=>path.resolve(p));
const ff=(...args)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y',...args],{stdio:'inherit'});
const file=n=>path.join(out,n);
fs.mkdirSync(out,{recursive:true});

async function board(){
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const ink=await page.evaluate(()=>{
     const c=document.createElement('canvas');c.width=1280;c.height=720;
     const g=c.getContext('2d');
     g.fillStyle='rgba(13,19,43,.46)';g.fillRect(0,0,c.width,c.height);
     g.translate(640,360);g.rotate(-.085);g.transform(1,0,-.23,1,0,0);
     g.textAlign='center';g.lineJoin='round';
     for(const [text,size,y,col] of [['SALT',157,-17,'#fdf7ee'],['CIRCUIT',176,124,'#ffd135']]){
       g.font='900 '+size+'px Arial';
       g.strokeStyle='#111733';g.lineWidth=13;
       g.strokeText(text,0,y+10);g.strokeText(text,0,y);
       g.fillStyle=col;g.fillText(text,0,y)
     }
     for(const s of [-1,1])for(let i=0;i<3;i++){
       const length=123-i*18;
       g.fillStyle='#fff7ec';g.fillRect(s*218,-114+i*29,s*length,18)
     }
     return c.toDataURL().split(',')[1]
   });
   fs.writeFileSync(file('salt.png'),Buffer.from(ink,'base64'))
 }finally{await browser.close()}
}
async function make(){
 await board();
 const clips=[['box',0,38],['skid',8,46],['airtime',1,53],['victory',0,52]];
 const video=clips.flatMap(([name])=>['-i',path.join(circuit,name+'.mp4')]);
 const cuts=clips.map(([,start,end],i)=>'['+i+':v]trim=start_frame='+start+':end_frame='+end+',setpts=PTS-STARTPTS,crop=1440:810,scale=1280:720,setsar=1[r'+i+']');
 ff(...video,'-i',file('salt.png'),'-filter_complex',[
   ...cuts,'[r0][r1][r2][r3]concat=n=4:v=1:a=0[race]',
   "[race][4:v]overlay=enable='gte(t,4.4)',format=yuv420p[out]"
 ].join(';'),'-map','[out]','-r','30','-frames:v','180','-c:v','libx264','-crf','14','-colorspace','bt709',file('circuit.mp4'));
 const jpg='scale=640:360:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1';
 ff('-framerate','30','-start_number','1000','-i',path.join(car,'car-%04d.jpg'),
    '-i',file('circuit.mp4'),'-framerate','15','-start_number','1000','-i',path.join(pier,'ad-%04d.jpg'),
    '-filter_complex',[
      '[0:v]trim=end_frame=240,fps=15,'+jpg+'[a]',
      '[1:v]fps=15,scale=640:360:flags=lanczos,format=yuv420p,setsar=1[b]',
      '[2:v]trim=end_frame=270,'+jpg+'[c]',
      '[a][b][c]concat=n=3:v=1:a=0[reel]'
    ].join(';'),'-map','[reel]','-r','15','-an','-c:v','libx264','-preset','slow','-crf','25','-maxrate','530k','-bufsize','790k','-g','45',
    '-force_key_frames','0,8,14,20,26','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-movflags','+faststart',file('pier.mp4'));
 const frames=[103,197,277,369,463].map(n=>'eq(n,'+n+')').join('+');
 ff('-i',file('pier.mp4'),'-vf',"select='"+frames+"',scale=384:216:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=1x5",
    '-q:v','2','-frames:v','1',file('stills.jpg'))
}
make().catch(e=>{console.error(e);process.exitCode=1});
