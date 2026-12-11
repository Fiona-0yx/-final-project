import * as T from 'three'
import { builder } from './models.js'
import { config as C } from './config.js'

const size = C.view.tileSize
function randomSequence() {
  let seed = 73
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

function sand() {
  const random = randomSequence()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#efbd7c'
  ctx.fillRect(0,0,2048,2048)
  ctx.translate(1024,1024)
  ctx.scale(2048/size,2048/size)
  function patch(x,z,r,c) {
    ctx.fillStyle = c
    ctx.beginPath()
    for (let i=0; i<9; i++) {
      const a = i * Math.PI * 2/9
      const d = r*(.55+random()*.55)
      ctx.lineTo(x+Math.cos(a)*d,z+Math.sin(a)*d*.71)
    }
    ctx.fill()
  }
  for (let i=0;i<150;i++) {
    const r = .6+random()*2.8
    patch((random()-.5)*(size-2*r),(random()-.5)*(size-2*r),r,
      i%2 ? '#da8e421f' : '#ffe0a530')
  }
  // 沙地上的履带印与褪色圆形标线，均为平面纹理。
  ctx.save()
  ctx.rotate(-.58)
  ctx.fillStyle = '#b4733a41'
  for (let i=-58;i<59;i++) {
    const z = i*.27
    ctx.globalAlpha = Math.min(1,(59-Math.abs(i))/13) * (.65+random()*.35)
    for (const s of [-1,1]) ctx.fillRect(-7+s*.63 + .85*Math.sin(z*.29), z, .43,.16)
  }
  ctx.restore()
  ctx.strokeStyle = '#fff0bdad'
  ctx.fillStyle = '#fff0bdad'
  ctx.lineWidth = .12
  for (let i=0;i<4;i++) {
    ctx.rotate(Math.PI/2)
    ctx.beginPath()
    ctx.arc(0,0,3.65,.115,Math.PI/2-.115)
    ctx.stroke()
    ctx.fillRect(-.07,3.27,.14,.78)
    for (const s of [-1,1]) ctx.fillRect(s*.27-.045,3.54,.09,.24)
  }
  for (let i=0;i<4400;i++) {
    const r = random()**3 * .105+.014
    patch((random()-.5)*size,(random()-.5)*size,r, i%3 ? '#be753945' : '#ffedb780')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

function scenery() {
  const rand = randomSequence()
  const { add, tube, box, finish } = builder()
  function stone(x,z,r,h,red) {
    const color = red ? 0xc36a41 : 0xdb9258
    const a = rand()*Math.PI
    tube(color,x,h*.4,z,r*.86,r,h*.85,7,a)
    tube(red ? 0xe48850 : 0xf0ac68,x,h*.88,z,r*.66,r*.86,h*.19,7,a)
  }
  function cactus(x,z,h) {
    const r = h*.128
    const green = 0x519456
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
  }
  function grass(x,z,r) {
    for (let i=-2;i<=2;i++)
      add(new T.ConeGeometry(r*.19,r*(.7+rand()*.5),4), i%2?0xc68c35:0xfad768,
        x+i*r*.16, r*.33,z+(rand()-.5)*r,0,-i*.45,rand()-.5)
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
  return finish()
}

export function terrain(scene) {
  const map = sand()
  const floor = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshLambertMaterial({ map }))
  floor.rotation.x = -Math.PI/2
  floor.renderOrder = -2
  floor.receiveShadow = true
  scene.add(floor)
  const props = scenery()
  props.renderOrder = -2
  const tiles = []
  return (p,view) => {
    const nx = Math.ceil((view.width/2+4)/size), nz = Math.ceil((view.depth/2+4)/size)
    const x = Math.round(p.x/size)*size, z = Math.round(p.z/size)*size
    floor.position.set(x,0,z)
    floor.scale.set((nx*2+1)*size,(nz*2+1)*size,1)
    map.repeat.set(nx*2+1,nz*2+1)
    let n = 0
    for (let i=-nx;i<=nx;i++) for (let j=-nz;j<=nz;j++) {
      if (!tiles[n]) {
        tiles[n] = props.clone()
        scene.add(tiles[n])
      }
      tiles[n++].position.set(x+i*size,0,z+j*size)
    }
    tiles.forEach((tile,i) => { tile.visible = i<n })
  }
}
