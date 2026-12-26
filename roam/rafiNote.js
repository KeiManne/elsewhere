import {front,rim,seat} from './teaMotion.js';

// A piece torn from the Saltwell logbook, folded in half, and used as
// a coaster. Keep one copy of the paper grain between trips. Each scene
// still owns and disposes its own texture.
let paper;
function scrap(T){
 // A headless terrain pass needs the paper geometry without a canvas.
 if(typeof document==='undefined')return null;
 const map=new T.CanvasTexture(paper??=paint());map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.sharedCanvas=true;
 return map
}
function paint(){
 const page=document.createElement('canvas');page.width=512;page.height=352;
 const c=page.getContext('2d');
 let state=3287;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 c.fillStyle='#fceec7';c.fillRect(0,0,512,352);
 c.fillStyle='#13728841';
 for(let y=20;y<352;y+=51)c.fillRect(0,y,512,1.62);
 c.fillStyle='#c4563659';c.fillRect(39,0,2,352);
 const crease=c.createLinearGradient(241,0,276,0);
 for(const [f,v] of [[0,'#fee9bc00'],[.35,'#a0754f32'],[.46,'#905e3455'],[.49,'#fffceb90'],[1,'#fffcea00']])crease.addColorStop(f,v);
 c.fillStyle=crease;c.fillRect(241,0,35,352);
 for(let i=0;i<23000;i++){
   c.fillStyle=i%2?'#97461717':'#fffcdf55';
   c.fillRect(512*rand(),352*rand(),1+4*rand(),1.8*rand())
 }
 for(let j=0;j<4700;j++){
   const a=rand()*Math.PI*2,r=98+rand()**.38*19+1.5*Math.sin(8*a);
   c.fillStyle='#99411212';c.fillRect(263+r*Math.sin(a),170+r*Math.cos(a),2+rand()*3,rand()*5)
 }
 // Hand-drawn ballpoint strokes. Keep the words readable on a phone.
 c.translate(39,13);c.rotate(-.044);c.transform(1,0,-.14,1,14,0);
 c.lineCap=c.lineJoin='round';
 function draw(d,width=7){
   const pen=new Path2D(d);
   c.strokeStyle='#182342';c.lineWidth=width;c.stroke(pen);
   c.strokeStyle='#21283f37';c.lineWidth=width+2;c.stroke(pen)
 }
 draw('M29 139 L43 45 M12 69 C50 26 124 40 56 86 C137 80 48 168 14 130');
 draw('M125 101 C106 83 76 138 104 131 Q125 122 128 95 Q121 142 147 119 M176 99 C166 72 123 149 174 126 Q192 118 205 53 L190 130 Q194 107 228 89 L199 111 Q221 136 238 120');
 draw('M266 96 Q250 144 285 118 L293 92 L286 130 Q315 65 319 108 Q317 146 346 116 M273 70 l2 -3',7.7);
 draw('M55 178 Q26 278 56 251 Q69 243 76 231 C120 208 82 188 73 231 Q69 262 102 241 L117 210 L109 247 Q151 175 145 226 Q144 262 169 241 M25 210 L83 204 M187 243 l1 -2');
 draw('M266 278 L287 192 M260 212 C310 169 380 204 277 233 Q306 244 334 278 M363 233 Q343 221 329 251 Q324 278 351 252 L367 230 Q354 279 380 253 Q421 210 414 196 Q389 180 383 260 Q380 308 367 300 Q353 284 403 253 Q406 268 424 243 M368 231 L417 223 M412 239 L403 256 M417 218 l2 -1',6.9);
 draw('M241 304 Q371 273 447 276',3.75);
 return page
}
export function rafiNote(T,parent){
 const g=new T.PlaneGeometry(.192,.132,20,24),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i);
   const edge=Math.abs(u)>.095?.0014*Math.sin(i*87):0;
   const corner=Math.max(0,u+v-.115);
   p.setXYZ(i,u+edge,v,.0009*(1-Math.abs(u)*9)+.0004*Math.sin(125*u)+4*corner*corner)
 }
 g.computeVertexNormals();
 const ink=new T.MeshStandardMaterial({map:scrap(T),roughness:.81});
 const shadow={value:1};
 ink.onBeforeCompile=s=>{
   s.uniforms.ringShadow=shadow;
   s.fragmentShader='uniform float ringShadow;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float r=length((vMapUv-.5)*vec2(.192,.132));
     diffuseColor.rgb*=1.-ringShadow*(1.-smoothstep(.039,.086,r))*.82;
   `)
 };
 const note=new T.Mesh(g,ink);note.receiveShadow=true;note.name='Note';
 note.rotation.set(-Math.PI*.5,-.093,0,'YXZ');
 note.position.set(seat,rim+.0015,front);
 parent.add(note);
 return shadow
}
