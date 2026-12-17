// Convert the CC0 Godot XR right hand to a single small set of indexed
// triangles. See surfaces/README.md for the four original input files.
const fs=require('node:fs'),path=require('node:path'),T=require('three'),sharp=require('sharp');
const dir=process.argv[2],out=path.join(__dirname,'../roam');
if(!dir)throw Error('Pass the folder with Hand_Nails_R.gltf and the hand maps.');
const h=JSON.parse(fs.readFileSync(path.join(dir,'Hand_Nails_R.gltf')));
const buf=Buffer.from(h.buffers[0].uri.split(',')[1],'base64');
const [p,,uv,j,w,faces,inverse]=h.accessors.map(a=>{
 const b=h.bufferViews[a.bufferView],type={5126:Float32Array,5121:Uint8Array,5123:Uint16Array}[a.componentType];
 return new type(buf.buffer,buf.byteOffset+b.byteOffset,b.byteLength/type.BYTES_PER_ELEMENT)
});
if(h.skins[0].joints.length!==26||p.length!==1988*3||faces.length!==10224)throw Error('Unexpected hand rig');
const joints=h.skins[0].joints.map((_,i)=>{
 const m=new T.Matrix4().fromArray(inverse,16*i).invert();
 return new T.Vector3().setFromMatrixPosition(m).toArray().map(v=>+((v*1000).toFixed(2)))
});
// Store positions at 1/16 mm and UVs to better than 1/8 of a texel.
// Keep the three strongest influences and deduplicate normal seams.
const data=Buffer.alloc(p.length/3*16),weld=new Map();
for(let i=0;i<p.length/3;i++){
 const offset=16*i;
 for(let k=0;k<3;k++)data.writeInt16LE(Math.round(16e3*p[i*3+k]),offset+k*2);
 for(let k=0;k<2;k++)data.writeUInt16LE(Math.round(uv[i*2+k]*8192),offset+6+k*2);
 const which=[0,1,2,3].map(n=>4*i+n).sort((a,b)=>w[b]-w[a]);
 const [a,b,c]=which,sum=w[a]+w[b]+w[c];
 data.writeUInt16LE(j[a]+(j[b]<<5)+(j[c]<<10),offset+10);
 data[offset+12]=Math.round(255*w[a]/sum);
 data[offset+13]=Math.min(255-data[offset+12],Math.round(255*w[b]/sum));
 const key=p.subarray(i*3,i*3+3).join();
 if(!weld.has(key))weld.set(key,i);
 data.writeUInt16LE(weld.get(key),offset+14)
}
fs.writeFileSync(path.join(out,'grasp.json'),JSON.stringify({joints,data:data.toString('base64'),triangles:Buffer.from(faces.buffer,faces.byteOffset,faces.byteLength).toString('base64')})+'\n');

// A single data texture. The shader supplies the character's skin tone.
// R carries brightness, GB tangent normals and A soft occlusion.
async function maps(){
 const size=768;
 const [base,bump,orm]=await Promise.all(['african_realistic_baseColor','hands_normal','hands_occlusionRoughnessMetallic'].map(name=>
   sharp(path.join(dir,name+'.png')).resize(size,size).removeAlpha().toColourspace('srgb').raw().toBuffer()));
 const raw=Buffer.alloc(size*size*4),byte=v=>Math.max(0,Math.min(255,Math.round(v)));
 for(let i=0;i<size*size;i++){
   raw[4*i]=byte(124+1.3*(base[3*i]-108));
   raw[4*i+1]=byte(128+3*(bump[3*i]-128));
   raw[4*i+2]=byte(128+3*(bump[3*i+1]-128));
   raw[4*i+3]=byte(Math.round(orm[3*i]/16)*16)
 }
 await sharp(raw,{raw:{width:size,height:size,channels:4}}).webp({quality:87,alphaQuality:100,smartSubsample:true}).toFile(path.join(out,'surfaces/palm.webp'))
}
maps()
