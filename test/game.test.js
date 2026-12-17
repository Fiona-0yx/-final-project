import test from 'node:test'
import assert from 'node:assert/strict'
import { config as C } from '../src/config.js'
import { groundView, nearbyStones, newGame, overlaps, spawn, update } from '../src/game.js'
import { props, stones } from '../src/scenery.js'
import { shoot, moveShots, launch } from '../src/weapons.js'
import { remaining, lineup, levelMap } from '../src/levels.js'
import { phaseOf, bossStep } from '../src/boss.js'
import { updateEndless } from '../src/endless.js'

const view = groundView(16/9)
const idle = { x:0, z:0, fire:false }
function advance(game, input, seconds) {
  for (let n=0; n<Math.round(seconds/C.step); n++) update(game,input,view,C.step)
}

function unit(type,x,z) {
  return Object.assign(spawn({x:0,z:0},view,0,1,type),{x,z})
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
const big = stones[0]

test('无尽模式和任意关卡均可直接初始化地图、进入战斗并开火', () => {
  assert.ok(Number.isFinite(C.view.menuFps) && C.view.menuFps > 0)
  const choices = [['endless',1], ...Array.from({length:15}, (_,i)=>['campaign',i+1])]
  for (const [mode,level] of choices) {
    const game = newGame(view,mode,level)
    assert.equal(game.mode,mode)
    assert.equal(game.level,level)
    assert.equal(game.map,level<=5 ? 'desert' : level<=10 ? 'grass' : 'snow')
    assert.ok(C.mapNames[game.map])
    assert.ok(game.enemies.length > 0)
    assert.ok(game.enemies.every(enemy=>C.units[enemy.type] && Number.isFinite(enemy.angle)))
    assert.equal(game.started,false)
    advance(game,idle,C.enemy.entrySeconds+.1)
    update(game,{ ...idle,fire:true,aimX:1,aimZ:0 },view,C.step)
    assert.equal(game.started,true)
    assert.equal(game.shots.length,1)
    assert.ok(Number.isFinite(game.shots[0].x))
    assert.equal(game.player.weapon,'normal')
  }
})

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
  g.enemies = [4,6].map(z=>unit('fast',0,z))
  update(g,{...idle,aimX:0,aimZ:1,fire:true},view,C.step)
  advance(g,idle,.4)
  assert.equal(g.score,C.units.fast.points)
  assert.equal(g.enemies.length,1)
  assert.equal(g.shots.length,0)
})

