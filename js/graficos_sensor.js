// Carrossel da tela Sensores: histórico do Firebase, calculado em historico.js.
import { mediana, LACUNA_MAXIMA_MS } from "./servico.js";
import { montar, svg, formatoData, formatoDia } from "./graficos_dados.js";
import { carregarEstado, resumo, sincronizar } from "./historico.js";

const SOL_MINIMO_KWH_M2 = 0.5; // abaixo disso a razão energia/sol fica absurda
const textos = {
  dispersao: "Cada ponto é uma média de 5 minutos; usina saudável forma uma diagonal.",
  nota: "Todo o histórico dos sensores, em médias de 5 minutos.",
  notaRendimento: "Barras vermelhas: abaixo de 60% da mediana. Só entram dias em que inversor e piranômetro mediram juntos.",
};
const formatoDiaHora = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit" });
const COR_CLARA = [214, 236, 222], COR_ESCURA = [12, 74, 40];
const cor = (p) => `rgb(${COR_CLARA.map((c, i) => Math.round(c + (COR_ESCURA[i] - c) * p)).join(", ")})`;
const isoDoDia = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const watts = (w) => Math.round(w).toLocaleString("pt-BR") + " W";

function mapaDeCalor(buckets) {
  const celulas = new Map();
  for (const [t, , pca] of buckets) {
    if (pca === null) continue;
    const chave = formatoDiaHora.format(t); // "AAAA-MM-DD HH"
    const c = celulas.get(chave) ?? { soma: 0, n: 0 };
    c.soma += pca; c.n++;
    celulas.set(chave, c);
  }
  const pontos = [...celulas].map(([chave, c]) => ({ x: Date.parse(chave.slice(0, 10)) / 86_400_000, y: Number(chave.slice(11)), w: c.soma / c.n }));
  const maximo = pontos.reduce((m, p) => Math.max(m, p.w), 0);
  const primeiro = pontos[0]?.x ?? 0, ultimo = pontos.at(-1)?.x ?? 0;
  // Quadrado do tamanho da menor dimensão da célula (o lado do "rect" é raio × √2).
  const raio = ({ chart }) => {
    const a = chart.chartArea;
    return a ? Math.max(1.5, Math.min(a.width / (ultimo - primeiro + 1), a.height / 24, 18) / Math.SQRT2) : 3;
  };
  const cores = pontos.map((p) => cor(maximo ? Math.max(0, p.w) / maximo : 0));
  return {
    titulo: "Mapa de calor: potência AC por dia e hora",
    descricao: "Cada quadrado é a potência AC média de uma hora; quanto mais escuro, maior.",
    nota: textos.nota + " Espaços vazios não têm medição.",
    tipo: "scatter", eixoX: "linear", tituloEixoX: "Dia", tituloEixoY: "Hora do dia", semZero: true,
    dados: { datasets: [{ label: "Potência AC média", data: pontos, backgroundColor: cores, borderWidth: 0, pointStyle: "rect", pointRadius: raio, pointHoverRadius: raio }] },
    ajustar({ scales: { x, y }, plugins }) {
      const passo = Math.max(1, Math.ceil((ultimo - primeiro + 1) / 8));
      const dias = Array.from({ length: Math.floor((ultimo - primeiro) / passo) + 1 }, (_, i) => ({ value: primeiro + i * passo }));
      Object.assign(x, { beginAtZero: false, min: primeiro - 0.5, max: ultimo + 0.5, grid: { display: false }, afterBuildTicks: (eixo) => { eixo.ticks = dias; } });
      x.ticks.callback = (v) => formatoDia(isoDoDia(v));
      Object.assign(y, { min: -0.5, max: 23.5, grid: { display: false }, afterBuildTicks: (eixo) => { eixo.ticks = [0, 3, 6, 9, 12, 15, 18, 21].map((value) => ({ value })); } });
      y.ticks.callback = (v) => v + "h";
      plugins.tooltip = { displayColors: false, callbacks: { label: ({ raw }) => `${formatoDia(isoDoDia(raw.x))}, ${raw.y}h: ${watts(raw.w)}` } };
    },
    legenda: [{ escala: `linear-gradient(90deg, ${cor(0)}, ${cor(1)})`, texto: `Potência AC média: 0 a ${watts(maximo)}` }],
    miniatura: svg([0.1, 0.5, 0.9, 0.6, 0.2, 0.3, 0.8, 1, 0.7, 0.3, 0.2, 0.4, 0.6, 0.5, 0.1]
      .map((p, i) => `<rect x="${12 + (i % 5) * 16}" y="${14 + Math.floor(i / 5) * 16}" width="13" height="13" rx="1" fill="${cor(p)}"/>`).join("")),
  };
}

