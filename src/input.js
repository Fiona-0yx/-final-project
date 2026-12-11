export function controls(canvas) {
  const keys = new Set()
  let pointer, held = false, clicked = false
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
  window.addEventListener('keydown', e => { if (!e.ctrlKey && !e.metaKey) keys.add(e.code) })
  window.addEventListener('keyup', e => keys.delete(e.code))
  function clear() {
    keys.clear()
    held = clicked = false
  }
  window.addEventListener('blur', clear)
  return {
    clear,
    read(view) {
      // 正交相机固定朝向 -Z，屏幕纵坐标反投影到地面时按可见深度换算。
      const fire = held || clicked
      clicked = false
      return {
        x: Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
        z: Number(keys.has('KeyS')) - Number(keys.has('KeyW')),
        aimX: pointer && (pointer.x / canvas.clientWidth - 0.5) * view.width,
        aimZ: pointer && (pointer.y / canvas.clientHeight - 0.5) * view.depth,
        fire,
      }
    },
  }
}
