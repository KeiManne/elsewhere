// Offline lighting for a cloud bank. Azimuth wraps horizontally. Red stores
// opacity, green the visible sun and blue the height of the scattering layer.
// The low, fast chase camera needs only one texture sample at runtime.
const {chromium}=require('playwright'),es=require('esbuild'),path=require('node:path'),fs=require('node:fs');
async function cloudbank({seed,sun,out}){
 const source=es.buildSync({stdin:{contents:'import * as T from "three"; window.T=T',resolveDir:__dirname},bundle:true,write:false}).outputFiles[0].text;
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
  const page=await browser.newPage({offline:true}),errors=[];
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addScriptTag({content:source});
  const result=await page.evaluate(({seed,sun})=>{
   const T=window.T,width=2048,height=512;
   const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
   renderer.setSize(width,height,false);
   const pixels=Uint8Array.from({length:64**3},()=>((seed=Math.imul(1664525,seed)+1013904223)>>>24));
   const bank=new T.Data3DTexture(pixels,64,64,64);
   bank.format=T.RedFormat;bank.minFilter=bank.magFilter=T.LinearFilter;
   bank.wrapS=bank.wrapT=bank.wrapR=T.RepeatWrapping;bank.needsUpdate=true;
   const material=new T.ShaderMaterial({
    uniforms:{bank:{value:bank},sun:{value:new T.Vector3(...sun).normalize()}},
    vertexShader:`varying vec2 pos;void main(){pos=uv;gl_Position=vec4(position,1.);}`,
    fragmentShader:`
    uniform highp sampler3D bank;
    uniform vec3 sun;
    varying vec2 pos;
    float field(vec3 p){return textureLod(bank,p*(1./64.),0.).r;}
    float cloud(vec3 p){
      if(p.y<.82||p.y>=2.58)return 0.;
      float h=p.y-.82;
      vec3 r=p*vec3(.61,.82,.61)+vec3(.78*h,-.18,.34*h);
      float shape=field(r)*.57+field(2.082*r)*.24+field(4.37*r)*.12+field(8.9*r)*.07;
      float cut=.616+.125*h-.078*smoothstep(.04,.41,h);
      float layer=smoothstep(0.,.14,h)*(1.-smoothstep(1.31,1.76,h));
      if(shape<cut-.107)return 0.;
      float billow=field(14.6*r)*.067+field(34.19*r)*.041+field(73.7*r)*.026;
      return smoothstep(cut-.047,cut+.114,shape+.067-billow)*layer;
    }
    void main(){
      float yaw=(pos.x-.5)*6.2831853,pitch=pos.y;
      vec3 ray=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
      float near=.82/max(.01,ray.y);
      float far=min(26.,2.58/max(.01,ray.y));
      vec3 result=vec3(0.);
      float stepSize=(far-near)/208.;
      if(near<far)for(int i=0;i<208;i++){
        float d=near+(float(i)+.5)*stepSize;
        vec3 p=d*ray;
        float rho=cloud(p);
        if(rho<.002)continue;
        float opacity=(1.-exp(-rho*stepSize*16.))*(1.-smoothstep(15.,26.,d));
        float scatter=0.,stride=.025;
        vec3 q=p;
        for(int j=0;j<12;j++){
          q+=sun*stride;
          scatter+=cloud(q)*stride;
          stride*=1.31;
        }
        float glow=.84*exp(-13.*scatter)+.16*exp(-2.*scatter);
        float lit=smoothstep(.81,1.89,p.y);
        result+=(1.-result.r)*opacity*vec3(1.,glow,lit);
        if(result.r>.998)break;
      }
      gl_FragColor=vec4(result,1.);
    }`
   });
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
   quad.frustumCulled=false;renderer.render(quad,new T.Camera());
   const img=renderer.domElement.toDataURL('image/webp',.971);
   if(renderer.getContext().getError())throw Error('Cloud bake failed');
   return img
  },{seed,sun});
  if(errors.length)throw Error(errors.join('\n'));
  const bytes=Buffer.from(result.split(',')[1],'base64');
  if(!result.startsWith('data:image/webp;')||bytes.length<14000)throw Error('No cloud coverage');
  fs.writeFileSync(path.join(__dirname,'../roam/surfaces',out),bytes);
  console.log(bytes.length,out)
 }finally{await browser.close()}
}
if(require.main===module)cloudbank(process.argv.includes('--vale')?{seed:43917,sun:[-39,38,-28],out:'alpine.webp'}:{seed:Number(process.env.EW_SEED)||105,sun:[203,102,149],out:'seabreeze.webp'}).catch(e=>{console.error(e);process.exitCode=1});
module.exports=cloudbank;
