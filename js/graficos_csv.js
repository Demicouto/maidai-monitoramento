import { consultar } from "./servico.js";
import { montar } from "./graficos_dados.js";

try {
  window.definirGraficos(montar(await consultar("/csvmonitor/series"), { dispersao: "Cada ponto é uma leitura; usina saudável forma uma diagonal.", nota: "Todas as leituras do CSV." }));
} catch (erro) {
  document.getElementById("chart-name").textContent = "Gráficos indisponíveis";
  document.getElementById("chart-note").textContent = "Não foi possível carregar o histórico do CSV: " + erro.message;
}
