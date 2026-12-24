import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(58, 1, .02, 80)
const renderer = new T.WebGLRenderer({ antialias: true })
renderer.xr.enabled = true
const canvas = document.body.appendChild(renderer.domElement)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.position.set(0, 1.48, Math.max(.68, 1.4 / camera.aspect - .8))
  camera.lookAt(0, .98, -.86)
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
}
resize()
window.onresize = resize

function mesh(shape, color, x, y, z, unlit = false) {
  const Material = unlit ? T.MeshBasicMaterial : T.MeshStandardMaterial
  const m = new T.Mesh(shape, new Material({ color }))
  m.position.set(x, y, z)
  scene.add(m)
  return m
}
const box = (w,h,d) => new T.BoxGeometry(w,h,d)
scene.background = new T.Color(0x180f40)
scene.add(new T.HemisphereLight(0xfffaff, 0xb391ff, 1.65))
const light = new T.DirectionalLight(0xfff0db, 2.1)
light.position.set(-3,5,2)
scene.add(light)

// Sunset over the arena
const sky = document.createElement('canvas')
sky.width = sky.height = 512
const ctx = sky.getContext('2d')
const gradient = ctx.createLinearGradient(0,0,0,512)
gradient.addColorStop(0,'#fff590')
gradient.addColorStop(1,'#ff3187')
ctx.fillStyle = gradient
ctx.beginPath()
ctx.arc(256,256,255,0,Math.PI*2)
ctx.fill()
for (let y=240; y<512; y+=30) ctx.clearRect(0,y,512,(y-180)/18)
const sun = mesh(new T.PlaneGeometry(8,8),0xffffff,0,4,-24,true)
sun.material.map = new T.CanvasTexture(sky)
sun.material.map.colorSpace = T.SRGBColorSpace
sun.material.transparent = true
const stars = Array.from({length:1200}, () => new T.Vector3().randomDirection().multiplyScalar(36))
scene.add(new T.Points(new T.BufferGeometry().setFromPoints(stars), new T.PointsMaterial({size:.055})))
for (let i=0; i<48; i++) {
  const a = i*Math.PI/24
  const height = 1 + Math.abs(Math.sin(a))*5 + Math.random()*2
  mesh(new T.ConeGeometry(3,height,5),i%2 ? 0x45217b : 0x30165c,
    Math.sin(a)*17,height/2,-Math.cos(a)*17)
}
mesh(box(60,.1,60),0x130e31,0,-.05,0,true)
scene.add(new T.GridHelper(36,72,0x5939ac,0x5939ac))
scene.children.at(-1).position.y = .002

const world = new C.World({gravity:new C.Vec3(0,-9.81,0),allowSleep:true})
world.defaultContactMaterial.restitution = .16
function solid(w,h,d,x,y,z) {
  world.addBody(new C.Body({shape:new C.Box(new C.Vec3(w/2,h/2,d/2)),position:new C.Vec3(x,y,z)}))
}
solid(60,.1,60,0,-.05,0)
solid(1.7,.08,1.12,0,.76,-.91)
mesh(box(1.7,.08,1.12),0x312b62,0,.76,-.91)
mesh(box(1.705,.012,1.125),0xff4197,0,.75,-.91,true)
mesh(box(1.25,.72,.74),0x181436,0,.36,-.91)

const toys = []
function toy(x,y,z,ball) {
  const view = mesh(ball ? new T.SphereGeometry(.077) : box(.14,.14,.14),
    ball ? 0xff5928 : [0x12e1ce,0x419aff,0xc073ff][Math.floor((y-.86)/.14)], x,y,z)
  if (!ball) view.add(new T.LineSegments(new T.EdgesGeometry(view.geometry),new T.LineBasicMaterial({color:0xdaffff})))
  const shape = ball ? new C.Sphere(.077) : new C.Box(new C.Vec3(.07,.07,.07))
  const body = new C.Body({mass:ball ? .45 : .2,shape,position:new C.Vec3(x,y,z)})
  world.addBody(body)
  toys.push({view,body})
}
for (let row=0; row<3; row++)
  for (let i=0; i<3-row; i++) toy((i-1+row/2)*.15,.871+row*.141,-1.18,false)
