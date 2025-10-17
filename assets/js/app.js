// ===============================
// Dados do grafo — cenário inicial e base mutável
// ===============================
const nodes = {
    MA: { x: 200, y: 160 }, PI: { x: 420, y: 120 }, PA: { x: 460, y: 320 }, CE: { x: 700, y: 180 }, RN: { x: 860, y: 260 }, PB: { x: 1040, y: 360 }
};

// Enlaces iniciais (não-direcionais)
const edgesInitial = [
    ['MA', 'PI', 2], ['MA', 'PA', 5], ['MA', 'CE', 8],
    ['PI', 'CE', 3], ['PI', 'RN', 4], ['PI', 'PB', 7],
    ['PA', 'CE', 2], ['PA', 'PB', 9],
    ['CE', 'RN', 2],
    ['RN', 'PB', 1],
];

// Cópia mutável usada durante a simulação
let currentEdges = JSON.parse(JSON.stringify(edgesInitial));

// Origem/destino selecionáveis
let ORIGIN = 'MA';
let DEST = 'PB';

function toAdj(edges) {
    const g = {}; for (const k in nodes) g[k] = {};
    edges.forEach(([a, b, w]) => { g[a][b] = w; g[b][a] = w; });
    return g;
}

// ===============================
// Desenho do grafo
// ===============================
const svg = document.getElementById('stage');
function clearSVG() { while (svg.firstChild) svg.removeChild(svg.firstChild); }
function drawGraph(edges, highlight = [], removed = []) {
    clearSVG();
    edges.forEach(([a, b, w]) => {
        const A = nodes[a], B = nodes[b];
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', A.x); line.setAttribute('y1', A.y);
        line.setAttribute('x2', B.x); line.setAttribute('y2', B.y);
        const isRemoved = removed.find(e => sameEdge(e, [a, b]));
        const isHL = highlight.find(e => sameEdge(e, [a, b]));
        line.setAttribute('stroke', isRemoved ? '#8a2c2c' : (isHL ? '#53e4b3' : '#3b82f6'));
        line.setAttribute('stroke-width', isRemoved ? 5 : (isHL ? 6 : 3));
        line.setAttribute('opacity', isRemoved ? .7 : 1);
        line.setAttribute('stroke-linecap', 'round');
        svg.appendChild(line);

        const tx = (A.x + B.x) / 2, ty = (A.y + B.y) / 2;
        const wt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        wt.setAttribute('x', tx); wt.setAttribute('y', ty - 6);
        wt.setAttribute('text-anchor', 'middle'); wt.setAttribute('fill', '#c9d9ff');
        wt.setAttribute('font-size', '12'); wt.textContent = w;
        svg.appendChild(wt);
    });

    Object.entries(nodes).forEach(([k, p]) => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const cir = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        cir.setAttribute('cx', p.x); cir.setAttribute('cy', p.y);
        cir.setAttribute('r', 24); cir.setAttribute('fill', '#0e1a33');
        cir.setAttribute('stroke', '#27406b'); cir.setAttribute('stroke-width', '2');
        g.appendChild(cir);

        const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        tx.setAttribute('x', p.x); tx.setAttribute('y', p.y + 4);
        tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('fill', '#e5eeff');
        tx.setAttribute('font-weight', '700'); tx.textContent = k;
        g.appendChild(tx);
        svg.appendChild(g);
    });
}
function sameEdge(e1, e2) {
    const [a1, b1] = e1, [a2, b2] = e2; return (a1 === a2 && b1 === b2) || (a1 === b2 && b1 === a2);
}

// ===============================
// Dijkstra (SPF)
// ===============================
function dijkstra(adj, src) {
    const dist = {}, prev = {}, Q = new Set(Object.keys(adj));
    for (const v of Q) { dist[v] = Infinity; prev[v] = null; }
    dist[src] = 0;
    while (Q.size) {
        let u = null, best = Infinity; for (const v of Q) { if (dist[v] < best) { best = dist[v]; u = v; } }
        if (u === null) break; Q.delete(u);
        for (const [v, w] of Object.entries(adj[u])) {
            if (!Q.has(v)) continue;
            const alt = dist[u] + w;
            if (alt < dist[v]) { dist[v] = alt; prev[v] = u; }
        }
    }
    return { dist, prev };
}
function pathFromPrev(prev, src, dst) {
    const path = []; let u = dst; if (prev[u] === null && u !== src) return [];
    while (u) { path.unshift(u); if (u === src) break; u = prev[u]; }
    return path;
}
function nextHop(src, path) { return (path.length < 2) ? '-' : path[1]; }

// ===============================
// UI: mensagens, tabela, animação
// ===============================
const msgs = document.getElementById('msgs');
const rtBody = document.getElementById('rtBody');
const originLabel = document.getElementById('originLabel');

