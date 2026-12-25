import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,levels,wave,enemies} from './run.js'

function start(){
  const run=new Run()
  run.phase='fight'
  return run
}

test('a late block reflects, a long block drains and a broken shield needs a release',()=>{
  const run=start()
  run.level=2
  run.begin()
  run.phase='fight'
  run.tick(.1,true)
  assert.equal(run.incoming(12),'reflect')
  for(let i=0;i<6;i++)run.tick(.1,true)
  assert.equal(run.incoming(12),'block')
  for(let i=0;i<40;i++)run.tick(.1,true)
  assert.equal(run.guard,false)
  assert.equal(run.incoming(12),'hurt')
  assert.equal(run.hp,88)
  assert.equal(run.incoming(12),'ignore')
  for(let i=0;i<15;i++)run.tick(.1,false)
  run.tick(.1,true)
  assert.equal(run.incoming(12),'reflect')
})

test('each clear teaches the same abilities regardless of card, redraw or rescue',()=>{
  const run=start()
  const lessons=['Gravity Well + Grab + Blink','Ward + Time Freeze','Slice','Warp','']
  const unlocked=['fire','well','grab','blink','ward','freeze','slice','warp']
  for(let i=0;i<levels.length;i++){
    const n=[1,4,6,7,8,8][i]
    assert.deepEqual(unlocked.filter(k=>run.can(k)),unlocked.slice(0,n))
    assert.deepEqual(run.spellSlots,i===0?[1]:i<3?[0,1]:[0,1,2])
    run.phase='fight'
    run.tick(.1,true)
    assert.equal(run.guard,i>=2)
    if(i===5)break
    if(i%2===0)run.damageSite(100)
    run.finish()
    assert.equal(run.nextAbilities,lessons[i])
    run.delay=0
    run.reroll()
    run.pick(i%3)
  }
  run.reset(false)
  assert.deepEqual(run.spellSlots,[1])
  assert.equal(run.can('warp'),false)
  run.reset(true)
  assert.deepEqual(run.spellSlots,[0,1,2])
  run.reset(false)
  assert.deepEqual(run.spellSlots,[1])
})

test('returning players only get usable upgrades, including on a redraw',()=>{
  for(let i=0;i<120;i++){
    const run=start()
    run.rescues=20
    for(let level=0;level<5;level++){
      run.phase='fight'
      run.finish()
      for(let j=0;j<2;j++){
        for(const card of run.choices){
          if(level===0)assert.ok(!['mirror','ricochet'].includes(card.id))
          if(level<2)assert.ok(!['blade','storm'].includes(card.id))
          if(level<3)assert.ok(!['warp','rift'].includes(card.id))
          if(card.needs)assert.ok(run.has(card.needs))
        }
        run.delay=0
        run.reroll()
      }
      run.pick(i%3)
    }
  }
})

test('a destroyed shop costs the redraw, never the level',()=>{
  const run=start()
  run.damageSite(120)
  run.finish()
  const original=run.choices
  run.delay=0
  run.reroll()
  assert.equal(run.choices,original)
  assert.equal(run.saved,0)
  assert.equal(run.phase,'draft')
  run.pick(1)
  assert.equal(run.phase,'travel')
  assert.equal(run.integrity,100)
  assert.equal(run.upgrades.size,1)
})

test('specialization and emergency recovery can coexist',()=>{
  const run=start()
  run.hp=8
  run.upgrades.add('solar')
  run.finish()
  assert.ok(run.choices.some(p=>p.id==='nova'))
  assert.ok(run.choices.some(p=>p.id==='heart'||p.id==='drain'))
})

