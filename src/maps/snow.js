import * as T from 'three'
import { builder } from '../models.js'
import { config as C } from '../config.js'

export function snowfield(rand) {
  const {tube,add,finish} = builder()
  function spruce(x,z,h) {
    tube(0x615265,x,h*.19,z,.17,.25,h*.39,6)
    for (let j=0; j<3; j++) {
      const y = h*(.39+j*.22), r = h*(.34-j*.055)
      tube(0x236173,x,y,z,0,r,h*.52,7)
      tube(0xe4f5ff,x,y+h*.092,z,0,r*.98,h*.52,7)
    }
  }
  for (const [x,z] of [[-12,-7],[-5,-10],[11,-7],[15,2],[-14,4],[-8,8],[5,9],
    [12,13],[-16,-15],[6,-16],[-6,15],[17,-13]]) {
    spruce(x,z,3.6)
    spruce(x+1.94,z+.59,2.59)
    add(new T.DodecahedronGeometry(1.1).scale(1,.61,1),0xa3bfd8,x-.66,.16,z+1.1)
    add(new T.DodecahedronGeometry(.98).scale(1,.54,1),0xf7fbff,x-.66,.42,z+1.1)
  }
  for (let i=0;i<92;i++) {
    const x = (rand()-.5)*C.view.tileSize,z = (rand()-.5)*C.view.tileSize
    if (Math.hypot(x,z)<4.4) continue
    const r = rand()*.35+.1
    add(new T.DodecahedronGeometry(r).scale(1,.5,1),i%3 ? 0xfaffff : 0x8aaccd,x,.06,z)
    if (i%5 === 0) for (let j=-1;j<=1;j++)
      tube(0x82dafa,x+j*.19,.19,z,.03,.15,.37+rand()*.61,5,0,-j*.39)
  }
  return finish()
}

export function winter(root) {
  const S = C.snow
  const coords = new Float32Array(S.flakes*3)
  const seeds = Float32Array.from(coords,Math.random)
  const wrap = (x,span) => x-span*Math.floor(x/span+.5)
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',position)
  const flakes = new T.Points(geometry,new T.PointsMaterial({
    color:0xffffff,size:3.3,transparent:true,opacity:.91,depthWrite:false,sizeAttenuation:false,
  }))
  flakes.frustumCulled = false
  flakes.renderOrder = 6
  root.add(flakes)
  // 每个印记用两个实例绘制，两条履带或交替的脚印共用一次绘制调用。
  const marks = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        varying float alpha;
        void main(){
          alpha = instanceColor.r;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
        }`,
      fragmentShader:`
        varying float alpha;
        void main(){ gl_FragColor=vec4(.27,.46,.67,.54*alpha); }`,
    }),S.maxMarks*2)
  marks.frustumCulled = false
  // 第一帧可能还没有脚印。提前创建属性，让着色器始终能读取淡出系数。
  marks.setColorAt(0,new T.Color())
  marks.count = 0
  marks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  marks.renderOrder = -1
  root.add(marks)
  const tmp = new T.Object3D(), color = new T.Color()
  return (g,view) => {
    const t = g.time
    const width=view.width+2, depth=view.depth+12
    for (let i=0;i<coords.length;i+=3) {
      const y = (seeds[i+1]*14 + t*S.fall*(.8+seeds[i]*.5))%14
      coords[i] = g.player.x + wrap(seeds[i]*width + t*.66-g.player.x,width) + Math.sin(t+seeds[i+2]*100)*.46
      coords[i+1] = 14-y
      coords[i+2] = g.player.z+wrap(seeds[i+2]*depth-g.player.z,depth)+4
    }
    position.needsUpdate = true
    let n=0
    for (const mark of g.marks) {
      const track = !mark.type || mark.type === 'boss'
      const scale = mark.type === 'boss' ? 2.85 : mark.type === 'fast' ? .74 : mark.type === 'heavy' ? 1.38 : 1
      const fade = Math.min(1,(S.hold+S.fade-t+mark.time)/S.fade)
      tmp.rotation.y = mark.angle
      tmp.scale.set((track ? .39 : .24)*scale,1,track ? .19 : .32)
      for (const side of [-1,1]) {
        if (!track && mark.foot !== (side>0)) continue
        const dx = (track ? .54 : .24)*scale*side
        tmp.position.set(mark.x+dx*Math.cos(mark.angle),.015,mark.z-dx*Math.sin(mark.angle))
        tmp.updateMatrix()
        marks.setMatrixAt(n,tmp.matrix)
        marks.setColorAt(n++,color.setRGB(fade,0,0))
      }
    }
    marks.count = n
    marks.instanceMatrix.needsUpdate = true
    if (marks.instanceColor) marks.instanceColor.needsUpdate = true
  }
}
