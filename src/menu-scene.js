import * as T from 'three'
import { builder,robot,tank } from './models.js'
import { config as C } from './config.js'

// 标题场景独立于战场，使用同一套基础几何体和角色。
function showcaseTank() {
  const body = tank()
  const {box,tube,finish} = builder()
  const navy=0x142337, steel=0x52647b, cobalt=0x1466b9, white=0xfff5cc
  for (const s of [-1,1]) {
    for (let i=-2;i<=2;i++) {
      tube(navy,s*.754,.288,i*.282,.143,.143,.047,10,0,Math.PI/2)
      tube(steel,s*.783,.288,i*.282,.104,.104,.04,8,0,Math.PI/2)
      tube(navy,s*.809,.288,i*.282,.052,.052,.025,8,0,Math.PI/2)
    }
    box(cobalt,s*.545,.586,0,.43,.12,1.42)
    box(0x44baff,s*.545,.652,0,.42,.046,1.37)
    box(navy,s*.54,.586,.71,.29,.19,.09)
    box(0xffe48b,s*.54,.59,.763,.207,.107,.025)
    box(white,s*.54,.676,.38,.42,.028,.059)
    box(white,s*.54,.676,.26,.42,.028,.059)
    box(navy,s*.345,.355,.763,.075,.23,.095)
    box(steel,s*.346,.35,.813,.08,.056,.026)
    box(navy,s*.11,.525,.731,.138,.021,.04)
    for (let i=0; i<3; i++) box(steel,s*.21,.34+i*.061,.734,.19,.032,.043)
    for (let i=0;i<3;i++) box(0x364051,s*.54,.125+i*.158,.787,.35,.079,.034)
    for (const z of [-.5,-.18,.14,.46]) tube(steel,s*.741,.69,z,.025,.025,.016,6)
  }
  const star = new T.Shape()
  for (let i=0;i<10;i++) {
    const angle = Math.PI*i/5, r = i%2 ? .069 : .152
    const x = -Math.sin(angle)*r, y = Math.cos(angle)*r
    if (!i) star.moveTo(x,y)
    else star.lineTo(x,y)
  }
  star.closePath()
  const badge = new T.Mesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:white}))
  badge.rotation.order='YXZ'
  badge.rotation.set(-.203,Math.PI*.375,0)
  badge.position.set(.45,1,.186)
  body.add(badge)
  tube(navy,0,.99,1.577,.145,.145,.024,8,0,0,Math.PI/2)
  tube(0x080f20,0,.99,1.595,.093,.093,.015,10,0,0,Math.PI/2)
  tube(0x1a426a,-.18,1.292,-.21,.177,.195,.073,10)
  tube(0x1296dc,-.18,1.339,-.21,.146,.173,.046,10)
  box(navy,-.18,1.384,-.21,.106,.05,.045)
  tube(navy,.29,1.28,-.24,.054,.062,.134)
  tube(0x192637,.29,1.55,-.24,.012,.016,.57)
  tube(0xff5524,.29,1.85,-.24,.028,.029,.065)
  body.add(finish())
  return body
}

