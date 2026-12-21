import {forge} from './streetMetal.js';
import {neon} from './timesLight.js';
import {streetGloss} from './streetGloss.js';
import {ledReflection} from './broadwayFilm.js';

// The sleeve and the angled lip are turned metal. Keep both lips off the
// reflector so they catch the signs even when seen almost from above.
function sleeve(T){
 const {lathe,mesh,steel,rubber,foil}=forge(T);
 lathe(0,0,0,[[.149,.001],[.149,.016],[.142,.022],[.123,.022],[.121,.038],[.109,.043]],0x555358,rubber,18);
 lathe(0,0,0,[[.108,.021],[.13,.022],[.124,.042],[.113,.049],[.104,.052],[.103,.105],
   [.103,.668],[.106,.675],[.106,.682],[.1,.689]],0xc4bfba,steel,18);
 lathe(0,0,0,[[.1,.687],[.1,.769]],0xffcf78,foil,18);
 lathe(0,0,0,[[.099,.767],[.106,.773],[.106,.782],[.103,.786],[.103,.956],[.101,.968],
   [.095,.977],[.088,.98],[0,.99]],0xd8d5ca,steel,18);
 return mesh()
}

function hopper(T){
 const {box,rod,part,mesh,steel,enamel,rubber,body}=forge(T);
 box(0,.065,0,.631,.122,.54,0x24262b,rubber,.016);
 box(0,.555,-.078,.701,.946,.497,0x4a5159,enamel,.022);
 box(0,.382,.233,.688,.599,.209,0x393d48,enamel,.016);
 box(0,.38,.343,.647,.555,.024,0xffffff,body,.011);
 box(0,.841,.18,.593,.311,.056,0x111317,rubber);
 for(const s of [-1,1]){
   box(s*.318,.845,.247,.069,.342,.176,0x3d424b,enamel,.013);
   box(s*.269,.84,.289,.031,.284,.061,0x13161a,rubber,.01);
   for(const y of [.141,.608,.987])rod(.295*s,y,.355,.009,.008,0xc5bcb0,steel,'z',7);
   for(const y of [.184,.521])box(s*.327,y,.317,.024,.068,.065,0x6a6f72,steel,.006)
 }
 box(0,.979,.281,.594,.082,.136,0x3a4351,enamel,.012);
 box(0,1.033,0,.721,.06,.72,0xbdbdbb,steel,.021);
 box(0,.712,.302,.537,.066,.092,0x1b2026,rubber,.011);
 part(new T.BoxGeometry(.501,.053,.168).rotateX(.338).translate(0,.753,.292),0x817e75,steel);
 rod(0,.733,.368,.013,.524,0xb2b2aa,steel,'x');
 return mesh()
}

function surface(T,light){
 return new T.ShaderMaterial({uniforms:light.shared,vertexColors:true,
   defines:{LAUNCH_WALLS:light.shared.walls.value.length},
   vertexShader:`
     attribute float finishID;
     varying vec3 p,N,base,q;
     flat varying float kind;
     void main(){
       p=(instanceMatrix*vec4(position,1.)).xyz;
       N=mat3(instanceMatrix)*normal;
       base=finishID==4.?instanceColor:color;q=position;
       kind=finishID;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:neon+streetGloss+ledReflection+`
     varying vec3 p,N,base,q;
     flat varying float kind;
     void main(){
       vec3 v=normalize(cameraPosition-p),n=normalize(N);
       vec2 uv=vec2(q.x+q.z*.783,q.y+q.z*.077);
       vec2 pixel=fwidth(uv);
       float detail=1.-smoothstep(.001,.007,length(pixel));
       float brush=grain(floor(vec2(uv.x*20.,q.y*635.)))-.5;
       float fine=grain(floor(uv*632.))-.5;
       float salt=(1.-smoothstep(.004,.16+.06*fine,q.y));
       float metal=kind==1.?1.:0.;
       float rough=metal>.5?.29+.13*salt:.63;
       float d=distance(cameraPosition,p);
       float nearStreet=1.-smoothstep(14.,37.,d);
       vec3 paint=base;
       float cut=0.;
       if(kind==4.&&q.y<.54&&abs(q.x)<.287){
         vec2 st=q.xy*36.;
         st.x+=.5*mod(floor(st.y),2.);
         vec2 cell=fract(st)-.5;
         float width=min(.25,36.*max(pixel.x,pixel.y));
         cut=1.-smoothstep(.233-width,.277+width,length(cell));
         paint*=1.-.877*cut;
         n.y+=.18*detail*(1.-cut)*(1.-smoothstep(.27,.43,length(cell)))*cell.y;
       }
       if(metal>.5){
         float drip=noise(q.xz*174.+vec2(q.y*9.));
         float line=sin(q.y*24.6)+.4*sin(q.y*53.);
         n.y+=.018*line+.013*(drip-.5)+detail*(.065*brush+.019*fine);
         paint*=.95+.075*line+brush*.15;
       }
       n=normalize(n);
       vec3 ray=reflect(-v,n);
       float rim=pow(1.-clamp(dot(n,v),0.,1.),4.);
       vec3 light=splash(p,n);
       vec3 c=paint*(light+.074)*(.947-.65*metal);
       vec3 f=mix(vec3(.053),.17+.62*paint,metal);
       f=mix(f,vec3(1.-.5*rough),rim)*(1.-.68*cut);
       if(kind==0.)f*=.177;
       vec3 tint=splash(p+ray,ray);
       if(streetReady>.5&&nearStreet>0.&&kind!=0.){
         vec3 image=streetView(p,ray,rough*5.+.22);
         if(metal>.5&&d<12.){
           vec3 sweep=vec3(0.,.102,0.);
           vec3 smear=streetView(p,normalize(ray+sweep),1.98)+streetView(p,normalize(ray-sweep),1.98);
           image=mix(image,.5*smear,.45*(1.-smoothstep(7.,12.,d)));
         }
         tint=mix(tint*.49,.095*tint+image*1.16,nearStreet);
         if(filmLive>.5&&ray.y>.04&&metal>.5)tint+=passing(p,ray,rough)*.78*nearStreet;
       }
       c+=f*tint*(1.-.49*rough);
       if(metal>.5){
         float lamp=pow(max(0.,dot(normalize(ray.xz+vec2(.001)),vec2(.342,.94))),28.);
         c+=light*(.52*lamp+.39*rim);
       }
       if(kind==3.){
         float dots=grain(floor(uv*411.));
         c+=paint*(.145+detail*dots*.25+pow(max(0.,dot(n,v)),5.)*.39);
       }
       c*=.993+detail*(fine*.182+brush*metal*.31);
       c=mix(c,vec3(.046,.034,.034),salt*.38);
       c*=.26+.74*smoothstep(.002,.152,q.y);
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

export function plazaMetal(T,scene,light){
 const bins=[],posts=[];
 function build(){
   const mat=surface(T,light),m=new T.Matrix4(),colour=new T.Color();
   function place(geo,list){
     const batch=new T.InstancedMesh(geo,mat,list.length);
     list.forEach(([x,z,a,s],i)=>{
       batch.setMatrixAt(i,m.makeRotationY(a).setPosition(x,0,z));
       batch.setColorAt(i,colour.setHex(s>0?0x26679c:s<0?0x41454b:0xffffff))
     });
     batch.frustumCulled=false;
     scene.add(batch);return batch
   }
   return [place(sleeve(T),posts),place(hopper(T),bins)]
 }
 return {post:(x,z)=>posts.push([x,z,0,0]),bin:(x,z,a,s)=>bins.push([x,z,a,s]),build}
}
