const corVerde = "#2e9e5b";
const corVermelha = "#c71919";
const corAzul = "#4285d8";
const corLaranja = "#e66a32";
const corGrade = "#e5eaf0";
const corTexto = "#43534b";

let graficos = [
  {
    titulo: "Rendimento por dia (kWh gerado por kWh/m² de sol)",
    descricao: "Divide a energia pelo sol recebido, então dias nublados não parecem falha.",
    nota: "Barras vermelhas indicam valores abaixo de 60% da mediana ilustrativa.",
    tipo: "bar",
    eixoX: "Dia",
    eixoY: "Rendimento",
    maxY: 1.6,
    dados: {
      labels: ["23/09", "25/09", "27/09", "29/09", "01/10", "13/11"],
      datasets: [
        {
          label: "Rendimento",
          data: [1.38, 1.42, 1.31, 1.35, 1.29, 0.42],
          backgroundColor: [corVerde, corVerde, corVerde, corVerde, corVerde, corVermelha],
          borderRadius: 6,
        },
        {
          type: "line",
          label: "Mediana",
          data: [1.34, 1.34, 1.34, 1.34, 1.34, 1.34],
          borderColor: "#b9c6bc",
          borderDash: [5, 4],
          pointRadius: 0,
        },
      ],
    },
    legenda: [
      { cor: corVerde, texto: "Rendimento normal (≥ 60%)" },
      { cor: corVermelha, texto: "Anomalia / sujeira (< 60%)" },
      { cor: "#b9c6bc", linha: true, texto: "Mediana: 1,34" },
    ],
    miniatura: '<svg viewBox="0 0 100 76" aria-hidden="true"><rect x="10" y="30" width="10" height="40" rx="2" fill="#2e9e5b"/><rect x="27" y="24" width="10" height="46" rx="2" fill="#2e9e5b"/><rect x="44" y="34" width="10" height="36" rx="2" fill="#2e9e5b"/><rect x="61" y="28" width="10" height="42" rx="2" fill="#2e9e5b"/><rect x="78" y="54" width="10" height="16" rx="2" fill="#c71919"/></svg>',
  },
  {
    titulo: "Dispersão Solar: kW vs Irradiação",
    descricao: "A relação entre irradiação e potência AC aparece como pontos ilustrativos.",
    nota: "Os pontos não representam medições reais da estação.",
    tipo: "scatter",
    eixoX: "linear",
    tituloEixoX: "Irradiação (W/m²)",
    tituloEixoY: "Potência AC (W)",
    maxX: 800,
    maxY: 1500,
    dados: {
      datasets: [{
        label: "Pontos ilustrativos",
        data: [
          { x: 0, y: 0 }, { x: 40, y: 15 }, { x: 70, y: 30 }, { x: 95, y: 48 },
          { x: 120, y: 80 }, { x: 145, y: 105 }, { x: 165, y: 130 }, { x: 185, y: 160 },
          { x: 210, y: 185 }, { x: 230, y: 220 }, { x: 255, y: 250 }, { x: 280, y: 275 },
          { x: 305, y: 320 }, { x: 330, y: 355 }, { x: 350, y: 390 }, { x: 370, y: 430 },
          { x: 395, y: 465 }, { x: 420, y: 510 }, { x: 445, y: 545 }, { x: 470, y: 580 },
          { x: 495, y: 620 }, { x: 520, y: 650 }, { x: 545, y: 690 }, { x: 570, y: 720 },
          { x: 595, y: 755 }, { x: 620, y: 790 }, { x: 645, y: 825 }, { x: 670, y: 850 },
          { x: 695, y: 890 }, { x: 720, y: 920 }, { x: 350, y: 150 }, { x: 430, y: 760 },
          { x: 520, y: 360 }, { x: 600, y: 1080 }, { x: 670, y: 420 }, { x: 745, y: 980 },
        ],
        backgroundColor: "rgba(46, 158, 91, 0.68)",
        pointRadius: 3,
      }],
    },
    legenda: [{ cor: corVerde, texto: "Irradiação × potência AC" }],
    miniatura: '<svg viewBox="0 0 100 76" aria-hidden="true"><circle cx="15" cy="63" r="2.5" fill="#2e9e5b"/><circle cx="30" cy="54" r="2.5" fill="#2e9e5b"/><circle cx="43" cy="47" r="2.5" fill="#2e9e5b"/><circle cx="57" cy="36" r="2.5" fill="#2e9e5b"/><circle cx="70" cy="28" r="2.5" fill="#2e9e5b"/><circle cx="83" cy="18" r="2.5" fill="#2e9e5b"/><circle cx="74" cy="42" r="2.5" fill="#c71919"/></svg>',
  },
  {
    titulo: "Curva DC vs AC: eficiência do conversor",
    descricao: "A distância entre as linhas representa a conversão de potência no inversor.",
    nota: "Curvas ilustrativas de potência dos painéis e saída do inversor.",
    tipo: "line",
    eixoX: "Horário",
    eixoY: "Potência (W)",
    maxY: 1500,
    dados: {
      labels: ["08h", "09h", "10h", "11h", "12h", "13h", "14h", "15h", "16h"],
      datasets: [
        { label: "Painéis (DC)", data: [80, 330, 720, 1080, 920, 1160, 840, 460, 110], borderColor: corLaranja, tension: 0.25, pointRadius: 2 },
        { label: "Saída do inversor (AC)", data: [65, 300, 680, 1010, 875, 1080, 790, 425, 95], borderColor: corAzul, tension: 0.25, pointRadius: 2 },
      ],
    },
    legenda: [
      { cor: corLaranja, texto: "Painéis (DC)" },
      { cor: corAzul, texto: "Saída do inversor (AC)" },
    ],
    miniatura: '<svg viewBox="0 0 100 76" aria-hidden="true"><polyline points="5,66 18,55 30,41 43,25 55,34 68,20 80,37 95,59" fill="none" stroke="#e66a32" stroke-width="2"/><polyline points="5,68 18,58 30,44 43,29 55,38 68,25 80,42 95,62" fill="none" stroke="#4285d8" stroke-width="2"/></svg>',
  },
];

