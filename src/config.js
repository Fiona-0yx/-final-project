// 距离使用世界单位，时间使用秒。XZ 为地面，Y 只参与渲染。
export const config = {
  step: 1/120, maxFrame: 0.1,
  camera: { tilt: 55, height: 20, minWidth: 20, distance: 50, maxDpr: 2 },
  player: { radius: .68, speed: 6.6, health: 100, immunity: .75 },
  // 沙漠里只有明显高出地面的石头会阻挡移动。
  obstacle: { minRadius: .3, inset: Math.cos(Math.PI/7), passes: 3 },
  shot: { radius: .15, speed: 28, interval: .25, offset: .94, lifetime: 1.6, damage: 1 },
  explosive: { ammo: 30, damageFactor: 1.5, intervalFactor: 2, radius: 2.65, splash: 1 },
  units: {
    normal: { radius: .61, speed: 2.25, health: 2, damage: 10, points: 100 },
    fast: { radius: .46, speed: 4.35, health: 1, damage: 10, points: 100 },
    heavy: { radius: .87, speed: 1.72, health: 3, damage: 10, points: 100 },
    boss: { radius: 2.08, speed: 1.5, health: 100, damage: 20, points: 1500 },
  },
  heavy: {
    range: 10, standOff: 7, reload: 2.65, windup: .62,
    bullet: { speed: 8.6, radius: .23, damage: 15, friendlyDamage: 1, lifetime: 3.8 },
  },
  boss: {
    phases: [.7, .3], standOff: 6, range: 12, firstDelay: 1.6,
    rest: [1.9, 1.6, 1.25],
    patterns: [
      ['cannon','fan'],
      ['barrage','cannon','fan'],
      ['bombs','fan','barrage','cannon'],
    ],
    cannon: { label: '重炮锁定', windup: 1.18, speed: 22, radius: .42, damage: 35, lifetime: 3 },
    fan: { label: '扇形散射', windup: .85, speed: 9.5, radius: .21, damage: 12, lifetime: 3, count: 7, arc: 1.68 },
    barrage: { label: '环形弹幕', windup: 1.25, speed: 6, radius: .2, damage: 10, lifetime: 6,
      count: 20, waves: 3, interval: .82, rotation: .11 },
    bombs: { label: '区域轰炸', windup: 1.65, radius: 1.92, damage: 22, count: 6, spread: 4.75 },
  },
  enemy: {
    spawnMargin: 1.9, maxCount: 55, recycleMargin: 8, entrySeconds: 1.15,
    formation: [[-.64,-.51],[.38,-.63],[.74,.16],[-.43,.49],[.32,.68],[-.81,.07]],
    initial: 4, initialStep: 5, initialInterval: 1.28, intervalDrop: .045,
  },
  maps: ['desert','grass','snow'],
  mapNames: { desert:'沙漠', grass:'草原', snow:'雪原' },
  // 每行分别为普通兵、快速兵、重型兵、Boss 的数量。
  levels: [
    [8,0,0,0],[12,0,0,0],[16,0,0,0],[20,0,0,0],[25,0,0,0],
    [15,5,0,0],[18,8,0,0],[20,12,0,0],[24,15,0,0],[30,20,0,0],
    [20,10,3,0],[24,12,5,0],[28,16,7,0],[32,20,10,0],[15,10,5,1],
  ],
  endless: {
    threshold: 3000, supplyInterval: 30, supply: 10, interval: 1.04, minimum: .37,
    speedStep: .045, maxSpeed: 1.35, rateStep: .15, fastChance: .3, heavyChance: .19,
  },
  snow: { hold: 3, fade: 1.5, spacing: .31, maxMarks: 4800, flakes: 670, fall: 3.4 },
  view: {
    tileSize: 40, shadowSize: 2048, flashTime: .16, hitTime: .26, burstTime: .42,
    shotHeight: .76, healthSegments: 10, scoreDigits: 6, noticeTime: 2.1, menuFps: 24,
    initialAim: [.74, -.67],
  },
}
