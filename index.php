<?php
// link-state/index.php
// Demonstração "Estado de Enlace (Link-State)" — animação, LSAs, SPF, reconvergência
header('Content-Type: text/html; charset=UTF-8');
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <?php include __DIR__ . '/includes/head-meta.php'; ?>
  <title>Estado de Enlace (Link-State) — Animação e Analogia</title>
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
  <header>
    <h1>Estado de Enlace (Link-State) — Demonstração Didática</h1>
    <small>Com analogia de viagem, LSAs, SPF (Dijkstra), edição de custos e reconvergência</small>
  </header>

  <main>
    <section class="card">
      <h2>Qual a lógica do algoritmo?</h2>
      <p class="note">
        <span class="pill">Link-State</span>
        Cada roteador mede seus <em>enlaces</em> diretos (custos para vizinhos), cria mensagens de estado de enlace (LSAs) e as <b>inunda</b> (flooding) pela rede.
        Todos passam a ter a <b>mesma LSDB</b> (mapa completo). Com esse mapa, cada um roda <b>SPF (Dijkstra)</b> para preencher a tabela de roteamento.
      </p>

      <h3>Analogia — Descobrir Caminho em uma Viagem</h3>
      <p>
        <span class="pill">Vetor Distância</span> = perguntar em <b>postos da PRF</b> a cada etapa.<br/>
        <span class="pill">Estado de Enlace</span> = ter o <b>mapa completo do Brasil</b> (LSAs) e calcular sozinho o melhor caminho.
      </p>

      <h3>Situação inicial</h3>
      <p class="note">Grafo com 6 roteadores (estados): MA, PI, PA, CE, RN, PB. Custos nos enlaces bidirecionais.</p>

      <div class="grid" style="margin:8px 0 6px">
        <div>
          <label for="originSelect">Origem (nó para tabela SPF)</label><br/>
          <select id="originSelect"></select>
        </div>
        <div>
          <label for="destSelect">Destino (destacar caminho)</label><br/>
          <select id="destSelect"></select>
        </div>
      </div>

      <div class="row" style="margin:8px 0 6px">
        <button id="btnRun" class="primary">▶ Rodar cenário inicial (LSA → SPF → Tabela)</button>
        <button id="btnFail">⚠ Simular falha/novo custo e reconvergir</button>
        <button id="btnShowPath">⤳ Mostrar rota origem→destino</button>
        <button id="btnReset">↺ Resetar</button>
      </div>

      <div class="divider"></div>

      <h3>Editor de Enlaces (simular atualização de custo)</h3>
      <div class="grid">
        <div>
          <label for="edgeA">Vértice A</label><br/>
          <select id="edgeA"></select>
        </div>
        <div>
          <label for="edgeB">Vértice B</label><br/>
          <select id="edgeB"></select>
        </div>
      </div>
      <div class="row" style="margin-top:6px">
        <label for="edgeW">Novo custo</label>
        <input type="number" id="edgeW" value="1" min="1" step="1" style="width:100px"/>
        <button id="btnApplyCost">💾 Aplicar custo (gera LSAs e recalcula SPF)</button>
        <button id="btnRemoveEdge">🗑 Remover enlace (falha)</button>
      </div>

      <h3>Mensagens trocadas (LSAs / detecção / reconvergência)</h3>
      <div id="msgs"></div>

      <h3>Tabela de Roteamento (perspectiva do nó <span class="kbd" id="originLabel">MA</span>)</h3>
      <table>
        <thead>
          <tr><th>Destino</th><th>Custo Total</th><th>Próximo Salto</th><th>Caminho</th></tr>
        </thead>
        <tbody id="rtBody"></tbody>
      </table>
    </section>

    <section class="card" id="stageWrap">
      <div class="legend">
        <span class="tag">Aresta ativa</span>
        <span class="tag" style="border-color:#3b7f3b;color:#88f1b0">Caminho curto (SPF)</span>
        <span class="tag" style="border-color:#8a2c2c;color:#f6a9a9">Falha/Retirada</span>
      </div>
      <svg id="stage" viewBox="0 0 1200 700"></svg>
      <p class="note" style="margin-top:8px">
        Dica: rode o cenário inicial para ver o flooding das LSAs e o SPF. Depois simule falhas/novos custos ou edite um enlace específico e observe a reconvergência.
      </p>
    </section>
  </main>

  <script src="assets/js/app.js"></script>
</body>
</html>
