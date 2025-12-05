const CSV_PATH = "../data/games.csv";

async function carregarDados() {
  const r = await fetch(CSV_PATH);
  if (!r.ok) throw new Error("Falha ao carregar dataset: " + r.status);
  const t = await r.text();
  return parseCSV(t);
}

function parseCSV(text) {
  const linhas = text.trim().split(/\r?\n/);
  const cab = linhas.shift().split(',');
  return linhas.map(l => {
    // simple split (dataset has no commas inside fields)
    const cols = l.split(',');
    const obj = {};
    cab.forEach((h, i) => obj[h] = cols[i] || '');
    obj.id = Number(obj.id || 0);
    return obj;
  });
}

// search implementations
function buscaSequencial(arr, termo, plataforma, genero, exact = false) {
  const low = termo.toLowerCase();
  return arr.filter(r => {
    const okPlat = !plataforma || r.platform === plataforma;
    const okGen = !genero || r.genre === genero;
    const okTerm = exact ? (r.title === termo) : r.title.toLowerCase().includes(low);
    return okPlat && okGen && okTerm;
  });
}

function construirIndice(arr) {
  const idx = arr.map((r, i) => ({ key: r.title, idx: i }));
  idx.sort((a, b) => a.key.localeCompare(b.key));
  return idx;
}

function buscaIndexada(arr, indexArr, termo, plataforma, genero, exact = false) {
  if (!termo) return [];
  if (exact) {
    let l = 0, r = indexArr.length - 1, lb = -1, rb = -1;
    while (l <= r) { const m = (l + r) >> 1; const c = indexArr[m].key.localeCompare(termo); if (c < 0) l = m + 1; else { r = m - 1; if (c === 0) lb = m; } }
    if (lb === -1) return [];
    l = lb; r = indexArr.length - 1;
    while (l <= r) { const m = (l + r) >> 1; const c = indexArr[m].key.localeCompare(termo); if (c > 0) r = m - 1; else { l = m + 1; if (c === 0) rb = m; } }
    const results = []; for (let i = lb; i <= rb; i++) { const rec = arr[indexArr[i].idx]; if ((!plataforma || rec.platform === plataforma) && (!genero || rec.genre === genero)) results.push(rec); } return results;
  } else {
    const low = termo.toLowerCase();
    const out = [];
    for (const it of indexArr) { if (it.key.toLowerCase().includes(low)) { const rec = arr[it.idx]; if ((!plataforma || rec.platform === plataforma) && (!genero || rec.genre === genero)) out.push(rec); } }
    return out;
  }
}

function construirHash(arr) {
  const mapa = new Map();
  arr.forEach(r => { const k = r.title; if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(r); });
  return mapa;
}

function buscaHash(mapa, termo, plataforma, genero, exact = false) {
  if (!termo) return [];
  if (exact) {
    const v = mapa.get(termo) || [];
    return v.filter(r => (!plataforma || r.platform === plataforma) && (!genero || r.genre === genero));
  } else {
    const low = termo.toLowerCase();
    const out = [];
    for (const [k, arr] of mapa.entries()) { if (k.toLowerCase().includes(low)) { for (const r of arr) if ((!plataforma || r.platform === plataforma) && (!genero || r.genre === genero)) out.push(r); } }
    return out;
  }
}

function medir(fn, rep = 30) {
  const tempos = []; let res = null;
  for (let i = 0; i < rep; i++) { const t0 = performance.now(); res = fn(); const t1 = performance.now(); tempos.push(t1 - t0); }
  const soma = tempos.reduce((a, b) => a + b, 0); const media = soma / tempos.length;
  const sd = Math.sqrt(tempos.reduce((s, v) => s + (v - media) ** 2, 0) / tempos.length);
  return { tempos, media, sd, min: Math.min(...tempos), max: Math.max(...tempos), res };
}

function formatMs(x) { return x.toFixed(3) + ' ms'; }

// Globals
let DADOS = [], INDICE = [], HASH = null;

// UI helpers
function makeCard(rec) {
  const div = document.createElement('div'); div.className = 'card';
  const img = document.createElement('img'); img.src = '../' + (rec.cover || 'assets/covers/placeholder.svg'); img.alt = rec.title;
  const meta = document.createElement('div'); meta.className = 'meta'; meta.innerHTML = `<h3>${rec.title}</h3><p>${rec.genre} • ${rec.platform}</p>`;
  div.appendChild(img); div.appendChild(meta);
  return div;
}

