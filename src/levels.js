import { config as C } from './config.js'

export const chapterSize = C.levels.length / C.maps.length
export const levelMap = level => C.maps[Math.floor((level - 1) / chapterSize)]
export const remaining = game => game.queue.length + game.enemies.length

// 将各兵种均匀穿插到出场队列，Boss 在第 15 关开场登场。
export function lineup(level) {
  const units = ['normal', 'fast', 'heavy', 'boss']
  return C.levels[level-1].flatMap((count, i) =>
    Array.from({ length: count }, (_, j) => ({
      type: units[i], order: units[i] === 'boss' ? -1 : j / count,
    }))
  ).sort((a,b) => a.order - b.order).map(entry => entry.type)
}

const key = 'sandline.cleared.v3'
const validLevel = n => Number.isInteger(n) && n >= 1 && n <= C.levels.length

export function readProgress() {
  try {
    const levels = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(levels)) return new Set(levels.filter(validLevel))
    // 旧版只能按顺序挑战，最高通关数代表前面所有关卡都已完成。
    const last = Number(localStorage.getItem('sandline.cleared.v2'))
    if (validLevel(last)) return new Set(Array.from({length:last},(_,i)=>i+1))
  } catch { /* 存储不可用时仍允许自由选关。 */ }
  return new Set()
}

export function saveProgress(cleared) {
  try {
    for (const level of readProgress()) cleared.add(level)
    localStorage.setItem(key, JSON.stringify([...cleared]))
    return true
  } catch { return false }
}
