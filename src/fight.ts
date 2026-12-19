import {missions, tier, type Ally, type Campaign, type Rival} from './campaign.ts'

export interface Controls {
  x: number
  y: number
  light: boolean
  heavy: boolean
  guard: boolean
  dodge: boolean
  spin: boolean
  rally: boolean
}
export const neutral = (): Controls => ({
  x:0, y:0, light:false, heavy:false, guard:false, dodge:false, spin:false, rally:false,
})

type Point = {x:number, y:number}
type Pose = 'idle'|'walk'|'light'|'heavy'|'wind'|'stun'|'block'|'spin'|'roll'|'down'|'rush'|'slam'
type Actor = Point & {
  face: number, pose: Pose, timer: number, stride: number, flash: number, hp: number, max: number,
}
export type Enemy = Actor & {
  kind: Rival, cd: number, count: number, aim: Point, broken: number, wave: number, wind: number
}
interface Shot extends Point {
  origin: Enemy, vx:number, vy:number, age:number, reflected:boolean, back:boolean, hit:boolean
}
interface Effect extends Point {
  kind: 'dust'|'hit'|'rage'|'parry'|'slam'|'block'|'heart', age:number, duration:number
}

export const stats = {
  rat:   {hp:9, speed:160, range:160, wind:0.54},
  guard: {hp:15,speed:122,range:175, wind:0.8},
  crow:  {hp:8, speed:151,range:600, wind:0.74},
  fox:   {hp:29,speed:225,range:158, wind:0.4},
  king:  {hp:56,speed:112,range:203, wind:0.64},
}
const clamp = (x:number, min:number, max:number) => Math.max(min, Math.min(max,x))
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,(a.y-b.y)*1.8)
function actor(x:number,y:number,hp:number):Actor {
  return {x,y,hp,max:hp,face:1,pose:'idle',timer:0,stride:0,flash:0}
}
function move(a: Actor, dx:number, dy:number) {
  const x = a.x, y = a.y
  a.x = clamp(x+dx,112,1328)
  a.y = clamp(y+dy,430,700)
  a.stride += Math.hypot(a.x-x, (a.y-y)*1.8) / 18
}
function walk(a:Actor, target:Point, speed:number, dt:number) {
  const d = Math.max(1,distance(a,target))
  if (Math.abs(target.x-a.x)>6) a.face = Math.sign(target.x-a.x)
  a.pose = d>8?'walk':'idle'
  const f = Math.min(1,speed*dt/d)
  move(a,(target.x-a.x)*f,(target.y-a.y)*f)
}
function pose(a: Actor, state:Pose, duration:number) {
  a.pose = state
  a.timer = duration
}
function tick(a:Actor,dt:number) {
  a.flash = Math.max(0,a.flash-dt)
  a.timer = Math.max(0,a.timer-dt)
}
const living = (a:Actor) => a.hp>0
const winding = (e:Enemy) => e.pose==='wind' || e.pose==='slam'
const attacking = (e:Enemy) => winding(e) || e.pose==='rush' || e.pose==='heavy'
const actions = ['dodge','rally','spin','guard','heavy','light'] as const
type Action = typeof actions[number]

export class Fight {
  id: number
  player: Actor
  ally: Actor & {kind:Ally}
  foes: Enemy[] = []
  shots: Shot[] = []
  fx: Effect[] = []
  sounds: string[] = []
  elapsed = 0
  rage = 0
  combo = 0
  chainTime = 0
  charge = 0
  cooldown = 0
  shieldTime = 0
  allyTime = 0
  immune = 0
  shake = 0
  freeze = 0
  rallyTime = 0
  guardTime = 0
  outcome: 'won'|'lost'|null = null
  roll = {x:0,y:0}
  power: number
  rageGain: number
  previous = neutral()
  private buffered: {action:Action, time:number, x:number, y:number}|null = null
  pickup: Point|null = null
  constructor(id:number, run: Campaign) {
    this.id = id
    this.player = actor(384,572,10 + 2*tier(run,'heart'))
    this.power = tier(run,'power')
    this.rageGain = 1+0.4*tier(run,'rage')
    this.ally = {...actor(199,507,6),kind:run.crew}
    this.allyTime = 1
    missions[id].foes.forEach((kind,i) => {
      const [x,y] = [[885,563],[1095,456],[1187,652],[889,692]][i]
      this.spawn(kind,x,y,i)
    })
  }
  get duel() { return this.id === 6 }
  get boss() { return this.foes.find(e=>e.kind === 'king' || e.kind === 'fox') }
  get charged() { return this.charge >= 0.53 }

