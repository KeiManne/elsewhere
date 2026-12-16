// Fastlane, Port Nami. Use capture.cjs <directory> --office [--take].
// Positions in the room's metre grid. Point at the second mark over a take.
const windows=require('./window.cjs');
function upstairs(){
 pan(304,-47);step(82);press('W',106);step(20);
 test(prompted().includes('Fastlane'),'doors');press('E');
 until(()=>prompted().startsWith('Go downstairs'),530);step(76)
}
const at=([x,y,z])=>[5.61-z,4.176+y,46.45+x];
function move(name,frames,start,end,extra={}){
 const [from,towards,lens,iris=.005]=start,[to,away,fov]=end;
 // Capture serialises each function into a fresh offline page.
 const track=(a,b)=>JSON.stringify(a.map((n,i)=>[n,b[i]-n]))+'.map(([a,d])=>a+t*d)';
 return {name,go:'garage',seconds:frames/30,setup:upstairs,roll:4,samples:4,...extra,
   lens:new Function('t',`const loc=${track(at(from),at(to))},aim=${track(at(towards),at(away))};
     return {loc,aim,focus:Math.hypot(...loc.map((a,j)=>a-aim[j])),fov:${lens}+t*(${fov-lens}),iris:${iris}}`)}
}
module.exports=[
 move('redline',57,[[3.34,.311,-8.49],[1.688,.352,-9.34],27,.008],
   [[2.37,.474,-8.033],[1.464,.359,-9.126],32],{spot:2.41}),
 move('beachhouse',78,[[4.88,1.447,-11.48],[-.714,1.19,-8.441],41],
   [[4.387,1.962,-10.516],[-1.04,1.282,-6.057],39],{spot:9.2}),
 move('arcade',83,[[-1.763,.689,9.104],[.29,.028,-1.36],37],
   [[-.479,2.355,-1.314],[-.435,1.152,-3.604],44],{spot:4.9}),
 move('overhead',60,[[.413,4.112,-9.55],[.378,.153,-10.031],45],
   [[-.297,4.071,-9.635],[-.143,.28,-10.28],44],{spot:4.32}),
 move('receipt',61,[[-3.957,1.087,-2.216],[-2.406,1.29,-3.692],25,.016],
   [[-4.11,1.208,-2.579],[-2.20,1.26,-3.966],24],{roll:372}),
 move('rushes',67,[[-3.616,1.642,-2.788],[-4.737,1.302,-3.586],25,.011],
   [[-3.598,1.688,-3.044],[-4.695,1.286,-3.61],26],{roll:813}),
 move('lastrow',63,[[-3.14,1.587,-5.726],[-3.579,1.417,-7.853],24],
   [[-3.537,1.568,-5.986],[-3.066,1.352,-7.114],30],{roll:15}),
 move('side',65,[[-3.54,1.699,-3.11],[-4.651,1.273,-6.308],22],
   [[-3.63,1.556,-3.786],[-4.773,1.328,-5.647],23],{roll:904}),
 move('mug',60,[[-3.489,1.464,-3.94],[-2.281,1.28,-5.303],25,.009],
   [[-3.529,1.5,-4.455],[-2.277,1.299,-5.923],31],{roll:416,spot:5.734}),
 move('balcony',74,[[-5.451,1.86,-8.933],[-2.243,1.13,-4.529],37],
   [[-4.414,2.163,-9.197],[-1.483,1.226,-4.793],35],{roll:385,spot:20.2}),
 move('producer',58,[[-.081,1.533,-4.373],[.159,1.686,-2.607],31,.011],
   [[-.317,1.485,-3.79],[.147,1.673,-2.529],33],{roll:8}),
 move('cue',64,[[3.513,1.329,-2.526],[1.766,1.239,-3.505],24,.013],
   [[2.96,1.301,-2.211],[1.759,1.225,-3.497],25],{roll:127,spot:8.67}),
 move('purple',58,[[-3.842,1.605,-2.187],[-2.603,1.587,-2.226],24,.007],
   [[-3.554,1.684,-2.533],[-2.614,1.618,-2.159],26],{setup:windows.find(row=>row.name==='channel').setup,roll:62}),
 {...windows.find(row=>row.name==='channel'),name:'regatta',samples:4},
 move('lamp',64,[[-3.205,1.141,-5.72],[-3.478,.926,-6.74],31,.005],
   [[-3.298,.963,-6.084],[-3.521,.968,-7.273],26],
   {setup:windows.find(row=>row.name==='channel').setup,roll:94}),
 move('fastlane',68,[[-1.713,.944,-11.901],[1.944,.973,-9.818],38],
   [[-1.355,1.108,-11.677],[1.952,1.002,-9.807],36],{spot:29.445}),
 move('display',64,[[4.752,.651,-9.86],[.411,.561,-10.128],33],
   [[4.071,.862,-8.312],[.812,.513,-10.165],42],{spot:5.64})
];