function renderResultsTo(prefix, list) {
  const cards = document.getElementById(prefix + '_cards');
  const table = document.getElementById(prefix + '_table').querySelector('tbody');
  const stats = document.getElementById(prefix + '_stats');
  const timing = document.getElementById(prefix + '_timing');
  const log = document.getElementById(prefix + '_log');
  if (!cards || !table) return;
  cards.innerHTML = ''; table.innerHTML = '';
  stats.textContent = `${list.length} registro(s) encontrados.`;
  const max = Math.min(list.length, 200);
  for (let i = 0; i < max; i++) {
    const r = list[i];
    cards.appendChild(makeCard(r));
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.title}</td><td>${r.genre}</td><td>${r.platform}</td><td>${r.release_date}</td>`;
    table.appendChild(tr);
  }
  if (list.length > max) {
    const tr = document.createElement('tr'); tr.innerHTML = `<td colspan="4"><em>Mostrando os primeiros ${max} resultados... use filtros para refinar.</em></td>`; table.appendChild(tr);
  }
  if (log) log.textContent = '';
  if (timing) timing.textContent = '';
}

// Setup per-section handlers
function setupSectionHandlers() {
  // Sequencial
  const seqBtn = document.getElementById('seq_btnSearch');
  const seqBench = document.getElementById('seq_btnBench');
  if (seqBtn) seqBtn.addEventListener('click', () => {
    const termo = document.getElementById('seq_searchInput').value.trim();
    const exact = document.getElementById('seq_exactMatch').checked;
    const plat = document.getElementById('seq_platformFilter').value;
    const gen = document.getElementById('seq_genreFilter').value;
    if (!termo) { document.getElementById('seq_log').textContent = 'Digite um termo de busca.'; return; }
    const res = buscaSequencial(DADOS, termo, plat, gen, exact);
    renderResultsTo('seq', res);
    // run benchmark automatically
    try {
      const rep = 30;
      const bench = medir(() => buscaSequencial(DADOS, termo, plat, gen, exact), rep);
      document.getElementById('seq_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">Sequencial</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
    } catch (e) { console.error('bench seq error', e); }
  });
  if (seqBench) seqBench.addEventListener('click', () => {
    const termo = document.getElementById('seq_searchInput').value.trim();
    const exact = document.getElementById('seq_exactMatch').checked;
    const plat = document.getElementById('seq_platformFilter').value;
    const gen = document.getElementById('seq_genreFilter').value;
    if (!termo) { document.getElementById('seq_log').textContent = 'Digite um termo de busca.'; return; }
    const rep = 30;
    const s = medir(() => buscaSequencial(DADOS, termo, plat, gen, exact), rep);
    document.getElementById('seq_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">Sequencial</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
  });

  // Indexada
  const idxBtn = document.getElementById('idx_btnSearch');
  const idxBench = document.getElementById('idx_btnBench');
  if (idxBtn) idxBtn.addEventListener('click', () => {
    const termo = document.getElementById('idx_searchInput').value.trim();
    const exact = document.getElementById('idx_exactMatch').checked;
    const plat = document.getElementById('idx_platformFilter').value;
    const gen = document.getElementById('idx_genreFilter').value;
    if (!termo) { document.getElementById('idx_log').textContent = 'Digite um termo de busca.'; return; }
    const res = buscaIndexada(DADOS, INDICE, termo, plat, gen, exact);
    renderResultsTo('idx', res);
    try {
      const rep = 30;
      const bench = medir(() => buscaIndexada(DADOS, INDICE, termo, plat, gen, exact), rep);
      document.getElementById('idx_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">Indexada</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
    } catch (e) { console.error('bench idx error', e); }
  });
  if (idxBench) idxBench.addEventListener('click', () => {
    const termo = document.getElementById('idx_searchInput').value.trim();
    const exact = document.getElementById('idx_exactMatch').checked;
    const plat = document.getElementById('idx_platformFilter').value;
    const gen = document.getElementById('idx_genreFilter').value;
    if (!termo) { document.getElementById('idx_log').textContent = 'Digite um termo de busca.'; return; }
    const rep = 30;
    const s = medir(() => buscaSequencial(DADOS, termo, plat, gen, exact), rep);
    const i = medir(() => buscaIndexada(DADOS, INDICE, termo, plat, gen, exact), rep);
    document.getElementById('idx_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">Indexada</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
  });

  // HashMap
  const hashBtn = document.getElementById('hash_btnSearch');
  const hashBench = document.getElementById('hash_btnBench');
  if (hashBtn) hashBtn.addEventListener('click', () => {
    const termo = document.getElementById('hash_searchInput').value.trim();
    const exact = document.getElementById('hash_exactMatch').checked;
    const plat = document.getElementById('hash_platformFilter').value;
    const gen = document.getElementById('hash_genreFilter').value;
    if (!termo) { document.getElementById('hash_log').textContent = 'Digite um termo de busca.'; return; }
    const res = buscaHash(HASH, termo, plat, gen, exact);
    renderResultsTo('hash', res);
    try {
      const rep = 30;
      const bench = medir(() => buscaHash(HASH, termo, plat, gen, exact), rep);
      document.getElementById('hash_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">HashMap</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
    } catch (e) { console.error('bench hash error', e); }
  });
  if (hashBench) hashBench.addEventListener('click', () => {
    const termo = document.getElementById('hash_searchInput').value.trim();
    const exact = document.getElementById('hash_exactMatch').checked;
    const plat = document.getElementById('hash_platformFilter').value;
    const gen = document.getElementById('hash_genreFilter').value;
    if (!termo) { document.getElementById('hash_log').textContent = 'Digite um termo de busca.'; return; }
    const rep = 30;
    const h = medir(() => buscaHash(HASH, termo, plat, gen, exact), rep);
    document.getElementById('hash_timing').innerHTML = `<div class="timing-table"><div class="timing-row"><span class="timing-label">Método:</span><span class="timing-value">HashMap</span></div><div class="timing-row"><span class="timing-label">Média:</span><span class="timing-value">${formatMs(bench.media)}</span></div><div class="timing-row"><span class="timing-label">Desvio:</span><span class="timing-value">${formatMs(bench.sd)}</span></div><div class="timing-row"><span class="timing-label">Mínimo:</span><span class="timing-value">${formatMs(bench.min)}</span></div><div class="timing-row"><span class="timing-label">Máximo:</span><span class="timing-value">${formatMs(bench.max)}</span></div></div>`;
  });
}

// populate filters for all panels
function populateAllFilters() {
  const plats = Array.from(new Set(DADOS.map(r => r.platform))).sort();
  const gens = Array.from(new Set(DADOS.map(r => r.genre))).sort();
  ['seq', 'idx', 'hash'].forEach(prefix => {
    const platSel = document.getElementById(prefix + '_platformFilter');
    const genSel = document.getElementById(prefix + '_genreFilter');
    if (platSel) { platSel.innerHTML = '<option value="">Todas</option>'; plats.forEach(p => { const o = document.createElement('option'); o.value = p; o.textContent = p; platSel.appendChild(o); }); }
    if (genSel) { genSel.innerHTML = '<option value="">Todos</option>'; gens.forEach(g => { const o = document.createElement('option'); o.value = g; o.textContent = g; genSel.appendChild(o); }); }
  });
}

// Navigation
function showSection(name) {
  ['home', 'seq', 'idx', 'hash', 'catalog', 'about'].forEach(s => {
    const el = document.getElementById(s + 'Section');
    if (el) el.style.display = (s === name ? '' : 'none');
    const btn = document.querySelector('.nav-btn[data-section="' + s + '"]');
    if (btn) btn.classList.toggle('active', s === name);
  });
  // if entering catalog, clear container
  if (name === 'catalog') { const c = document.getElementById('catalog_container'); if (c) c.innerHTML = ''; }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Catalog actions
function setupCatalogButtons() {
  const showAll = document.getElementById('catalog_showAll');
  const backBtn = document.getElementById('catalog_back');
  const container = document.getElementById('catalog_container');
  if (showAll) showAll.addEventListener('click', () => {
    if (!container) return;
    container.innerHTML = '';
    const list = document.createElement('div'); list.className = 'catalog-list';
    DADOS.forEach(r => {
      const it = document.createElement('div'); it.className = 'catalog-item'; it.textContent = `${r.title} — ${r.genre} — ${r.platform} — ${r.release_date}`;
      list.appendChild(it);
    });
    container.appendChild(list);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  if (backBtn) backBtn.addEventListener('click', () => { if (container) container.innerHTML = ''; });
}

// init: load data, build index/hash, populate filters, setup handlers and nav
async function init() {
  try {
    DADOS = await carregarDados();
    INDICE = construirIndice(DADOS);
    HASH = construirHash(DADOS);
    populateAllFilters();
    setupSectionHandlers();
    setupCatalogButtons();
    // bind nav buttons
    document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => showSection(b.dataset.section)));
    // initial view
    showSection('home');
    console.log('Init OK — registros:', DADOS.length, 'Índice:', INDICE.length);
  } catch (e) {
    console.error('Init error', e);
    alert('Erro ao inicializar: ' + e.message);
  }
}

init();
