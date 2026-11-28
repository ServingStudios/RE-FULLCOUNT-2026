/**
 * 공식 등록선수 데이터가 연결되기 전 경기 엔진을 검증하기 위한 투명한 가상 로스터입니다.
 * 실존 인물 정보가 아니며, 공식 명단을 가져오면 해당 팀의 임시 선수는 교체할 수 있습니다.
 */
const POSITIONS = ['포수', '1루수', '2루수', '3루수', '유격수', '외야수', '외야수', '외야수', '내야수', '외야수'];

export function blankBattingStats() { return { g: 0, pa: 0, ab: 0, h: 0, doubles: 0, triples: 0, hr: 0, r: 0, rbi: 0, sb: 0, bb: 0, so: 0, sf: 0, sh: 0 }; }
export function blankPitchingStats() { return { g: 0, gs: 0, w: 0, l: 0, sv: 0, hld: 0, outs: 0, er: 0, h: 0, bb: 0, so: 0, qs: 0 }; }

export function createSimulationRoster(teams) {
  const players = [];
  teams.forEach((team, teamIndex) => {
    POSITIONS.forEach((position, index) => {
      const rating = Math.min(79, 48 + Math.floor(team.reputation / 3) + ((index * 7 + teamIndex * 3) % 13));
      players.push({
        id: `sim-${team.id}-b-${index + 1}`, name: `${team.short} 가상 타자 ${String(index + 1).padStart(2, '0')}`,
        teamId: team.id, position, realPlayer: false, simulationPlaceholder: true, bats: index % 3 ? '우' : '좌', throws: '우',
        condition: 78 + ((index * 3) % 15), fatigue: 8 + (index % 5), morale: 55, injury: null,
        attributes: { contact: rating, power: Math.max(35, rating - 3 + (index % 9)), eye: rating - 1, speed: rating - 3 + ((index * 2) % 9), fielding: rating - 4, arm: rating - 2, durability: 58 + ((index * 5) % 27) },
        seasonStats: blankBattingStats(), careerStats: blankBattingStats()
      });
    });
    for (let index = 0; index < 10; index += 1) {
      const rating = Math.min(82, 50 + Math.floor(team.reputation / 3) + ((index * 5 + teamIndex * 7) % 14));
      players.push({
        id: `sim-${team.id}-p-${index + 1}`, name: `${team.short} 가상 투수 ${String(index + 1).padStart(2, '0')}`,
        teamId: team.id, position: '투수', realPlayer: false, simulationPlaceholder: true, bats: '우', throws: index % 4 ? '우' : '좌',
        condition: 78 + ((index * 2) % 16), fatigue: index < 5 ? index * 8 : 5 + (index * 3), morale: 55, injury: null,
        attributes: { velocity: rating + 2, control: rating - 1, stuff: rating, stamina: index < 5 ? rating + 4 : Math.max(35, rating - 13), movement: rating - 1, durability: 55 + ((index * 4) % 30) },
        seasonStats: blankPitchingStats(), careerStats: blankPitchingStats()
      });
    }
  });
  return players;
}
