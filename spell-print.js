// Small two-ink prints for the reward deck. All marks use the same 300-unit plate.
export function printSpell(c,spell,paper,ink,accent){
  const tau=Math.PI*2
  const draw=(p,fill,line,w)=>{
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
  }
  const cut=(d,col=ink)=>draw(new Path2D(d),col)
  const stroke=(d,col=ink,w=3)=>draw(new Path2D(d),null,col,w)
  function circle(x,y,r,fill,line,w=2){
    const p=new Path2D();p.arc(x,y,r,0,tau);draw(p,fill,line,w)
  }
  function at(x,y,a,k,fn){
    c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);fn();c.restore()
  }
  function star(x,y,r,col=ink){
    at(x,y,0,r/10,()=>cut('M0 -13 Q1 -2 9 0 Q1 1 0 13 Q-1 2 -9 0 Q-1 -1 0 -13',col))
  }
  function spokes(n,start,end,col){
    for(let i=0;i<n;i++)at(0,0,tau*i/n,1,()=>{
      const r=end-(i%3)*8
      cut('M-1.5 '+start+' L0 '+r+' L1.5 '+start+' Z',col)
    })
  }
  function flare(){
    cut('M0 -92 C-3 -63 -28 -11 -28 6 A28 28 0 1 0 28 6 C28 -11 3 -63 0 -92')
    cut('M0 -43 Q-3 -19 -17 10 A17 17 0 1 0 17 10 Q3 -19 0 -43',accent)
    star(0,10,10,paper)
    stroke('M-33 6 Q-33 -14 -19 -44 M33 3 Q32 -18 21 -38',ink,2)
  }
  function heart(){
    cut('M0 -32 C-37 -86 -99 -41 -62 8 L0 69 L62 8 C99 -41 37 -86 0 -32')
    stroke('M-57 -13 C-58 -43 -27 -51 -8 -27 M41 13 L0 54',paper,3)
    for(let i=0;i<4;i++)stroke('M'+(14+8*i)+' -22 l17 -17',paper,1.8)
  }
  function sword(){
    cut('M0 -112 L16 -78 L9 30 L36 36 L37 45 L8 44 L6 82 L0 92 L-6 82 L-8 44 L-37 45 L-36 36 L-9 30 L-16 -78 Z')
    cut('M0 -101 L10 -77 L4 28 L0 32 Z',paper)
    circle(0,39,8,accent,paper,3)
  }
  function bolt(){
    cut('M12 -99 L-59 9 L-10 3 L-35 96 L61 -29 L13 -19 L42 -99 Z')
    stroke('M14 -72 L-40 -1 L2 -7 L-12 49',paper,4)
  }
  function moon(){
    circle(0,0,59,ink)
    circle(16,-15,46,accent)
    star(23,-17,31,paper)
    for(const x of [-1,1])star(72*x,32*x,9,ink)
  }
  c.save()
  c.lineCap='round'
  circle(0,0,109,null,ink,1.6)
  circle(0,0,97,accent)
  // Short engraved lines at the two edges of the disk.
  for(let i=-7;i<=7;i++){
    const y=i*11,x=Math.sqrt(97*97-y*y)
    for(const side of [-1,1])stroke('M'+(side*x)+' '+y+' h'+(-side*(9+(i+7)%4*4)),paper,1.45)
  }
  for(const [x,y,r] of [[-119,-54,8],[119,47,10],[-74,95,5],[78,-95,5]])star(x,y,r)
  switch(spell){
    case 'fork':
      for(let i=-1;i<=1;i++)at(41*i,19-Math.abs(i)*20,-i*.48,i?.74:1,flare)
      break
    case 'storm':
      for(let i=-2;i<=2;i++)at(i*32,-34+9*i*i,Math.PI+i*.42,.61,flare)
      stroke('M-30 56 Q0 82 30 56 M-18 72 Q0 85 18 72',ink,4)
      break
    case 'warp':
      for(const i of [-1,1])at(58*i,0,i*.46,1,()=>{
        circle(0,0,32,ink,paper,3)
        stroke('M-26 -5 Q-5 -21 21 2 Q-5 27 -26 -5',paper,4)
        circle(0,0,7,paper)
        stroke('M0 -44 L0 -119 M-11 -43 L-14 -79 M12 -42 L15 -73',ink,5)
      })
      star(0,9,41);star(0,9,22,paper)
      break
    case 'arc':
      at(-69,-18,.16,.47,bolt);at(65,19,.16,.43,bolt);bolt()
      break
    case 'after':
      for(let i=0;i<10;i++)at(0,0,i*tau/10,1,()=>cut('M-10 47 L5 58 L15 115 L-9 82 Z'))
      circle(0,0,43,ink);star(0,0,40,paper)
      break
    case 'nova':
      spokes(24,41,140,ink);circle(0,0,46,ink);star(0,0,42,paper)
      at(0,0,.8,.66,()=>star(0,0,41,paper))
      break
    case 'blade':
      at(-5,2,-.68,1,sword);at(5,2,.68,1,sword);star(0,-70,12,paper)
      break
    case 'solar':
      spokes(36,60,99,ink);circle(0,0,63,ink,paper,4)
      at(0,0,-.33,1,()=>{
        cut('M-135 0 Q-81 -29 -49 -24 Q-171 -2 -41 3 Q110 4 105 -14 L67 -23 Q180 -9 96 5 Q-61 29 -135 0',paper)
        stroke('M-133 9 Q-39 39 114 8',ink,3)
      })
      break
    case 'fusion':
      at(0,0,.58,1,()=>{
        for(const i of [-1,1]){
          circle(i*36,0,50,null,ink,14)
          circle(i*36,0,50,null,paper,2)
        }
        star(0,0,24,paper)
      })
      break
    case 'ricochet':
      stroke('M-90 58 L-25 -45 L60 36',ink,17)
      stroke('M-90 58 L-25 -45 L60 36',paper,3)
      cut('M29 44 L56 30 L71 1 L88 68 Z')
      star(-25,-55,38);star(-25,-55,17,paper)
      break
    case 'rift':
      for(let i=0;i<3;i++){
        c.save();c.scale(.48,1)
        circle((i-1)*92,0,77-i*10,null,ink,9)
        c.restore()
      }
      star(18,-2,43,paper)
      break
    case 'step':
      for(let i=0;i<5;i++)at(i*8-21,-38+i*18,-.35,1-i*.075,()=>{
        cut('M-92 0 Q-32 8 72 -33 L37 0 Q-25 31 -92 0')
      })
      star(61,27,30,paper)
      break
    case 'heart':
      at(-29,-23,-.25,.85,heart)
      at(25,23,.14,.87,()=>{heart();star(0,0,26,paper)})
      break
    case 'rescue':
      spokes(24,65,114,ink)
      cut('M-19 -63 H19 V-19 H63 V19 H19 V63 H-19 V19 H-63 V-19 H-19 Z')
      star(0,0,20,paper)
      break
    case 'drain':
      at(0,-23,0,.83,heart);star(0,-23,17,paper)
      for(const i of [-1,0,1])at(36*i,65-14*Math.abs(i),0,.38,flare)
      break
    case 'mirror':
      cut('M0 -94 Q21 -72 70 -65 Q74 32 0 94 Q-74 32 -70 -65 Q-21 -72 0 -94')
      stroke('M0 -79 Q25 -59 58 -56 Q59 29 0 78 Q-59 29 -58 -56 Q-25 -59 0 -79Z',paper)
      at(0,-4,0,.69,moon)
      break
    case 'frost':
      for(let i=0;i<6;i++)at(0,0,tau*i/6,1,()=>{
        cut('M0 -112 L6 -64 L29 -78 L7 -48 L7 -31 L31 -48 L4 -9 L-5 -9 L-31 -48 L-7 -31 L-7 -48 L-29 -78 L-6 -64Z')
      })
      circle(0,0,18,paper);star(0,0,12)
  }
  c.restore()
}