export function createMenuScene(renderer) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36,1,.1,130)
  scene.fog = new T.FogExp2(0xffd398,.028)
  const bg = document.createElement('canvas')
  bg.width=4
  bg.height=512
  const ctx = bg.getContext('2d'), sky = ctx.createLinearGradient(0,0,0,512)
  sky.addColorStop(0,'#3fabed')
  sky.addColorStop(.22,'#95defb')
  sky.addColorStop(.4,'#fff0c3')
  sky.addColorStop(1,'#ffbc64')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,4,512)
  scene.background = new T.CanvasTexture(bg)
  scene.background.colorSpace = T.SRGBColorSpace
  const sun = new T.DirectionalLight(0xffe1b3,2.56)
  sun.position.set(-8,12,5)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.3,far:50})
  sun.shadow.mapSize.setScalar(C.view.shadowSize)
  sun.shadow.autoUpdate = false
  sun.shadow.normalBias=.014
  sun.shadow.bias=-.00018
  const rim = new T.DirectionalLight(0xffda98,1.65)
  rim.position.set(7,5,3)
  scene.add(sun,rim,new T.HemisphereLight(0xcce9ff,0xf6b68d,1.67))
  const field = builder()
  let seed=104
  const rand = () => (seed=seed*16807%2147483647)/2147483647
  const {tube,box,add}=field
  box(0xf2ac59,0,-.11,-14,120,.2,100)
  for (let i=0;i<780;i++) {
    const x=rand()*36-18,z=6-rand()*27,r=.12+rand()**3*1.28
    tube(i%3 ? 0xf6b65e : 0xe99e4f,x,rand()*.009,z,r,r,.009,6,rand()*6)
  }
  const mesa = (x,z,r,h) => {
    const a=rand()
    tube(0xbc5132,x,h*.2,z,r*.69,r,h*.43,7,a)
    tube(0xd65f33,x,h*.61,z,r*.62,r*.7,h*.43,7,a)
    tube(0xe68242,x,h*.82,z,r*.64,r*.66,h*.125,7,a)
    tube(0xbd4d2c,x,h*.9,z,r*.58,r*.62,h*.12,7,a)
    tube(0xf49146,x,h*.983,z,r*.54,r*.61,h*.074,7,a)
  }
  for (let i=-6;i<=6;i++) mesa(i*7,-39-rand()*8,5+rand()*7,3+rand()*5)
  for (const args of [[-12,-13,5,5],[-9,-12,2.5,3.8],[-5,-19,3,4],[0,-22,4,3.1],
    [6.5,-20,3.3,5.4],[9.6,-21,2.5,7],[13,-16,4,4.2],[15,-12,5,6.4],[9,-9,2.3,2.7],[-7,-4,2,2.3]]) mesa(...args)
  function cactus(x,z,h) {
    tube(0x397643,x,h*.48,z,h*.097,h*.12,h*.96,8)
    tube(0x89b543,x,h*.969,z,h*.066,h*.1,h*.075,8)
    for (const s of [-1,1]) {
      const y=h*(s<0?.49:.31)
      box(0x478f47,x+s*h*.146,y,z,h*.29,h*.139,h*.156,0,s*.21)
      tube(0x58a84c,x+s*h*.247,y+h*.15,z,h*.065,h*.082,h*.32,7)
      tube(0xa1ca52,x+s*h*.247,y+h*.33,z,h*.039,h*.065,h*.055,7)
    }
    tube(0xff5931,x+.032,h*1.038,z,.054*h,.041*h,.085*h,6)
  }
  for (const args of [[-5,-1,2.6],[5.6,-1.8,2.86],[.08,-4,1.89],[6,-7,2.3],[-1,-9,2.2],[-4,-6,1.78],[10,-10,3.1],[-7,-9,2.5]]) cactus(...args)
  for (let i=0;i<220;i++) {
    const x=rand()*23-11,z=rand()*18-14
    if (z>-.4 && Math.abs(x)<4) continue
    const r=rand()**4*.51+.04
    add(new T.DodecahedronGeometry(r).scale(1,.68,1),i%2 ? 0xca6336 : 0xe28845,x,r*.24,z,rand()*4)
    if (i%8===0) for (let k=-2;k<=2;k++)
      add(new T.ConeGeometry(.073,.34+rand()*.28,4),k%2?0xe48224:0xffc83d,x+k*.055,.16,z,0,k*.45)
  }
  const land=field.finish()
  scene.add(land)
  const clouds=builder()
  for (const [x,y,z,r] of [[-12,6,-24,4],[-3,7,-28,2],[11,8,-28,3.1],[21,6,-30,4],[-22,9,-28,6],[2,5.5,-24,2.3]]) {
    for (let i=-2;i<=2;i++) clouds.add(new T.DodecahedronGeometry(1).scale(r*.86,(3-Math.abs(i))*r*.136,1),0xfffbde,x+i*r*.45,y,z)
  }
  const cloudMesh=clouds.finish()
  cloudMesh.material = new T.MeshBasicMaterial({color:0xfff8e4,fog:false})
  cloudMesh.scale.set(1,.94,1)
  cloudMesh.castShadow=false
  scene.add(cloudMesh)
  const hero=showcaseTank()
  hero.rotation.y=-.88
  const foes=[robot()]
  foes[0].rotation.y=.54
  scene.add(hero,...foes)
  const tread=builder()
  for (let i=0;i<20;i++) for (const s of [-1,1])
    tread.box(0xc77f3c,s*1.08,.019,-i*.42,.77,.008,.21)
  const tracks=tread.finish()
  tracks.rotation.y=hero.rotation.y
  scene.add(tracks)
  const foreground=builder()
  for (const [x,z,r] of [[1,2.2,.14],[1.4,2.28,.066],[3.47,1.62,.51],[2.85,1.81,.22],[3.13,1.98,.12],[-1,2.5,.26],[-.56,2.58,.09]]) {
    foreground.add(new T.DodecahedronGeometry(r).scale(1,.78,1),0xda7637,x,.22*r,z,x)
  }
  const stones=foreground.finish()
  scene.add(stones)
  let lastAspect = 0
  return time => {
    const aspect=innerWidth/innerHeight
    if (aspect !== lastAspect) {
      sun.shadow.needsUpdate = true
      lastAspect = aspect
    }
    camera.aspect=aspect
    camera.fov=aspect<1 ? 50 : 36
    camera.updateProjectionMatrix()
    camera.position.set(0,2.84,8.45)
    camera.lookAt(0,1.91,0)
    const portrait = aspect<1
    const scale = portrait ? Math.min(1.83,aspect*2.77) : Math.min(1.82,aspect*1.135)
    hero.scale.setScalar(scale)
    hero.position.set(portrait ? .23 : 1.34*aspect,.025,portrait ? 1.26 : -.38)
    foes[0].position.set(-.43,.02,-2.95)
    foes[0].scale.setScalar(.78)
    foes[0].visible = aspect>1.65
    tracks.scale.setScalar(scale/2)
    tracks.position.copy(hero.position)
    stones.position.x=hero.position.x-1.8
    cloudMesh.position.x=Math.sin(time*.095)*1.68
    foes.forEach((bot,i)=>{bot.position.y=.044+.038*Math.sin(time*2.5+i)})
    renderer.render(scene,camera)
  }
}
