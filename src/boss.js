import { config as C } from './config.js'
import { effect, hurtPlayer, launch, overlaps } from './weapons.js'

const B = C.boss
const tau = Math.PI*2

export function phaseOf(boss) {
  return B.phases.filter(fraction => boss.hp <= C.units.boss.health * fraction).length
}

function prepare(game,boss) {
  const phase = phaseOf(boss)
  if (phase !== boss.phase) {
    boss.phase = phase
    boss.turn = 0
  }
  const pattern = B.patterns[phase]
  const kind = pattern[boss.turn++ % pattern.length]
  const spec = B[kind]
  const p = game.player
  const angle = Math.atan2(p.x-boss.x,p.z-boss.z)
  const attack = { kind, angle, time:spec.windup, wave:0, zones:[] }
  if (kind === 'bombs') {
    const offset = Math.random()*tau
    for (let i=0; i<spec.count; i++) {
      const a = offset + i*tau/(spec.count-1)
      const d = i === 0 ? 0 : spec.spread
      attack.zones.push({ x:p.x+d*Math.sin(a), z:p.z+d*Math.cos(a), radius:spec.radius })
    }
  }
  boss.attack = attack
}

// 预警开始时锁定方向或落点，预警期间不追踪玩家。
export function bossStep(game,boss,dt,canAttack) {
  if (!boss.attack) {
    boss.reload -= dt
    if (canAttack && boss.reload <= 0) prepare(game,boss)
    return
  }
  const a = boss.attack
  a.time -= dt
  if (a.time > 0) return
  const spec = B[a.kind]
  if (a.kind === 'bombs') {
    for (const zone of a.zones) {
      if (overlaps(zone,game.player)) hurtPlayer(game,spec.damage)
      effect(game,zone,zone.radius)
    }
  } else {
    for (let i=0; i<(spec.count ?? 1); i++) {
      let angle = a.angle
      if (a.kind === 'fan') angle += (i/(spec.count-1)-.5)*spec.arc
      if (a.kind === 'barrage') angle += i*tau/spec.count + a.wave*spec.rotation
      launch(game,boss,angle,a.kind,spec,boss.radius*.86)
    }
    if (a.kind === 'barrage' && ++a.wave < spec.waves) {
      a.time = spec.interval
      return
    }
  }
  boss.attack = null
  boss.reload = B.rest[phaseOf(boss)]
}
