import test from 'node:test';
import assert from 'node:assert/strict';
import { KBO_TEAMS } from '../src/data/teams.js';
import { createSimulationRoster } from '../src/data/simulation-roster.js';
import { generateKboSchedule, validateSchedule } from '../src/core/schedule.js';
import { applyGameResult, simulateGame } from '../src/core/game-engine.js';

function deterministicRandom(seed = 41) {
  let value = seed;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

test('KBO 일정은 720경기, 팀당 144경기, 상대당 16경기다', () => {
  const schedule = generateKboSchedule(KBO_TEAMS);
  assert.equal(schedule.length, 720);
  assert.equal(validateSchedule(schedule, KBO_TEAMS.map((team) => team.id)), true);
  assert.equal(new Set(schedule.filter((game) => game.date === schedule[0].date).flatMap((game) => [game.homeTeamId, game.awayTeamId])).size, 10);
});

test('경기 엔진은 9~11회 이내의 유효한 결과와 이벤트를 만든다', () => {
  const players = createSimulationRoster(KBO_TEAMS);
  const result = simulateGame({ awayTeam: KBO_TEAMS[0], homeTeam: KBO_TEAMS[1], players, random: deterministicRandom() });
  assert.ok(result.innings >= 9 && result.innings <= 11);
  assert.ok(Number.isInteger(result.final.away) && Number.isInteger(result.final.home));
  assert.ok(result.events.length > 20);
  assert.equal(result.away.inningRuns.length, result.innings);
});

test('완료된 경기는 팀 승패와 선수 시즌 기록을 누적한다', () => {
  const players = createSimulationRoster(KBO_TEAMS);
  const game = { id: 'test-game', date: '2026-03-28', awayTeamId: 'lg', homeTeamId: 'kt', status: 'scheduled' };
  const state = { teams: structuredClone(KBO_TEAMS).map((team) => ({ ...team, record: { win: 0, loss: 0, draw: 0, streak: '-' } })), players, results: [], news: [], game: {} };
  const result = simulateGame({ awayTeam: state.teams[0], homeTeam: state.teams[1], players, random: deterministicRandom(9) });
  applyGameResult(state, game, result);
  assert.equal(game.status, 'completed');
  assert.equal(state.results.length, 1);
  assert.equal(state.teams[0].record.win + state.teams[0].record.loss + state.teams[0].record.draw, 1);
  assert.ok(state.players.filter((player) => player.teamId === 'lg').some((player) => player.seasonStats.g > 0));
});