  private spawn(kind:Rival,x:number,y:number,i:number) {
    const extra = kind==='king' || kind==='fox' ? 0 : 2*missions[this.id].district
    this.foes.push({...actor(x,y,stats[kind].hp+extra), kind,face:-1,cd:0.7+i*0.49,
      aim:{x:0,y:0},count:0,broken:0,wave:0,wind:0})
  }
  private effect(kind:Effect['kind'], at:Point, duration=0.28) {
    this.fx.push({x:at.x,y:at.y,kind,age:0,duration})
  }
  private gain(amount:number) { this.rage = Math.min(3,this.rage+amount*this.rageGain) }

  step(dt:number, keys:Controls) {
    this.shake = Math.max(0,this.shake-dt*42)
    this.fx = this.fx.filter(f => (f.age += dt)<f.duration)
    this.rallyTime = Math.max(0,this.rallyTime-dt)
    if (this.outcome) return
    this.elapsed += dt
    // Keep a short tap through hit stop or the end of the previous animation.
    const action = actions.find(key=>keys[key] && !this.previous[key])
    if (action) this.buffered = {action,time:0.25,x:keys.x,y:keys.y}
    else if (this.freeze<=0 && this.buffered && (this.buffered.time-=dt)<=0) this.buffered=null
    this.previous = {...keys}
    if (this.freeze>0) { this.freeze-=dt; return }
    const p = this.player
    tick(p,dt)
    this.immune-=dt
    this.cooldown-=dt
    this.allyTime-=dt
    this.shieldTime-=dt
    this.chainTime-=dt
    if(this.chainTime<=0) this.combo=0
    this.control(keys,dt)
    if (!this.duel) this.partner(dt)
    for (const e of this.foes) if (living(e)) this.rival(e,dt)
    this.projectiles(dt)
    this.spread()
    if(this.pickup && living(p) && p.hp<p.max && distance(p,this.pickup)<88) {
      this.effect('heart',p,0.65)
      p.hp = Math.min(p.max,p.hp+3)
      this.sounds.push('select')
      this.pickup = null
    }
    if (!living(p)) this.outcome='lost'
    else if (!this.foes.some(living) || this.boss?.hp === 0) this.outcome='won'
  }

