import * as T from 'three'
import { builder } from '../models.js'
import { config as C } from '../config.js'

export function grassland(rand) {
  const ground = builder(), trees = builder(), shrubs = builder()
  const leaf = (layer,x,y,z,r,color,flat=1) =>
    layer.add(new T.DodecahedronGeometry(r).scale(1,flat,.9),color,x,y,z,rand()*5,rand())
  const clusters = [[-11,-6],[-4,-10],[9,-8],[14,2],[7,8],[-12,7],[-2,12],
    [-17,0],[16,14],[-15,-15],[0,-16],[16,-14],[-12,16]]
  for (const [x,z] of clusters) {
    for (const [dx,dz,h] of [[0,0,1.5],[1.36,.8,1.08],[-1.11,.96,.86]]) {
      trees.tube(0x94532d,x+dx,h*.64,z+dz,.19,.32,h*1.3,6)
      leaf(trees,x+dx,h*1.52,z+dz,h*1.12,0x207742)
      leaf(trees,x+dx-.24,h*1.92,z+dz-.15,h*.96,0x43a441)
      leaf(trees,x+dx-.41,h*2.3,z+dz-.21,h*.72,0x88c73f)
    }
  }
  for (const [x,z] of [[-6,-3],[4,-4],[10,0],[-4,6],[4,4],[-14,1],[2,-11],
    [-9,12],[15,-5],[-16,-9],[9,14],[16,9],[-5,-15],[14,-15],[-9,1]]) {
    for (let i=-1;i<=1;i++) {
      leaf(shrubs,x+i*1.1,1.13,z+i*.34,1.37,0x238d50,.9)
      leaf(shrubs,x+i*1.1-.19,1.72,z+i*.34,1.13,0x83ce44,.72)
    }
  }
  for (let i=0;i<350;i++) {
    const x=(rand()-.5)*C.view.tileSize,z=(rand()-.5)*C.view.tileSize
    if (i%8 === 0) {
      leaf(ground,x,.125,z,.15+rand()*.32,0x95a075,.67)
      continue
    }
    for (let j=-1;j<=1;j++) {
      ground.add(new T.ConeGeometry(.074,.26+rand()*.27,4),j ? 0x619a3b : 0xc7dc41,x+j*.12,.14,z,0,-j*.52)
      if (i%5 === 0) ground.tube(i%2 ? 0xfffcdc : 0xffb93b,x+j*.16,.34,z+rand()*.24,.09,.065,.1,5)
    }
  }
  const canopy = trees.finish(), bushes = shrubs.finish()
  // 树冠与角色共享深度缓冲，半透明灌木最后混合。两者均不参与物理碰撞。
  canopy.renderOrder = 1
  bushes.material = bushes.material.clone()
  Object.assign(bushes.material,{transparent:true,opacity:.39,depthWrite:false})
  bushes.castShadow = false
  return [ground.finish(),canopy,bushes]
}
