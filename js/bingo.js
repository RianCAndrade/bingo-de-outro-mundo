/* Lógica do jogo: sorteio, renderização e eventos. */

const MAX_NUM = 75;
const COLUMNS = ['B', 'I', 'N', 'G', 'O'];

const SPIN_MS = 900;          // duração total do giro
const SPIN_START_DELAY = 30;  // ms entre os primeiros números
const SPIN_EASE = 1.12;       // quanto o intervalo cresce a cada troca

const els = {
  ball: document.getElementById('last-ball'),
  draw: document.getElementById('btn-draw'),
  board: document.getElementById('board'),
  count: document.getElementById('draw-count'),
  hint: document.getElementById('board-hint'),
  reset: document.getElementById('btn-reset'),
  theme: document.getElementById('btn-theme'),
  announcer: document.getElementById('announcer'),
  btnAddPlayer: document.getElementById('btn-add-player'), // daqui pra baixo novos els 
  playerForm: document.getElementById('player-form'),
  playerName: document.getElementById('player-name'),
  playersList: document.getElementById('players'),
  playersCount: document.getElementById('players-count'),
  playersEmpty: document.getElementById('players-empty'),
  tplPlayer: document.getElementById('tpl-player'),
  playerFormWrap: document.getElementById('player-form-wrap'),
  roster: document.getElementById('roster'),
  history: document.getElementById('history'),
  historyEmpty: document.getElementById('history-empty'),
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let state = loadState();
const cells = new Map();
let spinning = false;

function columnOf(n) {
  return COLUMNS[Math.floor((n - 1) / 15)];
}

function buildBoard() {
  const frag = document.createDocumentFragment();

  for (let n = 1; n <= MAX_NUM; n++) {
    const el = document.createElement('div');
    el.className = 'board__num';
    el.textContent = n;
    cells.set(n, el);
    frag.append(el);
  }

  els.board.append(frag);
}

/* ---------- bola ---------- */

function paintBall(n) {
  els.ball.textContent = n;
  els.ball.dataset.col = columnOf(n);
}

function paintEmptyBall() {
  els.ball.textContent = '—';
  delete els.ball.dataset.col;
  els.ball.classList.remove('is-pop', 'is-spin');
}

function popBall() {
  els.ball.classList.remove('is-pop');
  void els.ball.offsetWidth;
  els.ball.classList.add('is-pop');
}

function spinTo(finalNumber) {
  if (reduceMotion.matches) {
    paintBall(finalNumber);
    popBall();
    return Promise.resolve();
  }

  return new Promise(resolve => {
    const delays = [];
    let delay = SPIN_START_DELAY;
    let total = 0;

    while (total + delay < SPIN_MS) {
      delays.push(delay);
      total += delay;
      delay *= SPIN_EASE;
    }

    els.ball.classList.remove('is-pop');
    els.ball.classList.add('is-spin');
    // delete els.ball.dataset.col

    let i = 0;

    const step = () => {
      if (i >= delays.length) {
        els.ball.classList.remove('is-spin');
        paintBall(finalNumber);
        popBall();
        resolve();
        return;
      }

      els.ball.textContent = 1 + Math.floor(Math.random() * MAX_NUM);
      // paintBall(1 + Math.floor(Math.random() * MAX_NUM));
      setTimeout(step, delays[i]);
      i++;
    };

    step();
  });
}

/* ---------- render ---------- */

function updateBoard() {
  const drawnSet = new Set(state.drawn);

  for (const [n, el] of cells) {
    el.classList.toggle('is-drawn', drawnSet.has(n));
  }
}

function renderHistory() {
  els.history.replaceChildren();

  const frag = document.createDocumentFragment();

  for (const n of state.drawn) {
    const li = document.createElement('li');
    li.className = 'ball ball--sm';
    li.dataset.col = columnOf(n);
    li.textContent = n;
    frag.append(li);
  }

  els.history.append(frag);
  els.historyEmpty.hidden = state.drawn.length > 0;
}



function updateHud() {
  const total = state.drawn.length;
  const finished = total >= MAX_NUM;

  els.count.textContent = `${total} de ${MAX_NUM} sorteados`;
  els.hint.textContent = finished ? 'fim de jogo' : `${MAX_NUM - total} restantes`;

  els.draw.disabled = finished || spinning;
  els.draw.textContent = finished
    ? 'Todos sorteados'
    : spinning
      ? 'Sorteando…'
      : 'Sortear número';
}

/* ---------- ações ---------- */

function drawNumber() {
  if (spinning) return;

  const drawnSet = new Set(state.drawn);
  const remaining = [];

  for (let n = 1; n <= MAX_NUM; n++) {
    if (!drawnSet.has(n)) remaining.push(n);
  }

  if (remaining.length === 0) return;

  const pick = remaining[Math.floor(Math.random() * remaining.length)];

  // grava antes de animar: se fechar a aba no meio do giro, não perde o número
  state.drawn.push(pick);
  saveState(state);

  spinning = true;
  updateHud();

 spinTo(pick).then(() => {
    spinning = false;
    updateBoard();
    renderHistory();          // ← nova linha
    updateHud();
    els.announcer.textContent = `Número sorteado: ${pick}`;
  });
}

function resetGame() {
  if (spinning || state.drawn.length === 0) return;
  if (!confirm('Reiniciar o sorteio? Os números sorteados serão apagados.')) return;

  state.drawn = [];
  saveState(state);          // em vez de clearState

  paintEmptyBall();
  updateBoard();
  renderHistory();
  updateHud();
  els.announcer.textContent = 'Sorteio reiniciado.';
}

function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;

  try {
    localStorage.setItem(`${STORAGE_KEY}:theme`, next);
  } catch {}
}

