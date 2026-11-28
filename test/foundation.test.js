import test from 'node:test';
import assert from 'node:assert/strict';
import { KBO_TEAMS } from '../src/data/teams.js';
import { buildCustomTeam } from '../src/core/storage.js';

test('KBO 초기 데이터는 10개의 고유 구단을 제공한다', () => {
  assert.equal(KBO_TEAMS.length, 10);
  assert.equal(new Set(KBO_TEAMS.map((team) => team.id)).size, 10);
  assert.ok(KBO_TEAMS.every((team) => team.name && team.stadium && team.colors.length === 2));
});

test('신규 구단은 재정, 시설, 정체성 데이터를 함께 생성한다', () => {
  const team = buildCustomTeam({ name: '서울 블루웨일즈', short: 'SBW', city: '서울', stadium: '서울 볼파크', primary: '#123456', secondary: '#abcdef', uniform: '핀스트라이프', emblem: '파도' });
  assert.equal(team.custom, true);
  assert.equal(team.finances.cash, 18000000000);
  assert.equal(team.facilities.training, 1);
  assert.equal(team.identity.uniform, '핀스트라이프');
});
