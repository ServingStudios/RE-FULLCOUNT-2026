function dateKey(date) { return date.toISOString().slice(0, 10); }
function nextPlayableDate(date) {
  const result = new Date(date); result.setUTCDate(result.getUTCDate() + 1);
  while (result.getUTCDay() === 1) result.setUTCDate(result.getUTCDate() + 1);
  return result;
}

/** Circle-method schedule: 16 rounds versus every opponent, 144 games per team. */
export function generateKboSchedule(teams, startDate = '2026-03-28') {
  if (teams.length !== 10) throw new Error('KBO 기본 일정은 10개 구단이 필요합니다.');
  const ids = teams.map((team) => team.id);
  const games = []; let sequence = 1; let date = new Date(`${startDate}T00:00:00Z`);
  for (let cycle = 0; cycle < 16; cycle += 1) {
    let ring = [...ids];
    for (let round = 0; round < 9; round += 1) {
      for (let index = 0; index < 5; index += 1) {
        const left = ring[index]; const right = ring[ring.length - 1 - index];
        const homeFirst = (cycle + round + index) % 2 === 0;
        games.push({ id: `g-${sequence++}`, date: dateKey(date), awayTeamId: homeFirst ? right : left, homeTeamId: homeFirst ? left : right, status: 'scheduled', type: 'regular' });
      }
      const last = ring.pop(); ring = [ring[0], last, ...ring.slice(1)];
      date = nextPlayableDate(date);
    }
  }
  validateSchedule(games, ids);
  return games;
}

export function validateSchedule(games, teamIds) {
  const perTeam = Object.fromEntries(teamIds.map((id) => [id, 0]));
  const pairs = new Map(); const daily = new Map(); const ids = new Set();
  games.forEach((game) => {
    if (ids.has(game.id)) throw new Error('중복 경기 ID가 있습니다.'); ids.add(game.id);
    if (game.homeTeamId === game.awayTeamId) throw new Error('같은 구단끼리 경기를 편성할 수 없습니다.');
    [game.homeTeamId, game.awayTeamId].forEach((id) => { if (!(id in perTeam)) throw new Error('알 수 없는 구단이 일정에 포함되었습니다.'); perTeam[id] += 1; });
    const day = daily.get(game.date) || new Set(); if (day.has(game.homeTeamId) || day.has(game.awayTeamId)) throw new Error('하루 두 경기 편성 오류입니다.'); day.add(game.homeTeamId); day.add(game.awayTeamId); daily.set(game.date, day);
    const pair = [game.homeTeamId, game.awayTeamId].sort().join(':'); pairs.set(pair, (pairs.get(pair) || 0) + 1);
  });
  if (games.length !== 720 || Object.values(perTeam).some((count) => count !== 144) || [...pairs.values()].some((count) => count !== 16)) throw new Error('144경기 KBO 일정 검증에 실패했습니다.');
  return true;
}

export function nextScheduledDate(schedule, fromDate = '') {
  return [...new Set(schedule.filter((game) => game.status === 'scheduled' && game.date >= fromDate).map((game) => game.date))].sort()[0] || null;
}
