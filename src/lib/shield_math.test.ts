/**
 * Tests for the priority curve and what reads it. Run with `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateWeightedShield, priorityWeight, WEIGHT_K } from './shield_math';
import { applyPriorityWeightedLottery, DEFAULT_WEIGHT_K } from './sorting';

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

describe('the priority curve', () => {
  it('the top weighs 15 times the bottom', () => {
    close(priorityWeight(0) / priorityWeight(100), 15);
    close(WEIGHT_K, 2.70805, 1e-5);
  });

  it('the queue lottery and the Weighted Shield share it', () => {
    assert.equal(DEFAULT_WEIGHT_K, WEIGHT_K);
  });

  it('a gap of percentiles is one ratio, wherever it sits', () => {
    close(priorityWeight(5) / priorityWeight(15), priorityWeight(80) / priorityWeight(90));
  });

  it('a k of the user\'s own is still followed', () => {
    close(priorityWeight(0, Math.log(10)) / priorityWeight(100, Math.log(10)), 10);
  });
});

describe('calculateWeightedShield', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({ priority: i, remId: `r${i}` }));

  it('the top half done counts for its weight, not its number', () => {
    // e^(-k·p) over a uniform universe: (1 - 15^-0.5) / (1 - 15^-1) = 79.5%
    close(calculateWeightedShield(items, (x) => x.priority >= 50), 79.5, 0.11);
  });

  it('nothing due is 100, everything due is 0', () => {
    assert.equal(calculateWeightedShield(items, () => false), 100);
    assert.equal(calculateWeightedShield(items, () => true), 0);
  });
});

describe('applyPriorityWeightedLottery', () => {
  it('fills the first place by the default curve', () => {
    // 100% randomness over 10 items: the first place goes to item i in proportion to its weight.
    const N = 10;
    const draws = 40000;
    const first = new Array(N).fill(0);
    for (let d = 0; d < draws; d++) {
      first[applyPriorityWeightedLottery(Array.from({ length: N }, (_, i) => i), 1)[0]]++;
    }
    const weights = first.map((_, i) => priorityWeight(((i + 1) / N) * 100));
    const total = weights.reduce((a, b) => a + b, 0);
    first.forEach((n, i) => close(n / draws, weights[i] / total, 0.015));
  });

  it('keeps every item, and strict order at 0%', () => {
    const list = Array.from({ length: 50 }, (_, i) => i);
    assert.deepEqual(applyPriorityWeightedLottery([...list], 0), list);
    assert.deepEqual([...applyPriorityWeightedLottery([...list], 0.6)].sort((a, b) => a - b), list);
  });
});
