import { config as C } from './config.js'
import { stones } from './scenery.js'

export function groundView(aspect) {
  const height = Math.max(C.camera.height, C.camera.minWidth / aspect)
  const tilt = C.camera.tilt * Math.PI / 180
  return { width: height * aspect, height, depth: height / Math.sin(tilt), tilt }
}

export function overlaps(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z
  return dx * dx + dz * dz <= (a.radius + b.radius) ** 2
}

// 装饰石头按 tileSize 见方的图块无限重复。每块石头只取离 (x, z) 最近的
// 那一份，跨图块边界时这份列表是连续的，障碍物不会凭空出现或消失。
export function nearbyStones(x, z, radius) {
  const { tileSize } = C.view
  const list = []
  for (const stone of stones) {
    const sx = stone.x + tileSize * Math.round((x - stone.x) / tileSize)
    const sz = stone.z + tileSize * Math.round((z - stone.z) / tileSize)
    const dx = x - sx, dz = z - sz, reach = radius + stone.r
    if (dx * dx + dz * dz < reach * reach) list.push({ x: sx, z: sz, r: stone.r })
  }
  return list
}

// 把圆沿法线推出石头：只抵消法线方向的穿透，切向位移原样保留，
// 所以贴着石头边缘滑动时每帧位移是连续的，不会一顿一顿地卡。
// 成组的石头之间互相重叠，多跑几轮让卡在缝隙里的圆收敛到交点。
function pushOut(body, list) {
  for (let pass = 0; pass < C.obstacle.passes; pass++) {
    let pushed = false
    for (const stone of list) {
      let dx = body.x - stone.x, dz = body.z - stone.z
      const reach = body.radius + stone.r
      let d = Math.hypot(dx, dz)
      if (d >= reach) continue
      // 圆心完全重合时没有法线方向，任选一个方向推出，避免除以零。
      if (d < 1e-6) { dx = 1; dz = 0; d = 1 }
      body.x = stone.x + dx / d * reach
      body.z = stone.z + dz / d * reach
      pushed = true
    }
    if (!pushed) break
  }
}

// 从玩家向给定方向作射线，取它与扩展后的可见矩形的交点。
// side 是机器人绕石头时的固定转向，避免正对石头左右摇摆。
export function spawn(player, view, dx, dz) {
  const { radius, spawnMargin } = C.enemy
  const scale = Math.min(
    (view.width / 2 + spawnMargin) / Math.abs(dx),
    (view.depth / 2 + spawnMargin) / Math.abs(dz),
  )
  return { x: player.x + dx * scale, z: player.z + dz * scale, radius, side: dx >= 0 ? 1 : -1 }
}

export function newGame(view) {
  const player = {
    x: 0, z: 0, radius: C.player.radius, health: C.player.health,
    angle: Math.atan2(...C.view.initialAim), immune: 0, cooldown: 0,
  }
  const enemies = C.enemy.formation.map(([u, v]) => {
    const x = u * view.width / 2, z = v * view.depth / 2
    const enemy = spawn(player, view, x, z)
    enemy.entry = { dx: x - enemy.x, dz: z - enemy.z }
    return enemy
  })
  return {
    player, enemies, shots: [], hits: [], score: 0,
    entryTime: 0, spawnIn: C.enemy.interval, started: false, over: false,
  }
}

function movePlayer(game, input, dt) {
  const p = game.player
  const distance = C.player.speed * dt / (Math.hypot(input.x, input.z) || 1)
  p.x += input.x * distance
  p.z += input.z * distance
  pushOut(p, nearbyStones(p.x, p.z, p.radius))
  p.immune = Math.max(0, p.immune - dt)
  p.cooldown = Math.max(0, p.cooldown - dt)
  if (input.fire && !p.cooldown) {
    const dx = Math.sin(p.angle), dz = Math.cos(p.angle)
    game.shots.push({
      x: p.x + dx * C.shot.offset, z: p.z + dz * C.shot.offset,
      dx, dz, radius: C.shot.radius, life: C.shot.lifetime,
    })
    p.cooldown = C.shot.interval
  }
}

