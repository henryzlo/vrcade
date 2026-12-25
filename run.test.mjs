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
