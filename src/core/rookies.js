const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '전', '홍'];
const GIVEN = ['도윤', '서준', '지호', '민재', '현우', '준혁', '우진', '건우', '시우', '태윤', '지훈', '하준', '유찬', '성민', '재현', '승현', '은찬', '태경', '규민', '진호', '시온', '도현', '윤성', '주원', '혁준', '준서', '민규', '현준', '강민', '시환'];
const POSITIONS = ['투수', '포수', '1루수', '2루수', '3루수', '유격수', '외야수'];
const TYPES = ['조기 성장형', '꾸준 성장형', '대기만성형', '고점 도전형', '숨은 원석형'];
const TRAITS = ['승부근성', '성실함', '압박 강함', '팀 플레이어', '기복 있음', '유리몸'];

export function createId(prefix, sequence) { return `${prefix}-${sequence}-${Math.random().toString(36).slice(2, 8)}`; }

export function uniqueKoreanName(usedNames, random = Math.random) {
  const capacity = SURNAMES.length * GIVEN.length;
  if (usedNames.size >= capacity) throw new Error('현재 이름 풀에서 사용할 수 있는 이름이 없습니다. 이름 풀을 확장하세요.');
  for (let attempt = 0; attempt < capacity * 2; attempt += 1) {
    const name = `${SURNAMES[Math.floor(random() * SURNAMES.length)]}${GIVEN[Math.floor(random() * GIVEN.length)]}`;
    if (!usedNames.has(name)) return name;
  }
  for (const surname of SURNAMES) for (const given of GIVEN) if (!usedNames.has(`${surname}${given}`)) return `${surname}${given}`;
  throw new Error('고유 이름 생성에 실패했습니다.');
}

export function generateRookie({ usedNames, sequence, random = Math.random }) {
  const name = uniqueKoreanName(usedNames, random);
  const potential = 42 + Math.floor(random() * 48);
  const current = Math.max(28, potential - 13 - Math.floor(random() * 18));
  const position = POSITIONS[Math.floor(random() * POSITIONS.length)];
  const isPitcher = position === '투수';
  const attributes = isPitcher
    ? { velocity: current + Math.floor(random() * 8), control: current, stuff: current + Math.floor(random() * 7), stamina: current, movement: current, durability: 45 + Math.floor(random() * 36) }
    : { contact: current, power: current - 2 + Math.floor(random() * 8), eye: current, speed: current + Math.floor(random() * 7), fielding: current, arm: current, durability: 45 + Math.floor(random() * 36) };
  return {
    id: createId('rookie', sequence), name, realPlayer: false, nationality: '대한민국', position,
    birthDate: `${2007 + Math.floor(random() * 2)}-${String(1 + Math.floor(random() * 12)).padStart(2, '0')}-${String(1 + Math.floor(random() * 28)).padStart(2, '0')}`,
    potential, attributes, developmentType: TYPES[Math.floor(random() * TYPES.length)], trait: TRAITS[Math.floor(random() * TRAITS.length)],
    estimatedValue: (potential * potential * 190000).toLocaleString('ko-KR'), scouting: 35 + Math.floor(random() * 45), drafted: false
  };
}

export function generateRookies(state, count = 20) {
  const used = new Set(state.registries.names);
  const rookies = [];
  for (let i = 0; i < count; i += 1) {
    const rookie = generateRookie({ usedNames: used, sequence: state.registries.nextPlayerSequence + i });
    used.add(rookie.name); rookies.push(rookie);
  }
  return { rookies, names: [...used], nextPlayerSequence: state.registries.nextPlayerSequence + count };
}
