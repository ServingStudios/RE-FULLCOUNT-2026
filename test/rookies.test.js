import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRookies } from '../src/core/rookies.js';

test('신인 생성은 기존 이름 및 새 이름을 중복하지 않는다', () => {
  const state = { registries: { names: ['김도윤'], nextPlayerSequence: 1 } };
  const generated = generateRookies(state, 40);
  const names = generated.rookies.map((player) => player.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(!names.includes('김도윤'));
  assert.equal(new Set(generated.rookies.map((player) => player.id)).size, 40);
});
