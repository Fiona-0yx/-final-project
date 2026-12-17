export function controls(canvas) {
  const keys = new Set()
  let pointer, weapon, held = false, clicked = false
  const aim = e => { pointer = { x: e.clientX, y: e.clientY } }
  canvas.addEventListener('pointermove', aim)
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    aim(e)
    held = clicked = true
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('lostpointercapture', () => { held = false })
  window.addEventListener('pointerup', e => { if (e.button === 0) held = false })
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    keys.add(e.code)
    const selection = { KeyQ:'toggle', Digit1:'normal', Digit2:'he', Numpad1:'normal', Numpad2:'he' }
    if (selection[e.code]) weapon = selection[e.code]
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  function clear() {
    keys.clear()
    weapon = undefined
    pointer = undefined
    held = clicked = false
  }
  window.addEventListener('blur', clear)
  return {
    clear,
    read(view) {
      // 正交相机固定朝向 -Z，屏幕纵坐标反投影到地面时按可见深度换算。
      const fire = held || clicked
      const selection = weapon
      weapon = undefined
      clicked = false
      return {
        x: Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
        z: Number(keys.has('KeyS')) - Number(keys.has('KeyW')),
        aimX: pointer && (pointer.x / canvas.clientWidth - 0.5) * view.width,
        aimZ: pointer && (pointer.y / canvas.clientHeight - 0.5) * view.depth,
        fire, weapon:selection,
      }
    },
  }
}
