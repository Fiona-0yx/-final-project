import { config as C } from './config.js'
import { stones } from './scenery.js'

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
export function pushOut(body) {
  const list = nearbyStones(body.x, body.z, body.radius)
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

// 朝玩家前进 step 的距离。先移动，再由圆碰撞把机器人推回接触点；
// 正对石头时法线方向的位移会被完全抵消，机器人会停在原地不动，
// 所以把被抵消的那段路程补到石头切线方向，让它沿着石头边缘绕过去。
export function moveAroundStones(e, ux, uz, step) {
  const x0 = e.x, z0 = e.z
  e.x = x0 + ux * step
  e.z = z0 + uz * step
  pushOut(e)
  const px = e.x - x0 - ux * step, pz = e.z - z0 - uz * step
  const lost = step - Math.hypot(e.x - x0, e.z - z0)
  const push = Math.hypot(px, pz)
  if (lost <= 1e-6 || push <= 1e-6) return
  e.x += -pz / push * (e.side || 1) * lost
  e.z += px / push * (e.side || 1) * lost
  pushOut(e)
}