function chase(game, view, dt) {
  const p = game.player
  game.spawnIn -= dt
  if (game.spawnIn <= 0) {
    game.spawnIn += C.enemy.interval
    if (game.enemies.length < C.enemy.maxCount) {
      const angle = Math.random() * Math.PI * 2
      game.enemies.push(spawn(p, view, Math.cos(angle), Math.sin(angle)))
    }
  }
  const limit = C.enemy.cullDistance * Math.max(view.width, view.depth)
  game.enemies = game.enemies.filter(e => {
    const dx = p.x - e.x, dz = p.z - e.z
    const distance = Math.hypot(dx, dz)
    if (distance > limit) return false
    moveEnemy(e, dx / (distance || 1), dz / (distance || 1), Math.min(C.enemy.speed * dt, distance))
    return true
  })
}

// 朝玩家前进 step 的距离。先移动，再由圆碰撞把机器人推回接触点；
// 正对石头时法线方向的位移会被完全抵消，机器人会停在原地不动，
// 所以把被抵消的那段路程补到石头切线方向，让它沿着石头边缘绕过去。
function moveEnemy(e, ux, uz, step) {
  const x0 = e.x, z0 = e.z
  e.x = x0 + ux * step
  e.z = z0 + uz * step
  pushOut(e, nearbyStones(e.x, e.z, e.radius))
  const px = e.x - x0 - ux * step, pz = e.z - z0 - uz * step
  const lost = step - Math.hypot(e.x - x0, e.z - z0)
  const push = Math.hypot(px, pz)
  if (lost <= 1e-6 || push <= 1e-6) return
  e.x += -pz / push * (e.side || 1) * lost
  e.z += px / push * (e.side || 1) * lost
  pushOut(e, nearbyStones(e.x, e.z, e.radius))
}

// 分离相交的圆，防止追击时所有敌人叠成一个。
function separate(a, b, share) {
  const dx = a.x - b.x, dz = a.z - b.z
  const d = Math.hypot(dx, dz)
  const penetration = a.radius + b.radius - d
  if (penetration <= 0) return
  const x = d ? dx / d * penetration : penetration
  const z = d ? dz / d * penetration : 0
  a.x += x * share
  a.z += z * share
  b.x -= x * (1 - share)
  b.z -= z * (1 - share)
}

function resolveContacts(game) {
  const { player, enemies } = game
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]
    for (let j = 0; j < i; j++) {
      if (overlaps(e, enemies[j])) separate(e, enemies[j], 0.5)
    }
    if (!overlaps(e, player)) continue
    separate(e, player, 1)
    if (player.immune > 0) continue
    player.health = Math.max(0, player.health - C.enemy.damage)
    player.immune = C.player.immunity
    game.over = player.health === 0
  }
  // 互相分离可能把机器人挤进石头，最后统一沿法线修正，玩家不会被推进石头。
  for (const e of enemies) pushOut(e, nearbyStones(e.x, e.z, e.radius))
}

function moveShots(game, dt) {
  game.shots = game.shots.filter(shot => {
    shot.x += shot.dx * C.shot.speed * dt
    shot.z += shot.dz * C.shot.speed * dt
    shot.life -= dt
    const index = game.enemies.findIndex(enemy => overlaps(shot, enemy))
    if (index < 0) return shot.life > 0
    const [enemy] = game.enemies.splice(index, 1)
    game.hits.push({ x: enemy.x, z: enemy.z, life: C.view.hitTime })
    game.score += C.enemy.points
    return false
  })
}

export function update(game, input, view, dt) {
  if (game.over) return
  if (input.aimX || input.aimZ) game.player.angle = Math.atan2(input.aimX, input.aimZ)
  if (input.x || input.z || input.fire) game.started = true
  if (!game.started) {
    const duration = C.enemy.entrySeconds
    const step = Math.min(dt, duration - game.entryTime)
    if (step <= 0) return
    game.entryTime += step
    for (const e of game.enemies) {
      e.x += e.entry.dx * step / duration
      e.z += e.entry.dz * step / duration
      pushOut(e, nearbyStones(e.x, e.z, e.radius))
    }
    return
  }
  game.hits = game.hits.filter(hit => (hit.life -= dt) > 0)
  movePlayer(game, input, dt)
  chase(game, view, dt)
  moveShots(game, dt)
  resolveContacts(game)
}
