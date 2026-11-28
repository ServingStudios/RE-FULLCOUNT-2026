import { blankBattingStats, blankPitchingStats } from '../data/simulation-roster.js';

const rand = (random, chance) => random() < chance;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const add = (target, key, amount = 1) => { target[key] = (target[key] || 0) + amount; };
const pitcherRating = (player) => (player.attributes.velocity + player.attributes.control + player.attributes.stuff + player.attributes.movement) / 4 - (player.fatigue || 0) * 0.25;
const hitterRating = (player) => (player.attributes.contact + player.attributes.power + player.attributes.eye) / 3 - (player.fatigue || 0) * 0.18;
const inningsText = (outs) => `${Math.floor(outs / 3)}.${outs % 3}`;

export function selectLineup(players, teamId) {
  const available = players.filter((player) => player.teamId === teamId && !player.injury);
  const batters = available.filter((player) => player.position !== '투수').sort((a, b) => hitterRating(b) - hitterRating(a)).slice(0, 9);
  const pitchers = available.filter((player) => player.position === '투수').sort((a, b) => pitcherRating(b) - pitcherRating(a));
  if (batters.length < 9 || pitchers.length < 2) throw new Error(`${teamId}의 경기 가능한 로스터가 부족합니다.`);
  return { battingOrder: batters.map((player) => player.id), pitchers: pitchers.map((player) => player.id) };
}

function newBox(lineup) {
  return { score: 0, hits: 0, errors: 0, inningRuns: [], batIndex: 0, pitcherIndex: 0, pitchCount: 0, batting: Object.fromEntries(lineup.battingOrder.map((id) => [id, blankBattingStats()])), pitching: Object.fromEntries(lineup.pitchers.map((id) => [id, blankPitchingStats()])) };
}
function scoreRun(box, base, runnerId, batterId, rbi = true) { box.score += 1; base[runnerId]?.batting && add(base[runnerId].batting, 'r'); if (rbi) add(base[batterId]?.batting || {}, 'rbi'); }
function clearBases(bases) { return { 1: null, 2: null, 3: null }; }
function eventText(half, inning, text) { return `${inning}회 ${half === 'top' ? '초' : '말'} ${text}`; }

function takeBase(box, bases, batterId, kind) {
  const batting = box.batting[batterId]; add(batting, 'pa');
  if (kind !== 'walk') add(batting, 'ab');
  if (kind === 'walk') add(batting, 'bb');
  if (kind !== 'walk') { add(batting, 'h'); box.hits += 1; }
  if (kind === 'double') add(batting, 'doubles'); if (kind === 'triple') add(batting, 'triples'); if (kind === 'hr') add(batting, 'hr');
}

function resolveHit({ box, bases, batterId, kind, random }) {
  takeBase(box, bases, batterId, kind);
  const runner = (id) => { add(box.batting[id], 'r'); add(box.batting[batterId], 'rbi'); box.score += 1; };
  if (kind === 'hr') { [bases[3], bases[2], bases[1]].filter(Boolean).forEach(runner); runner(batterId); return clearBases(bases); }
  if (kind === 'triple') { [bases[3], bases[2], bases[1]].filter(Boolean).forEach(runner); return { 1: null, 2: null, 3: batterId }; }
  if (kind === 'double') {
    [bases[3], bases[2]].filter(Boolean).forEach(runner);
    if (bases[1]) { if (rand(random, 0.56)) runner(bases[1]); else bases[3] = bases[1]; }
    return { 1: null, 2: batterId, 3: bases[3] || null };
  }
  if (bases[3]) runner(bases[3]);
  if (bases[2]) { if (rand(random, 0.66)) runner(bases[2]); else bases[3] = bases[2]; }
  if (bases[1]) { if (rand(random, 0.28)) bases[3] = bases[1]; else bases[2] = bases[1]; }
  return { 1: batterId, 2: bases[2] || null, 3: bases[3] || null };
}

function walk({ box, bases, batterId }) {
  takeBase(box, bases, batterId, 'walk');
  if (bases[1] && bases[2] && bases[3]) { add(box.batting[bases[3]], 'r'); add(box.batting[batterId], 'rbi'); box.score += 1; }
  return { 1: batterId, 2: bases[1] || null, 3: bases[2] || null };
}

