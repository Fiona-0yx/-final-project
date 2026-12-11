import { config as C } from './config.js'
import { groundView, newGame, update } from './game.js'
import { controls } from './input.js'
import { createRenderer } from './renderer.js'

const byId = id => document.getElementById(id)
const canvas = byId('arena')
const renderer = createRenderer(canvas)
const input = controls(canvas)
let view = groundView(innerWidth / innerHeight)
let game = newGame(view)
let accumulator = 0, lastTime = performance.now()
const segments = Array.from({ length: C.view.healthSegments }, () =>
  byId('bar').appendChild(document.createElement('i')))
byId('max').textContent = '/ ' + C.player.health

function resize() {
  view = groundView(innerWidth / innerHeight)
  if (!game.started) game = newGame(view)
  renderer.resize(view)
  renderer.render(game, view)
}
window.addEventListener('resize', resize)
byId('restart').addEventListener('click', () => {
  input.clear()
  game = newGame(view)
  byId('end').hidden = true
})

function hud() {
  const { health, immune } = game.player
  byId('hp').textContent = health
  segments.forEach((el,i) => el.classList.toggle('empty', i >= segments.length * health / C.player.health))
  byId('score').textContent = String(game.score).padStart(C.view.scoreDigits,'0')
  byId('guide').style.opacity = game.started ? 0 : 1
  byId('damage').style.opacity = Math.max(0,1-(C.player.immunity-immune)/C.view.flashTime)
  if (game.over) {
    byId('damage').style.opacity = 0
    byId('total').textContent = game.score
    byId('end').hidden = false
    byId('restart').focus()
  }
}

function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = Math.min(C.maxFrame, (now-lastTime)/1000)
  lastTime = now
  if (game.over || document.hidden) return
  const waiting = !game.started && game.entryTime >= C.enemy.entrySeconds
  const angle = game.player.angle
  accumulator += elapsed
  while (accumulator >= C.step) {
    update(game, input.read(view), view, C.step)
    accumulator -= C.step
  }
  if (waiting && !game.started && angle === game.player.angle) return
  renderer.render(game,view)
  hud()
}
resize()
hud()
requestAnimationFrame(frame)
