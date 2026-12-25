import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
import {hud} from './hud.js'
const selected=Array.from(document.links).find(link=>link.search===location.search)||document.links[0]
selected.className='active'
const mode=selected.search.slice(1)||'space'
const magic=mode==='magic'
const city=mode==='city'
const renderer = new T.WebGLRenderer({antialias:true})
renderer.xr.enabled = true
renderer.xr.setFramebufferScaleFactor(.8)
const canvas = document.body.appendChild(renderer.domElement)
const scene = new T.Scene(), rig = new T.Group()
const camera = new T.PerspectiveCamera(68,1,.08,3000)
rig.add(camera)
scene.add(rig)
function resize() {
  camera.aspect = innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
window.onresize = resize
const keys = new Set(), taps = new Set()
window.onkeydown = e => {
  if(magic&&e.code==='Space')e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)taps.add(e.code)
}
window.onkeyup = e => keys.delete(e.code)
window.onblur = () => {keys.clear();taps.clear()}
const hands = [0,1].map(i => {
  const controller = renderer.xr.getController(i)
  rig.add(controller)
  const hand = {controller,ray:new T.Raycaster(),held:false,grip:false,axis:0}
  controller.addEventListener('connected', e => hand.source = e.data)
  controller.addEventListener('disconnected', () => {hand.source=null;hand.held=hand.grip=false})
  for (const [event,key] of [['select','held'],['squeeze','grip']]) {
    controller.addEventListener(event+'start', () => {
      hand[key]=true
      if(magic&&key==='held')hand.tap=true
    })
    controller.addEventListener(event+'end', () => hand[key]=false)
  }
  return hand
})
const pointer = new T.Vector2()
let look = false
canvas.oncontextmenu = e => e.preventDefault()
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId)
  if ((!city && !magic) || e.button===2) look=true
  else {hands[0].held=true;hands[0].tap=magic}
  aim(e)
}
function aim(e) {
  pointer.set(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight)
}
canvas.onpointermove = e => {
  aim(e)
  if (look) {
    camera.rotation.order='YXZ'
    camera.rotation.y -= e.movementX*.004
    camera.rotation.x = T.MathUtils.clamp(camera.rotation.x-e.movementY*.004,-1.55,1.55)
  }
}
canvas.onlostpointercapture = () => look=hands[0].held=false
const status = document.querySelector('#status'), enter = document.querySelector('#enter')
const module=await import('./'+mode+'.js')
const game=await module.start(T,scene,rig,hands,camera)
if(magic){
  document.body.classList.add('arena')
  const change=document.querySelector('#switch')
  change.hidden=false
  change.onclick=()=>{game.switchMode();change.blur()}
}
const help=hud(T,camera,renderer,game,hands,magic?'right stick':'B')
const vr = await navigator.xr?.isSessionSupported('immersive-vr').catch(()=>false)
enter.hidden = !vr
document.querySelector('#hint').textContent = vr ? game.vr : game.desktop
enter.onclick = async () => {
  try {
    const session = await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
    await renderer.xr.setSession(session)
    reset()
  } catch(e) { status.textContent=e.message }
}
function reset() {
  camera.position.set(0,magic?1.55:0,0)
  camera.rotation.set(0,0,0)
  hands.forEach(h=>h.tap=h.held=h.grip=false)
  game.reset()
}
renderer.xr.addEventListener('sessionend',reset)
document.querySelector('#reset').onclick=e=>{reset();e.target.blur()}
reset()
const clock = new T.Clock()
renderer.setAnimationLoop(()=>{
  const dt = Math.min(clock.getDelta(),.08)
  rig.updateMatrixWorld()
  const xr = renderer.xr.isPresenting
  for (const h of hands) {
    if (xr) h.ray.setFromXRController(h.controller)
    else h.ray.setFromCamera(pointer,camera)
    h.axis = xr ? h.source?.gamepad?.axes[3] || 0 : 0
  }
  const forward = camera.getWorldDirection(new T.Vector3())
  const pos = camera.getWorldPosition(new T.Vector3())
  const paused=help(xr,status.textContent)
  if(magic){
    document.body.classList.toggle('busy',!paused&&['fight','travel','draft'].includes(game.run.phase))
    document.body.classList.toggle('quiet',paused||game.dialog)
  }
  if(paused){
    taps.clear()
    hands.forEach(h=>h.tap=false)
    renderer.render(scene,camera)
    return
  }
  const input=taps.size?new Set([...keys,...taps]):keys
  taps.clear()
  const message = game.step(dt,pos,forward,input,xr,camera)
  if (status.textContent!==message) status.textContent=message
  renderer.render(scene,camera)
})
