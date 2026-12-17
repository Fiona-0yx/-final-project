import { config as C } from './config.js'
import { groundView, newGame, update } from './game.js'
import { controls } from './input.js'
import { createRenderer } from './renderer.js'
import { byId, hud, closeDialog, dialog, help, selectLevel } from './ui.js'
import { readProgress, saveProgress } from './levels.js'

const canvas = byId('arena')
const renderer = createRenderer(canvas)
const input = controls(canvas)
let view = groundView(innerWidth/innerHeight)
let game, screen, cleared = readProgress()
let accumulator = 0, lastTime = performance.now(), menuTime = 0, lastMenuFrame = 0

function change(next) {
  screen = next
  input.clear()
  accumulator = 0
  lastTime = performance.now()
  closeDialog()
  byId('home').hidden = !!game
  byId('hud').hidden = !game
  canvas.classList.toggle('playing',next === 'play')
  document.activeElement?.blur()
}

function home() {
  game = null
  change('home')
  renderer.menu(menuTime)
}

function start(mode,level=1) {
  game = newGame(view,mode,level)
  change('play')
  renderer.render(game,view)
  hud(game)
}

function levels() {
  home()
  change('levels')
  selectLevel(cleared,n=>start('campaign',n),home)
}

function result() {
  const {mode,score,level,won} = game
  const campaign = mode === 'campaign', final = won && level === C.levels.length
  change('result')
  let message = '<p>'+(campaign ? '第 '+level+' 关 · ' : '')+'得分 <b>'+score+'</b></p>'
  const firstClear = won && !cleared.has(level)
  if (won) {
    cleared.add(level)
    if (!saveProgress(cleared)) message += '<p>浏览器无法保存进度，本次会话仍可继续。</p>'
  }
  const completed = firstClear && cleared.size === C.levels.length
  const title = completed ? '全部通关！' : won ? '关卡胜利' : campaign ? '挑战失败' : '游戏结束'
  const primary = final || completed ? ['返回选关',levels] : won ? ['下一关',()=>start(mode,level+1)] :
    [campaign ? '重试本关' : '重新开始',()=>start(mode,level)]
  const actions = [primary]
  if (campaign && !final && !completed) actions.push(['返回选关',levels])
  dialog(title,message,[...actions,['返回主菜单',home]])
}

function resume() { change('play') }
function pause() {
  if (screen !== 'play') return
  change('pause')
  const actions = [['继续游戏',resume]]
  if (game.mode === 'campaign') actions.push(['返回选关',levels])
  dialog('游戏暂停','<p>按 Esc 继续战斗</p>',[...actions,['返回主菜单',home]])
}
byId('pause').onclick = pause
byId('campaign').onclick = levels
byId('endless').onclick = ()=>start('endless')
byId('help').onclick = ()=>{change('help'); help(home)}
window.addEventListener('keydown',e=>{
  if (e.code !== 'Escape' || e.repeat) return
  if (screen === 'play') pause()
  else if (screen === 'pause') resume()
  else if (screen !== 'home') home()
})
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause() })
window.addEventListener('resize',()=>{
  view = groundView(innerWidth/innerHeight)
  renderer.resize(view)
  if (!game) renderer.menu(menuTime)
  else {
    if (!game.started) {
      const weapon = game.player.weapon
      game = newGame(view,game.mode,game.level)
      game.player.weapon = weapon
    }
    renderer.render(game,view)
  }
})

function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = Math.max(0,Math.min(C.maxFrame,(now-lastTime)/1000))
  lastTime = now
  if (document.hidden) return
  if (screen === 'home') {
    menuTime += elapsed
    if (now-lastMenuFrame >= 1000/C.view.menuFps) {
      renderer.menu(menuTime)
      lastMenuFrame = now
    }
  }
  if (screen !== 'play') return
  const idle = !game.started && game.entryTime >= C.enemy.entrySeconds && game.map !== 'snow'
  const {angle,weapon} = game.player
  accumulator += elapsed
  while (accumulator >= C.step) {
    update(game,input.read(view),view,C.step)
    accumulator -= C.step
  }
  if (idle && !game.started && angle === game.player.angle && weapon === game.player.weapon) return
  renderer.render(game,view)
  hud(game)
  if (game.over || game.won) result()
}
renderer.resize(view)
home()
byId('startup').remove()
requestAnimationFrame(frame)
