import { config as C } from './config.js'
import { nextType } from './endless.js'
import { bossStep } from './boss.js'
import { hurtPlayer, launch, overlaps } from './weapons.js'
import { moveAroundStones, pushOut } from './obstacles.js'

// 从玩家沿射线与可见矩形外沿的交点生成敌人。
export function spawn(player,view,dx,dz,type='normal') {
  const unit = C.units[type]
  const margin = C.enemy.spawnMargin+unit.radius
  const scale = Math.min((view.width/2+margin)/Math.abs(dx),(view.depth/2+margin)/Math.abs(dz))
  return {
    x:player.x+dx*scale, z:player.z+dz*scale, type, radius:unit.radius, hp:unit.health,
    reload:type === 'boss' ? C.boss.firstDelay : C.heavy.reload,
    attack:null, turn:0, phase:0, flash:0, angle:Math.atan2(-dx,-dz), side:dx >= 0 ? 1 : -1,
  }
}

function takeUnit(game) {
  return game.mode === 'endless' ? nextType(game.stage) : game.queue.shift()
}

export function initialWave(game,view) {
  const count = game.mode === 'endless' ? C.enemy.formation.length :
    C.enemy.initial + Math.floor((game.level-1)/C.enemy.initialStep)
  for (const [u,v] of C.enemy.formation.slice(0,count)) {
    const type = takeUnit(game)
    if (!type) break
    const x = type === 'boss' ? 0 : u*view.width/2
    const z = type === 'boss' ? -C.boss.standOff : v*view.depth/2
    const e = spawn(game.player,view,x,z,type)
    e.entry = {dx:x-e.x,dz:z-e.z}
    game.enemies.push(e)
  }
}

function heavyStep(game,e,dt,inRange) {
  const H = C.heavy
  if (e.attack) {
    e.attack.time -= dt
    if (e.attack.time <= 0) {
      launch(game,e,e.attack.angle,'heavy',H.bullet,e.radius*.8)
      e.attack = null
      e.reload = H.reload
    }
  } else {
    e.reload -= dt
    if (inRange && e.reload <= 0) e.attack = {kind:'heavy',angle:e.angle,time:H.windup}
  }
}

export function chase(game,view,dt) {
  const p = game.player
  game.spawnIn -= dt
  if (game.spawnIn <= 0 && game.enemies.length < C.enemy.maxCount) {
    game.spawnIn += game.interval
    const type = takeUnit(game)
    const angle = Math.random()*Math.PI*2
    if (type) game.enemies.push(spawn(p,view,Math.cos(angle),Math.sin(angle),type))
  }
  for (const e of game.enemies) {
    e.flash = Math.max(0,e.flash-dt)
    let dx = p.x-e.x, dz = p.z-e.z
    // 玩家跑远时从另一侧重新进场，保留剩余血量，不能通过跑远跳过关卡。
    if (Math.abs(dx)>view.width/2+C.enemy.recycleMargin || Math.abs(dz)>view.depth/2+C.enemy.recycleMargin) {
      const fresh = spawn(p,view,dx,dz,e.type)
      Object.assign(e,fresh,{hp:e.hp,mark:null})
      dx = p.x-e.x
      dz = p.z-e.z
    }
    const distance = Math.hypot(dx,dz)
    e.angle = e.attack?.angle ?? Math.atan2(dx,dz)
    const ranged = e.type === 'heavy' || e.type === 'boss'
    if (ranged) {
      const visible = Math.abs(dx)<view.width/2-e.radius && Math.abs(dz)<view.depth/2-e.radius
      const inRange = visible && distance <= C[e.type].range
      if (e.type === 'boss') bossStep(game,e,dt,inRange)
      else heavyStep(game,e,dt,inRange)
      if (e.attack || (visible && distance <= C[e.type].standOff)) continue
    }
    const step = Math.min(C.units[e.type].speed*game.speedScale*dt,distance)
    const ux = dx/(distance || 1), uz = dz/(distance || 1)
    if (game.map === 'desert') moveAroundStones(e,ux,uz,step)
    else {
      e.x += ux*step
      e.z += uz*step
    }
  }
}

function separate(a,b,share) {
  const dx = a.x-b.x, dz = a.z-b.z
  const d = Math.hypot(dx,dz), depth = a.radius+b.radius-d
  if (depth <= 0) return
  const x = d ? dx/d*depth : depth, z = d ? dz/d*depth : 0
  a.x += x*share
  a.z += z*share
  b.x -= x*(1-share)
  b.z -= z*(1-share)
}

export function resolveContacts(game) {
  const {player,enemies} = game
  for (let i=0; i<enemies.length; i++) {
    const e = enemies[i]
    for (let j=0; j<i; j++) {
      const b = enemies[j]
      if (overlaps(e,b)) separate(e,b,b.type === 'boss' ? 1 : e.type === 'boss' ? 0 : .5)
    }
    if (!overlaps(e,player)) continue
    separate(e,player,1)
    hurtPlayer(game,C.units[e.type].damage)
  }
  // 互相分离可能把机器人挤进石头，最后再修正一次。
  if (game.map === 'desert') enemies.forEach(pushOut)
}
