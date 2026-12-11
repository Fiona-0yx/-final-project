import test from 'node:test'
import assert from 'node:assert/strict'
import { config as C } from '../src/config.js'
import { groundView, newGame, overlaps, spawn, update } from '../src/game.js'

const view = groundView(16/9)
const idle = { x:0, z:0, fire:false }
function advance(game, input, seconds) {
  for (let n=0; n<Math.round(seconds/C.step); n++) update(game,input,view,C.step)
}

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
