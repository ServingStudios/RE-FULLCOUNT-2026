import { DEFAULT_FACILITIES, KBO_TEAMS } from '../data/teams.js';
import { INITIAL_ROSTER } from '../data/roster-import-template.js';
import { createSimulationRoster } from '../data/simulation-roster.js';

export const SAVE_KEY = 're-fullcount-2026.save';
export const SAVE_VERSION = 2;

function initialPlayers(teams) {
  return INITIAL_ROSTER.length ? [...INITIAL_ROSTER] : createSimulationRoster(teams);
}

export function initialState() {
  const teams = KBO_TEAMS.map((team) => ({ ...team, record: { win: 0, loss: 0, draw: 0, streak: '-' }, finances: { cash: team.budget, monthlyRevenue: 0, monthlyExpense: 0 }, facilities: { ...DEFAULT_FACILITIES } }));
  const players = initialPlayers(teams);
  return {
    version: SAVE_VERSION, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    game: { title: 'RE : FULLCOUNT 2026', season: 2026, date: '2026-03-28', mode: null, userTeamId: null, tactics: { bunt: false, steal: false, intentionalWalk: false } },
    teams, players, rookies: [], schedules: [], results: [], news: [], transactions: [], history: { seasons: [] },
    registries: { names: players.map((player) => player.name), nextPlayerSequence: 1 }, settings: { matchView: 'combined' }
  };
}

export function saveGame(state) { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, version: SAVE_VERSION, updatedAt: new Date().toISOString() })); }

export function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
  try { return migrate(JSON.parse(raw)); } catch { return null; }
}

export function migrate(save) {
  if (!save || typeof save !== 'object') return null;
  if (!save.version || save.version > SAVE_VERSION) return null;
  if (save.version === 1) {
    const players = save.players?.length ? save.players : createSimulationRoster(save.teams || KBO_TEAMS);
    return { ...save, version: 2, players, schedules: save.schedules || [], results: save.results || [], registries: { ...(save.registries || {}), names: save.registries?.names?.length ? save.registries.names : players.map((player) => player.name) }, game: { ...save.game, date: save.game?.date || '2026-03-28', tactics: save.game?.tactics || { bunt: false, steal: false, intentionalWalk: false } } };
  }
  if (save.version === 2) return save;
  return null;
}

export function clearGame() { localStorage.removeItem(SAVE_KEY); }

export function buildCustomTeam(input) {
  return {
    id: `custom-${Date.now()}`, name: input.name, short: input.short, city: input.city, stadium: input.stadium,
    colors: [input.primary, input.secondary], budget: 18000000000, reputation: 22, custom: true,
    identity: { uniform: input.uniform, emblem: input.emblem }, record: { win: 0, loss: 0, draw: 0, streak: '-' },
    finances: { cash: 18000000000, monthlyRevenue: 0, monthlyExpense: 0 }, facilities: { stadium: 1, training: 1, rehab: 1, scouting: 1, youth: 1, clubhouse: 1 }
  };
}
