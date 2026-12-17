import * as T from 'three'
import { config as C } from './config.js'
import { tank,robot,scout,heavy,fortress } from './models.js'
import { terrain } from './terrain.js'
import { effects,pool } from './effects.js'
import { createMenuScene } from './menu-scene.js'

export function createRenderer(canvas) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const menu = createMenuScene(renderer)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera()
  const sun = new T.DirectionalLight(0xfff0d7,2.12)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(C.view.shadowSize)
  sun.shadow.normalBias = .026
  sun.shadow.bias = -.00025
  const ambient = new T.HemisphereLight(0xfffaff,0xffdfcd,1.73)
  scene.add(sun,sun.target,ambient)
  const ground = terrain(scene)
  const hero = tank()
  const ring = new T.Mesh(new T.RingGeometry(1.06,1.14,64),
    new T.MeshBasicMaterial({color:0x30edff}))
  ring.rotation.x = -Math.PI/2
  // 先画地面和装饰。清深度后画角色和可遮挡视野的树冠。
  ring.renderOrder = -1
  ring.onBeforeRender = () => renderer.clearDepth()
  scene.add(hero,ring)
  const groups = {}
  for (const [type,model] of Object.entries({normal:robot(),fast:scout(),heavy:heavy(),boss:fortress()})) {
    groups[type] = pool(scene,()=>{
      const mesh = model.clone()
      mesh.material = model.material.clone()
      return mesh
    })
  }
  const drawEffects = effects(scene)

  function resize(view) {
    renderer.setPixelRatio(Math.min(devicePixelRatio,C.camera.maxDpr))
    renderer.setSize(innerWidth,innerHeight,false)
    const w = view.width/2, h = view.height/2
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h,near:.1,far:C.camera.distance*3})
    camera.updateProjectionMatrix()
    const r = Math.hypot(w,view.depth/2)+3
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,far:150})
    sun.shadow.camera.updateProjectionMatrix()
  }

  function render(game,view) {
    const p = game.player, d = C.camera.distance
    camera.position.set(p.x,d*Math.sin(view.tilt),p.z+d*Math.cos(view.tilt))
    camera.lookAt(p.x,0,p.z)
    sun.target.position.set(p.x,0,p.z)
    sun.position.set(p.x-24,38,p.z-19)
    sun.color.set(game.map === 'snow' ? 0xe8f2ff : 0xfff0d7)
    ambient.groundColor.set(game.map === 'snow' ? 0x9ab4ff : 0xffdfcd)
    ground(game,view)
    hero.position.set(p.x,0,p.z)
    hero.rotation.y = p.angle
    ring.position.set(p.x,.025,p.z)
    ring.material.color.set(p.immune>0 ? 0xff472c : 0x30edff)
    for (const e of game.enemies) {
      const mesh = groups[e.type].next()
      mesh.position.set(e.x,0,e.z)
      mesh.rotation.y = e.angle
      mesh.material.emissive.setRGB(.76,.44,.3).multiplyScalar(e.flash/C.view.flashTime)
    }
    for (const group of Object.values(groups)) group.finish()
    drawEffects(game)
    renderer.render(scene,camera)
  }
  return {render,resize,menu}
}