  private closest(from:Point) {
    return this.foes.filter(living).sort((a,b)=>distance(a,from)-distance(b,from))[0]
  }
  private control(k:Controls,dt:number) {
    const p=this.player
    if (p.pose==='roll' && p.timer>0) {
      move(p,this.roll.x*dt*1000,this.roll.y*dt*580)
      return
    }
    const input=this.buffered
    const locked=p.timer>0 && (p.pose==='heavy' || p.pose==='spin' || p.pose==='stun')
    if (input?.action==='dodge' && this.cooldown<=0 &&
        (!locked || (p.pose==='heavy' && p.timer<0.24))) {
      this.buffered=null
      const len=Math.max(1,Math.hypot(input.x,input.y))
      this.roll = input.x || input.y ? {x:input.x/len,y:input.y/len} : {x:-p.face,y:0}
      pose(p,'roll',0.225)
      this.cooldown=0.54
      this.immune=0.29
      this.charge=0
      this.effect('dust',p)
      this.sounds.push('umbrella_sweep')
      return
    }
    if (locked) return
    const guard=k.guard || input?.action==='guard'
    const len=Math.max(1,Math.hypot(k.x,k.y))
    const dx=k.x/len, dy=k.y/len
    if (!guard) this.guardTime=0
    // A block cancels the jab animation. Releasing it restores movement
    // immediately, but the next strike still waits for the jab to finish.
    if (p.timer>0 && !guard) {
      if (p.pose!=='light') this.walkPlayer(dx,dy,dt)
      return
    }
    const target=this.closest(p)
    if (input?.action!=='dodge') this.buffered=null
    if ((k.rally || input?.action==='rally') && this.rage>=3 && !this.duel) {
      this.rage=0
      this.charge=0
      this.rallyTime=0.8
      this.immune=0.64
      this.sounds.push('rally')
      pose(p,'spin',0.42)
      pose(this.ally,'rush',0.42)
      this.effect('rage',p,0.56)
      for (const e of this.foes.filter(living)) this.hit(e,6,123,true,false)
      return
    }
    if (input?.action==='spin' && this.rage>=1) {
      this.rage-=1
      this.charge=0
      this.immune=0.35
      pose(p,'spin',0.36)
      this.sounds.push('umbrella_sweep')
      this.effect('rage',p,0.36)
      for(const e of this.foes) if(living(e) && distance(e,p)<264) this.hit(e,3,118,true,false)
      return
    }
    if (guard) {
      this.guardTime=p.pose==='block'?this.guardTime+dt:dt
      this.charge=0
      p.pose='block'
      if(target) p.face=Math.sign(target.x-p.x)||p.face
      move(p,dx*135*dt,dy*81*dt)
      return
    }
    if (k.heavy || input?.action==='heavy') {
      p.pose='wind'
      this.charge+=dt
      if(target) p.face=Math.sign(target.x-p.x)||p.face
      move(p,dx*145*dt,dy*84*dt)
      return
    }
    if (this.charge>0 || k.light || input?.action==='light') {
      const heavy=this.charge>0
      const powered=this.charged || (heavy && this.combo>=3)
      const reach=heavy?219:170
      if(target) {
        const d=distance(p,target)
        p.face=Math.sign(target.x-p.x)||p.face
        if(d>108 && d<reach+115) walk(p,target,1,Math.min(d-98,73))
        else if(d>=reach+115) move(p,dx*44,dy*28)
      }
      const damage=heavy ? (powered?5:2)+this.power : 1
      if(!heavy) this.combo=this.combo%3+1
      pose(p,heavy?'heavy':'light',heavy?0.46:0.245)
      this.sounds.push(heavy?'umbrella_sweep':'umbrella_jab')
      if (target && distance(target,p)<reach)
        this.hit(target,damage,heavy?powered?123:75:10,powered,true)
      for(const shot of this.shots) {
        if(shot.origin.kind==='crow' && !shot.reflected && distance(shot,p)<reach) this.reflect(shot)
      }
      this.charge=0
      this.chainTime=0.81
      if(heavy) this.combo=0
      return
    }
    this.walkPlayer(dx,dy,dt)
  }
  private walkPlayer(dx:number,dy:number,dt:number) {
    const p=this.player
    p.pose=dx||dy?'walk':'idle'
    if(dx) p.face=Math.sign(dx)
    move(p,dx*396*dt,dy*231*dt)
  }
  private hit(e:Enemy, dmg:number, push:number, pierce:boolean, earn:boolean, partner=false) {
    const boss = e.kind==='king'||e.kind==='fox'
    const shield = e.kind==='guard' && e.broken<=0 && e.pose!=='stun'
    if (shield && !pierce) {
      this.sounds.push('parade')
      this.effect('block',e)
      return
    }
    if (shield) e.broken=2.8
    if (earn) this.gain(dmg>1?0.32:0.16)
    e.hp=Math.max(partner?1:0,e.hp-dmg)
    e.flash=0.105
    const strong=push>70
    if (!living(e)) {
      pose(e,'down',0)
      this.sounds.push('rival_hurt')
      if (this.foes.filter(living).length===1 && this.foes.length>=3) this.pickup={x:e.x,y:e.y}
    } else if (pierce && (shield || !attacking(e) || (e.pose==='wind' && e.kind!=='guard'))) {
      pose(e,'stun',0.45)
    } else if (!boss && e.pose!=='stun' && (!attacking(e) || (partner && e.pose==='wind'))) {
      pose(e,'stun',0.10)
    }
    // Jabs cannot reset an attack or slide a warning across the ground.
    if (!attacking(e)) {
      const dir = Math.sign(e.x-(partner?this.ally.x:this.player.x))||1
      move(e,dir*push*(boss?0.36:1),0)
    }
    this.shake=Math.max(this.shake,strong?9:3)
    this.freeze=Math.max(this.freeze,strong?0.075:0.032)
    this.sounds.push(strong?'treffer-abflug':this.combo%2?'padded_hit_01':'padded_hit_02')
    this.effect('hit',e)
  }

