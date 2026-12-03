import { iniciarAtualizacao, mostrarHorario, preencher } from "./api.js";

function exibir(dados) {
  const valores = {
    temperatura_C: dados.Temperatura_C,
    umidade_porcentagem: dados.Umidade_pct,
    solar_W_m2: null,
    energia_diaria: null,
    voltagem_AC_R_U_A_V: dados.Tensao_CA,
    corrente_AC_R_U_A_A: dados.Corrente_CA,
    producao_diaria_ativa_kWh: dados.Energia_CA_kWh,
    saida_CA_Potencia_Total_Ativa_W: dados.Potencia_CA_W,
    voltagem_DC_PV1_V: dados.Tensao_CC,
    corrente_DC_PV1_A: dados.Corrente_CC,
    energia_DC_PV1_W: dados.Energia_CC_kWh,
    potencia_DC_PV1_W: dados.Potencia_CC_W,
    lbl_estado: "Indisponível",
    lbl_status: "Indisponível",
  };
  for (const [id, valor] of Object.entries(valores)) preencher(id, valor);
  mostrarHorario(dados.registradoEm);
  preencher("api-source", `Fonte: Firebase · Medição: ${dados.registradoEm || "horário não informado"} · Consulta: ${dados.consultadoEm}`);
}

iniciarAtualizacao("/sensors/atual", exibir);
