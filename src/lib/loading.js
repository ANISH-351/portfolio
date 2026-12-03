/**
 * Loading progress shared between the loader (main bundle) and the 3D scene
 * (lazy chunk). Deliberately free of three.js imports so the loader never
 * pulls the 3D code into the first paint.
 */
const tasks = new Map()
const listeners = new Set()
let snapshot = { progress: 0, done: false }

function emit() {
  let sum = 0
  tasks.forEach((value) => {
    sum += value
  })
  const progress = tasks.size ? sum / tasks.size : 1
  snapshot = { progress, done: progress >= 0.999 }
  listeners.forEach((fn) => fn())
}

export const loading = {
  register(names) {
    names.forEach((name) => {
      if (!tasks.has(name)) tasks.set(name, 0)
    })
    emit()
  },
  set(name, value) {
    if (!tasks.has(name)) return
    const next = Math.max(tasks.get(name), Math.min(1, value))
    if (next === tasks.get(name)) return
    tasks.set(name, next)
    emit()
  },
  done(name) {
    loading.set(name, 1)
  },
  finishAll() {
    tasks.forEach((_, name) => tasks.set(name, 1))
    emit()
  },
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  getSnapshot() {
    return snapshot
  },
}
