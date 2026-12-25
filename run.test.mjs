import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,levels} from './run.js'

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
  const lessons=['Gravity Well + Blink','Ward','Slice','Warp','']
  const unlocked=['fire','well','blink','ward','slice','warp']
  for(let i=0;i<levels.length;i++){
    const n=[1,3,4,5,6,6][i]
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

test('six fights, five distinct picks, one redraw per rescue and persistent milestones',()=>{
  for(let seed=0;seed<60;seed++){
    const run=start()
    let kills=0
    for(const [i,stage] of levels.entries()){
      assert.equal(run.level,i)
      run.phase='fight'
      for(const key of stage.foes){run.defeat(key,'fire');kills++}
      run.finish()
      if(i===2)assert.equal(run.unlocked,'First responder')
      if(i===5)break
      const original=run.choices
      assert.equal(original.length,3)
      run.delay=0
      run.reroll()
      const next=run.choices
      assert.equal(new Set(next).size,3)
      assert.ok(next.every(p=>!original.includes(p)&&!run.has(p.id)))
      run.delay=0
      run.reroll()
      assert.equal(run.choices,next)
      run.pick((seed+i)%3)
    }
    assert.equal(run.phase,'won')
    assert.equal(run.kills,kills)
    assert.equal(run.upgrades.size,5)
    assert.equal(run.unlocked,'Rift walk')
    const best=run.best
    run.reset(false)
    assert.equal(run.score,0)
    assert.equal(run.phase,'ready')
    assert.equal(run.upgrades.size,0)
    assert.equal(run.rescues,6)
    assert.equal(run.best,best)
  }
})
