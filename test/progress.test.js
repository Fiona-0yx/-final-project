import test from 'node:test'
import assert from 'node:assert/strict'
import { readProgress, saveProgress } from '../src/levels.js'

test('自由选关时只记录实际通关的关卡，并兼容旧版顺序进度', t => {
  const storage = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key) ?? null,
    setItem:(key,value)=>storage.set(key,value),
  }})
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  const cleared = readProgress()
  assert.equal(cleared.size,0)
  cleared.add(15)
  assert.ok(saveProgress(cleared))
  assert.deepEqual(readProgress(),new Set([15]))
  cleared.add(6)
  assert.ok(saveProgress(cleared))
  assert.deepEqual(readProgress(),new Set([6,15]))
  storage.clear()
  storage.set('sandline.cleared.v2','3')
  const old = readProgress()
  assert.deepEqual(old,new Set([1,2,3]))
  old.add(15)
  assert.ok(saveProgress(old))
  assert.deepEqual(readProgress(),new Set([1,2,3,15]))
})
