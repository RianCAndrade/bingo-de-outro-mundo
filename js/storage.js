/* Camada de persistência: única responsável por falar com o localStorage. */

const STORAGE_KEY = 'bingo-outro-mundo:v1';
const MAX_NAME = 24;

function newId() {
  try {
    return crypto.randomUUID();
  } catch {
    // http:// na rede local não é secure context
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function defaultState() {
  return { version: 1, drawn: [], players: [] };
}

function normalizePlayers(raw) {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(p => p && typeof p.name === 'string' && p.name.trim() !== '')
    .map(p => ({
      id: typeof p.id === 'string' && p.id ? p.id : newId(),
      name: p.name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME),
      wins: Number.isInteger(p.wins) && p.wins >= 0 ? p.wins : 0
    }));
}

function loadState() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!data || typeof data !== 'object') return defaultState();

    // descarta lixo e duplicatas que possam ter sobrado de versões anteriores
    const drawn = [...new Set(Array.isArray(data.drawn) ? data.drawn : [])]
      .filter(n => Number.isInteger(n) && n >= 1 && n <= 75);

    return {
      ...defaultState(),
      ...data,
      drawn,
      players: normalizePlayers(data.players)
    };
  } catch {
    return defaultState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // quota cheia, modo privado ou storage bloqueado: jogo segue em memória
    return false;
  }
}

// function clearState() {
//   try {
//     localStorage.removeItem(STORAGE_KEY);
//   } catch {}
// }
