import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector4 } from 'three'
import { legs, period, updateGait } from './gait.js'

const bones = Array.from({ length: 12 }, () => new Vector4())
test('one full bound preserves segment lengths and leaves clearance between hooves', () => {
  for (let frame = 0; frame < 1000; frame++) {
    updateGait((period * frame) / 1000, bones)
    const hooves = legs.map(({ x, y, lengths }, i) => {
      for (let k = 0; k < 3; k++) {
        const bone = bones[i * 3 + k]
        assert.ok(Math.hypot(x - bone.x, y - bone.y) < 1e-8)
        assert.ok(Math.abs(Math.hypot(bone.z, bone.w) - 1) < 1e-8)
        x += lengths[k] * bone.w
        y -= lengths[k] * bone.z
      }
      return { x, y }
    })
    for (const i of [0, 2]) {
      const front = hooves[i],
        hind = hooves[i + 1]
      assert.ok(Math.hypot(front.x - hind.x, front.y - hind.y) > 0.29)
      assert.ok(hind.x < -0.47)
    }
  }
})
test('the last pose joins the first without a jump', () => {
  updateGait(period - 1e-7, bones)
  const end = bones.map((b) => b.clone())
  updateGait(0, bones)
  bones.forEach((b, i) => assert.ok(b.clone().sub(end[i]).length() < 1e-5))
})
