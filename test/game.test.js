import test from 'node:test'
import assert from 'node:assert/strict'
import { config as C } from '../src/config.js'
import { groundView, nearbyStones, newGame, overlaps, spawn, update } from '../src/game.js'
import { props, stones } from '../src/scenery.js'

const view = groundView(16/9)
const idle = { x:0, z:0, fire:false }
function advance(game, input, seconds) {
  for (let n=0; n<Math.round(seconds/C.step); n++) update(game,input,view,C.step)
}
// 单独跑一局：不刷怪、不受伤害，方便观察玩家与石头的关系。
function arena() {
  const game = newGame(view)
  game.started = true
  game.spawnIn = 1e9
  game.enemies = []
  return game
}
// 圆与石头表面重叠的深度，0 表示刚好贴在表面。
function penetration(body) {
  return nearbyStones(body.x, body.z, body.radius).reduce((worst, stone) =>
    Math.max(worst, stone.r + body.radius - Math.hypot(body.x - stone.x, body.z - stone.z)), 0)
}
const step = C.player.speed * C.step
const big = stones[0]                       // 半径最大的主石，其他石头都离得很远

test('初始敌人和后续敌人在不同宽高比下均从视野外生成', () => {
  for (const ratio of [9/16,1,16/9,21/9]) {
    const camera = groundView(ratio)
    const g = newGame(camera)
    const outside = e => Math.abs(e.x-g.player.x)>camera.width/2+e.radius ||
                         Math.abs(e.z-g.player.z)>camera.depth/2+e.radius
    assert.ok(g.enemies.every(outside))
    g.player.x = 15
    g.player.z = -48
    for (let i=0;i<360;i++) {
      const a = i*Math.PI/180
      assert.ok(outside(spawn(g.player,camera,Math.sin(a),Math.cos(a))))
    }
  }
})

test('未操作时敌人进场后等待，游戏开始后向玩家靠近', () => {
  const g = newGame(view)
  advance(g,idle,2)
  const e = g.enemies[0]
  const distance = () => Math.hypot(e.x,e.z)
  const before = distance()
  advance(g,idle,10)
  assert.equal(distance(),before)
  assert.equal(g.player.health,C.player.health)
  advance(g,{ ...idle,fire:true,aimX:1 },.5)
  assert.ok(distance()<before)
})

test('斜向移动与单轴移动速度相同且只更新 XZ', () => {
  const g = newGame(view)
  advance(g,{x:1,z:-1},1)
  assert.ok(Math.abs(Math.hypot(g.player.x,g.player.z)-C.player.speed)<1e-8)
  assert.equal(g.player.x,-g.player.z)
  assert.equal(g.player.y,undefined)
})

test('两圆相切时命中，分开时不命中', () => {
  const a = { x:0,z:0,radius:1 }
  assert.ok(overlaps(a,{ x:3,z:4,radius:4 }))
  assert.ok(!overlaps(a,{ x:3,z:4.001,radius:4 }))
})

test('瞄准后单次射击只消灭一个敌人并计一次分', () => {
  const g = newGame(view)
  g.enemies = [4,6].map(z=>({x:0,z,radius:C.enemy.radius}))
  update(g,{...idle,aimX:0,aimZ:1,fire:true},view,C.step)
  advance(g,idle,.4)
  assert.equal(g.score,C.enemy.points)
  assert.equal(g.enemies.length,1)
  assert.equal(g.shots.length,0)
})

test('持续接触时按无敌时间扣血，死亡后冻结，重新开始清空状态', () => {
  for (let i=0;i<32;i++) {
    const g = newGame(view)
    g.started = true
    g.spawnIn = 999
    g.enemies = [{x:Math.cos(i)*2,z:Math.sin(i)*2,radius:C.enemy.radius}]
    advance(g,idle,.6)
    assert.equal(g.player.health,C.player.health-C.enemy.damage)
    advance(g,idle,12)
    assert.equal(g.player.health,0)
    assert.ok(g.over)
    const saved = structuredClone(g)
    advance(g,{x:1,z:0,fire:true},1)
    assert.deepEqual(g,saved)
  }
  const fresh = newGame(view)
  assert.equal(fresh.score,0)
  assert.equal(fresh.player.health,C.player.health)
  assert.equal(fresh.shots.length,0)
  assert.equal(fresh.over,false)
})

test('出生点不在石头里，石头碰撞圆内切于可见轮廓', () => {
  assert.equal(penetration(newGame(view).player),0)
  for (const stone of stones) {
    const visual = props.find(p => p.kind === 'stone' && p.x === stone.x && p.z === stone.z)
    assert.ok(stone.r > 0 && stone.r < visual.r)
  }
})

test('正面撞上石头会停在表面，停稳后不再移动', () => {
  const g = arena()
  g.player.x = big.x - 4.5
  g.player.z = big.z
  advance(g,{x:1,z:0,fire:false},2)
  const distance = Math.hypot(g.player.x-big.x,g.player.z-big.z)
  assert.ok(Math.abs(distance-(big.r+g.player.radius)) < 1e-9)  // 正好贴住表面
  const stopped = { x:g.player.x, z:g.player.z }
  advance(g,{x:1,z:0,fire:false},1)
  assert.ok(Math.hypot(g.player.x-stopped.x,g.player.z-stopped.z) < 1e-9)  // 不会一点点往前挤
})