function makeOutcome({ batter, pitcher, balls, strikes, random, strategy }) {
  const edge = clamp((hitterRating(batter) - pitcherRating(pitcher)) / 130, -0.13, 0.13);
  if (strategy?.intentionalWalk) return { kind: 'walk', pitches: ['고의사구'] };
  const pitches = [];
  let b = balls; let s = strikes;
  while (true) {
    const r = random();
    if (r < 0.16 - edge / 2) { pitches.push('볼'); b += 1; if (b === 4) return { kind: 'walk', pitches, balls: b, strikes: s }; continue; }
    if (r < 0.34 - edge) { pitches.push('스트라이크'); s += 1; if (s === 3) return { kind: 'strikeout', pitches, balls: b, strikes: s }; continue; }
    if (r < 0.47) { pitches.push('파울'); if (s < 2) s += 1; continue; }
    const contact = random() + edge;
    if (contact < 0.13) return { kind: 'groundout', pitches: [...pitches, '땅볼'] };
    if (contact < 0.27) return { kind: 'flyout', pitches: [...pitches, '뜬공'] };
    if (contact < 0.30) return { kind: 'error', pitches: [...pitches, '실책 출루'] };
    if (contact < 0.60) return { kind: 'single', pitches: [...pitches, '안타'] };
    if (contact < 0.75) return { kind: 'double', pitches: [...pitches, '2루타'] };
    if (contact < 0.78) return { kind: 'triple', pitches: [...pitches, '3루타'] };
    return { kind: 'hr', pitches: [...pitches, '홈런'] };
  }
}

function trySteal({ box, bases, batterId, random, events, inning, half }) {
  const origin = bases[2] ? 2 : bases[1] ? 1 : null; if (!origin) return;
  const runner = bases[origin]; const target = origin + 1; const speed = box.batting[runner]?.speed || 55;
  if (rand(random, 0.66 + (speed - 55) / 180)) { bases[target] = runner; bases[origin] = null; add(box.batting[runner], 'sb'); events.push(eventText(half, inning, `${runner} 도루 성공`)); }
  else { bases[origin] = null; events.push(eventText(half, inning, `${runner} 도루 실패`)); return true; }
}

