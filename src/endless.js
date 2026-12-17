import { config as C } from './config.js'

const E = C.endless
export function nextType(stage) {
  const roll = Math.random()
  if (stage >= 2 && roll < E.heavyChance) return 'heavy'
  if (stage >= 1 && roll >= 1-E.fastChance) return 'fast'
  return 'normal'
}

export function updateEndless(g, dt) {
  const stage = Math.floor(g.score / E.threshold)
  g.supplyIn -= dt
  if (g.supplyIn <= 0) {
    g.supplyIn += E.supplyInterval
    const before = g.player.ammo
    g.player.ammo = Math.min(C.explosive.ammo, before + E.supply)
    g.notice = before === g.player.ammo ? '高爆弹已满' : '高爆弹 +' + (g.player.ammo-before)
    g.noticeTime = C.view.noticeTime
  }
  if (g.stage === stage) return
  g.stage = stage
  g.map = C.maps[stage % C.maps.length]
  g.interval = Math.max(E.minimum, E.interval / (1 + stage*E.rateStep))
  g.speedScale = Math.min(E.maxSpeed, 1 + stage*E.speedStep)
  g.spawnIn = Math.min(g.spawnIn, g.interval)
  g.notice = '进入' + C.mapNames[g.map] + ' · 难度 ' + (stage+1)
  g.noticeTime = C.view.noticeTime
  g.marks.length = 0
}
