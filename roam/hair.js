// Sweep fine sections along the same meridians as the underlying cut.
// Interpolate the real surface so a part follows its owner's skull through
// a turn. Both edges taper into it. These share the face draw and atlas.
export function comb({p,at,uv,index},first,n,rows,colour,style){
 const {sin,cos,floor,PI}=Math;
 const curl=style==='curl',wave=style==='wave',tied=style==='bun',long=style==='long';
 const cuts=curl?153:wave||long?144:93,steps=curl?12:9,dye=colour.clone();
 for(let j=0;j<cuts;j++){
   const u=(j*.618034)%1,side=sin(PI*2*u),back=cos(PI*2*u);
   const tip=.5+.5*cos(4.8*j+1.3),part=.5+.5*sin(j*2.96);
   const height=curl?.002+.013*tip:wave?.0018+.008*tip:.0016+.0041*tip;
   const width=(curl?.0049:wave?.00121:long?.00102:.00089)*(.35+.65*part);
   const start=(j%3===0?.31*tip:.034*part)+(curl?.013:long?.213:wave?.116:.139);
   const end=.63+.35*tip;
   const edge=back<-.64&&j%3!==0;
   const spill=edge?(curl?.021:wave?.0056:0)*part:0;
   dye.copy(colour).multiplyScalar(.653+.796*part+.42*tip);
   for(let h=0;h<=steps;h++){
     const f=h/steps,m=sin(PI*f),v=start+(end-start)*f;
     // Follow the sweep of the part near the crown. Shorter flyaways
     // leave the silhouette halfway up, then tuck into the next lock.
     const bend=curl?.023*sin(j+f*9.5):wave?.016*sin(j+5.4*f):.006*sin(j+3.7*f);
     const turn=u+m*(bend+(tied?-.053*side:back<0?.031:-.025));
     const a=2*PI*(turn-.5),k=(turn-floor(turn))*n,r=v*rows;
     const i=first+floor(r)*(n+1)+floor(k),s=k-floor(k),t=r-floor(r),l=i+n+1;
     const sample=q=>(p[3*i+q]*(1-s)+p[3*i+3+q]*s)*(1-t)+(p[3*l+q]*(1-s)+p[3*l+3+q]*s)*t;
     const fly=height*m*(1+.27*sin(j+f*11))-(.0025+.0026*part)*(1-m)**4;
     const x=sample(0)-fly*sin(a),y=sample(1)+fly*v-spill*(1-f)**6,z=sample(2)-fly*cos(a);
     const w=width*(.018+.982*m**.71);
     for(const sign of [-1,1]){
       const q=at(x-sign*w*cos(a),y+sign*w*.11*sin(j),z+sign*w*sin(a),dye,10,0,0,0,0,.091,0,-1,0,0,turn+sign*w,v);
       uv[2*q]=uv[2*i];uv[2*q+1]=uv[2*i+1];
       if(h&&sign===1)index.push(q-3,q-2,q,q-3,q,q-1)
     }
   }
 }
}
