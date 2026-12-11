import * as T from 'three'
import { config as C } from './config.js'
import { tank, robot } from './models.js'
import { terrain } from './terrain.js'

function pool(scene, model) {
  const objects = []
  return (items, draw) => {
    items.forEach((item, i) => {
      if (!objects[i]) {
        objects[i] = model.clone()
        scene.add(objects[i])
      }
      draw(objects[i],item)
    })
    objects.forEach((obj,i) => { obj.visible = i < items.length })
  }
}

export function createRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera()
  const sun = new T.DirectionalLight(0xfff0d7, 2.12)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(C.view.shadowSize)
  sun.shadow.normalBias = .026
  sun.shadow.bias = -.00025
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xffdfcd, 1.73))
  const ground = terrain(scene)
  const hero = tank()
  const ring = new T.Mesh(new T.RingGeometry(1.06,1.14,64),
    new T.MeshBasicMaterial({color: 0x30edff}))
  ring.rotation.x = -Math.PI/2
  // 地形先画。清除深度后再画角色与弹道，避免无碰撞的装饰遮住它们。
  ring.renderOrder = -1
  ring.onBeforeRender = () => renderer.clearDepth()
  scene.add(hero,ring)
  const showEnemies = pool(scene,robot())
  const shot = new T.Mesh(new T.CapsuleGeometry(.126,.36,4,8),
    new T.MeshBasicMaterial({color:0xfffbab}))
  shot.geometry.rotateX(Math.PI/2)
  const showShots = pool(scene,shot)
  const burst = new T.Group()
  const spark = new T.Mesh(new T.BoxGeometry(.18,.18,.44), new T.MeshBasicMaterial({color:0xfff0a4}))
  for (let i=0;i<8;i++) {
    const piece = spark.clone()
    piece.rotation.y = i*Math.PI/4
    burst.add(piece)
  }
  const showHits = pool(scene, burst)

  function resize(view) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, C.camera.maxDpr))
    renderer.setSize(innerWidth, innerHeight, false)
    const w = view.width/2, h = view.height/2
    Object.assign(camera, {left:-w,right:w,top:h,bottom:-h, near:.1, far:C.camera.distance*3})
    camera.updateProjectionMatrix()
    const r = Math.hypot(w,view.depth/2)+3
    Object.assign(sun.shadow.camera,{ left:-r, right:r, top:r, bottom:-r, far:150 })
    sun.shadow.camera.updateProjectionMatrix()
  }

  function render(game,view) {
    const p = game.player, d = C.camera.distance
    camera.position.set(p.x, d*Math.sin(view.tilt), p.z+d*Math.cos(view.tilt))
    camera.lookAt(p.x,0,p.z)
    sun.target.position.set(p.x,0,p.z)
    sun.position.set(p.x-24,38,p.z-19)
    ground(p,view)
    hero.position.set(p.x,0,p.z)
    hero.rotation.y = p.angle
    ring.position.set(p.x,.025,p.z)
    ring.material.color.set(p.immune>0 ? 0xff472c : 0x30edff)
    showEnemies(game.enemies, (mesh,e) => {
      mesh.position.set(e.x,0,e.z)
      mesh.rotation.y = Math.atan2(p.x-e.x, p.z-e.z)
    })
    showShots(game.shots,(mesh,s) => {
      mesh.position.set(s.x,C.view.shotHeight,s.z)
      mesh.rotation.y = Math.atan2(s.dx,s.dz)
    })
    showHits(game.hits,(mesh,hit) => {
      const t = 1-hit.life/C.view.hitTime
      mesh.position.set(hit.x,C.view.shotHeight,hit.z)
      mesh.children.forEach(piece => {
        const a = piece.rotation.y
        piece.position.set(Math.sin(a)*t,0,Math.cos(a)*t)
        piece.scale.setScalar(1-t)
      })
    })
    renderer.render(scene,camera)
  }
  return { render, resize }
}
