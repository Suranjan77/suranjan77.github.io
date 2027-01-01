import test from 'node:test'
import assert from 'node:assert/strict'
import {ground, length, profile, projection, stops} from './survey.mjs'
import {heights} from './rule.mjs'

test('the front cut shares the exact edge of the land', () => {
  for (let x=-713; x<=713; x++) assert.equal(profile(x), ground(x,0))
  assert.deepEqual(stops.map(profile), [0,216,108,162])
})

test('B keeps its ridge and C its open floor to the back of the block', () => {
  const [,b,c]=stops
  for (let d=0; d<=length; d++) {
    for (const offset of [-145,145]) {
      assert.ok(ground(b,d)>ground(b+offset,d))
      assert.ok(ground(c,d)<ground(c+offset,d))
    }
    if (d) assert.ok(ground(c,d)<ground(c,d-1))
  }
})

test('turning the block keeps the four heights on one vertical scale', () => {
  for (const phone of [false,true]) {
    for (const pitch of [.235,.33,.39]) {
      for (let yaw=0; yaw<=50; yaw++) {
        const {project}=projection(yaw,pitch,phone)
        const points=stops.map(x=>project(x,profile(x)))
        const zero=points[0][1], unit=(zero-points[1][1])/4
        for (const [i,[x,y]] of points.entries()) {
          assert.ok(Math.abs((zero-y)/unit-heights[i])<1e-10)
          assert.ok(x>.09 && x<.91)
          if(i) assert.ok(x>points[i-1][0])
        }
      }
    }
  }
})
