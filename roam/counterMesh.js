import {surfaceNormals} from './surfaceNormals.js';
// Join rings or open strips into one smooth draw, keeping the material and
// UVs on the moving part. Coordinates are in metres, including the bevels.
const {cos,sin,PI}=Math;
export function counterMesh(T,parent,material){
 const positions=[],tints=[],faces=[],finish=[],colours=new Map();
 function vertex(x,y,z,hex,strength=1,kind=0,u=0,v=0){
   let c=colours.get(hex);
   if(!c){c=new T.Color(hex);colours.set(hex,c)}
   positions.push(x,y,z);
   tints.push(c.r*strength,c.g*strength,c.b*strength);
   finish.push(u,v,kind)
 }
 function grid(columns,rows,place,closed=false){
   const first=positions.length/3,stride=closed?columns:columns+1;
   for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
     place(i/columns,j/rows,i,j);
     if(j===rows||i===columns)continue;
     const p=first+i+j*stride,q=(i+1)%stride+first+j*stride;
     faces.push(p,q,p+stride,q,q+stride,p+stride)
   }
 }
 function lathe(x,y,z,profile,sides,kind=0,shape=1){
   grid(sides,profile.length-1,(u,v,i,j)=>{
     const [h,r,c,brightness]=profile[j];
     const a=u*2*PI;
     vertex(x+sin(a)*r,y+h,z+cos(a)*r*shape,c,brightness,kind,sin(a)*r,cos(a)*r)
   },true)
 }
 function build(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
   g.setAttribute('finish',new T.Float32BufferAttribute(finish,3));
   g.setIndex(faces);surfaceNormals(T,g);
   const mesh=new T.Mesh(g,material);
   mesh.userData.loose=true;parent.add(mesh);
   return mesh
 }
 return {grid,vertex,lathe,build}
}
