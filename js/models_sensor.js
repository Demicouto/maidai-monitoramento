import { iniciarAtualizacao, mostrarHorario, preencher } from "./api.js";

// Mesmas casas decimais do painel original: 4 nas medições, 2 na radiação e 5 na tensão CMP3.
const fmt = (v, d = 4) => (typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: d }) : null);
const validade = (v) => (v ? "válida" : "inválida");

function exibir(dados) {
  const valores = {
    temperatura_C: fmt(dados.Temperatura_C),
    umidade_porcentagem: fmt(dados.Umidade_pct),
    solar_W_m2: fmt(dados.Irradiancia_W_m2, 2),
    irradiacao_diaria: fmt(dados.Irradiacao_Diaria_Wh_m2, 2),
    tensao_cmp3: fmt(dados.Tensao_CMP3_mV, 5),
    potencia_aparente: fmt(dados.Potencia_Aparente_CA_VA),
    fator_potencia: fmt(dados.Fator_Potencia_CA),
    voltagem_AC_R_U_A_V: fmt(dados.Tensao_CA),
    corrente_AC_R_U_A_A: fmt(dados.Corrente_CA),
    producao_diaria_ativa_kWh: fmt(dados.Energia_CA_kWh),
    saida_CA_Potencia_Total_Ativa_W: fmt(dados.Potencia_CA_W),
    voltagem_DC_PV1_V: fmt(dados.Tensao_CC),
    corrente_DC_PV1_A: fmt(dados.Corrente_CC),
    energia_DC_PV1_W: fmt(dados.Energia_CC_kWh),
    potencia_DC_PV1_W: fmt(dados.Potencia_CC_W),
    lbl_estado: "Indisponível",
    lbl_status: "Indisponível",
  };
  for (const [id, valor] of Object.entries(valores)) preencher(id, valor);
  mostrarHorario(dados.registradoEm);
  preencher("api-source", `Fonte: Firebase · Medição: ${dados.registradoEm || "horário não informado"} · CA: ${validade(dados.ca_valida)} · CC: ${validade(dados.cc_valida)} · DHT: ${validade(dados.dht_valido)} · Consulta: ${dados.consultadoEm}`);
}

iniciarAtualizacao("/sensors/atual", exibir, 60);
