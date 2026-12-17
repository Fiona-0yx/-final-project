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

export function scout() {
  const {box,tube,finish} = builder()
  const dark = 0x382137, orange = 0xff800b
  for (const s of [-1,1]) {
    box(dark,s*.29,.27,0,.18,.42,.25,0,s*.25)
    box(orange,s*.34,.13,.08,.24,.18,.55)
    box(orange,s*.39,.61,-.23,.16,.32,.62,0,-s*.35,-.36)
    box(0xffcf32,s*.4,.78,-.33,.14,.11,.38,0,-s*.35,-.36)
  }
  tube(dark,0,.45,0,.37,.27,.34,6)
  tube(orange,0,.74,0,.35,.46,.38,6)
  box(dark,0,.69,.345,.61,.23,.15)
  box(0xfffa79,0,.7,.432,.4,.085,.04)
  box(0xffdc49,0,.97,-.07,.13,.18,.72,0,0,.17)
  return finish()
}

export function heavy() {
  const {box,tube,finish} = builder()
  const ink = 0x242039, violet = 0x683bc6
  for (const s of [-1,1]) {
    box(ink,s*.47,.31,0,.59,.6,1.05)
    box(0x4c3961,s*.47,.33,.41,.6,.4,.36)
    box(violet,s*.74,.91,0,.46,.83,1.17)
    box(0x976bed,s*.74,1.36,0,.46,.16,1.18)
    for (const z of [-.3,0,.3]) box(ink,s*.74,1.45,z,.29,.035,.13)
  }
  box(0x372161,0,.97,0,1.25,1.1,1.26)
  box(ink,0,1.16,.6,1,.42,.18)
  box(0xff4473,0,1.17,.71,.68,.12,.07)
  tube(violet,0,1.62,0,.47,.59,.43)
  tube(ink,0,1.72,.58,.26,.26,1.22,8,0,0,Math.PI/2)
  tube(0xcf9aff,0,1.72,.98,.305,.305,.16,8,0,0,Math.PI/2)
  tube(0xff395f,0,1.72,1.2,.19,.19,.04,8,0,0,Math.PI/2)
  return finish()
}

export function fortress() {
  const {box,tube,finish} = builder()
  const black = 0x191d33, armor = 0x424964, steel = 0x7888a1, red = 0xff253b
  for (const side of [-1,1]) {
    const x = side*1.57
    box(black,x,.61,0,1.13,1.2,3.67)
    for (let i=-4;i<=4;i++) box(armor,x,.62,i*.395,1.19,1.23,.27)
    box(steel,x,1.31,0,1.19,.21,2.95)
    for (const z of [-1.06,1.06]) {
      box(armor,x,1.52,z,1.25,.49,1.21)
      box(red,x,1.78,z,1.26,.06,.2)
    }
    for (let i=-1;i<=1;i++) tube(black,x,1.56,.32*i,.24,.26,.44)
    box(black,x,1.36,1.58,1.06,.44,.32)
    box(red,x,1.39,1.77,.82,.13,.1)
    tube(black,x*.54,2.22,1.21,.28,.28,2.44,8,0,0,Math.PI/2)
    tube(steel,x*.54,2.22,2.2,.37,.37,.64,8,0,0,Math.PI/2)
    tube(black,x*.54,2.22,2.54,.29,.29,.08,8,0,0,Math.PI/2)
    tube(0xff541f,x*.54,2.22,2.59,.18,.18,.04,8,0,0,Math.PI/2)
  }
  box(armor,0,1,0,2.6,1.52,3.22)
  tube(black,0,1.84,0,1.54,1.68,.55)
  tube(armor,0,2.3,-.16,1.22,1.49,.8)
  tube(steel,0,2.76,-.16,1.08,1.23,.14)
  tube(black,0,2.9,-.16,.81,.88,.26)
  tube(red,0,3.13,-.16,.48,.68,.27)
  tube(0xffad45,0,3.29,-.16,.26,.46,.12)
  box(black,0,1.62,1.52,1.77,.54,.35)
  box(red,0,1.65,1.71,1.46,.2,.1)
  return finish()
}
