// Only the offline camera loads this set. One page holds one scene and one take.
import { margin } from './press.js'
import { reach } from './pinch.js'
import { runners } from './wings.js'
import { lightning } from './lightning.js'

function prepare(scene,name){
 switch(name){
  case 'print': return margin(scene)
  case 'reach':
  case 'whisper': return reach(scene)
  case 'intercept':
  case 'bank': return runners(scene,name==='bank')
  case 'squall':
  case 'stormlight': return lightning(scene,name)
  default: throw Error('Unknown set '+name)
 }
}

let set
window.filmSet=(scene,camera,shot)=>{
 if(!shot.stage)return
 set??=prepare(scene,shot.stage)
 set(camera,shot.t,shot.stage==='whisper')
}
