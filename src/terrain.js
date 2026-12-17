import * as T from 'three'
import { desert } from './maps/desert.js'
import { grassland } from './maps/grassland.js'
import { snowfield, winter } from './maps/snow.js'
import { config as C } from './config.js'
import { randomSequence } from './scenery.js'

const size = C.view.tileSize

function surface(name) {
  const random = randomSequence()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const palette = {
    desert:['#efbd7c','#da8e421f','#ffe0a530','#be753945','#ffedb780'],
    grass:['#96c75f','#48964930','#d2ea763b','#4d873e70','#f5f88788'],
    snow:['#cbe2f8','#95c8ee45','#ffffff70','#70b7e342','#ffffffdb'],
  }[name]
  ctx.fillStyle = palette[0]
  ctx.fillRect(0,0,1024,1024)
  ctx.translate(512,512)
  ctx.scale(1024/size,1024/size)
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
      i%2 ? palette[1] : palette[2])
  }
  // 沙地上的履带印与褪色圆形标线，均为平面纹理。
  ctx.save()
  ctx.rotate(-.58)
  ctx.fillStyle = '#b4733a41'
  for (let i=-58;name==='desert' && i<59;i++) {
    const z = i*.27
    ctx.globalAlpha = Math.min(1,(59-Math.abs(i))/13) * (.65+random()*.35)
    for (const s of [-1,1]) ctx.fillRect(-7+s*.63 + .85*Math.sin(z*.29), z, .43,.16)
  }
  ctx.restore()
  ctx.strokeStyle = ctx.fillStyle = name === 'desert' ? '#fff0bdad' : '#ffffff80'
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
    patch((random()-.5)*size,(random()-.5)*size,r, i%3 ? palette[3] : palette[4])
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

function buildMap(scene,name) {
  const root = new T.Group()
  scene.add(root)
  const map = surface(name)
  const floor = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshLambertMaterial({ map }))
  floor.rotation.x = -Math.PI/2
  floor.renderOrder = -3
  floor.receiveShadow = true
  root.add(floor)
  const rand = randomSequence()
  const layers = name === 'grass' ? grassland(rand) : [name === 'snow' ? snowfield(rand) : desert()]
  layers[0].renderOrder = -2
  const tiles = []
  const weather = name === 'snow' && winter(root)
  function draw(g,view) {
    const p = g.player
    const nx = Math.ceil((view.width/2+4)/size), nz = Math.ceil((view.depth/2+4)/size)
    const x = Math.round(p.x/size)*size, z = Math.round(p.z/size)*size
    floor.position.set(x,0,z)
    floor.scale.set((nx*2+1)*size,(nz*2+1)*size,1)
    map.repeat.set(nx*2+1,nz*2+1)
    let n = 0
    for (let i=-nx;i<=nx;i++) for (let j=-nz;j<=nz;j++) {
      const tx = x+i*size, tz = z+j*size
      if (Math.abs(tx-p.x) > (size+view.width)/2+4 || Math.abs(tz-p.z) > (size+view.depth)/2+5) continue
      for (const layer of layers) {
        if (!tiles[n]) {
          tiles[n] = layer.clone()
          root.add(tiles[n])
        }
        tiles[n++].position.set(tx,0,tz)
      }
    }
    tiles.forEach((tile,i) => { tile.visible = i<n })
    if (weather) weather(g,view)
  }
  return {root,draw}
}

export function terrain(scene) {
  const cache = new Map()
  return (game,view) => {
    if (!cache.has(game.map)) cache.set(game.map,buildMap(scene,game.map))
    for (const [name, map] of cache) map.root.visible = game.map === name
    cache.get(game.map).draw(game,view)
  }
}
