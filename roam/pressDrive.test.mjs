import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pressDrive} from './pressDrive.js';

test('the seal lands exactly on the picture and lifts clear before the bed drops',()=>{
 const {x,z,stroke,bed}=pressDrive(1.495);
 assert(Math.abs(x-.568+.436)<1e-8&&Math.abs(z+.072+.065)<1e-8);
 assert(Math.abs(1.914-stroke-.1865-(bed+.0105+.019))<1e-8);
 for(let i=0;i<3940;i++){
   const {bed,stroke,belt}=pressDrive(i/1000);
   assert(1.914-stroke-.1865>=bed+.0295-1e-8);
   if(belt>0&&belt<2.32)assert(Math.abs(bed-1.089)<1e-8)
 }
});
test('the postcard clears the press column, parcels, sleeve and rails on its way out',()=>{
 let last=.23;
 for(let i=0;i<=3930;i++){
   const {x,z,bed,curtain}=pressDrive(i/1000);
   assert(x<=last);last=x;
   if(Math.abs(x+1.071)<.746+.185)assert(z+.44<.624-.185);
   if(x-.746<-2.49)assert(z+.44<.146);
   assert(z-.44>-.775&&bed+.01>1.075);
   if(Math.abs(x+5.565)<.746+.045)assert(2.37-1.29*(1-.204*curtain)>1.119);
   if(x-.746<1.166&&bed+.01<1.334)assert(z+.44<.704-.031)
 }
 assert(last+.746<-5.69)
});