// Dias em que um dos ESP32 ficou fora do ar durante o sol dão rendimento falso (zerado ou inflado).
export function diasCompletos(buckets) {
  const dias = new Map();
  for (const [t, , pca, irr] of buckets) {
    if (!(pca > 50 || irr > 50)) continue;
    const dia = formatoDiaHora.format(t).slice(0, 10);
    const d = dias.get(dia) ?? { total: 0, ambos: 0 };
    d.total++;
    if (pca !== null && irr !== null) d.ambos++;
    dias.set(dia, d);
  }
  return new Set([...dias].filter(([, d]) => d.ambos >= d.total * 0.9).map(([dia]) => dia));
}

export function montarSensor({ buckets, dias }) {
  const completos = diasCompletos(buckets);
  const tempo = [], pcc = [], pca = [], irr = [];
  let anterior;
  for (const [t, dc, ac, sol] of buckets) {
    // Ponto vazio interrompe a linha quando o sensor ficou sem enviar.
    if (anterior !== undefined && t - anterior > LACUNA_MAXIMA_MS) { tempo.push(anterior); pcc.push(null); pca.push(null); irr.push(null); }
    tempo.push(t); pcc.push(dc); pca.push(ac); irr.push(sol);
    anterior = t;
  }
  const diario = dias.map(([dia, energia, sol]) => ({ dia, rendimento: completos.has(dia) && energia !== null && sol >= SOL_MINIMO_KWH_M2 ? energia / sol : null }));
  return [
    ...montar({ tempo, diario, medianaRendimento: mediana(diario.map((d) => d.rendimento)), series: { Potencia_DC_PV1_W: pcc, Saida_CA_Potencia_Total_Ativa_W: pca, Solar_W_m2: irr } }, textos),
    mapaDeCalor(buckets),
  ];
}

const titulo = document.getElementById("chart-name");
const nota = document.getElementById("chart-note");
const estado = carregarEstado();
let temGraficos = false, consultando = false, parado = false, espera;

async function atualizar() {
  if (consultando || parado) return;
  consultando = true;
  window.clearTimeout(espera);
  try {
    const completo = await sincronizar(estado, (ate) => {
      if (temGraficos) return;
      titulo.textContent = "Carregando histórico…";
      nota.textContent = "Carregando histórico…" + (ate ? " até " + formatoData.format(ate) : "");
    }, () => parado);
    if (completo) {
      window.definirGraficos(montarSensor(resumo(estado)));
      temGraficos = true;
    }
  } catch (erro) {
    if (parado) return;
    if (!temGraficos) titulo.textContent = "Gráficos indisponíveis";
    nota.textContent = "Não foi possível atualizar o histórico: " + erro.message + (temGraficos ? " Os últimos gráficos continuam visíveis." : "");
  } finally {
    consultando = false;
    if (!parado) espera = window.setTimeout(atualizar, 30_000);
  }
}

window.addEventListener("pagehide", () => { parado = true; window.clearTimeout(espera); });
window.addEventListener("pageshow", (evento) => { if (evento.persisted) { parado = false; atualizar(); } });
atualizar();
