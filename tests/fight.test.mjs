import test from 'node:test'
import assert from 'node:assert/strict'
import { complete, fresh, missions } from '../src/campaign.ts'
import { Fight, distance, neutral } from '../src/fight.ts'

const dt = 1/60

function until(fight, done, keys=neutral()) {
  for (let frame=0; frame<300 && !done() && !fight.outcome; frame++) fight.step(dt,keys)
  assert.ok(done(), 'Expected combat state within five seconds')
}

test('A jab singles out the closest rival and a dodge tapped during hit stop keeps its direction', () => {
  const fight=new Fight(0,fresh())
  const {player,foes:[a,b]}=fight
  a.x=b.x=player.x+125
  a.y=player.y
  b.y=player.y+45
  fight.step(dt,{...neutral(),light:true})
  assert.equal(a.hp,a.max-1)
  assert.equal(b.hp,b.max)
  assert.ok(fight.freeze>0)

  const start=player.y
  fight.step(dt,{...neutral(),dodge:true,y:-1})
  until(fight,()=>player.pose==='roll')
  fight.step(dt,neutral())
  assert.ok(player.y<start)
  assert.ok(distance(a,b)>160)
})

test('Releasing a quick block after J restores movement without skipping jab recovery', () => {
  const fight=new Fight(0,fresh())
  fight.step(dt,{...neutral(),light:true})
  fight.step(dt,{...neutral(),guard:true})
  assert.equal(fight.player.pose,'block')
  const x=fight.player.x
  fight.step(dt,{...neutral(),x:1,light:true})
  assert.equal(fight.player.pose,'walk')
  assert.ok(fight.player.x>x)
  assert.equal(fight.guardTime,0)
  assert.equal(fight.combo,1)
  until(fight,()=>fight.combo===2)
})

test('J cannot move or cancel a warning, but a timed block parries the strike', () => {
  const fight=new Fight(0,{...fresh(),crew:'hound'})
  const rat=fight.foes[0]
  until(fight,()=>rat.pose==='wind')
  const {x,y}=rat
  until(fight,()=>rat.timer<0.12,{...neutral(),light:true})
  assert.equal(rat.pose,'wind')
  assert.deepEqual([rat.x,rat.y],[x,y])
  assert.ok(rat.hp<rat.max)
  until(fight,()=>rat.pose!=='wind',{...neutral(),guard:true})
  assert.equal(rat.pose,'stun')
  assert.ok(rat.timer>1)
  assert.ok(fight.fx.some(f=>f.kind==='parry'))
})

test('A guard hits inside the red lane, misses beyond its end and can be interrupted with charged K', () => {
  function warning() {
    const fight=new Fight(5,{...fresh(),crew:'hound'})
    until(fight,()=>fight.foes[0].pose==='slam')
    return fight
  }

  const stay=warning()
  until(stay,()=>stay.foes[0].pose==='stun')
  assert.ok(stay.player.hp<stay.player.max)

  const retreat=warning()
  const guard=retreat.foes[0]
  const end=guard.x-345
  until(retreat,()=>retreat.player.x<end-15,{...neutral(),x:-1})
  until(retreat,()=>guard.pose==='stun')
  assert.equal(retreat.player.hp,retreat.player.max)

  const charge=warning()
  until(charge,()=>charge.charged,{...neutral(),x:1,heavy:true})
  charge.step(dt,neutral())
  assert.ok(charge.foes[0].broken>0)
  assert.equal(charge.foes[0].pose,'stun')
})

test('All ten fights are winnable via Controls at 60 Hz with base health and no upgrades', () => {
  const run=fresh()
  for (const [id,mission] of missions.entries()) {
    const fight=new Fight(id,run)
    const p=fight.player
    assert.equal(p.max,10)
    const attackers=new Set()
    while (!fight.outcome && fight.elapsed<45) {
      const foes=fight.foes.filter(e=>e.hp>0)
      const target=foes.sort((a,b)=>distance(a,p)-distance(b,p))[0]
      const warnings=foes.filter(e=>['wind','slam','rush'].includes(e.pose))
      assert.ok(warnings.length<=1,mission.title[1])
      const dodge=warnings.some(e=>e.pose==='slam' && e.timer<=0.2)
      fight.step(dt,{
        ...neutral(),
        x:dodge ? 0 : Math.sign(target.x-p.x),
        y:dodge ? (p.y<565?1:-1) : Math.sign(target.y-p.y),
        light:true, heavy:target.kind==='guard' && !fight.charged,
        rally:fight.rage>=3, dodge,
      })
      for (const foe of foes) if (foe.pose==='heavy' || foe.pose==='rush') attackers.add(foe)
    }
    assert.equal(fight.outcome,'won',mission.title[1])
    if (mission.foes.length>1) {
      assert.ok(fight.elapsed>5,mission.title[1]+' ended too quickly')
      assert.ok(attackers.size>=2,mission.title[1]+' needs more than one active attacker')
    }
    if (id===0) assert.ok(p.hp<p.max,'Holding J should leave an opening')
    assert.ok(complete(run,id))
  }
  assert.equal(run.wins.length,10)
})
