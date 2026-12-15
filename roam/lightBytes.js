// The light bakes are RGBA8. Store changes along four separate channels.
// Nearby texels tend to have the same intensity and almost the same hue.
export function packLight(texels){
 const n=texels.length/4,filtered=new Uint8Array(texels.length);
 let r=0,g=0,b=0,a=0;
 for(let i=0,j=0;i<n;i++,j+=4){
   const y=texels[j+1],u=texels[j]-y,v=texels[j+2]-y;
   filtered[i]=u-r;filtered[i+n]=y-g;
   filtered[i+2*n]=v-b;filtered[i+3*n]=texels[j+3]-a;
   r=u;g=y;b=v;a=texels[j+3]
 }
 return filtered
}

export function unpackLight(text){
 let bytes;
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(text);
 else{
   const data=atob(text);
   bytes=new Uint8Array(data.length);
   for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
 }
 const n=bytes.length/4,texels=new Uint8Array(bytes.length);
 let r=0,g=0,b=0,a=0;
 for(let i=0,j=0;i<n;i++,j+=4){
   r+=bytes[i];g+=bytes[i+n];b+=bytes[i+2*n];a+=bytes[i+3*n];
   texels[j]=r+g;texels[j+1]=g;texels[j+2]=b+g;texels[j+3]=a
 }
 return texels
}
