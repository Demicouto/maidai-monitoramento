import { consultar } from "./servico.js";

const verde = "#2e9e5b", vermelho = "#c71919", azul = "#4285d8", laranja = "#e66a32", cinza = "#b9c6bc";
const svg = (corpo) => `<svg viewBox="0 0 100 76" aria-hidden="true">${corpo}</svg>`;
const miniaturas = {
  bar: svg('<rect x="10" y="30" width="10" height="40" rx="2" fill="#2e9e5b"/><rect x="30" y="20" width="10" height="50" rx="2" fill="#2e9e5b"/><rect x="50" y="36" width="10" height="34" rx="2" fill="#2e9e5b"/><rect x="70" y="26" width="10" height="44" rx="2" fill="#2e9e5b"/>'),
  line: svg('<polyline points="5,66 18,55 30,41 43,25 55,34 68,20 80,37 95,59" fill="none" stroke="#4285d8" stroke-width="2"/>'),
  scatter: svg('<circle cx="15" cy="63" r="2.5" fill="#2e9e5b"/><circle cx="35" cy="50" r="2.5" fill="#2e9e5b"/><circle cx="55" cy="36" r="2.5" fill="#2e9e5b"/><circle cx="75" cy="22" r="2.5" fill="#2e9e5b"/>'),
};
const formatoData = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
const formatoDia = (iso) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

function montar(d) {
  const s = d.series;
  const tempo = d.tempo.map((t) => formatoData.format(new Date(t)));
  const limite = d.medianaRendimento === null ? 0 : d.medianaRendimento * 0.6;
  // Dias sem sol medido não têm rendimento e ficam fora do gráfico.
  const comDados = d.diario.filter((x) => x.rendimento !== null);
  return [
    {
      titulo: "Rendimento por dia (kWh gerado por kWh/m² de sol)",
      descricao: "Divide a energia pelo sol recebido, então dias nublados não parecem falha.",
      nota: "Barras vermelhas: abaixo de 60% da mediana. Dias sem sol medido não aparecem.",
      tipo: "bar", eixoX: "Dia", eixoY: "Rendimento",
      dados: {
        labels: comDados.map((x) => formatoDia(x.dia)),
        datasets: [
          { label: "Rendimento", data: comDados.map((x) => x.rendimento), backgroundColor: comDados.map((x) => (x.rendimento !== null && x.rendimento < limite ? vermelho : verde)), borderRadius: 6 },
          { type: "line", label: "Mediana", data: comDados.map(() => d.medianaRendimento), borderColor: cinza, borderDash: [5, 4], pointRadius: 0 },
        ],
      },
      legenda: [
        { cor: verde, texto: "Rendimento normal (≥ 60%)" }, { cor: vermelho, texto: "Anomalia / sujeira (< 60%)" },
        { cor: cinza, linha: true, texto: "Mediana: " + (d.medianaRendimento ?? 0).toFixed(2).replace(".", ",") },
      ],
      miniatura: miniaturas.bar,
    },
    {
      titulo: "Dispersão Solar: kW vs Irradiação",
      descricao: "Cada ponto é uma leitura; usina saudável forma uma diagonal.", nota: "Todas as leituras do CSV.",
      tipo: "scatter", eixoX: "linear", tituloEixoX: "Irradiação (W/m²)", tituloEixoY: "Potência AC (W)",
      dados: { datasets: [{ label: "Leituras", data: s.Solar_W_m2.map((x, i) => ({ x, y: s.Saida_CA_Potencia_Total_Ativa_W[i] })), backgroundColor: "rgba(46, 158, 91, 0.45)", pointRadius: 2 }] },
      legenda: [{ cor: verde, texto: "Irradiação × potência AC" }], miniatura: miniaturas.scatter,
    },
    {
      titulo: "Curva DC vs AC: eficiência do conversor",
      descricao: "A distância entre as linhas representa a conversão de potência no inversor.", nota: "Todas as leituras do CSV.",
      tipo: "line", eixoX: "Tempo", eixoY: "Potência (W)",
      dados: {
        labels: tempo,
        datasets: [
          { label: "Painéis (DC)", data: s.Potencia_DC_PV1_W, borderColor: laranja, borderWidth: 1.5, pointRadius: 0 },
          { label: "Saída do inversor (AC)", data: s.Saida_CA_Potencia_Total_Ativa_W, borderColor: azul, borderWidth: 1.5, pointRadius: 0 },
        ],
      },
      legenda: [{ cor: laranja, texto: "Painéis (DC)" }, { cor: azul, texto: "Saída do inversor (AC)" }], miniatura: miniaturas.line,
    },
  ];
}

try {
  window.definirGraficos(montar(await consultar("/csvmonitor/series")));
} catch (erro) {
  document.getElementById("chart-name").textContent = "Gráficos indisponíveis";
  document.getElementById("chart-note").textContent = "Não foi possível carregar o histórico do CSV: " + erro.message;
}
