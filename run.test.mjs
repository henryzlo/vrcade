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

test('every wave has a valid roster, with a distinct boss in the final wave',()=>{
  assert.equal(levels.length,5)
  assert.deepEqual(levels.map(l=>l.waves.length),[2,3,4,5,6])
  assert.equal(new Set(levels.map(l=>l.boss)).size,5)
  assert.deepEqual(wave(levels[0],0),['e','s','c'])
  for(const stage of levels){
    for(let i=0;i<stage.waves.length;i++){
      const pattern=stage.waves[i],boss=i===stage.waves.length-1
      for(const seed of [0,.5,.9999]){
        const group=wave(stage,i,1,()=>seed)
        assert.equal(group.length,pattern.length)
        assert.ok(group.every(k=>enemies[k]&&!enemies[k].beast))
        const bosses=group.filter(k=>levels.some(l=>k===l.boss))
        assert.deepEqual(bosses,boss?[stage.boss]:[])
        if(boss)assert.equal(group[0],stage.boss)
        else assert.equal(new Set(group.slice(0,3)).size,3)
      }
    }
  }
  assert.notDeepEqual(wave(levels[2],1,1,()=>.01),wave(levels[2],1,1,()=>.99))
  assert.equal(enemies.k.summons,'r')
  assert.equal(enemies.d.summons,'w')
})

function clearWave(run){
  run.phase='fight'
  for(const k of run.queue)run.defeat(k,'fire')
  run.queue.length=0
  run.finish()
}

test('five tiers unlock automatically and five boss fights lead to victory',()=>{
  const run=new Run()
  const skills=['fire','well','grab','blink','ward','freeze','slice','warp','starfall']
  let previous=0
  for(const [i,stage] of levels.entries()){
    assert.equal(run.level,i)
    assert.equal(run.stage.tier,['Common','Uncommon','Rare','Epic','Legendary'][i])
    assert.equal(run.bossHP,(i+1)*100)
    assert.equal(run.phase,i?'travel':'ready')
    assert.deepEqual(skills.filter(k=>run.can(k)),skills.slice(0,[1,4,6,8,9][i]))
    assert.deepEqual(run.spellSlots,i===0?[1]:i<3?[0,1]:[0,1,2])
    const count=run.kills
    for(let j=0;j<stage.waves.length;j++){
      assert.equal(run.wave,j)
      run.rest=0
      clearWave(run)
      if(j<stage.waves.length-1){
        assert.equal(run.phase,'fight')
        assert.ok(run.rest>0)
        run.finish()
        assert.equal(run.wave,j+1)
      }
    }
    assert.ok(run.kills-count>previous)
    previous=run.kills-count
  }
  assert.equal(run.phase,'won')
  assert.equal(run.campaignWon,true)
  assert.equal(run.kills,70)
  assert.equal(run.rescues,5)
  const score=run.score
  run.advance()
  assert.equal(run.lap,2)
  assert.equal(run.phase,'travel')
  assert.equal(run.bossHP,600)
  assert.equal(run.score,score)
  assert.ok(run.can('starfall'))
  run.reset(false)
  assert.equal(run.number,1)
  assert.deepEqual(run.spellSlots,[1])
  assert.ok(!run.can('starfall'))
  assert.equal(run.best,score)
  assert.equal(run.rescues,5)
})

test('rescuing a shop gives extra recovery, losing it still grants abilities',()=>{
  for(const destroyed of [true,false]){
    const run=start()
    run.hp=32
    if(destroyed)run.damageSite(120)
    clearWave(run)
    assert.equal(run.integrity,destroyed?0:100)
    assert.equal(run.saved,0)
    run.rest=0
    clearWave(run)
    assert.equal(run.hp,destroyed?49:59)
    assert.equal(run.phase,'travel')
    assert.equal(run.saved,destroyed?0:1)
    assert.equal(run.unlocked,'Gravity Well + Grab + Blink')
  }
})

test('endless retains all abilities and keeps adding 100 boss HP per level',()=>{
  const run=start()
  for(let i=1;i<=500;i++){
    assert.equal(run.number,i)
    assert.equal(run.bossHP,i*100)
    if(i>5)assert.ok(run.can('warp')&&run.can('starfall'))
    const rounds=run.stage.waves.length
    for(let j=0;j<rounds;j++){
      run.rest=0
      clearWave(run)
    }
    if(i===5)run.advance()
    assert.equal(run.phase,'travel')
  }
  assert.equal(run.lap,101)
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
  assert.equal(run.number,5)
  assert.equal(run.phase,'ready')
  assert.ok(run.bossWave)
  assert.equal(run.queue[0],'b')
  assert.equal(run.bossHP,500)
  assert.ok(run.can('starfall'))
  assert.equal(enemies[run.stage.boss].name,'Ashwing')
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
