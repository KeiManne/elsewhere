const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));

// The platen retracts flush with the roller tops before the feed motor
// starts. Both the opening in the sleeve and the stamp run on paper travel.
export function pressDrive(t){
 const down=ease((t-1.306)/.189)*(1-ease((t-1.695)/.421));
 const lower=ease((t-1.946)/.314)*(1-ease((t-2.9)/.64));
 const belt=6.696*ease((t-2.26)/1.283);
 const x=.23-.098*ease((t-.74)/.372)-belt;
 const z=-.137-.18*ease((t-1.956)/.397);
 const bed=1.3255-.2365*lower;
 const stroke=.3725*down;
 const curtain=ease((-x-4.4)/.352)*(1-ease((-x-6.333)/.2));
 return {bed,x,z,stroke,belt,curtain}
}

export function sentInk(T){
 const ink=document.createElement('canvas');ink.width=ink.height=192;
 const c=ink.getContext('2d');
 c.lineWidth=6;c.fillStyle=c.strokeStyle='#a32310';
 for(const r of [81,68]){c.beginPath();c.arc(96,96,r,0,2*Math.PI);c.stroke()}
 c.font='bold 43px monospace';c.textAlign='center';c.fillText('SENT',96,111);
 c.lineWidth=2;
 for(const s of [-1,1]){
   c.fillRect(48,96+s*24,96,2);
   for(let j=-2;j<=2;j++){
     c.beginPath();c.arc(96+j*17,96+s*(46-j*j*1.7),j?2:4,0,2*Math.PI);c.fill()
   }
 }
 // The same gaps in the ink on the card when you get home.
 c.globalCompositeOperation='destination-out';
 for(let i=0;i<1184;i++)c.fillRect((i*737)%193,(i*i*971)%199,1+(i%4)*.48,1);
 const mark=new T.CanvasTexture(ink);mark.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:mark,transparent:true,opacity:.97,depthWrite:false}));
 return face
}
