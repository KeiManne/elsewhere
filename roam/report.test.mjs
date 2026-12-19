import test from 'node:test';
import assert from 'node:assert/strict';
import {report,records} from './report.mjs';

test('postcards work without play data and display only the fields the sender saw',async()=>{
 const cards=await records({
   async list({prefix,cursor}){
     assert.equal(prefix,'postcards/');
     return cursor?{blobs:[{pathname:'b',uploadedAt:new Date(20)}]}:
       {blobs:[{pathname:'a',uploadedAt:new Date(10)},{pathname:'expired'}],cursor:'more'}
   },
   async get(key,options){
     assert.deepEqual(options,{access:'private',useCache:false});
     if(key==='expired')return null;
     return {stream:new Response(JSON.stringify({place:'studio',note:key+' <script>&',name:'Hidden profile',
       session:'hidden-id',graphics:'balanced',touch:true})).body}
   }
 },'postcards/');
 assert.deepEqual(cards.map(c=>c.note),['b <script>&','a <script>&']);
 const html=report([],cards);
 assert.match(html,/No shared sessions yet/);
 assert.match(html,/Fastlane<\/td><td>Touch<\/td><td>balanced<\/td><td>b &lt;script&gt;&amp;/);
 assert.doesNotMatch(html,/Hidden profile|hidden-id|<script>/)
});

test('sessions and postcards use the city names shown in the game',()=>{
 const html=report([{player:'p',name:'Visitor',start:0,seconds:24,stamps:[],initial:{stamps:[]},
   areas:{dunes:5,nyc:6,melbourne:7,taqueria:6}}],[{place:'nyc',touch:false,graphics:'high',note:'Got here.'}]);
 assert.match(html,/Times Square<\/td><td>Keyboard/);
 assert.match(html,/Melbourne 0m 07s/);
 assert.match(html,/Taqueria Sin Nombre 0m 06s/);
 assert.doesNotMatch(html,/undefined/);
 assert.match(report([]),/No postcards yet/)
});