function resolveHalf({ offense, defense, offenseLineup, defenseLineup, players, inning, half, random, strategy, events }) {
  let outs = 0; let bases = clearBases(); const startRuns = offense.score;
  const byId = Object.fromEntries(players.map((player) => [player.id, player]));
  while (outs < 3) {
    const batterId = offenseLineup.battingOrder[offense.batIndex++ % offenseLineup.battingOrder.length]; const batter = byId[batterId];
    let pitcherId = defenseLineup.pitchers[defense.pitcherIndex]; let pitcher = byId[pitcherId];
    if (defense.pitchCount > (pitcher.attributes.stamina || 55) + 38 && defense.pitcherIndex < defenseLineup.pitchers.length - 1) { defense.pitcherIndex += 1; defense.pitchCount = 0; pitcherId = defenseLineup.pitchers[defense.pitcherIndex]; pitcher = byId[pitcherId]; events.push(eventText(half, inning, `${pitcher.name} 투수 교체`)); }
    const batting = offense.batting[batterId]; batting.speed = batter.attributes.speed || 52;
    const pitching = defense.pitching[pitcherId] || (defense.pitching[pitcherId] = blankPitchingStats());
    if (!pitching.g) { add(pitching, 'g'); if (pitcherId === defenseLineup.pitchers[0]) add(pitching, 'gs'); }
    if (strategy?.steal && rand(random, 0.16) && trySteal({ box: offense, bases, batterId, random, events, inning, half })) { outs += 1; add(pitching, 'outs'); if (outs >= 3) break; }
    if (strategy?.bunt && (bases[1] || bases[2]) && outs < 2 && rand(random, 0.22)) {
      add(batting, 'pa'); add(batting, 'sh'); outs += 1; add(pitching, 'outs');
      if (bases[2] && !bases[3]) { bases[3] = bases[2]; bases[2] = null; }
      if (bases[1] && !bases[2]) { bases[2] = bases[1]; bases[1] = null; }
      events.push(eventText(half, inning, `${batter.name} 희생번트 성공`)); continue;
    }
    const activeStrategy = { ...strategy, intentionalWalk: strategy?.intentionalWalk && rand(random, 0.14) };
    const outcome = makeOutcome({ batter, pitcher, balls: 0, strikes: 0, random, strategy: activeStrategy }); defense.pitchCount += outcome.pitches.length;
    const label = { walk: '볼넷', strikeout: '삼진', groundout: '땅볼 아웃', flyout: '뜬공 아웃', error: '실책 출루', single: '안타', double: '2루타', triple: '3루타', hr: '홈런' }[outcome.kind];
    if (outcome.kind === 'walk') { bases = walk({ box: offense, bases, batterId }); add(pitching, 'bb'); }
    else if (outcome.kind === 'strikeout') { add(batting, 'pa'); add(batting, 'ab'); add(batting, 'so'); add(pitching, 'so'); outs += 1; add(pitching, 'outs'); }
    else if (['single', 'double', 'triple', 'hr'].includes(outcome.kind)) { bases = resolveHit({ box: offense, bases, batterId, kind: outcome.kind, random }); add(pitching, 'h'); }
    else if (outcome.kind === 'error') { add(batting, 'pa'); add(batting, 'ab'); offense.errors += 1; bases = { 1: batterId, 2: bases[1] || null, 3: bases[2] || bases[3] || null }; }
    else if (outcome.kind === 'groundout') {
      add(batting, 'pa'); add(batting, 'ab');
      if (bases[1] && outs < 2 && rand(random, 0.48)) { bases[1] = null; outs += 2; add(pitching, 'outs', 2); events.push(eventText(half, inning, `${batter.name} 병살타`)); }
      else { if (bases[3] && outs < 2 && rand(random, 0.45)) { add(offense.batting[bases[3]], 'r'); add(batting, 'rbi'); offense.score += 1; bases[3] = null; } outs += 1; add(pitching, 'outs'); }
    } else if (outcome.kind === 'flyout') {
      add(batting, 'pa'); add(batting, 'ab'); if (bases[3] && outs < 2 && rand(random, 0.58)) { add(offense.batting[bases[3]], 'r'); add(batting, 'rbi'); add(batting, 'sf'); offense.score += 1; bases[3] = null; } outs += 1; add(pitching, 'outs');
    }
    events.push(eventText(half, inning, `${batter.name} — ${label} (${outcome.pitches.join(' · ')})`));
  }
  offense.inningRuns[inning - 1] = offense.score - startRuns;
  const runsAllowed = offense.score - startRuns;
  if (runsAllowed) add(defense.pitching[defenseLineup.pitchers[defense.pitcherIndex]], 'er', runsAllowed);
}

export function simulateGame({ awayTeam, homeTeam, players, awayStrategy = {}, homeStrategy = {}, random = Math.random }) {
  const awayLineup = selectLineup(players, awayTeam.id); const homeLineup = selectLineup(players, homeTeam.id);
  const away = newBox(awayLineup); const home = newBox(homeLineup); const events = [];
  let inning = 1;
  while (inning <= 11) {
    resolveHalf({ offense: away, defense: home, offenseLineup: awayLineup, defenseLineup: homeLineup, players, inning, half: 'top', random, strategy: awayStrategy, events });
    if (inning >= 9 && home.score > away.score) { home.inningRuns[inning - 1] = 0; break; }
    resolveHalf({ offense: home, defense: away, offenseLineup: homeLineup, defenseLineup: awayLineup, players, inning, half: 'bottom', random, strategy: homeStrategy, events });
    if (inning >= 9 && home.score !== away.score) break;
    inning += 1;
  }
  const winnerTeamId = away.score === home.score ? null : away.score > home.score ? awayTeam.id : homeTeam.id;
  const loserTeamId = winnerTeamId === awayTeam.id ? homeTeam.id : winnerTeamId === homeTeam.id ? awayTeam.id : null;
  return { awayTeamId: awayTeam.id, homeTeamId: homeTeam.id, away, home, innings: inning, winnerTeamId, loserTeamId, draw: !winnerTeamId, events, lineups: { away: awayLineup, home: homeLineup }, final: { away: away.score, home: home.score }, completed: true, summary: `${awayTeam.name} ${away.score} : ${home.score} ${homeTeam.name}` };
}

