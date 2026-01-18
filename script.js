const API_KEY = "BSPLGWZK400CAKH1";

const carteira = [
  {ativo:"ABEV3", area:"Consumo", setor:"Bebidas", investido:132.75},
  {ativo:"BBAS3", area:"Financeiro", setor:"Bancos", investido:236.60},
  {ativo:"ITUB4", area:"Financeiro", setor:"Bancos", investido:120.12},
  {ativo:"PETR4", area:"Energia", setor:"Petróleo e Gás", investido:102.36}
];

// ===== API =====
async function buscarPrecoReal(ativo) {
  try {
    const res = await fetch(`https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${ativo}.SA&apikey=${API_KEY}`);
    const data = await res.json();
    return parseFloat(data["Global Quote"]["05. price"]);
  } catch {
    return null;
  }
}

// ===== DASHBOARD =====
let chartArea, chartSetor;

async function carregarDashboard() {
  const tbody = document.getElementById("tabela");
  const resumo = document.getElementById("resumo");

  tbody.innerHTML = "";
  resumo.innerHTML = "";

  let totalInvestido = 0;
  let totalAtual = 0;
  let areaMap = {};
  let setorMap = {};

  for (const a of carteira) {
    const preco = await buscarPrecoReal(a.ativo) ?? a.investido;
    const lucro = preco - a.investido;
    const rent = (lucro / a.investido) * 100;

    totalInvestido += a.investido;
    totalAtual += preco;

    areaMap[a.area] = (areaMap[a.area] || 0) + preco;
    setorMap[a.setor] = (setorMap[a.setor] || 0) + lucro;

    tbody.innerHTML += `
      <tr>
        <td>${a.ativo}</td>
        <td>${a.area}</td>
        <td>${a.setor}</td>
        <td>R$ ${a.investido.toFixed(2)}</td>
        <td>R$ ${preco.toFixed(2)}</td>
        <td class="${lucro>=0?'positivo':'negativo'}">R$ ${lucro.toFixed(2)}</td>
        <td class="${rent>=0?'positivo':'negativo'}">${rent.toFixed(2)}%</td>
      </tr>`;
  }

  resumo.innerHTML = `
    <div class="metric"><h4>Investido</h4><h2>R$ ${totalInvestido.toFixed(2)}</h2></div>
    <div class="metric"><h4>Atual</h4><h2>R$ ${totalAtual.toFixed(2)}</h2></div>
    <div class="metric"><h4>Lucro</h4><h2 class="${(totalAtual-totalInvestido)>=0?'positivo':'negativo'}">
      R$ ${(totalAtual-totalInvestido).toFixed(2)}</h2></div>
    <div class="metric"><h4>Rentabilidade</h4><h2>${(((totalAtual-totalInvestido)/totalInvestido)*100).toFixed(2)}%</h2></div>
  `;

  gerarGraficos(areaMap, setorMap);
}

// ===== GRÁFICOS =====
function gerarGraficos(areaMap, setorMap) {
  chartArea?.destroy();
  chartSetor?.destroy();

  chartArea = new Chart(graficoArea, {
    type: "doughnut",
    data: { labels: Object.keys(areaMap), datasets: [{ data: Object.values(areaMap) }] },
    options: { cutout: "75%" }
  });

  chartSetor = new Chart(graficoSetor, {
    type: "bar",
    data: { labels: Object.keys(setorMap), datasets: [{ data: Object.values(setorMap) }] },
    options: { plugins: { legend: { display: false } } }
  });
}

// ===== TEMPO REAL =====
let dadosTempoReal = [];
let chartTempoReal;
let precoAlvo = null;
let ATIVO = "PETR4";

async function atualizarTempoReal() {
  const preco = await buscarPrecoReal(ATIVO);
  if (!preco) return;

  const hora = new Date().toLocaleTimeString();
  dadosTempoReal.push({hora, preco});
  if (dadosTempoReal.length > 20) dadosTempoReal.shift();

  if (!chartTempoReal) {
    chartTempoReal = new Chart(graficoTempoReal, {
      type: "line",
      data: {
        labels: dadosTempoReal.map(d=>d.hora),
        datasets: [{ data: dadosTempoReal.map(d=>d.preco), tension: 0.4 }]
      },
      options: { plugins: { legend: { display: false } } }
    });
  } else {
    chartTempoReal.data.labels = dadosTempoReal.map(d=>d.hora);
    chartTempoReal.data.datasets[0].data = dadosTempoReal.map(d=>d.preco);
    chartTempoReal.update();
  }

  if (precoAlvo && preco >= precoAlvo) {
    alert(`🚨 ${ATIVO} atingiu R$ ${preco}`);
    precoAlvo = null;
  }
}

// ===== CONTROLES =====
ativoSelect.addEventListener("change", e => {
  ATIVO = e.target.value;
  dadosTempoReal = [];
  chartTempoReal?.destroy();
  chartTempoReal = null;
  carregarTradingView(ATIVO);
});

btnAlerta.addEventListener("click", () => {
  precoAlvo = parseFloat(alertaPreco.value);
  alert("Alerta criado!");
});

// ===== TRADINGVIEW =====
function carregarTradingView(ativo) {
  tradingview_chart.innerHTML = "";
  new TradingView.widget({
    symbol: `BMFBOVESPA:${ativo}`,
    interval: "5",
    theme: document.body.classList.contains("light") ? "light" : "dark",
    locale: "br",
    container_id: "tradingview_chart",
    width: "100%",
    height: 420
  });
}

// ===== THEME =====
toggleTheme.onclick = () => {
  document.body.classList.toggle("light");
};

// ===== START =====
carregarDashboard();
carregarTradingView("PETR4");
atualizarTempoReal();
setInterval(atualizarTempoReal, 60000);

