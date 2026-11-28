/**
 * 공식 KBO 출처로 검증한 선수 데이터를 이 배열에 주입하십시오.
 * 실제 선수 데이터는 생성 선수와 절대 섞지 않으며, ID는 영구적으로 유지합니다.
 */
export const INITIAL_ROSTER = [];

export const ROSTER_RECORD_SHAPE = {
  id: 'kbo-2026-고유번호', name: '선수명', teamId: 'lg', realPlayer: true,
  birthDate: '2000-01-01', nationality: '대한민국', position: '내야수',
  bats: '우', throws: '우', jerseyNumber: 0, rosterClass: '1군',
  salary: 0, contract: { years: 1, endsAt: '2026-12-31' },
  attributes: { contact: 50, power: 50, eye: 50, speed: 50, fielding: 50, arm: 50, durability: 50 },
  potential: 50, seasonStats: {}, careerStats: {}
};
