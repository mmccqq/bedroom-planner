import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encodeLayout, decodeLayout } from './share.js'
import defaults from './layout.json' with { type: 'json' }

test('Default and rearranged rooms round-trip through a URL', () => {
  const state = structuredClone(defaults)
  assert.deepEqual(decodeLayout(encodeLayout(state)), state)
  state.items[3].show = false
  state.items[0].a = 270
  state.items[5].x = 1.235
  state.items[1].w = 0.57
  state.W = 4.55
  state.door = 121
  const url = new URL(encodeLayout(state), 'https://example.org/bedroom-planner/')
  assert.deepEqual(decodeLayout(url.hash), state)
})

test('Malformed links and invalid angles are rejected', () => {
  for (const fragment of [
    '',
    '#v1=9',
    '#v1=<script>',
    '#v1=' + '0'.repeat(5000),
    encodeLayout({ ...defaults, door: 136 }),
    encodeLayout({ ...defaults, D: 1 }),
  ]) {
    assert.equal(decodeLayout(fragment), null)
  }
})

test('Links from the six-piece planner keep the added desk hidden', () => {
  const legacy = structuredClone(defaults)
  legacy.items.pop()
  const old = encodeLayout(legacy)
  assert.ok(old.startsWith('#v1='))
  const loaded = decodeLayout(old)
  assert.deepEqual(loaded.items.slice(0, 6), legacy.items)
  assert.equal(loaded.items[6].show, false)
  assert.deepEqual(decodeLayout(encodeLayout(loaded)), loaded)
  assert.equal(decodeLayout(old.replace('#v1=', '#v2=')), null)
})

test('Flat desk is preserved when resized, rotated and shared', () => {
  const room = structuredClone(defaults)
  Object.assign(room.items[6], { w: 1.6, d: 0.75, a: 90, x: 1.78, z: 2.56 })
  assert.deepEqual(decodeLayout(encodeLayout(room)), room)
})
