import {gauntlet} from './gauntlets.js'

export function mobility(T,scene,rig,camera,hands,run,fx,city){
  const V=T.Vector3,up=new V(0,1,0)
  const heading=new V(),stride=new V(),delta=new V(),destination=new V()
  const gloves=hands.map(()=>gauntlet(T))
  const {clamp}=T.MathUtils
  let turning=false,blinking=false,menuStick=false

  function hide(){
    // Require the menu stick to return to center before it can move the player.
    turning=menuStick=true
    for(const glove of gloves)glove.root.visible=false
  }
  function reset(){
    hide()
    rig.rotation.y=0
    rig.position.set(0,0,0)
    run.blink=0
    turning=blinking=menuStick=false
  }

  function step(dt,pos,forward,keys,xr){
    const pad=side=>xr&&hands.find(h=>h.source?.handedness===side)?.source.gamepad
    const left=pad('left'),turn=pad('right')?.axes?.[2]||0
    // Rotate around the player's actual head, even off-center in room scale.
    const snapped=Math.abs(turn)>.73&&!turning
    if(snapped){
      const angle=-Math.sign(turn)*Math.PI/6
      rig.position.sub(pos).applyAxisAngle(up,angle).add(pos)
      rig.rotation.y+=angle
      forward.applyAxisAngle(up,angle)
      for(const {ray:{ray}} of hands){
        ray.origin.sub(pos).applyAxisAngle(up,angle).add(pos)
        ray.direction.applyAxisAngle(up,angle)
      }
      turning=true
    }
    if(Math.abs(turn)<.36)turning=false

    // Radial dead zone keeps diagonals and tiny stick drift predictable.
    let x=left?.axes?.[2]||0,z=-(left?.axes?.[3]||0)
    const magnitude=Math.hypot(x,z)
    if(magnitude<.16)menuStick=false
    const strength=!menuStick&&magnitude>.16?Math.min(1,(magnitude-.16)/.84)/magnitude:0
    x=x*strength+Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
    z=z*strength+Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
    heading.set(forward.x,0,forward.z).normalize()
    if(!heading.lengthSq())heading.set(0,0,-1).applyQuaternion(rig.quaternion)
    stride.set(-heading.z,0,heading.x).multiplyScalar(x).addScaledVector(heading,z).clampLength(0,1)

    const travel=run.phase==='travel'
    const button=keys.has('ShiftLeft')||keys.has('ShiftRight')||left?.buttons?.[5]?.pressed
    run.blink=Math.max(0,Math.min(travel?.3:1.6,run.blink-dt))
    const blink=run.can('blink')&&button&&!blinking&&!run.blink
    blinking=button
    if(blink){
      if(stride.lengthSq()<.01)stride.copy(heading)
      stride.normalize()
    }
    destination.copy(pos).addScaledVector(stride,blink?7.5:dt*(xr?2:3.8))
    destination.x=clamp(destination.x,-6,6)
    const street=run.site.z
    const near=Math.max(-92,travel?street:street-3.5),far=Math.min(5,street+(travel?20:5))
    destination.z=clamp(destination.z,near,far)
    city.avoidCars(destination,near,far)
    delta.subVectors(destination,pos)
    if(blink&&delta.lengthSq()>.01){
      const upgraded=run.has('step')
      run.blink=travel?.3:upgraded?.8:1.6
      run.safety=Math.max(run.safety,upgraded?.7:.35)
      fx.emit(pos,0x6affef,38,.7,2,.055,.36)
      fx.emit(destination,0xbb97ff,48,1.5,-2.2,.045,.38)
    }
    if(delta.lengthSq()){
      rig.position.add(delta)
      pos.copy(destination)
      for(const {ray:{ray}} of hands)ray.origin.add(delta)
    }
    if(snapped||delta.lengthSq())rig.updateMatrixWorld()
    gloves.forEach((glove,i)=>{
      const hand=hands[i]
      const visible=xr?hand.source&&hand.controller.visible:i===0&&camera.aspect>=1.05
      glove.root.visible=!!visible
      if(visible)glove.update(dt,hand,xr?hand.controller:camera,xr,run.guard)
    })
  }
  return {step,reset,hide}
}
