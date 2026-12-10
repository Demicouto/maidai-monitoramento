const corGrade = "#e5eaf0";
const corTexto = "#43534b";

let graficos = [];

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
        title: { display: true, text: grafico.tituloEixoX || grafico.eixoX, color: corTexto },
        // Barras mostram todos os dias; séries longas no tempo mostram poucas marcas para não se sobrepor.
        ticks: { color: corTexto, maxRotation: grafico.tipo === "bar" ? 60 : 0, maxTicksLimit: grafico.eixoX === "Tempo" ? (elementoGrafico.clientWidth < 420 ? 3 : 5) : grafico.tipo === "bar" ? 31 : 12 },
        grid: { display: grafico.tipo === "scatter", color: corGrade },
      },
      y: {
        beginAtZero: !grafico.semZero,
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

// Cada tela entrega seus gráficos quando os dados chegam.
window.definirGraficos = function (novos) {
  graficos = novos;
  // Atualizações periódicas mantêm o gráfico que está na tela.
  if (indiceAtual >= graficos.length) indiceAtual = 0;
  mostrarGrafico();
};
