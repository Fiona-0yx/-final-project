import * as T from 'three'
import { builder } from '../models.js'
import { props } from '../scenery.js'

// 按 scenery.js 的布局数据摆出装饰物：石头、仙人掌和草丛。
// 石头的碰撞体积同样取自这份数据，模型与判定因此不会错位。
export function desert() {
  const { add, tube, box, finish } = builder()
  for (const p of props) {
    if (p.kind === 'stone') {
      const color = p.red ? 0xc36a41 : 0xdb9258
      tube(color,p.x,p.h*.4,p.z,p.r*.86,p.r,p.h*.85,7,p.angle)
      tube(p.red ? 0xe48850 : 0xf0ac68,p.x,p.h*.88,p.z,p.r*.66,p.r*.86,p.h*.19,7,p.angle)
    } else if (p.kind === 'cactus') {
      const { x, z, h } = p, r = h*.128, green = 0x519456
      tube(green,x,h*.49,z,r*.92,r,h*.98,7)
      tube(0x85b959,x,h,z,r*.59,r*.93,r*.68,7)
      for (const s of [-1,1]) {
        const y = h*(s===1?.36:.55)
        const dx = s*r*1.72
        box(green,x+dx*.65,y,z,r*1.95,r*1.32,r*1.28,0,s*.25)
        tube(0x65a64e,x+dx,y+h*.128,z,r*.59,r*.78,h*.29,7)
        tube(0x94c45b,x+dx,y+h*.28,z,r*.39,r*.6,r*.46,7)
      }
      tube(0xf76139,x+r*.4,h+r*.55,z,r*.34,r*.28,r*.52,5)
    } else {
      for (const b of p.blades)
        add(new T.ConeGeometry(p.r*.19,b.h,4), b.i%2 ? 0xc68c35 : 0xfad768,
          b.x,p.r*.33,b.z,0,b.roll,b.pitch)
    }
  }
  return finish()
}

