// WebXR doesn't show the page's HTML. Render the controls and feedback in both eyes.
export function hud(T,camera,renderer,game,hands,menuButton){
  function panel(width,height,x,y,size){
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false
    map.minFilter=T.LinearFilter
    const mesh=new T.Mesh(new T.PlaneGeometry(size,size*height/width),
      new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,fog:false}))
    mesh.position.set(x,y,-1.65)
    mesh.visible=false
    mesh.renderOrder=1000
    camera.add(mesh)
    return {mesh,c:canvas.getContext('2d'),map}
  }
  const card=panel(1120,768,0,0,1.85)
  const strip=panel(1280,100,0,-.69,1.68)
  const button=document.querySelector('#controls')
  let triggering=false,open=false,since=null,exiting=false,last='',progress=-1
  function draw(xr,percent=0){
    const c=card.c
    c.clearRect(0,0,1120,768)
    c.fillStyle='rgba(6,14,30,.96)'
    c.beginPath();c.roundRect(0,0,1120,768,46);c.fill()
    const ink='#a7ffea'
    function line(text,x,y,font,color='#fff'){
      c.fillStyle=color;c.font=font+'px system-ui';c.fillText(text,x,y,x===425?645:1008)
    }
    line('VRCADE    /    CONTROLS',56,70,'800 27',ink)
    line(game.title,56,145,'800 62')
    const rows=xr?game.controls:game.mouse
    rows.forEach(([key,what],i)=>{
      const y=rows.length>7?201+i*374/(rows.length-1):222+i*58
      line(key,56,y,'700 34',ink)
      line(what,425,y,'500 34')
    })
    c.fillStyle='#28364b';c.fillRect(56,601,1008,5)
    c.fillStyle=ink;c.fillRect(56,601,1008*percent/100,5)
    line(xr?'Trigger to play    /    Tap '+menuButton+' for help':'H or Esc to resume',56,669,'700 34')
    line(xr?(percent?'Exiting VR…':'Hold '+menuButton+' to exit VR and switch games'):'Choose another game in the top bar to leave.',56,723,'600 32',ink)
    card.map.needsUpdate=true
  }
  function show(value){
    open=value;progress=-1
    button.textContent=open?'Resume':'Controls'
    if(open)draw(renderer.xr.isPresenting)
  }
  button.onclick=()=>{show(!open);button.blur()}
  window.addEventListener('keydown',e=>{
    if(e.repeat||renderer.xr.isPresenting)return
    if(e.code==='KeyH'||(open&&e.code==='Escape'))show(!open)
  })
  renderer.xr.addEventListener('sessionstart',()=>{show(true);draw(true)})
  renderer.xr.addEventListener('sessionend',()=>{since=null;exiting=false;show(false)})
  return function update(xr,message){
    if(xr){
      const now=performance.now()
      const pressed=hands.some(h=>h.source?.handedness==='right'&&h.source.gamepad?.buttons[menuButton==='B'?5:3]?.pressed)
      if(pressed&&!exiting){
        since??=now
        const elapsed=now-since
        if(elapsed>250){
          const percent=Math.min(100,Math.round((elapsed-250)/10))
          if(progress!==percent){draw(true,percent);progress=percent}
          if(percent===100){
            exiting=true
            renderer.xr.getSession()?.end().catch(()=>{exiting=false;since=null})
          }
        }
      }else if(since!==null&&!exiting){
        show(progress<0?!open:open)
        since=null
      }
      const trigger=hands.some(h=>h.held)
      if(open&&since===null&&trigger&&!triggering){
        hands.forEach(h=>{h.held=h.tap=false})
        show(false)
      }
    }
    triggering=hands.some(h=>h.held)
    card.mesh.visible=open||progress>=0
    if(card.mesh.visible)game.pause?.()
    card.mesh.scale.setScalar(xr?1:Math.min(1.08,camera.aspect*1.06))
    strip.mesh.visible=xr&&!card.mesh.visible&&!game.dialog&&!!message
    if(strip.mesh.visible&&message!==last){
      last=message
      const c=strip.c
      c.clearRect(0,0,1280,100)
      c.fillStyle='#071326d9';c.beginPath();c.roundRect(0,0,1280,100,42);c.fill()
      c.textAlign='center';c.fillStyle='#a7ffea';c.font='700 36px system-ui'
      c.fillText(message,640,63,1200)
      strip.map.needsUpdate=true
    }
    return card.mesh.visible
  }
}
