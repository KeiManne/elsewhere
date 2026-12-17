// node --test production/lightmap.test.cjs
const test=require('node:test'),assert=require('node:assert/strict');
const trace=require('./lightmap.cjs');

// Two walls, a sloping board and a pair of bulbs above a patch of floor.
// The first column is intentionally empty. The second wall faces the sun.
const side=32;
function booth(){
 const header=new Float32Array([-.8,.21,.1,side,side,0,0, -.83,1.3,.41,4,2,1, .52,1,-.43,.8,1.3,2.7]);
 new Int32Array(header.buffer)[6]=2;
 const chart=new Float32Array(side*side*6);
 for(let y=0;y<side;y++)for(let x=1;x<side;x++){
   chart.set([x/side*2-1,.01,y/side*2-1,0,1,0],(y*side+x)*6)
 }
 const faces=[];
 function wall(a,b,c,d,colour){
   faces.push(...a,...b,...c,...colour,...a,...c,...d,...colour)
 }
 wall([-1,0,-1],[1,0,-1],[1,2,-1],[-1,2,-1],[.65,.54,.28]);
 wall([1,0,1],[1,2,1],[1,2,-1],[1,0,-1],[.83,.23,.13]);
 wall([-.35,.6,-1],[-.35,.6,1],[.45,.2,1],[.45,.2,-1],[.2,.5,.65]);
 return Buffer.concat([header,chart,new Float32Array(faces)].map(a=>Buffer.from(a.buffer)))
}

test('a bad job cannot silently select a new baker or change the sample count',()=>{
 for(const args of [[16,0,'cpu'],[15,1.5,'cpu'],[13,1,'auto'],[14,8,'unknown']])
   assert.throws(()=>trace(args[0],args[1],booth(),args[2]))
});

for(const room of [14,15,16]){
 test('baked coverage and lighting for room '+room,()=>{
   const input=booth(),cpu=trace(room,48,input,'cpu');
   const other=trace(room,48,input,process.platform==='darwin'&&process.arch==='arm64'?'metal':'auto');
   let delta=0;
   for(let i=0;i<side*side;i++){
     assert.equal(cpu[4*i+3],i%side?255:0);
     assert.equal(other[4*i+3],cpu[4*i+3]);
     for(let j=4*i;j<4*i+3;j++)delta+=Math.abs(cpu[j]-other[j])
   }
   assert.ok(cpu[4*side*7+4]>64);
   assert.ok(delta/(3*side*side)<.05,'mean channel error exceeds 0.05')
 })
}
