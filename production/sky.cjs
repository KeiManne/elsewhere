// Repack the upper hemisphere of a Radiance 4K RGBE sky for yarraLight.js.
// node production/sky.cjs wasteland_clouds_puresky_4k.hdr roam/surfaces/yarraSky.webp
// Authoring dependency: sharp. Source and licence in roam/surfaces/README.md.
const fs=require('node:fs'),sharp=require('sharp');
async function sky(fn,out,exposure){
 const raw=fs.readFileSync(fn);
 const header=raw.subarray(0,8192).toString('latin1');
 const m=/-Y (\d+) \+X (\d+)\n/.exec(header);
 if(!m)throw new Error('Expected a -Y +X Radiance image');
 const w=Number(m[2]),height=Number(m[1])/2,width=w;
 const bytes=Buffer.alloc(width*height*3),scan=Buffer.alloc(w*4);
 let i=m.index+m[0].length,b=0,bright=0,values=[],u,v;
 for(let y=0;y<height;y++){
   if(raw.readUInt32BE(i)!==0x02020000+w)throw new Error('Expected an RGBE scanline');
   i+=4;let k=0;
   while(k<4*w){
     const n=raw[i++];
     if(!n||k+(n>128?n-128:n)>w*4||i+(n>128?1:n)>raw.length)throw new Error('Truncated RGBE scanline');
     if(n>128){scan.fill(raw[i++],k,k+n-128);k+=n-128}
     else{i+=raw.copy(scan,k,i,i+n);k+=n}
   }
   for(let x=0;x<w;x++){
     const scale=2**(scan[x+3*w]-136);
     const L=scale*scan[x+w];
     if(L>bright){u=(x+.5)/w;v=1-(y+.5)/height;bright=L}
     if(y%4===0&&x%8===0)values.push(L);
     for(let c=0;c<3;c++){
       const f=scale*scan[x+c*w]*exposure;
       bytes[b++]=Math.min(255,Math.round(Math.log2(1+f*6)*36))
     }
   }
 }
 values.sort((a,b)=>a-b);
 console.log(fn,[u,v,bright],values[values.length>>1],values[Math.floor(values.length*.95)]);
 await sharp(bytes,{raw:{width,height,channels:3}}).resize(3072).webp({quality:95}).toFile(out);
}
sky(process.argv[2],process.argv[3],Number(process.argv[4]||1))
