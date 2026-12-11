import * as T from 'three'

// 将同一个模型的基础几何体合并，所有副本共用几何与材质。
const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
export function builder() {
  const points = [], colors = []
  function add(geometry, color, x, y, z, rotation = 0, roll = 0, pitch = 0) {
    geometry.rotateZ(roll).rotateX(pitch).rotateY(rotation).translate(x, y, z)
    const tint = new T.Color(color)
    const { position } = geometry.attributes
    const index = geometry.index
    for (let i = 0; i < (index ? index.count : position.count); i++) {
      const k = index ? index.getX(i) : i
      points.push(position.getX(k), position.getY(k), position.getZ(k))
      colors.push(tint.r, tint.g, tint.b)
    }
    geometry.dispose()
  }
  return {
    add,
    box: (c, x,y,z, w,h,d, ...angles) => add(new T.BoxGeometry(w,h,d), c,x,y,z,...angles),
    tube: (c, x,y,z, top,bottom,h, n = 8, ...angles) =>
      add(new T.CylinderGeometry(top,bottom,h,n), c,x,y,z,...angles),
    finish() {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geometry.computeVertexNormals()
      const mesh = new T.Mesh(geometry, solid)
      mesh.receiveShadow = mesh.castShadow = true
      return mesh
    },
  }
}

export function tank() {
  const { box, tube, finish } = builder()
  const ink = 0x182838, blue = 0x1384df, sky = 0x43c9ff
  for (const s of [-1, 1]) {
    box(ink, s*.54,.31,0, .37,.5,1.53)
    for (let i=-3; i<=3; i++) box(0x3c4656, s*.54,.34,i*.215, .4,.51,.135)
    box(blue, s*.54,.62,0, .34,.12,1.03)
    box(0xfffcce, s*.54,.63,.53, .25,.11,.11)
    box(0xf54b23, s*.54,.56,-.69, .24,.1,.1)
  }
  box(0x194a86,0,.45,0, .88,.49,1.44)
  box(blue,0,.68,0, .95,.18,1.36)
  tube(ink,0,.8,0, .52,.54,.14)
  tube(blue,0,1,0, .48,.56,.36)
  tube(sky,0,1.21,0, .38,.48,.09)
  box(ink,0,.99,.88, .235,.24,1.06)
  box(0x298eea,0,.99,.63, .32,.32,.56)
  box(ink,0,.99,1.38, .34,.33,.38)
  box(sky,0,.99,1.26, .35,.34,.08)
  for (const s of [-1,1]) box(0xf6ffff,s*.12,1.27,.025, .1,.03,.32,-s*.69)
  return finish()
}

export function robot() {
  const { box, tube, finish } = builder()
  const dark = 0x302535, red = 0xed3925
  for (const s of [-1,1]) {
    box(dark,s*.32,.2,.025,.32,.38,.64)
    box(0x9b2725,s*.32,.27,.27,.34,.19,.25)
    box(dark,s*.53,.55,.02,.25,.43,.39)
    box(red,s*.54,.72,0,.28,.24,.41)
  }
  tube(0x982129,0,.53,0,.49,.41,.46)
  box(0x511e2a,0,.78,.01,.87,.55,.82)
  box(red,0,.96,-.025,.94,.46,.79)
  box(0xff5b32,0,1.2,-.04,.74,.085,.64)
  box(dark,0,.89,.39,.8,.31,.13)
  box(0xffd854,0,.9,.465,.53,.108,.025)
  for (const x of [-.18,0,.18]) box(0x882828,x,1.249,-.15,.083,.02,.2)
  return finish()
}
