import {scenery} from './boardwalk.js';

// Port Nami's last local runs below the level of the booth. The train
// clears both the projecting coffee sign and the opposite balconies.
export function lastLocal(T,scene,bridge){
 const z=-8.53,rail=-1.96;
 const iron=0x121b26,nickel=0x546374;
 bridge(0,rail-.218,z,75,.39,2.714,0x172335);
 bridge(0,rail-.04,z+1.321,75,.083,.074,nickel);
 for(const rise of [.19,.501])bridge(0,rail+rise,z+1.322,75,.028,.039,iron);
 for(let i=-14;i<=14;i++)bridge(i*2.5,rail+.243,z+1.322,.031,.54,.036,iron);
 for(const h of [2.453,2.57])bridge(0,h,z,73,.011,.011,iron);
 for(const x of [-9.9,-.83,8.903,19.42]){
   bridge(x,.443,z+1.311,.101,5.247,.108,iron);
   bridge(x,2.77,z+.547,.082,.081,1.92,iron);
   bridge(x,2.62,z+.007,.031,.3,.043,nickel)
 }
 const local=new T.Group();
 local.name='Last local';scene.add(local);
 const skin=new T.MeshBasicMaterial();
 skin.onBeforeCompile=program=>{
   program.vertexShader='varying vec3 trainAt;\n'+program.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     trainAt=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   `);
   program.fragmentShader='varying vec3 trainAt;\n'+program.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Moving steel picks up the sign on the opposite side of the track.
     vec3 p=trainAt;
     float lamps=pow(max(0.,cos(p.x*1.31-.7*p.y)),6.);
     float red=exp(-1.46*abs(p.x-3.79+.21*p.y));
     float steel=smoothstep(-8.07,-7.46,p.z);
     float lamp=.84+.214*lamps+.28*smoothstep(-.08,1.1,p.y);
     diffuseColor.rgb*=vec3(.81,.873,1.)*lamp;
     diffuseColor.rgb+=vec3(.019,.033,.055)*(.61+.3*lamps)+vec3(.346,.062,.043)*red*(.32+.68*steel);
   `)
 };
 const {box,oval,finish}=scenery(T,local,skin);
 const deep=0x0e1923,blue=0x2f4756,paint=0x728392,green=0x448978;
 const ivory=0xffdfaa,day=0xc3d1cc,frame=0x304156;
 const length=15.9;
 for(let i=0;i<3;i++){
   const x=-length*(i+.5);
   box(x,-.876,0,15.58,1.407,1.957,blue);
   box(x,.391,-.561,15.58,1.187,.694,deep);
   box(x,1.08,0,15.58,.29,1.977,blue);
   box(x,1.213,0,15.52,.181,1.762,nickel);
   box(x,1.292,0,15.43,.103,1.422,0x627788);
   box(x,.996,1.002,15.54,.043,.02,paint);
   box(x,-.208,.994,15.54,.087,.018,green);
   box(x,-.296,.997,15.52,.046,.016,0xb8b692);
   box(x,-.88,.991,15.53,.173,.018,green);
   for(const k of [-1,1]){
     box(x+k*4,1.386,0,2.979,.265,.875,0x394c61);
     box(x+k*4,1.516,0,3.001,.036,.899,nickel);
     box(x+k*6.198,-1.73,0,2.017,.373,1.567,deep);
     box(x+k*7.448,.336,.382,.666,1.267,1.124,nickel);
     box(x+k*7.414,.353,.949,.372,.83,.023,iron);
     box(x+k*7.521,.843,.968,.228,.039,.021,i?0xff5b21:0xffe78f)
   }
   if(i<2)box(x-7.93,-.217,-.15,.703,2.27,1.649,deep);
   for(let k=-1;k<=1;k++){
     const at=x+k*4.833;
     box(at,-.179,.93,1.431,2.014,.17,paint);
     box(at,.879,1.029,1.49,.068,.052,iron);
     box(at,-.27,1.025,.036,2.098,.028,deep);
     box(at,-.88,1.023,1.431,.173,.016,green);
     for(const s of [-1,1]){
       box(at+s*.369,.37,1.023,.453,.814,.029,iron);
       box(at+s*.369,.367,1.04,.384,.742,.02,(k+i)%2?0xb4bdab:0x9ca8aa);
       const centre=at+s*1.566;
       const row=i*6+(k+1)*2+(s+1)/2;
       box(centre,.37,-.161,1.684,1.203,.055,row%3?day:ivory);
       box(centre,.287,-.107,1.61,.73,.03,row%4?0x729293:0x898887);
       box(centre,.694,-.084,1.619,.066,.029,0xdfe6d7);
       box(centre-.37,.816,.11,.622,.166,.016,row%3?0x507780:0x9b5b40);
       box(centre,.848,.326,1.559,.052,.014,0xfffcdf);
       box(centre,.922,.967,1.71,.106,.11,frame);
       for(const t of [-1,1])box(centre+t*.819,.388,.971,.061,1.194,.134,frame);
       for(let j=0;j<3;j++){
         const who=row*3+j;
         const t=centre+.477*(j-1)+.116*Math.sin(j*49+at);
         const seat=who%5!==1,head=(seat?.328:.624)+.081*Math.cos(j*27.3+k*12.1+i);
         if(Math.sin(43*who+.17)>.43)continue;
         const coat=who%3===0?0x475462:0x192937,fall=.133*Math.sin(11*who);
         const depth=.511+.178*Math.cos(4.24*who);
         oval(t+fall,head,depth,.095,.118,.087,0x1f2230,-fall*2);
         oval(t+fall,head+.045,depth,.116,.105,.107,deep);
         if(who%3===2)oval(t+fall+.071,head-.053,depth,.077,.149,.087,deep);
         oval(t+.37*fall,head-.286,depth,.194,.217,.113,coat,-fall*3);
         box(t,head-.535,depth,.363,.398,.229,coat);
         if(!seat)box(t+.246,.497,depth-.118,.029,1.035,.028,0x869797)
       }
       box(centre,.416,1.081,.022,1.029,.021,deep);
       box(centre,.632,1.08,1.66,.019,.024,blue);
       box(centre,-.141,1.025,1.68,.192,.08,blue)
     }
   }
   box(x+(i? -5.87:5.87),1.082,.996,1.372,.137,.031,deep);
   for(let k=0;k<14;k++)box(x+(i?-5.87:5.87)+k*.074-.49,1.085,1.017,.056,k%3?.057:.08,.018,k>3?0xffb458:0xff6025);
   for(const s of [-1,1]){
     const x0=x+s*7.793,colour=i===0&&s===1?0xffe7ac:0xec2610;
     box(x0,.344,0,.075,1.206,1.925,deep);
     box(x0+s*.059,.426,.321,.052,.568,.769,0x526372);
     box(x0+s*.059,.426,-.481,.052,.568,.741,0x455264);
     box(x0+s*.054,-.287,.72,.059,.14,.254,colour);
     box(x0+s*.054,-.287,-.72,.059,.14,.254,colour)
   }
 }
 finish();
 local.visible=false;
 const arrival={value:-250};
 let since=0;
 return {arrival,update(dt){
   const before=since;
   since=(since+dt)%25;
   const front=-16.29+since*13.88;
   local.visible=front<length*3+37;
   local.position.set(front,0,z);
   arrival.value=local.visible?front:-250;
   // One pair of wheelsets per bogie crosses the joint outside the bar.
   if(local.visible)for(let car=0;car<3;car++)for(const axle of [1.81,14.09]){
     const t=(16.29+2.7+car*length+axle)/13.88;
     if(before<t&&since>=t)return true
   }
 }}
}