for (const x of [-.32,0,.32]) toy(x,.878,-.51,true)

const hands = []
function release(hand) {
  if (!hand.toy) return
  const {body} = hand.toy
  body.type = C.Body.DYNAMIC
  body.velocity.copy(hand.speed)
  body.wakeUp()
  hand.toy = null
}
function grab(hand, toy) {
  if (!toy || hand.toy || hands.some(h => h.toy === toy)) return
  hand.toy = toy
  toy.body.type = C.Body.KINEMATIC
  toy.body.velocity.setZero()
  toy.body.angularVelocity.setZero()
  hand.speed.set(0,0,0)
}
function move(hand, point, dt) {
  if (!hand.toy) return
  const {body} = hand.toy
  hand.speed.lerp(point.clone().sub(body.position).divideScalar(Math.max(dt,.005)),.45).clampLength(0,9)
  body.position.copy(point)
  body.aabbNeedsUpdate = true
}
function reset() {
  hands.forEach(release)
  for (const {body} of toys) {
    body.position.copy(body.initPosition)
    body.quaternion.set(0,0,0,1)
    body.velocity.setZero()
    body.angularVelocity.setZero()
    body.wakeUp()
  }
}
document.querySelector('#reset').onclick = reset
for (let i=0; i<2; i++) {
  const grip = renderer.xr.getControllerGrip(i)
  const controller = renderer.xr.getController(i)
  scene.add(grip,controller)
  const tip = mesh(new T.SphereGeometry(.033),i ? 0xff60b7 : 0x55ffe5,0,0,-.055,true)
  grip.add(tip)
  const hand = {tip,speed:new T.Vector3()}
  hands.push(hand)
  controller.addEventListener('squeezestart', () => {
    const point = tip.getWorldPosition(new T.Vector3())
    const nearest = toys.filter(t => t.view.position.distanceTo(point)<.18)
      .sort((a,b) => a.view.position.distanceTo(point)-b.view.position.distanceTo(point))[0]
    grab(hand,nearest)
  })
  for (const event of ['squeezeend','disconnected']) controller.addEventListener(event, () => release(hand))
  controller.addEventListener('selectstart', reset)
}

// Desktop practice: drag on a vertical plane and fling toward the stack.
const mouse = {speed:new T.Vector3()}
hands.push(mouse)
const ray = new T.Raycaster()
function aim(e) {
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
}
canvas.onpointerdown = e => {
  aim(e)
  const hit = ray.intersectObjects(toys.map(t => t.view),false)[0]
  if (!hit) return
  canvas.setPointerCapture(e.pointerId)
  grab(mouse,toys.find(t => t.view === hit.object))
  mouse.time = e.timeStamp
}
canvas.onpointermove = e => {
  if (!mouse.toy) return
  aim(e)
  const p = mouse.toy.view.position.clone()
  ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-p.z),p)
  p.y = Math.max(.88,p.y)
  move(mouse,p,(e.timeStamp-mouse.time)/1000)
  mouse.time = e.timeStamp
}
canvas.onlostpointercapture = () => {
  mouse.speed.set(mouse.speed.x*.2,.45,-4.5)
  release(mouse)
}

const hint = document.querySelector('#hint')
const enter = document.querySelector('#enter')
hint.textContent = 'Drag and release to throw · Open in Quest Browser for VR'
if (await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)) {
  hint.textContent = 'Grip to grab · Release to throw · Trigger to reset'
  enter.hidden = false
  enter.onclick = async () => {
    try {
      const session = await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
      await renderer.xr.setSession(session)
      reset()
    } catch (error) { hint.textContent = error.message }
  }
}
renderer.xr.addEventListener("sessionend", () => { hands.forEach(release); resize() })
const clock = new T.Clock()
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(),.05)
  for (const hand of hands) if (hand.tip && hand.toy) move(hand,hand.tip.getWorldPosition(new T.Vector3()),dt)
  world.step(1/90,dt,5)
  for (const {view,body} of toys) {
    view.position.copy(body.position)
    view.quaternion.copy(body.quaternion)
  }
  renderer.render(scene,camera)
})