  private hurt(e:Enemy,damage:number,red=false,shot?:Shot) {
    const p=this.player
    if (this.immune>0 || !living(p)) return
    if (!red && p.pose==='block' && (this.guardTime<0.2 || (e.x-p.x)*p.face>=-20)) {
      this.sounds.push('parade')
      if(this.guardTime<=0.2) {
        if(shot) this.reflect(shot)
        else { pose(e,'stun',1.25);e.broken=1.5 }
        this.effect('parry',p,0.55)
        this.gain(0.75)
      } else this.effect('block',p)
      return
    }
    if(!red && !this.duel && this.ally.kind==='hound' && this.shieldTime<=0) {
      this.shieldTime=4
      this.ally.x=clamp(p.x+Math.sign(e.x-p.x)*86,112,1328)
      this.ally.y=p.y+13
      this.effect('block',this.ally)
      pose(this.ally,'block',0.42)
      this.sounds.push('parade')
      return
    }
    p.hp=Math.max(0,p.hp-damage)
    this.charge=0
    this.combo=0
    this.immune=0.65
    this.shake=9
    this.freeze=0.065
    p.flash=0.19
    this.sounds.push('tatters_hurt')
    this.effect('hit',p)
    pose(p,p.hp?'stun':'down',0.25)
    move(p,Math.sign(p.x-e.x)*58,0)
  }

  private partner(dt:number) {
    const a=this.ally, p=this.player
    tick(a,dt)
    if (a.pose==='rush' && a.timer>0) {
      const target=this.closest(a)
      if(target) move(a,(target.x-a.x)*dt*7,(target.y-a.y)*dt*7)
      return
    }
    if(a.timer>0) return
    const e=this.closest(a)
    if(!e) return
    if(a.kind==='hound' || distance(p,e)>610) {
      walk(a,{x:p.x+(a.kind==='hound'&&this.shieldTime<=0?88:-120)*p.face,y:p.y-60},310,dt)
      a.face=p.face
      return
    }
    const slow=a.kind==='hedgehog'
    a.face=Math.sign(e.x-a.x)||1
    if (distance(a,e)>131) walk(a,e,slow?219:345,dt)
    else if(this.allyTime<=0) {
      pose(a,'heavy',0.32)
      this.hit(e,slow?2:1,slow?63:8,slow,false,true)
      this.allyTime=slow?2.45:0.95
    } else a.pose='idle'
  }
  private rival(e:Enemy,dt:number) {
    tick(e,dt)
    e.cd-=dt
    e.broken-=dt
    const p=this.player, d=distance(p,e), s=stats[e.kind]
    if(e.kind==='king' && e.wave<2 && e.hp<=e.max*(2-e.wave)/3) {
      e.wave++
      this.spawn(e.wave===1?'rat':'guard',e.x>720?145:1295,480,0)
      this.spawn(e.wave===1?'crow':'rat',e.x>720?265:1155,665,1)
      this.sounds.push('callSwarm')
    }
    if (e.pose==='rush') {
      const ahead=(p.x-e.x)*e.face
      const left=(e.aim.x-e.x)*e.face
      if (ahead>=0 && ahead<=Math.min(left,75) && Math.abs(p.y-e.y)<=50) {
        this.hurt(e,2,true)
        e.timer=0
      } else move(e,e.face*Math.min(left,dt*865),0)
      if(e.timer<=0) pose(e,'stun',0.62)
      return
    }
    if(e.timer>0) return
    if(winding(e)) {
      e.cd=e.kind==='fox'?0.77:e.kind==='crow'?2.15:1.28
      const red=e.pose==='slam'
      if(red && e.kind==='guard') {
        e.aim={x:e.x+345*e.face,y:e.y}
        pose(e,'rush',0.4)
        return
      }
      pose(e,'heavy',0.32)
      if(red) {
        if(e.kind==='king') {
          this.effect('slam',e,0.5)
          this.shake=12
          this.sounds.push('treffer-abflug')
          if(d<=315) this.hurt(e,3,true)
        } else this.throw(e)
      } else if(e.kind==='crow') this.throw(e)
      else if(d<s.range+36 && (p.x-e.x)*e.face>=-20) this.hurt(e,e.kind==='guard'||e.kind==='king'?2:1)
      return
    }
    e.face=Math.sign(p.x-e.x)||e.face
    const special=(e.kind==='guard' && e.count%2===0 && e.broken<=0)
        || (e.kind==='king' && e.count%2===0) || (e.kind==='fox' && e.hp<=e.max/2 && e.count%2===0)
    const range=special?(e.kind==='fox'?795:e.kind==='king'?290:345):s.range
    // Only one rival commits at a time. Others flank or make room to throw.
    const busy=this.foes.some(f=>f!==e && attacking(f))
    if (e.cd>0 && e.count>0) {
      if (e.kind==='crow') {
        if (d<360) walk(e,{x:p.x-e.face*445,y:e.y},s.speed,dt)
        else e.pose='idle'
      } else {
        const side=e.y<p.y?-1:1
        walk(e,{x:p.x-e.face*205,y:p.y+side*105},s.speed,dt)
      }
      e.face=Math.sign(p.x-e.x)||e.face
    } else if(d>range || (e.kind==='guard' && special && Math.abs(e.y-p.y)>42)) {
      walk(e,p,s.speed,dt)
    } else if(e.cd<=0 && !busy) {
      e.aim={x:p.x,y:p.y}
      e.count++
      e.wind=special?0.94:s.wind
      pose(e,special?'slam':'wind',e.wind)
      if(special) this.sounds.push('warnsignal-rot')
    } else e.pose='idle'
  }

