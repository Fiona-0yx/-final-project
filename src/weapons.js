import { config as C } from './config.js'

export const overlaps = (a,b) => (a.x-b.x)**2 + (a.z-b.z)**2 <= (a.radius+b.radius)**2

export function effect(game, at, radius = 0) {
  const duration = radius ? C.view.burstTime : C.view.hitTime
  game.hits.push({ x:at.x, z:at.z, radius, duration, life:duration })
}

export function hurtPlayer(game, damage) {
  const p = game.player
  if (p.immune > 0) return
  p.health = Math.max(0, p.health-damage)
  p.immune = C.player.immunity
  if (!p.health) game.over = true
}

export function launch(game, source, angle, kind, spec, offset = 0) {
  const dx = Math.sin(angle), dz = Math.cos(angle)
  game.shots.push({
    x: source.x + dx*offset, z: source.z + dz*offset, dx, dz, kind, source,
    speed: spec.speed, damage: spec.damage, radius: spec.radius, life: spec.lifetime,
  })
}

export function shoot(game, input, dt) {
  const p = game.player
  if (input.weapon) {
    const requested = input.weapon === 'toggle' ? (p.weapon === 'normal' ? 'he' : 'normal') : input.weapon
    p.weapon = p.ammo ? requested : 'normal'
  }
  p.cooldown = Math.max(0,p.cooldown-dt)
  if (!input.fire || p.cooldown > 1e-8) return
  const he = p.weapon === 'he'
  const spec = he ? { ...C.shot, damage: C.shot.damage*C.explosive.damageFactor } : C.shot
  launch(game,p,p.angle,p.weapon,spec,C.shot.offset)
  p.cooldown = C.shot.interval * (he ? C.explosive.intervalFactor : 1)
  if (he && --p.ammo === 0) {
    p.weapon = 'normal'
    game.notice = '高爆弹耗尽 · 已切换普通弹'
    game.noticeTime = C.view.noticeTime
  }
}

function damageEnemy(game, enemy, damage) {
  if (enemy.hp <= 0) return
  enemy.hp = Math.max(0, enemy.hp-damage)
  enemy.flash = C.view.flashTime
  if (enemy.hp === 0) {
    game.score += C.units[enemy.type].points
    effect(game, enemy, enemy.type === 'boss' ? C.units.boss.radius : 0)
  }
}

export function moveShots(game,dt) {
  game.shots = game.shots.filter(s => {
    s.x += s.dx*s.speed*dt
    s.z += s.dz*s.speed*dt
    s.life -= dt
    const hostile = s.source !== game.player
    if (hostile && overlaps(s,game.player)) {
      hurtPlayer(game,s.damage)
      effect(game,s)
      return false
    }
    // 重型炮弹对除发射者外的所有敌人生效。Boss 弹幕只攻击玩家。
    if (hostile && s.kind !== 'heavy') return s.life > 0
    const target = game.enemies.find(e => e !== s.source && e.hp > 0 && overlaps(e,s))
    if (!target) return s.life > 0
    damageEnemy(game,target,hostile ? C.heavy.bullet.friendlyDamage : s.damage)
    if (s.kind === 'he') {
      const blast = { x:s.x, z:s.z, radius:C.explosive.radius }
      effect(game,s,blast.radius)
      for (const other of game.enemies) {
        if (other !== target && overlaps(blast,other)) damageEnemy(game,other,C.explosive.splash)
      }
    } else if (target.hp) effect(game,s)
    return false
  })
  game.enemies = game.enemies.filter(e => e.hp > 0)
}
