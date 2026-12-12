import { config as C } from './config.js'

// 装饰物按 tileSize 见方的图块无限重复。这里只排布一块图块，
// 渲染和碰撞读取同一份布局，石头的碰撞体积就一定与模型对齐。
const size = C.view.tileSize

// 固定种子的伪随机序列：每次启动的布局完全一致。
export function randomSequence(seed = 73) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

const rand = randomSequence()

export const props = []

function stone(x, z, r, h, red) {
  props.push({ kind: 'stone', x, z, r, h, red, angle: rand() * Math.PI })
}

function cactus(x, z, h) {
  props.push({ kind: 'cactus', x, z, h })
}

// 草丛的每片叶子都由随机数决定高度、位置和倾角，一次算好供渲染读取，
// 顺序与随机序列的消耗保持一致，因此布局不会改变。
function grass(x, z, r) {
  const blades = []
  for (let i = -2; i <= 2; i++) {
    const h = r * (.7 + rand() * .5)
    const dz = (rand() - .5) * r
    blades.push({ i, x: x + i * r * .16, z: z + dz, h, roll: -i * .45, pitch: rand() - .5 })
  }
  props.push({ kind: 'grass', x, z, r, blades })
}

const groups = [
  [-12,-7,1.65],[-5,-10,.85],[9,-8,1.4],[15,-3,1.2],
  [-14,4,1.3],[-9,9,1.55],[1,10,.9],[11,7.5,1.7],
  [-18,-13,1.5],[17,15,1.1],[-7,16,1.4],[2,-16,1.3],[17,2,.9],
]
for (const [x,z,r] of groups) {
  stone(x,z,r,r*.84,true)
  stone(x+r*.84,z+r*.45,r*.61,r*.49,true)
  stone(x-r*.64,z+r*.71,r*.42,r*.35,false)
  cactus(x-r*1.22,z-.22,r*1.55)
  grass(x+r*1.42,z+.12,r*.58)
  grass(x-r*.29,z+r,r*.38)
}
for (let i=0;i<155;i++) {
  const x = (rand()-.5)*(size-1), z = (rand()-.5)*(size-1)
  if (Math.hypot(x,z)<4.4) continue
  if (i%4===0) grass(x,z,.31+rand()*.32)
  else {
    const r=.08+rand()*.19
    stone(x,z,r,r*.7,false)
    stone(x+r*1.8,z+r,r*.47,r*.37,false)
  }
}

// 只有明显高出地面的石头才有碰撞体积，零散的沙砾可以从上面开过去。
// inset 取七棱柱底面的内切半径：碰撞圆内切于石头可见轮廓，
// 既不会穿模，也不会在平边外留下一段看不见的墙。
export const stones = props
  .filter(p => p.kind === 'stone' && p.r >= C.obstacle.minRadius)
  .map(({ x, z, r }) => ({ x, z, r: r * C.obstacle.inset }))