  private throw(e:Enemy) {
    const speed=(e.kind==='fox'?710:498)/Math.max(1,distance(e.aim,e))
    this.shots.push({x:e.x,y:e.y,origin:e,vx:(e.aim.x-e.x)*speed,vy:(e.aim.y-e.y)*speed,age:0,reflected:false,back:false,hit:false})
    this.sounds.push('umbrella_sweep')
  }
  private reflect(s:Shot) {
    s.reflected=true
    s.hit=false
    this.sounds.push('parade')
  }
  private projectiles(dt:number) {
    this.shots=this.shots.filter(s=>{
      s.age+=dt
      const boomerang=s.origin.kind==='fox'
      if(boomerang && !s.back && (s.age>0.72||s.x<40||s.x>1400)) {
        s.back=true
        s.hit=false
      }
      if(s.back || s.reflected) {
        const d=distance(s,s.origin)
        if(d<34 || !living(s.origin)) {
          if(s.reflected && living(s.origin)) this.hit(s.origin,3,68,true,true)
          return false
        }
        s.vx=(s.origin.x-s.x)*800/d
        s.vy=(s.origin.y-s.y)*800/d
      }
      s.x+=s.vx*dt
      s.y+=s.vy*dt
      if(!s.hit && !s.reflected && distance(s,this.player)<75) {
        s.hit=true
        this.hurt(s.origin,boomerang?2:1,boomerang,s)
        if(!boomerang && !s.reflected) return false
      }
      return s.age<3 && s.x>-80 && s.x<1520
    })
  }

  private spread() {
    const actors=this.foes.filter(living)
    for(const [i,a] of actors.entries()) {
      if (!attacking(a) && this.player.pose!=='roll') this.separate(a,this.player,112,1)
      if (!this.duel) this.separate(this.ally,a,105,1)
      for(const b of actors.slice(i+1)) {
        const fixedA=attacking(a), fixedB=attacking(b)
        this.separate(a,b,190,fixedA?0:fixedB?1:0.5)
      }
    }
  }

  private separate(a:Actor,b:Actor,gap:number,share:number) {
    const d=distance(a,b)
    if(d>=gap) return
    const dx=d?(gap-d)*(a.x-b.x)/d:gap
    const dy=d?(gap-d)*(a.y-b.y)/d:0
    move(a,dx*share,dy*share)
    if(share<1) move(b,-dx*(1-share),-dy*(1-share))
  }
}