test('从任何方向都穿不过石头', () => {
  for (let i=0;i<16;i++) {
    const a = i*Math.PI/8, ux = Math.cos(a), uz = Math.sin(a)
    const g = arena()
    g.player.x = big.x - ux*4.5
    g.player.z = big.z - uz*4.5
    assert.equal(penetration(g.player),0)             // 起点不能落在别的石头里
    for (let n=0;n<240;n++) {
      update(g,{x:ux,z:uz,fire:false},view,C.step)
      assert.ok(penetration(g.player) < 1e-9)
    }
    assert.ok(penetration(g.player) < 1e-9)           // 终点也不能停在石头里
  }
})

test('贴着石头滑动时位移连续，不会瞬移也不会来回抖', () => {
  let passed = 0
  for (let o=-8;o<=8;o++) {
    const offset = o*.2
    const g = arena()
    g.player.x = big.x - 6
    g.player.z = big.z + offset
    let previous = null, stopped = false
    for (let n=0;n<400;n++) {
      const from = { x:g.player.x, z:g.player.z }
      update(g,{x:1,z:0,fire:false},view,C.step)
      const move = { x:g.player.x-from.x, z:g.player.z-from.z }
      const length = Math.hypot(move.x,move.z)
      const touching = nearbyStones(g.player.x,g.player.z,g.player.radius).length > 0
      assert.ok(length <= step+1e-4)                  // 没有瞬移（只允许贴边投影的微小误差）
      assert.ok(penetration(g.player) < 1e-9)         // 没有穿模
      if (length <= 1e-9) { if (touching) stopped = true }
      else {
        assert.ok(!stopped,`offset=${offset.toFixed(1)} 在石头边停下后仍在抖动`)
        if (touching && previous) {
          assert.ok(previous.x*move.x + previous.z*move.z >= -1e-12)  // 位移方向不回弹
        }
      }
      previous = touching ? move : null
    }
    if (g.player.x > big.x+1) passed++                // 顺着边缘滑了过去
  }
  assert.ok(passed >= 10)                             // 大部分方向都能平滑地滑过石头
})

test('被石头挡住后反向移动能立刻离开，不会粘住', () => {
  const g = arena()
  g.player.x = big.x - 8
  g.player.z = big.z
  advance(g,{x:1,z:0,fire:false},3)
  const stopped = { x:g.player.x, z:g.player.z }
  assert.ok(Math.hypot(stopped.x-big.x,stopped.z-big.z) < big.r+g.player.radius+1e-6)
  update(g,{x:-1,z:0,fire:false},view,C.step)
  assert.ok(Math.hypot(g.player.x-stopped.x,g.player.z-stopped.z) > step*.99)
})

test('石头按图块重复，跨图块边界时碰撞集合与最近副本一致', () => {
  const size = C.view.tileSize, radius = C.player.radius
  for (let x=-size;x<=size;x+=2.5) {
    for (let z=-size;z<=size;z+=2.5) {
      const found = nearbyStones(x,z,radius).map(s => [s.x,s.z,s.r])
      const expected = []
      for (const stone of stones)
        for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
          const sx = stone.x+i*size, sz = stone.z+j*size
          if (Math.hypot(x-sx,z-sz) <= stone.r+radius) expected.push([sx,sz,stone.r])
        }
      assert.equal(found.length,expected.length,`(${x},${z}) 附近的石头数量不对`)
      for (const [sx,sz,r] of expected) {
        assert.ok(found.some(([fx,fz,fr]) => Math.abs(fx-sx)<1e-9 && Math.abs(fz-sz)<1e-9 && Math.abs(fr-r)<1e-9))
      }
    }
  }
})

test('机器人同样被石头挡住，任何时刻都不会穿模', () => {
  const g = newGame(view)
  g.started = true
  g.spawnIn = 1e9
  g.player.x = big.x
  g.player.z = big.z - 4
  g.player.health = Infinity                        // 只观察碰撞，不让战斗结束
  g.enemies = Array.from({length:12},(_,i) => {
    const a = i/12*Math.PI*2
    return { x:big.x+Math.cos(a)*5, z:big.z+Math.sin(a)*5, radius:C.enemy.radius, side:i%2?1:-1 }
  })
  let closest = Infinity
  for (let n=0;n<1200;n++) {
    update(g,idle,view,C.step)
    for (const e of g.enemies) assert.ok(penetration(e) < 1e-9)
    closest = Math.min(closest, ...g.enemies.map(e => Math.hypot(e.x-g.player.x,e.z-g.player.z)))
  }
  assert.ok(closest < 2)                            // 会绕开石头继续追击，而不是全被挡在外面
})

test('碎石和仙人掌仍然可以直接穿过', () => {
  const clear = p => nearbyStones(p.x-2,p.z,1).length === 0 && nearbyStones(p.x+2,p.z,1).length === 0
  const pebble = props.find(p => p.kind === 'stone' && p.r < C.obstacle.minRadius && clear(p))
  assert.ok(pebble)
  assert.equal(nearbyStones(pebble.x,pebble.z,0).length,0)
  const g = arena()
  g.player.x = pebble.x - 2
  g.player.z = pebble.z
  advance(g,{x:1,z:0,fire:false},1)
  assert.ok(g.player.x > pebble.x)                  // 不会被碎石挡住
})