function restoreTheme() {
  try {
    const saved = localStorage.getItem(`${STORAGE_KEY}:theme`);
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  } catch {}
}

/* ---------- participantes ---------- */

function normalizeName(value) {
  return value.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
}

function renderPlayers() {
  els.playersList.replaceChildren();

  const frag = document.createDocumentFragment();

  for (const player of state.players) {
    const node = els.tplPlayer.content.firstElementChild.cloneNode(true);
    node.dataset.id = player.id;

    const main = node.querySelector('.chip__main');
    const wins = node.querySelector('.chip__wins');

    node.querySelector('.chip__name').textContent = player.name;

    wins.hidden = player.wins === 0;
    wins.textContent = `★ ${player.wins}`;

    main.setAttribute(
      'aria-label',
      `${player.name}, ${player.wins} prêmio(s). Marcar como ganhador.`
    );

    node.querySelector('.chip__remove')
      .setAttribute('aria-label', `Remover ${player.name}`);

    frag.append(node);
  }

  els.playersList.append(frag);

  const total = state.players.length;
  els.playersCount.textContent = total === 1 ? '1 participante' : `${total} participantes`;
  els.playersEmpty.hidden = total > 0;
  els.roster.hidden = total === 0;   // sem nomes, o painel lateral nem aparece
}

function addPlayer(rawName) {
  const name = normalizeName(rawName);
  if (!name) return false;

  const duplicate = state.players.some(p => p.name.toLowerCase() === name.toLowerCase());
  if (duplicate) return false;

  state.players.push({ id: newId(), name, wins: 0 });
  saveState(state);
  renderPlayers();
  return true;
}

function removePlayer(id) {
  const player = state.players.find(p => p.id === id);
  if (!player) return;
  if (!confirm(`Remover ${player.name}? O placar dele será perdido.`)) return;

  state.players = state.players.filter(p => p.id !== id);
  saveState(state);
  renderPlayers();
}

/* clique no nome = essa pessoa ganhou */
function awardWin(id) {
  if (spinning) return;

  const player = state.players.find(p => p.id === id);
  if (!player) return;

  const question = state.drawn.length
    ? `${player.name} ganhou esta rodada?\n\n${player.wins + 1}º prêmio dele. O sorteio será reiniciado.`
    : `Marcar mais um prêmio para ${player.name}?`;

  if (!confirm(question)) return;

  player.wins += 1;
  state.drawn = [];
  saveState(state);

  paintEmptyBall();
  updateBoard();
  renderHistory();
  updateHud();
  renderPlayers();

  els.announcer.textContent =
    `${player.name} ganhou. ${player.wins} prêmio(s). Novo bingo iniciado.`;
}

// function openPlayerForm() {
//   els.playerForm.hidden = false;
//   els.btnAddPlayer.setAttribute('aria-expanded', 'true');
//   els.playerName.focus();
// }

// function closePlayerForm() {
//   els.playerForm.hidden = true;
//   els.btnAddPlayer.setAttribute('aria-expanded', 'false');
// }

function setPlayerForm(open, focusButton = false) {
  els.playerFormWrap.dataset.open = String(open);
  els.playerFormWrap.inert = !open;
  els.btnAddPlayer.setAttribute('aria-expanded', String(open));
  els.btnAddPlayer.classList.toggle('is-open', open);

  if (open) els.playerName.focus();
  else if (focusButton) els.btnAddPlayer.focus();
}

/* ---------- init ---------- */

restoreTheme();
buildBoard();
updateBoard();
renderHistory();
updateHud();
renderPlayers();

const lastDrawn = state.drawn.at(-1);
if (lastDrawn === undefined) {
  paintEmptyBall();
} else {
  paintBall(lastDrawn);
}

els.draw.addEventListener('click', drawNumber);
els.reset.addEventListener('click', resetGame);
els.theme.addEventListener('click', toggleTheme);

document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  if (e.target.closest('button, input, textarea, select')) return;

  e.preventDefault();
  drawNumber();
});

els.btnAddPlayer.addEventListener('click', () => {
  setPlayerForm(els.playerFormWrap.dataset.open !== 'true', true);
});

// els.btnAddPlayer.addEventListener('click', () => {
//   if (els.playerForm.hidden) openPlayerForm();
//   else closePlayerForm();
// });

els.playerForm.addEventListener('submit', e => {
  e.preventDefault();

  if (addPlayer(els.playerName.value)) {
    els.playerName.value = '';
    els.announcer.textContent = 'Participante adicionado.';
  } else {
    els.playerName.classList.add('is-invalid');
    els.playerName.select();
  }

  els.playerName.focus();
});

els.playerName.addEventListener('input', () => {
  els.playerName.classList.remove('is-invalid');
});

els.playerName.addEventListener('keydown', e => {
  if (e.key === 'Escape') setPlayerForm(false, true);
});

// els.playerName.addEventListener('keydown', e => {
//   if (e.key === 'Escape') closePlayerForm();
// });

els.playersList.addEventListener('click', e => {
  const removeBtn = e.target.closest('.chip__remove');
  const li = e.target.closest('[data-id]');
  if (!li) return;

  if (removeBtn) removePlayer(li.dataset.id);
  else if (e.target.closest('.chip__main')) awardWin(li.dataset.id);
});