test('the first lesson is fixed, later waves shuffle and bosses always lead',()=>{
  const low=()=>0,high=()=>.999
  assert.deepEqual(wave(levels[0],1,high),['e','e','s'])
  for(const stage of levels){
    const a=wave(stage,1,low),b=wave(stage,1,high)
    if(stage!==levels[0])assert.notDeepEqual(a,b)
    assert.equal(a.length,stage.count)
    assert.ok(wave(stage,2,low).length>stage.count)
    for(const group of [a,b,wave(stage,99,high)]){
      assert.ok(group.every(k=>enemies[k]&&!enemies[k].beast))
      for(const k of stage.foes)assert.ok(group.includes(k))
      if('mb'.includes(stage.foes[0]))assert.equal(group[0],stage.foes[0])
    }
  }
  assert.equal(enemies.k.summons,'r')
  assert.equal(enemies.d.summons,'w')
})

test('endless laps keep the build, rerolls and score after the unique deck runs out',()=>{
  const run=start()
  let kills=0
  for(let i=0;i<600;i++){
    assert.equal(run.level,i%6)
    assert.equal(run.number,i+1)
    if(i>=6){
      assert.equal(run.phase,'travel')
      assert.equal(run.nextAbilities,'')
      assert.ok(run.can('warp')&&run.can('freeze'))
      assert.deepEqual(run.spellSlots,[0,1,2])
    }
    run.phase='fight'
    for(const key of run.queue){run.defeat(key,'fire');kills++}
    run.finish()
    assert.equal(run.phase,'draft')
    if(i===2)assert.equal(run.unlocked,'First responder')
    if(i===5)assert.equal(run.unlocked,'Rift walk')
    const original=run.choices
    assert.equal(new Set(original).size,3)
    run.delay=0
    run.reroll()
    const next=run.choices
    assert.equal(new Set(next).size,3)
    assert.ok(next.every(p=>p&&!original.includes(p)&&!run.has(p.id)))
    run.delay=0
    run.reroll()
    assert.equal(run.choices,next)
    run.pick(i%3)
    if(i===5)assert.equal(run.upgrades.size,6)
    assert.equal(run.kills,kills)
  }
  assert.equal(run.lap,101)
  assert.ok(Object.keys(run.ranks).length)
  const best=run.best
  run.reset(false)
  assert.equal(run.score,0)
  assert.equal(run.phase,'ready')
  assert.equal(run.upgrades.size,0)
  assert.deepEqual(run.ranks,{})
  assert.equal(run.rescues,600)
  assert.equal(run.best,best)
})

test('time freeze stops attacks and combo decay while player cooldowns progress',()=>{
  const run=start()
  assert.equal(run.freeze(),false)
  run.level=2
  run.begin()
  assert.equal(run.freeze(),false)
  run.phase='fight'
  run.defeat('e','fire')
  run.tick(.25,false)
  run.warp=2
  assert.equal(run.freeze(),true)
  run.tick(3.5,false)
  assert.equal(run.frozen,.5)
  assert.equal(run.warp,0)
  assert.equal(run.incoming(45),'ignore')
  assert.equal(run.hp,100)
  assert.equal(run.time,.25)
  assert.equal(run.comboTime,3.75)
  assert.equal(run.freeze(),false)
  run.tick(.75,false)
  assert.equal(run.time,.5)
  assert.equal(run.recharge,11.75)
  assert.equal(run.incoming(12),'hurt')
  assert.equal(run.freeze(),false)
  run.tick(11.75,false)
  assert.equal(run.freeze(),true)
  run.finish()
  assert.equal(run.frozen,0)
  run.reset(true)
  assert.equal(run.freeze(),true)
  run.tick(4,false)
  assert.equal(run.freeze(),true)
})

test('dragon practice ends after one boss encounter and leaves records alone',()=>{
  const run=start()
  run.best=20
  run.rescues=3
  run.reset(false,true)
  assert.equal(run.number,6)
  assert.equal(run.phase,'ready')
  assert.equal(run.queue[0],'b')
  assert.equal(run.stage.name,'Ashwing')
  run.phase='fight'
  run.freeze()
  run.defeat('b','fire')
  run.finish()
  assert.equal(run.phase,'won')
  assert.equal(run.frozen,0)
  assert.equal(run.rescues,3)
  assert.equal(run.best,20)
  run.reset(false)
  assert.equal(run.practice,false)
  assert.equal(run.number,1)
})
