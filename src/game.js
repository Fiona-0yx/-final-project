import { config as C } from './config.js'
import { initialWave, chase, resolveContacts } from './enemies.js'
import { moveShots, shoot } from './weapons.js'
import { levelMap, lineup, remaining } from './levels.js'
import { updateEndless } from './endless.js'
import { pushOut } from './obstacles.js'
export { nearbyStones } from './obstacles.js'
export { spawn } from './enemies.js'
export { overlaps } from './weapons.js'

export function groundView(aspect) {
  const height = Math.max(C.camera.height, C.camera.minWidth/aspect)
  const tilt = C.camera.tilt*Math.PI/180
  return { width:height*aspect, height, depth:height/Math.sin(tilt), tilt }
}

export function newGame(view,mode='endless',level=1) {
  const endless = mode === 'endless'
  const interval = endless ? C.endless.interval : C.enemy.initialInterval-(level-1)*C.enemy.intervalDrop
  const game = {
    mode, level, interval, stage:0, map:endless ? C.maps[0] : levelMap(level),
    queue:endless ? [] : lineup(level), enemies:[], shots:[], hits:[], marks:[],
    player:{
      x:0, z:0, radius:C.player.radius, health:C.player.health,
      angle:Math.atan2(...C.view.initialAim), immune:0, cooldown:0, weapon:'normal', ammo:C.explosive.ammo,
    },
    spawnIn:interval, speedScale:1, supplyIn:C.endless.supplyInterval,
    score:0, time:0, entryTime:0, noticeTime:0, started:false, over:false, won:false,
  }
  initialWave(game,view)
  return game
}

function tracks(g) {
  const snow = C.snow
  for (const unit of [g.player,...g.enemies]) {
    const prev = unit.mark
    if (prev && Math.hypot(unit.x-prev.x,unit.z-prev.z) < snow.spacing) continue
    const angle = prev ? Math.atan2(unit.x-prev.x,unit.z-prev.z) : unit.angle
    unit.mark = { x:unit.x, z:unit.z, time:g.time, foot:!prev?.foot, angle, type:unit.type }
    if (prev) g.marks.push(unit.mark)
  }
  while (g.marks.length && (g.time-g.marks[0].time > snow.hold+snow.fade || g.marks.length > snow.maxMarks)) {
    g.marks.shift()
  }
}

export function update(g,input,view,dt) {
  if (g.over || g.won) return
  const p = g.player
  if (input.aimX || input.aimZ) p.angle = Math.atan2(input.aimX,input.aimZ)
  if (input.x || input.z || input.fire) g.started = true
  g.time += dt
  if (g.map === 'snow') tracks(g)
  if (!g.started) {
    const duration = C.enemy.entrySeconds
    const step = Math.min(dt,duration-g.entryTime)
    if (input.weapon) shoot(g,input,dt)
    if (step <= 0) return
    g.entryTime += step
    for (const e of g.enemies) {
      e.x += e.entry.dx*step/duration
      e.z += e.entry.dz*step/duration
      if (g.map === 'desert') pushOut(e)
    }
    return
  }
  g.noticeTime = Math.max(0,g.noticeTime-dt)
  g.hits = g.hits.filter(hit => (hit.life -= dt) > 0)
  const distance = C.player.speed*dt/(Math.hypot(input.x,input.z) || 1)
  p.x += input.x*distance
  p.z += input.z*distance
  if (g.map === 'desert') pushOut(p)
  p.immune = Math.max(0,p.immune-dt)
  shoot(g,input,dt)
  chase(g,view,dt)
  moveShots(g,dt)
  resolveContacts(g)
  if (g.mode === 'endless') updateEndless(g,dt)
  else if (!g.over && remaining(g) === 0) g.won = true
}