function log(msg, cls = '') {
    const d = document.createElement('div'); d.className = 'm ' + cls; d.textContent = msg; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
}
function clearLog() { msgs.innerHTML = ''; }

function fillRouteTable(adj, src, prevOld = null) {
    const { dist, prev } = dijkstra(adj, src);
    rtBody.innerHTML = '';
    Object.keys(adj).sort().forEach(dst => {
        const path = pathFromPrev(prev, src, dst);
        const hop = nextHop(src, path);
        const tr = document.createElement('tr');
        if (prevOld) {
            const { prev: prevOldMap } = prevOld;
            const oldPath = pathFromPrev(prevOldMap, src, dst).join('>');
            const newPath = path.join('>');
            if (oldPath && newPath && oldPath !== newPath) { tr.classList.add('changed'); }
        }
        tr.innerHTML = `<td><b>${dst}</b></td><td>${Number.isFinite(dist[dst]) ? dist[dst] : '∞'}</td><td>${hop}</td><td>${path.join(' → ')}</td>`;
        rtBody.appendChild(tr);
    });
    return { dist, prev };
}

function edgesFromAdj(adj) {
    const set = new Set(); const out = [];
    for (const a in adj) {
        for (const b in adj[a]) {
            const key = [a, b].sort().join('-');
            if (!set.has(key)) { set.add(key); out.push([a, b, adj[a][b]]); }
        }
    }
    return out;
}

// ===============================
// Simulações
// ===============================
function simulateLSAFlood(edges) {
    const adj = toAdj(edges);
    clearLog();
    log('🔍 Cada roteador mede seus enlaces diretos (custos).', '');
    log('📣 Roteadores criam LSAs (estado de enlace) com seus vizinhos e custos.', '');
    const seq = edges.map(([a, b]) => [a, b]);
    let i = 0; const highlights = [];
    const t = setInterval(() => {
        if (i < seq.length) {
            const [a, b] = seq[i];
            log(`🌊 LSA de ${a} e ${b} propagadas pela rede (flooding).`);
            highlights.push([a, b]);
            drawGraph(edges, highlights);
            i++;
        } else {
            clearInterval(t);
            log('🗺️ Todos têm a mesma LSDB (mesmo mapa). Agora cada um roda SPF (Dijkstra).', 'ok');
            simulateSPF(adj);
        }
    }, 450);
}

let lastSPF = null;
function simulateSPF(adj) {
    const res = dijkstra(adj, ORIGIN);
    const treeEdges = [];
    for (const v of Object.keys(adj)) {
        const p = res.prev[v]; if (p) { treeEdges.push([v, p]); }
    }
    drawGraph(edgesFromAdj(adj), treeEdges);
    lastSPF = { dist: res.dist, prev: res.prev };
    log(`✅ SPF concluído (perspectiva ${ORIGIN}). Tabela de roteamento atualizada.`, 'ok');
    fillRouteTable(adj, ORIGIN);
}

function simulateFailurePreset() {
    const beforeAdj = toAdj(currentEdges);
    const beforeSPF = dijkstra(beforeAdj, ORIGIN);

    // Evento: PI—RN falha; CE—RN aumenta custo
    log('⚠ Detecção: Hello/Keepalive falhou entre PI—RN. Link down.', 'warn');
    log('📉 CE mede aumento de custo para RN (congestão/atraso).', 'warn');

    // Aplicar alterações
    const removed = [['PI', 'RN']];
    currentEdges = currentEdges.filter(([a, b]) => !((a === 'PI' && b === 'RN') || (a === 'RN' && b === 'PI')));
    // Atualiza CE—RN para 50
    let updated = false;
    currentEdges = currentEdges.map(([a, b, w]) => {
        if (sameEdge([a, b], ['CE', 'RN'])) { updated = true; return [a, b, 50]; }
        return [a, b, w];
    });
    if (!updated) currentEdges.push(['CE', 'RN', 50]);

    drawGraph(currentEdges, [], removed);

    log('📣 LSAs atualizadas: remoção PI—RN e custo CE—RN=50. Flooding de atualizações.', '');

    const adj = toAdj(currentEdges);
    const res = dijkstra(adj, ORIGIN);
    const treeEdges = [];
    for (const v of Object.keys(adj)) {
        const p = res.prev[v]; if (p) { treeEdges.push([v, p]); }
    }
    setTimeout(() => {
        drawGraph(edgesFromAdj(adj), treeEdges);
        log('🔁 Todos recalculam SPF com a LSDB atualizada (mesmo mapa).', '');
        log('✅ Rede reconvergiu. Novas rotas instaladas nas tabelas.', 'ok');
        fillRouteTable(adj, ORIGIN, beforeSPF);
    }, 700);
}

// ===============================
// Controles extras: selecionar origem/destino, editar custos, remover enlace
// ===============================
const originSelect = document.getElementById('originSelect');
const destSelect = document.getElementById('destSelect');
const edgeA = document.getElementById('edgeA');
const edgeB = document.getElementById('edgeB');
const edgeW = document.getElementById('edgeW');

