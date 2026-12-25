import {levels} from './run.js'

// An audio sprite keeps the five short cues in a single, optional download.
export function cues(){
  const button=document.querySelector('#sound')
  if(!button||!window.AudioContext)return ()=>{}
  const cuts={warn:[0,.74,.5],cast:[.74,.64,.38],hit:[1.38,.69,.88],break:[2.07,1.57,.56],ward:[3.64,1.1,.54]}
  let context,buffer,enabled=true
  const last={}
  function unlock(){
    if(!context){
      context=new AudioContext()
      fetch('./impacts.wav').then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
        .then(decoded=>buffer=decoded).catch(()=>button.hidden=true)
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{once:true})
  button.hidden=false
  button.textContent='Sound on'
  button.onclick=()=>{
    enabled=!enabled
    button.textContent=enabled?'Sound on':'Sound off'
    button.blur()
    if(enabled)play('ward')
  }
  function play(name,rate=1){
    if(!buffer||!enabled||context.currentTime-last[name]<.09)return
    const [start,duration,volume]=cuts[name]
    last[name]=context.currentTime
    const src=context.createBufferSource(),gain=context.createGain()
    src.buffer=buffer;src.playbackRate.value=rate
    gain.gain.value=volume
    src.connect(gain).connect(context.destination)
    src.start(0,start,duration)
  }
  return play
}

// Both eyes and the desktop camera see the same cards, at a fixed reading distance.
export function labUI(T,camera,run){
  const ink='#0c0a21',gold='#ffcf77',white='#fff8eb',mint='#7df5e0'
  function panel(w,h,order){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    const map=new T.CanvasTexture(el)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false;map.minFilter=T.LinearFilter
    const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,depthTest:false,depthWrite:false,fog:false
    }))
    m.position.z=-1.8
    m.visible=false;m.renderOrder=order
    camera.add(m)
    return {m,map,c:el.getContext('2d'),key:''}
  }
  const bar=panel(544,122,850),menu=panel(1440,710,900)
  function text(c,value,x,y,size,color=white,align='left',width=1400){
    c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px system-ui'
    c.fillText(value,x,y,width)
  }
  function box(c,x,y,w,h,r,fill,stroke){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
    if(stroke){c.lineWidth=3;c.strokeStyle=stroke;c.stroke()}
  }
  function meter(c,x,y,w,ratio,color){
    box(c,x,y,w,14,7,'#393550')
    if(ratio>0)box(c,x,y,Math.max(10,w*ratio),14,7,color)
  }
  // Keep the center clear. Show ward energy only while it is in use or recovering.
  function stats(xr){
    bar.m.visible=run.phase==='fight'
    if(!bar.m.visible)return
    const w=xr?.59:Math.min(.76,camera.aspect*.79)
    bar.m.scale.set(w,w*122/544,1)
    bar.m.position.set(xr?-.55:w*.5-camera.aspect*1.12,xr?-.55:-1, -1.8)
    const key=[run.hp,run.max,Math.floor(run.barrier*20),run.guard,run.broken,run.flash>0].join(',')
    if(key===bar.key)return
    bar.key=key
    const c=bar.c
    c.clearRect(0,0,544,122)
    const danger=run.hp/run.max<.35||run.flash>0
    box(c,5,5,534,112,36,'#080b16d9',danger?'#ff7589':'#ffffff42')
    text(c,run.hp+' HP',35,74,40,danger?'#ff7589':white)
    const shield=run.guard||run.barrier<1
    meter(c,225,shield?37:54,285,run.hp/run.max,'#ff8196')
    if(shield)meter(c,225,71,285,run.barrier,run.broken?'#ffbb59':mint)
    bar.map.needsUpdate=true
  }
  const pointers=[0xffcf77,0x7df5e0].map(color=>{
    const dot=new T.Mesh(new T.CircleGeometry(.008,16),new T.MeshBasicMaterial({
      color,depthTest:false,depthWrite:false,transparent:true,fog:false
    }))
    dot.renderOrder=901
    dot.visible=false
    menu.m.add(dot)
    return dot
  })
  let index=0,locked=true,prev='',stickHeld=false
  function redraw(xr){
    const c=menu.c,won=run.phase==='won',draft=run.phase==='draft'
    const key=[run.phase,run.level,index,run.score,xr,run.redraw,run.choices.map(p=>p.id)].join('/')
    if(key===menu.key)return
    menu.key=key
    c.clearRect(0,0,1440,710)
    box(c,7,7,1426,696,46,'#0b091ff7','#80699c')
    const center=(t,y,size,color)=>text(c,t,720,y,size,color,'center',1320)
    center('INCURSION  '+(run.level+1)+' / '+levels.length+'     •     '+run.site.name.toUpperCase()+'     •     '+run.score.toLocaleString()+' PTS',78,34,gold)
    if(draft){
      center('Choose your next power',157,62,white)
      const result=run.integrity?'Saved with '+run.integrity+'% intact':'Building lost'
      center(result+'   •   '+run.hp+' / '+run.max+' HP   •   '+(run.unlocked?run.unlocked+' unlocked':'Next up · '+levels[run.level+1].name),214,32,mint)
      run.choices.forEach((p,i)=>{
        const x=36+460*i,col=[gold,'#cdabff',mint][p.family],on=index===i
        box(c,x,255,448,327,27,on?'#362c51':'#191731',on?col:'#514260')
        box(c,x+27,286,64,60,14,on?col:'#37314c')
        text(c,i+1,x+59,330,39,on?ink:white,'center')
        text(c,p.needs?'EVOLUTION':['POWER','SPELLCRAFT','DEFENSE'][p.family],x+113,327,29,col)
        text(c,p.title,x+27,410,47,white,'left',395)
        const words=p.detail.split(' ')
        let line='',y=475
        c.font='bold 33px system-ui'
        for(const word of words){
          if(c.measureText(line+word).width>390){text(c,line,x+27,y,33);line='';y+=41}
          line+=word+' '
        }
        text(c,line,x+27,y,33)
      })
      const prompt=xr?'Trigger to pick   •   Or use stick + A / X':'Click a power or press 1, 2 or 3'
      center(prompt+(run.redraw?(xr?'     /     B redraws all three':'     /     R redraws all three'):''),655,33,white)
    }else{
      center(won?'The crown falls':'Your ward fell',202,84,won?gold:'#ff879b')
      center(run.saved+' buildings saved     •     '+run.kills+' defeated     •     '+run.parries+' parries',282,41,white)
      center('Personal best    '+run.best.toLocaleString(),366,43,mint)
      const goal=run.rescues<3?'3 for First responder':'6 for Rift walk'
      center('Lifetime rescues   '+run.rescues+(run.rescues<6?' / '+goal:'  •  All powers available'),428,32,white)
      box(c,304,475,832,112,56,gold)
      center(xr?'Press trigger to play again':'Click or press Enter to play again',549,39,ink)
      center('A new run starts at level 1',655,32,white)
    }
    menu.map.needsUpdate=true
  }
  function dialog(xr,hands,keys){
    const draft=run.phase==='draft'
    const showing=draft||run.phase==='lost'||run.phase==='won'
    menu.m.visible=showing
    if(!showing){prev='';stats(xr);return -1}
    bar.m.visible=false
    if(prev!==run.phase){prev=run.phase;index=0;locked=true;stickHeld=false;menu.key=''}
    const w=xr?2.1:Math.min(3.18,camera.aspect*2.25)
    menu.m.scale.set(w,w*710/1440,1)
    menu.m.updateWorldMatrix(true,false)
    const digit=[0,1,2].find(i=>keys.has('Digit'+(i+1)))
    const accept=xr&&hands.some(h=>h.source?.gamepad?.buttons[4]?.pressed)
    const reroll=keys.has('KeyR')||xr&&hands.some(h=>h.source?.handedness==='right'&&h.source.gamepad?.buttons[5]?.pressed)
    if(draft&&!locked&&reroll&&run.redraw&&run.delay<=0){run.reroll();locked=true}
    let choice=-1
    for(const [i,h] of hands.entries()){
      const pointer=pointers[i]
      pointer.visible=false
      if(xr&&(!h.source||!h.controller.visible))continue
      const x=h.source?.gamepad?.axes[2]||0
      if(xr&&Math.abs(x)>.7&&!stickHeld){
        index=(index+Math.sign(x)+3)%3;stickHeld=true
      }
      const uv=h.ray.intersectObject(menu.m,false)[0]?.uv
      if(uv&&xr){
        pointer.position.set(uv.x-.5,uv.y-.5,.006)
        pointer.scale.y=1440/710
        pointer.visible=true
      }
      const card=uv&&uv.y>.18&&uv.y<.642?Math.floor((uv.x*1440-36)/460):-1
      if(!locked&&card>=0&&card<3&&(h.held||h.tap||!xr&&i===0))index=card
      if((h.held||h.tap)&&(!draft||card>=0&&card<3))choice=draft?card:0
    }
    if(hands.every(h=>Math.abs(h.source?.gamepad?.axes[2]||0)<.4))stickHeld=false
    if(draft&&digit!==undefined)choice=digit
    if(accept||keys.has('Enter'))choice=index
    redraw(xr)
    const released=!reroll&&!hands.some(h=>h.held||h.tap)&&!accept&&digit===undefined&&!keys.has('Enter')
    hands.forEach(h=>h.tap=false)
    if(released)locked=false
    return locked||run.delay>0?-1:choice
  }
  return {dialog,hide(){menu.m.visible=bar.m.visible=false}}
}
