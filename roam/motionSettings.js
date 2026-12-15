// Cache only this profile's overrides. Untouched options follow the OS live.
export function motionSettings(storage,reduced){
 const key='km.camera.v1';
 let prefs;
 function reload(){
   try{prefs=JSON.parse(storage.getItem(key))}catch{prefs=null}
   if(!prefs||typeof prefs!=='object'||Array.isArray(prefs))prefs={};
   for(const name of ['amount','impacts','speed']){
     if(![0,1].includes(prefs[name])&&!(name==='amount'&&prefs[name]===.4))delete prefs[name]
   }
 }
 reload();
 function value(name){return prefs[name]??(reduced.matches?0:1)}
 function settings(){
   const group=document.querySelector('#camera-settings');
   function display(){
     group.querySelector('select').value=String(value('amount'));
     for(const input of group.querySelectorAll('input'))input.checked=!!value(input.name)
   }
   group.onchange=({target})=>{
     if(!target.name)return;
     prefs[target.name]=target.type==='checkbox'?Number(target.checked):Number(target.value);
     storage.setItem(key,JSON.stringify(prefs))
   };
   group.ontoggle=()=>{
     if(!group.open)return;
     display();group.scrollIntoView({block:'nearest'})
   };
   display()
 }
 return {reload,settings,get amount(){return value('amount')},get impacts(){return value('impacts')},get speed(){return value('speed')}}
}
