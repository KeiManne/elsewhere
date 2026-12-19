import fit from './namiHeads.json' with {type:'json'};
const seam=new Set([...fit.edges,...fit.openings.flat(2)]);

// A curved midpoint between neighbouring tangent planes smooths a cheek
// in profile. Only split the skin. Strands and costume geometry already
// have their own edge lengths and need no extra work at portrait distance.
const templates=new Map();
function layout(index,end,count){
 const seen=templates.get(end);
 if(seen)return seen;
 const edges=new Map(),pairs=[],surface=[];
 function middle(i,j){
   if(i>j)[i,j]=[j,i];
   const key=i*count+j;
   let id=edges.get(key);
   if(id===undefined){id=count+pairs.length/2;edges.set(key,id);pairs.push(i,j)}
   return id
 }
 for(let k=0;k<end;k+=3){
   const i=index[k],j=index[k+1],l=index[k+2],u=middle(i,j),v=middle(j,l),w=middle(l,i);
   surface.push(i,u,w,u,j,v,v,l,w,u,v,w)
 }
 const data={pairs:new Uint16Array(pairs),surface:new Uint16Array(surface)};
 templates.set(end,data);
 return data
}

export function roundCheeks(T,g,end,count){
 const ids=g.index.array,{pairs,surface}=layout(ids,end,count);
 const out=new Uint16Array(ids.length-end+surface.length);
 const first=g.attributes.position.count;
 for(let i=0;i<surface.length;i++)out[i]=surface[i]>=count?surface[i]-count+first:surface[i];
 out.set(ids.subarray(end),surface.length);
 for(const [name,attr] of Object.entries(g.attributes)){
   const n=attr.itemSize,v=new Float32Array(attr.array.length+n*pairs.length/2);
   v.set(attr.array);
   for(let i=0,k=attr.array.length;i<pairs.length;i+=2){
     const a=pairs[i]*n,b=pairs[i+1]*n;
     for(let j=0;j<n;j++)v[k++]=(v[a+j]+v[b+j])*.5
   }
   g.setAttribute(name,new T.BufferAttribute(v,n))
 }
 g.setIndex(new T.BufferAttribute(out,1));
 const p=g.attributes.position.array,n=g.attributes.normal.array;
 const a=new T.Vector3(),b=new T.Vector3(),h=new T.Vector3(),m=new T.Vector3();
 for(let k=0,j=first*3;k<pairs.length;k+=2,j+=3){
   const x=3*pairs[k],y=3*pairs[k+1];
   a.fromArray(n,x);b.fromArray(n,y);
   h.fromArray(p,y).sub(m.fromArray(p,x));
   // The two sides of a lip or lash meet at independent UV seams.
   // Keep their shared boundary on the same straight segment.
   const boundary=seam.has(x/3)&&seam.has(y/3);
   if(!boundary&&a.dot(b)>.45&&h.lengthSq()<.0029){
     m.copy(a).multiplyScalar(-a.dot(h)).addScaledVector(b,b.dot(h)).multiplyScalar(.125).clampLength(0,.00164);
     p[j]+=m.x;p[j+1]+=m.y;p[j+2]+=m.z
   }
   m.addVectors(a,b);
   if(m.lengthSq()<.001)m.copy(a);
   m.normalize().toArray(n,j)
 }
}
