// 长度以世界单位计，时间以秒计。XZ 是地面，Y 只用于绘制。
export const config = {
  step: 1 / 120,
  maxFrame: 0.1,
  camera: { tilt: 55, height: 19, minWidth: 19, distance: 50, maxDpr: 2 },
  player: { radius: 0.68, speed: 6.6, health: 100, immunity: 0.75 },
  // 石头的碰撞体积。minRadius 以下的碎石不阻挡移动；
  // inset 是七棱柱底面的内切半径比例，passes 是重叠石头间的修正轮数。
  obstacle: { minRadius: 0.3, inset: Math.cos(Math.PI / 7), passes: 3 },
  shot: { radius: 0.15, speed: 28, interval: 0.145, offset: 0.94, lifetime: 1.6 },
  enemy: {
    radius: 0.61, speed: 2.25, damage: 10, points: 100,
    interval: 0.84, spawnMargin: 1.6, maxCount: 65, cullDistance: 2.2,
    entrySeconds: 1.15,
    // 开局各敌人从屏幕外走到这些位置，坐标以可见半宽、半深为单位。
    formation: [[-0.64,-0.51],[0.38,-0.63],[0.74,0.16],[-0.43,0.49],[0.32,0.68],[-0.81,0.07]],
  },
  view: {
    tileSize: 40, shadowSize: 2048, flashTime: 0.16, hitTime: 0.26,
    shotHeight: 0.76, healthSegments: 10, scoreDigits: 6,
    initialAim: [0.74, -0.67],
  },
}