export function applyGameResult(state, game, result) {
  game.status = 'completed'; game.resultId = `r-${game.id}`; const teams = Object.fromEntries(state.teams.map((team) => [team.id, team]));
  const updateRecord = (team, outcome) => { add(team.record, outcome); team.record.streak = outcome === 'win' ? `W${(team.record.streak?.startsWith('W') ? Number(team.record.streak.slice(1)) : 0) + 1}` : outcome === 'loss' ? `L${(team.record.streak?.startsWith('L') ? Number(team.record.streak.slice(1)) : 0) + 1}` : '-'; };
  if (result.draw) { updateRecord(teams[game.awayTeamId], 'draw'); updateRecord(teams[game.homeTeamId], 'draw'); }
  else { updateRecord(teams[result.winnerTeamId], 'win'); updateRecord(teams[result.loserTeamId], 'loss'); }
  if (!result.draw) {
    const winnerBox = result.winnerTeamId === game.awayTeamId ? result.away : result.home;
    const loserBox = result.loserTeamId === game.awayTeamId ? result.away : result.home;
    add(winnerBox.pitching[result.winnerTeamId === game.awayTeamId ? result.lineups.away.pitchers[0] : result.lineups.home.pitchers[0]], 'w');
    add(loserBox.pitching[result.loserTeamId === game.awayTeamId ? result.lineups.away.pitchers[0] : result.lineups.home.pitchers[0]], 'l');
  }
  const applyBox = (box, lineup, teamId) => {
    Object.entries(box.batting).forEach(([id, stats]) => { const player = state.players.find((candidate) => candidate.id === id); if (!player) return; add(player.seasonStats, 'g'); Object.entries(stats).forEach(([key, value]) => { if (key !== 'speed') add(player.seasonStats, key, value); }); });
    Object.entries(box.pitching).forEach(([id, stats]) => { const player = state.players.find((candidate) => candidate.id === id); if (!player || !stats.g) return; add(player.seasonStats, 'g'); Object.entries(stats).forEach(([key, value]) => add(player.seasonStats, key, value)); player.fatigue = clamp((player.fatigue || 0) + stats.outs * 0.8 + 7, 0, 100); });
    lineup.battingOrder.forEach((id) => { const player = state.players.find((candidate) => candidate.id === id); if (player) { player.fatigue = clamp((player.fatigue || 0) + 8, 0, 100); player.condition = clamp((player.condition || 80) - Math.max(0, (player.fatigue || 0) - 70) * 0.08, 20, 100); } });
  };
  applyBox(result.away, result.lineups.away, game.awayTeamId); applyBox(result.home, result.lineups.home, game.homeTeamId);
  state.results.push({ id: game.resultId, gameId: game.id, date: game.date, ...result }); state.game.lastResultId = game.resultId;
  state.news.unshift({ id: `game-${game.id}`, date: game.date, type: '경기', text: `${result.summary} (${result.innings}회)` });
  return result;
}

export function statLine(player) {
  const s = player.seasonStats || {}; if (player.position === '투수') return { ip: inningsText(s.outs || 0), era: s.outs ? ((s.er || 0) * 27 / s.outs).toFixed(2) : '0.00', so: s.so || 0, bb: s.bb || 0, w: s.w || 0, l: s.l || 0 };
  const ab = s.ab || 0; const h = s.h || 0; const pa = s.pa || 0; const totalBases = h + (s.doubles || 0) + 2 * (s.triples || 0) + 3 * (s.hr || 0); const avg = ab ? (h / ab).toFixed(3).replace(/^0/, '') : '.000'; const obp = pa ? ((h + (s.bb || 0)) / pa).toFixed(3).replace(/^0/, '') : '.000'; const slg = ab ? (totalBases / ab).toFixed(3).replace(/^0/, '') : '.000'; return { avg, obp, slg, ops: (Number(obp) + Number(slg)).toFixed(3).replace(/^0/, ''), hr: s.hr || 0, rbi: s.rbi || 0, h };
}