const elementoGrafico = document.getElementById("performance-chart");
const tituloGrafico = document.getElementById("chart-name");
const descricaoGrafico = document.getElementById("chart-description");
const notaGrafico = document.getElementById("chart-note");
const legendaGrafico = document.getElementById("chart-legend");
const tituloAnterior = document.getElementById("previous-chart-title");
const previaAnterior = document.getElementById("previous-chart-preview");
const tituloProximo = document.getElementById("next-chart-title");
const previaProximo = document.getElementById("next-chart-preview");
const botaoAnterior = document.getElementById("chart-previous");
const botaoProximo = document.getElementById("chart-next");
let graficoAtual;
let indiceAtual = 0;

function mostrarLegenda(grafico) {
  legendaGrafico.replaceChildren();

  grafico.legenda.forEach(function (item) {
    const marcador = item.escala
      ? '<span class="legend-scale" style="background:' + item.escala + '"></span>'
      : item.linha
      ? '<span class="legend-line" style="border-color:' + item.cor + '"></span>'
      : '<span class="legend-dot" style="background-color:' + item.cor + '"></span>';
    legendaGrafico.innerHTML += '<div class="legend-item">' + marcador + '<span>' + item.texto + '</span></div>';
  });
}

function mostrarGrafico() {
  const grafico = graficos[indiceAtual];
  const indiceAnterior = (indiceAtual + graficos.length - 1) % graficos.length;
  const indiceProximo = (indiceAtual + 1) % graficos.length;

  tituloGrafico.textContent = grafico.titulo;
  descricaoGrafico.textContent = grafico.descricao;
  notaGrafico.textContent = grafico.nota;
  elementoGrafico.setAttribute("aria-label", grafico.titulo + ". " + grafico.descricao);
  mostrarLegenda(grafico);

  tituloAnterior.textContent = graficos[indiceAnterior].titulo;
  previaAnterior.innerHTML = graficos[indiceAnterior].miniatura;
  tituloProximo.textContent = graficos[indiceProximo].titulo;
  previaProximo.innerHTML = graficos[indiceProximo].miniatura;

  if (graficoAtual) {
    graficoAtual.destroy();
  }

  const opcoes = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        type: grafico.eixoX === "linear" ? "linear" : "category",
        beginAtZero: grafico.eixoX === "linear",
        max: grafico.maxX,
        title: { display: true, text: grafico.tituloEixoX || grafico.eixoX, color: corTexto },
        // Barras mostram todos os dias; séries longas no tempo mostram poucas marcas para não se sobrepor.
        ticks: { color: corTexto, maxRotation: grafico.tipo === "bar" ? 60 : 0, maxTicksLimit: grafico.eixoX === "Tempo" ? (elementoGrafico.clientWidth < 420 ? 3 : 5) : grafico.tipo === "bar" ? 31 : 12 },
        grid: { display: grafico.tipo === "scatter", color: corGrade },
      },
      y: {
        beginAtZero: grafico.minY === undefined && !grafico.semZero,
        min: grafico.minY,
        max: grafico.maxY,
        title: { display: true, text: grafico.tituloEixoY || grafico.eixoY, color: corTexto },
        ticks: { color: corTexto },
        grid: { color: corGrade },
      },
    },
  };
  // Gráficos com eixos ou dicas próprios (mapa de calor) completam as opções aqui.
  if (grafico.ajustar) grafico.ajustar(opcoes);
  graficoAtual = new Chart(elementoGrafico, { type: grafico.tipo, data: grafico.dados, options: opcoes });
}

botaoAnterior.addEventListener("click", function () {
  if (!graficos.length) return;
  indiceAtual = (indiceAtual + graficos.length - 1) % graficos.length;
  mostrarGrafico();
});

botaoProximo.addEventListener("click", function () {
  if (!graficos.length) return;
  indiceAtual = (indiceAtual + 1) % graficos.length;
  mostrarGrafico();
});

// Telas com dados reais trocam a lista por definirGraficos e não mostram os exemplos.
window.definirGraficos = function (novos) {
  graficos = novos;
  // Atualizações periódicas mantêm o gráfico que está na tela.
  if (indiceAtual >= graficos.length) indiceAtual = 0;
  mostrarGrafico();
};
if (document.body.dataset.fonteGraficos) graficos = [];
else mostrarGrafico();