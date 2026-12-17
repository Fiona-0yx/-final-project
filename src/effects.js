import * as T from 'three'
import { config as C } from './config.js'

// 只在并发数量增长时扩容，跨帧和跨关卡复用模型。
export function pool(scene,make) {
  const items = []
  let used = 0
  return {
    next() {
      if (!items[used]) {
        const mesh = make()
        scene.add(mesh)
        items.push(mesh)
      }
      const mesh = items[used++]
      mesh.visible = true
      return mesh
    },
    finish() {
      for (let i=used; i<items.length; i++) items[i].visible = false
      used = 0
    },
  }
}

export function effects(scene) {
  const plane = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const circle = new T.CircleGeometry(1,48).rotateX(-Math.PI/2)
  const ring = new T.RingGeometry(.93,1,48).rotateX(-Math.PI/2)
  const shell = new T.CapsuleGeometry(.12,.32,3,8).rotateX(Math.PI/2)
  const ball = new T.IcosahedronGeometry(1,1)
  const shard = new T.BoxGeometry(.16,.18,.44)
  const make = (geom,color,transparent=false) => new T.Mesh(geom,new T.MeshBasicMaterial({
    color,transparent,depthWrite:!transparent,
  }))
  const warnings = pool(scene,()=>make(plane,0xff2037,true))
  const shots = pool(scene,()=>{
    const body = make(ball,0xffffff)
    const core = make(ball,0xffeca8)
    core.position.y = .67
    core.scale.setScalar(.67)
    body.add(core)
    return body
  })
  const sparks = pool(scene,()=>make(shard,0xfffa92))
  function floor(geom,x,z,w,d,angle,opacity,color) {
    const mesh = warnings.next()
    mesh.geometry = geom
    mesh.material.color.set(color)
    mesh.material.opacity = opacity
    mesh.scale.set(w,1,d)
    mesh.rotation.y = angle
    mesh.position.set(x,.06,z)
  }
  function warning(e) {
    const a = e.attack
    const spec = a.kind === 'heavy' ? C.heavy : C.boss[a.kind]
    const t = 1-a.time/spec.windup
    const red = 0xff1839
    if (a.kind === 'bombs') {
      for (const b of a.zones) {
        floor(circle,b.x,b.z,b.radius,b.radius,0,.16+t*.26,red)
        floor(ring,b.x,b.z,b.radius,b.radius,0,.93,red)
        floor(ring,b.x,b.z,b.radius*t,b.radius*t,0,.84,0xff763b)
      }
    } else if (a.kind === 'barrage') {
      const r = e.radius+1.6*(1-t)
      floor(ring,e.x,e.z,r,r,0,.84,red)
    } else {
      const fan = a.kind === 'fan'
      const length = a.kind === 'heavy' ? C.heavy.range+1 : 28
      for (let i=0;i<(fan ? spec.count : 1);i++) {
        const heading = a.angle+(fan ? (i/(spec.count-1)-.5)*spec.arc : 0)
        const x = e.x+Math.sin(heading)*length/2,z = e.z+Math.cos(heading)*length/2
        floor(plane,x,z,a.kind === 'cannon' ? .48 : .09,length,heading,.33+t*.45,red)
      }
    }
  }
  return g => {
    for (const e of g.enemies) if (e.attack) warning(e)
    for (const s of g.shots) {
      const mesh = shots.next()
      const hostile = s.source !== g.player
      mesh.geometry = hostile ? ball : shell
      mesh.children[0].visible = hostile
      mesh.material.color.set(hostile ? 0xf11247 : s.kind === 'he' ? 0xff7913 : 0xfff36a)
      mesh.scale.setScalar(hostile ? s.radius*1.3 : s.kind === 'he' ? 1.6 : 1)
      mesh.position.set(s.x,C.view.shotHeight,s.z)
      mesh.rotation.y = Math.atan2(s.dx,s.dz)
    }
    for (const hit of g.hits) {
      const t = 1-hit.life/hit.duration
      if (hit.radius) {
        const r = hit.radius*Math.sqrt(t)
        floor(circle,hit.x,hit.z,r,r,0,(1-t)*.47,0xff6a00)
        floor(ring,hit.x,hit.z,r,r,0,1-t,0xffb418)
      }
      for (let i=0;i<8;i++) {
        const a = i*Math.PI/4, d = (hit.radius || 1)*t
        const piece = sparks.next()
        piece.material.color.set(hit.radius && i%2 ? 0xff6c1f : 0xfff0a4)
        piece.rotation.y = a
        piece.position.set(hit.x+Math.sin(a)*d,.5+Math.sin(Math.PI*t)*.7,hit.z+Math.cos(a)*d)
        piece.scale.setScalar((1-t)*(hit.radius ? 2 : 1))
      }
    }
    warnings.finish()
    shots.finish()
    sparks.finish()
  }
}