test('持续接触时按无敌时间扣血，死亡后冻结，重新开始清空状态', () => {
  for (let i=0;i<32;i++) {
    const g = newGame(view)
    g.started = true
    g.spawnIn = 999
    g.enemies = [unit('normal',Math.cos(i)*2,Math.sin(i)*2)]
    advance(g,idle,.6)
    assert.equal(g.player.health,C.player.health-C.units.normal.damage)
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

test('15 关按章节换图，兵种数量、当前敌人与待生成总数一致',()=>{
  assert.equal(C.levels.length,15)
  for (let level=1;level<=15;level++) {
    const g=newGame(view,'campaign',level)
    assert.equal(levelMap(level),level<=5 ? 'desert' : level<=10 ? 'grass' : 'snow')
    const types=[...g.enemies.map(e=>e.type),...g.queue]
    assert.deepEqual(types,lineup(level))
    assert.deepEqual(['normal','fast','heavy','boss'].map(t=>types.filter(u=>u===t).length),C.levels[level-1])
    assert.equal(types.includes('fast'),level>=6)
    assert.equal(types.includes('heavy'),level>=11)
    assert.equal(types.includes('boss'),level===15)
    assert.equal(remaining(g),types.length)
    assert.equal(g.player.health,100)
    assert.equal(g.player.ammo,30)
    assert.ok(g.interval>0)
  }
})

test('普通弹和高爆弹的直击伤害及各兵种耐久',()=>{
  for (const [type,hp] of Object.entries({normal:2,fast:1,heavy:3,boss:100})) {
    for (const [weapon,damage] of [['normal',1],['he',1.5]]) {
      const g=newGame(view)
      const target=unit(type,0,5)
      g.enemies=[target]
      g.player.angle=0
      for (let i=1;i<=Math.ceil(hp/damage);i++) {
        // 最终 Boss 的击杀次数单独验证普通弹，避免假设额外补给。
        if (weapon==='he' && !g.player.ammo) break
        g.player.cooldown=0
        shoot(g,{fire:true,weapon},C.step)
        for(let j=0;j<25;j++) moveShots(g,C.step)
        assert.equal(target.hp,Math.max(0,hp-i*damage))
        assert.equal(g.enemies.length,Number(target.hp>0))
      }
    }
  }
})

test('射速为每秒 4 发和 2 发，高爆弹耗尽后自动切回无限普通弹',()=>{
  for (const [weapon,count] of [['normal',4],['he',2]]) {
    const g=newGame(view)
    for (let i=0;i<120;i++) shoot(g,{fire:true,weapon},C.step)
    assert.equal(g.shots.length,count)
    assert.equal(g.player.ammo,weapon==='he'?28:30)
  }
  const g=newGame(view)
  g.player.ammo=1
  shoot(g,{fire:true,weapon:'toggle'},C.step)
  assert.equal(g.player.ammo,0)
  assert.equal(g.player.weapon,'normal')
  for (let i=0;i<60;i++) shoot(g,{fire:true,weapon:'he'},C.step)
  assert.deepEqual(g.shots.map(s=>s.kind),['he','normal'])
})

test('高爆弹只对旁边的单位造成一次溅射，不重复伤害直接目标',()=>{
  const g=newGame(view)
  const center=unit('heavy',0,5),near=unit('fast',1.6,5),far=unit('fast',5,5)
  g.enemies=[center,near,far]
  g.player.angle=0
  shoot(g,{weapon:'he',fire:true},C.step)
  for(let i=0;i<25;i++)moveShots(g,C.step)
  assert.deepEqual([center.hp,near.hp,far.hp],[1.5,0,1])
  assert.equal(g.score,100)
  assert.equal(g.player.health,100)
})

test('重型兵先蓄力再开火，炮弹能命中玩家或中途的友军，发射者免疫',()=>{
  const g=newGame(view)
  g.started=true
  g.spawnIn=1000
  const h=unit('heavy',0,-6)
  g.enemies=[h]
  h.reload=0
  advance(g,idle,.25)
  assert.equal(h.attack.kind,'heavy')
  assert.equal(g.shots.length,0)
  advance(g,idle,1.25)
  assert.equal(g.player.health,85)
  assert.equal(h.hp,3)
  const friend=unit('fast',0,-3)
  g.enemies.push(friend)
  launch(g,h,0,'heavy',C.heavy.bullet)
  for (let i=0;i<120;i++) moveShots(g,C.step)
  assert.equal(friend.hp,0)
  assert.equal(h.hp,3)
  assert.equal(g.player.health,85)
  assert.equal(g.shots.length,0)
})

test('无尽模式每 3000 分换图并提速，补给封顶且切图保留玩家状态',()=>{
  const g=newGame(view)
  g.player.health=63
  g.player.ammo=13
  updateEndless(g,29.99)
  assert.equal(g.player.ammo,13)
  updateEndless(g,.02)
  assert.equal(g.player.ammo,23)
  updateEndless(g,30)
  assert.equal(g.player.ammo,30)
  for(const [score,map] of [[3000,'grass'],[6000,'snow'],[9000,'desert']]) {
    const before=g.interval
    g.score=score
    updateEndless(g,C.step)
    assert.equal(g.map,map)
    assert.ok(g.interval<before)
    assert.equal(g.player.health,63)
  }
})

test('雪原履带和脚印至少保留三秒，淡出后清除，沙漠没有积雪痕迹',()=>{
  const g=newGame(view,'campaign',11)
  advance(g,idle,1.3)
  assert.ok(g.marks.some(m=>m.type==='heavy'))
  g.enemies=[]
  g.spawnIn=1000
  advance(g,{x:1,z:0},.5)
  const track=g.marks.findLast(m=>!m.type)
  assert.ok(track)
  advance(g,idle,3.1)
  assert.ok(g.marks.includes(track))
  advance(g,idle,1.6)
  assert.equal(g.marks.length,0)
  const desert=newGame(view)
  advance(desert,{x:1,z:0},1)
  assert.equal(desert.marks.length,0)
})

test('Boss 的三阶段攻击按预警锁定，扇形、全屏三轮弹幕和区域爆炸生效',()=>{
  const g=newGame(view,'campaign',15), boss=g.enemies[0]
  boss.x=0
  boss.z=-7
  function prepare(hp,kind) {
    boss.hp=hp
    boss.reload=0
    g.shots=[]
    bossStep(g,boss,C.step,true)
    assert.equal(boss.attack.kind,kind)
    assert.equal(g.shots.length,0)
  }
  prepare(100,'cannon')
  g.player.x=5
  bossStep(g,boss,1.2,true)
  assert.equal(g.shots[0].dx,0)
  assert.equal(g.shots[0].damage,35)
  prepare(71,'fan')
  bossStep(g,boss,1,true)
  assert.equal(g.shots.length,7)
  prepare(70,'barrage')
  assert.equal(phaseOf(boss),1)
  for(let i=0;i<3;i++) bossStep(g,boss,1.3,true)
  assert.equal(g.shots.length,60)
  assert.notEqual(g.shots[0].dx,g.shots[20].dx)
  prepare(30,'bombs')
  assert.equal(phaseOf(boss),2)
  assert.equal(boss.attack.zones.length,6)
  bossStep(g,boss,1.7,true)
  assert.equal(g.player.health,78)
})

test('待生成敌人阻止提前胜利，击败最后一名敌人后锁定结算',()=>{
  const g=newGame(view,'campaign',15)
  g.started=true
  g.enemies=[]
  advance(g,idle,.1)
  assert.ok(!g.won)
  g.queue=[]
  const boss=unit('boss',0,5)
  boss.hp=1
  g.enemies=[boss]
  advance(g,{...idle,aimX:0,aimZ:1,fire:true},.3)
  assert.equal(g.won,true)
  assert.equal(g.score,C.units.boss.points)
  const before=structuredClone(g)
  advance(g,{x:1,z:0,fire:true},1)
  assert.deepEqual(g,before)
})

test('跑远的残血敌人保留生命值从视野外返回',()=>{
  const g=newGame(view,'campaign',3)
  g.started=true
  const e=g.enemies[0]
  e.hp=1
  e.x=-1000
  const count=remaining(g)
  update(g,idle,view,C.step)
  assert.equal(e.hp,1)
  assert.ok(e.x>view.width/2)
  assert.equal(remaining(g),count)
})

test('固定输入逐关实战，15 关均可清场且最终战会经历四种攻击',t=>{
  let seed
  t.mock.method(Math,'random',()=> (seed=seed*16807%2147483647)/2147483647)
  const camera = groundView(1.6)
  const attacks = new Set()
  for (let level=1;level<=C.levels.length;level++) {
    seed=1234
    const g=newGame(camera,'campaign',level)
    for (let i=0;i<180;i++) update(g,idle,camera,C.step)
    // 只发送正常移动和瞄准指令，不修改游戏状态。
    const p=g.player
    const dist=e=>(e.x-p.x)**2+(e.z-p.z)**2
    for (let tick=0;tick<90/C.step && !g.over && !g.won;tick++) {
      const target=g.enemies.reduce((best,e)=>!best||dist(e)<dist(best)?e:best,null)
      const boss=g.enemies.find(e=>e.type==='boss')
      if (boss?.attack) attacks.add(boss.attack.kind)
      const dir=Math.floor(tick/(level===15 ? 324 : 142))%4
      update(g,{
        x:[1,0,-1,0][dir], z:[0,1,0,-1][dir], fire:!!target,
        aimX:target ? target.x-p.x : 0, aimZ:target ? target.z-p.z : 0,
      },camera,C.step)
    }
    assert.equal(g.won,true,'第 '+level+' 关未完成')
    assert.equal(remaining(g),0)
  }
  assert.deepEqual(attacks,new Set(['cannon','fan','barrage','bombs']))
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
    return { ...unit('normal',big.x+Math.cos(a)*5,big.z+Math.sin(a)*5), side:i%2?1:-1 }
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

test('草原和雪原没有沙漠石头的隐形碰撞', () => {
  for (const level of [6,11]) {
    const g = newGame(view,'campaign',level)
    g.spawnIn = 1e9
    g.enemies = []
    g.player.x = big.x - 3
    g.player.z = big.z
    advance(g,{x:1,z:0},1)
    assert.ok(Math.abs(g.player.x-(big.x-3+C.player.speed)) < 1e-8)
    assert.equal(g.player.z,big.z)
  }
})
