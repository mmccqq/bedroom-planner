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