function populateSelectors() {
    const keys = Object.keys(nodes);
    function fill(sel) { sel.innerHTML = ''; keys.forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = k; sel.appendChild(o); }); }
    fill(originSelect); fill(destSelect); fill(edgeA); fill(edgeB);
    originSelect.value = ORIGIN; destSelect.value = DEST; edgeA.value = keys[0]; edgeB.value = keys[1];
}

function showPath(origin, dest) {
    const adj = toAdj(currentEdges);
    const { prev } = dijkstra(adj, origin);
    const path = pathFromPrev(prev, origin, dest);
    const highlight = [];
    for (let i = 0; i < path.length - 1; i++) { highlight.push([path[i], path[i + 1]]); }
    drawGraph(currentEdges, highlight);
    log(`⤳ Caminho destacado ${origin}→${dest}: ${path.join(' → ')}`, 'ok');
}

function applyEdgeCost(a, b, w) {
    w = Math.max(1, parseInt(w, 10) || 1);
    const beforeAdj = toAdj(currentEdges);
    const beforeSPF = dijkstra(beforeAdj, ORIGIN);

    let found = false;
    currentEdges = currentEdges.map(([x, y, c]) => {
        if (sameEdge([x, y], [a, b])) { found = true; return [x, y, w]; }
        return [x, y, c];
    });
    if (!found) currentEdges.push([a, b, w]);

    log(`🧮 ${a} e ${b} medem novo custo ${w}.`, '');
    log('📣 LSAs atualizadas são inundadas (flooding).', '');

    const adj = toAdj(currentEdges);
    const res = dijkstra(adj, ORIGIN);
    const treeEdges = []; for (const v of Object.keys(adj)) { const p = res.prev[v]; if (p) treeEdges.push([v, p]); }
    drawGraph(edgesFromAdj(adj), treeEdges);
    log('🔁 SPF recalculado.', 'ok');
    fillRouteTable(adj, ORIGIN, beforeSPF);
}

function removeEdge(a, b) {
    const beforeAdj = toAdj(currentEdges);
    const beforeSPF = dijkstra(beforeAdj, ORIGIN);

    const removed = [[a, b]];
    const lenBefore = currentEdges.length;
    currentEdges = currentEdges.filter(([x, y]) => !(sameEdge([x, y], [a, b])));
    if (currentEdges.length === lenBefore) { log('ℹ️ Enlace não existia — nenhuma remoção feita.', 'warn'); return; }

    drawGraph(currentEdges, [], removed);
    log(`🛠️ Falha/remoção do enlace ${a}—${b}.`, 'warn');
    log('📣 LSAs de remoção inundadas.', '');

    const adj = toAdj(currentEdges);
    const res = dijkstra(adj, ORIGIN);
    const treeEdges = []; for (const v of Object.keys(adj)) { const p = res.prev[v]; if (p) treeEdges.push([v, p]); }
    setTimeout(() => {
        drawGraph(edgesFromAdj(adj), treeEdges);
        log('🔁 Reconvergência concluída (SPF).', 'ok');
        fillRouteTable(adj, ORIGIN, beforeSPF);
    }, 500);
}

// ===============================
// Botões e inicialização
// ===============================
document.getElementById('btnRun').addEventListener('click', () => {
    currentEdges = JSON.parse(JSON.stringify(edgesInitial));
    drawGraph(currentEdges);
    simulateLSAFlood(currentEdges);
});
document.getElementById('btnFail').addEventListener('click', () => simulateFailurePreset());
document.getElementById('btnReset').addEventListener('click', () => {
    currentEdges = JSON.parse(JSON.stringify(edgesInitial));
    drawGraph(currentEdges);
    clearLog();
    rtBody.innerHTML = '';
    log('⏹ Pronto. Use os botões para iniciar a simulação.');
});
document.getElementById('btnShowPath').addEventListener('click', () => {
    ORIGIN = originSelect.value; DEST = destSelect.value; originLabel.textContent = ORIGIN; showPath(ORIGIN, DEST);
});

originSelect.addEventListener('change', () => { ORIGIN = originSelect.value; originLabel.textContent = ORIGIN; const adj = toAdj(currentEdges); drawGraph(currentEdges); fillRouteTable(adj, ORIGIN); log(`📍 Origem alterada para ${ORIGIN}.`, ''); });
destSelect.addEventListener('change', () => { DEST = destSelect.value; });
document.getElementById('btnApplyCost').addEventListener('click', () => applyEdgeCost(edgeA.value, edgeB.value, edgeW.value));
document.getElementById('btnRemoveEdge').addEventListener('click', () => removeEdge(edgeA.value, edgeB.value));

function init() {
    populateSelectors();
    drawGraph(currentEdges);
    log('⏹ Pronto. Use os botões para iniciar a simulação.');
}
init();