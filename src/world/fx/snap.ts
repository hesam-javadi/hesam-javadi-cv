import { conductor } from '../conductor/conductor'

/** Extra scale for the character during a teleport (1 = normal, 0 = gone). */
export function snapScale() {
  const { phase, t } = conductor.snap
  if (phase === 'out') {
    if (t < 0.22) return 1 + (t / 0.22) * 0.12
    const k = (t - 0.22) / 0.78
    return 1.12 * (1 - k * k * k)
  }
  if (phase === 'in') {
    if (t < 0.38) return 0
    const k = (t - 0.38) / 0.62
    const c = 1.9
    return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2)
  }
  return 1
}
