import { iniciarAtualizacao, mostrarHorario, preencher } from "./api.js";
import { CORES_ESTADO, CORES_CLASSIFICACAO } from "./cores.js";

function mostrarDetalhes(dados) {
  const principal = document.getElementById("main");
  principal.innerHTML = `<details class="api-details">
    <summary>TESTE DE PREDIÇÃO E NORMALIZAÇÃO</summary>
    <p id="api-yt"></p><p id="api-ia"></p><p id="api-raw"></p>
    <table id="api-inputs"><caption>20 entradas normalizadas na ordem do modelo</caption>
      <thead><tr><th>Posição</th><th>Entrada</th><th>Valor normalizado</th></tr></thead><tbody></tbody>
    </table></details>`;
  preencher("api-yt", `YT: ${dados.Estado_do_inversor.code},${dados.Classificacao.code} (registrado no CSV)`);
  preencher("api-ia", `IA: ${dados.prediction.Estado_do_inversor.code},${dados.prediction.Classificacao.code} (previsto pelo modelo)`);
  preencher("api-raw", `Saídas brutas: ${dados.prediction.rawOutputs.join(", ")}`);

  const corpo = document.querySelector("#api-inputs tbody");
  dados.normalizedInputs.names.forEach((nome, indice) => {
    const linha = document.createElement("tr");
    const valoresLinha = [indice + 1, nome, dados.normalizedInputs.values[indice]];
    valoresLinha.forEach(valor => {
      const celula = document.createElement("td");
      celula.textContent = String(valor);
      linha.append(celula);
    });
    corpo.append(linha);
  });

  const tabela = document.getElementById("api-inputs");
  const wrapperTabela = document.createElement("div");
  wrapperTabela.className = "data-table-wrap";
  tabela.before(wrapperTabela);
  wrapperTabela.append(tabela);
}

function exibir(dados) {
  const ambiente = dados.environment;
  const conversor = dados.converter;
  const valores = {
    temperatura_C: ambiente.Temperatura_C,
    umidade_porcentagem: ambiente.Umidade_pct,
    solar_W_m2: ambiente.Solar_W_m2,
    producao_diaria_ativa_kWh: ambiente.Producao_diaria_ativa_kWh,
    voltagem_DC_PV1_V: conversor.Voltagem_DC_PV1_V,
    corrente_DC_PV1_A: conversor.Corrente_DC_PV1_A,
    potencia_DC_PV1_W: conversor.Potencia_DC_PV1_W,
    voltagem_AC_R_U_A_V: conversor.Voltagem_AC_R_U_A_V,
    lbl_estado: dados.prediction.Estado_do_inversor.label,
    lbl_status: dados.prediction.Classificacao.label,
  };
  for (const [id, valor] of Object.entries(valores)) preencher(id, valor);
  const estado = document.getElementById("lbl_estado");
  const status = document.getElementById("lbl_status");
  if (estado) estado.style.color = CORES_ESTADO[dados.prediction.Estado_do_inversor.code] || "#808080";
  if (status) status.style.color = CORES_CLASSIFICACAO[dados.prediction.Classificacao.code] || "#808080";
  preencher("station-name", `Estação: ${dados.station.name}`);
  mostrarHorario(dados.recordedAt);
  preencher("api-source", `Fonte: ${dados.source.file} - Medição sorteada: ${dados.recordedAt}`);
  mostrarDetalhes(dados);
}

iniciarAtualizacao("/csvmonitor/atual", exibir);
