// Substitui a API NestJS: CSV, normalização, IA (TensorFlow.js) e Firebase rodam no navegador.
const FIREBASE_URL = "https://projeto-removido.firebaseio.com";
// Chave web do Firebase: identifica o projeto e não é segredo; o acesso é regido pelas regras do banco.
const FIREBASE_API_KEY = "CHAVE_REMOVIDA";
const FIREBASE_CAMINHO = "Sistema/esp32_mestrado_01/atual";
const FIREBASE_SOLAR = "Sistema/esp32_radiacao_02/atual";
const COLUNAS = "Data,Hora,Voltagem_DC_PV1_V,Corrente_DC_PV1_A,Potencia_DC_PV1_W,Voltagem_AC_R_U_A_V,Corrente_AC_R_U_A_A,Frequencia_de_Saida_AC_R_Hz,Saida_CA_Potencia_Total_Ativa_W,Producao_acumulada_ativa_kWh,Producao_diaria_ativa_kWh,Temperatura_do_Radiador_AC_C,Estado_do_inversor,Chuva_hora_mm,Chuva_dia_mm,Temperatura_C,Umidade_porcentagem,Pressao_Pa,Solar_W_m2,Umi_Solo,Vel_Vento_Km_H,Vel_Max_Vento_Km_h,Dir_Vento_Graus,Classificacao".split(",");
const ESTADOS = ["X", "Rede Conectada", "A verificar", "Suspensão", "Indefinido", "Inativo Noite"];
const CLASSES = ["X", "Normal", "Sujo", "Sombreado 25%", "Sombreado 40%"];
const NOMES = ["Hora", "Voltagem_DC_PV1_V", "Corrente_DC_PV1_A", "Potencia_DC_PV1_W", "Voltagem_AC_R_U_A_V", "Corrente_AC_R_U_A_A", "Frequencia_de_Saida_AC_R_Hz", "Saida_CA_Potencia_Total_Ativa_W", "Producao_acumulada_ativa_kWh", "Producao_diaria_ativa_kWh", "Temperatura_do_Radiador_AC_C", "Chuva_hora_mm", "Chuva_dia_mm", "Temperatura_C", "Umidade_porcentagem", "Pressao_Pa", "Solar_W_m2", "Vel_Vento_Km_H", "Vel_Max_Vento_Km_h", "Dir_Vento_Graus"];
const LACUNA_MAXIMA_MS = 15 * 60 * 1000;
const nomeado = (catalogo, code) => ({ code, label: catalogo[code] ?? `Código desconhecido (${code})` });

// ---------- CSV ----------
const NUMERO = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function lerCsv(texto) {
  // shortcut: sem aspas/escape, o CSV do projeto não usa; trocar por parser completo se passar a usar.
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const [cab, ...dados] = linhas.map((l) => l.split(",").map((c) => c.trim()));
  if (!cab || cab.length !== COLUNAS.length || cab.some((n, i) => n !== COLUNAS[i])) throw new Error("Cabeçalho do CSV inválido.");
  if (!dados.length) throw new Error("CSV vazio.");
  return dados.map((c, i) => {
    const erro = (m) => new Error(`CSV inválido na linha ${i + 2}: ${m}`);
    if (c.length !== COLUNAS.length) throw erro("número de campos inválido");
    if (!/^\d{8}$/.test(c[0]) || !/^\d{6}$/.test(c[1])) throw erro("data/hora inválida");
    const r = { Data: c[0], Hora: c[1] };
    for (let k = 2; k < COLUNAS.length; k++) {
      if (!NUMERO.test(c[k])) throw erro(`valor numérico inválido em ${COLUNAS[k]}`);
      r[COLUNAS[k]] = Number(c[k]);
    }
    r.recordedAt = `${c[0].slice(4)}-${c[0].slice(2, 4)}-${c[0].slice(0, 2)}T${c[1].slice(0, 2)}:${c[1].slice(2, 4)}:${c[1].slice(4)}-03:00`;
    r.timestampMs = Date.parse(r.recordedAt);
    if (!Number.isFinite(r.timestampMs)) throw erro("data/hora inválida");
    if (![0, 1, 2, 3, 4, 5].includes(r.Estado_do_inversor) || ![0, 1, 2, 3, 4].includes(r.Classificacao)) throw erro("código de estado/classificação desconhecido");
    return r;
  });
}

// ---------- Normalização (20 fórmulas do modelo) ----------
function normalizar(r) {
  const v = [
    (Number(r.Hora) - 3) / 235904, r.Voltagem_DC_PV1_V / 149.2, r.Corrente_DC_PV1_A / 11.6, r.Potencia_DC_PV1_W / 1423.86,
    r.Voltagem_AC_R_U_A_V / 241.4, r.Corrente_AC_R_U_A_A / 5.9, r.Frequencia_de_Saida_AC_R_Hz / 60.11,
    r.Saida_CA_Potencia_Total_Ativa_W / 1318, r.Producao_acumulada_ativa_kWh / 319.4, r.Producao_diaria_ativa_kWh / 6.8,
    r.Temperatura_do_Radiador_AC_C / 57.8, r.Chuva_hora_mm / 0.1, r.Chuva_dia_mm / 0.1,
    (r.Temperatura_C - 18.7) / (36.6 - 18.7), (r.Umidade_porcentagem - 31.4) / (93.4 - 31.4),
    (r.Pressao_Pa - 1008.29) / (1021.12 - 1008.29), r.Solar_W_m2 / 742, r.Vel_Vento_Km_H / 37.39,
    r.Vel_Max_Vento_Km_h / 93.1, r.Dir_Vento_Graus / 315,
  ];
  v.forEach((x, i) => { if (!Number.isFinite(x)) throw new Error(`Entrada ${NOMES[i]} precisa ser um número finito.`); });
  return v;
}

// ---------- Séries ----------
function montarSeries(registros) {
  const rows = [...registros].sort((a, b) => a.timestampMs - b.timestampMs);
  const cols = ["Potencia_DC_PV1_W", "Saida_CA_Potencia_Total_Ativa_W", "Solar_W_m2"];
  const dias = new Map();
  for (const r of rows) {
    const dia = r.recordedAt.slice(0, 10);
    const d = dias.get(dia) ?? { energia: 0, sol: 0 };
    d.energia = Math.max(d.energia, r.Producao_diaria_ativa_kWh);
    const p = d.anterior;
    if (p && r.timestampMs - p.timestampMs <= LACUNA_MAXIMA_MS) {
      d.sol += ((p.Solar_W_m2 + r.Solar_W_m2) / 2) * ((r.timestampMs - p.timestampMs) / 3_600_000) / 1000;
    }
    d.anterior = r;
    dias.set(dia, d);
  }
  const diario = [...dias].map(([dia, d]) => ({ dia, energia_kWh: d.energia, sol_kWh_m2: d.sol, rendimento: d.sol > 0 ? d.energia / d.sol : null }));
  const ok = diario.map((d) => d.rendimento).filter((x) => x !== null).sort((a, b) => a - b);
  const m = Math.floor(ok.length / 2);
  return {
    tempo: rows.map((r) => r.recordedAt),
    series: Object.fromEntries(cols.map((c) => [c, rows.map((r) => r[c])])),
    diario,
    medianaRendimento: !ok.length ? null : ok.length % 2 ? ok[m] : (ok[m - 1] + ok[m]) / 2,
  };
}

// ---------- Carga única (CSV + modelo) ----------
let carga;
function carregar() {
  return (carga ??= (async () => {
    const [texto, modelo] = await Promise.all([
      fetch("data/dados.csv").then((r) => { if (!r.ok) throw new Error("CSV indisponível"); return r.text(); }),
      (async () => {
        await tf.setBackend("cpu"); await tf.ready();
        const m = await tf.loadLayersModel("model/model.json");
        if (m.inputs[0].shape[1] !== 20 || m.outputs[0].shape[1] !== 2) throw new Error("Arquitetura do modelo incompatível.");
        return m;
      })(),
    ]);
    return { registros: lerCsv(texto), modelo };
  })().catch((e) => { carga = undefined; throw e; }));
}

function prever(modelo, valores) {
  const bruto = tf.tidy(() => Array.from(modelo.predict(tf.tensor2d(valores, [1, 20], "float32")).dataSync()));
  if (bruto.length !== 2 || !bruto.every(Number.isFinite)) throw new Error("Saída do modelo inválida.");
  return { rawOutputs: bruto, Estado_do_inversor: nomeado(ESTADOS, Math.round(Math.abs(bruto[0]))), Classificacao: nomeado(CLASSES, Math.round(Math.abs(bruto[1]))) };
}

// ---------- Rotas ----------
async function csvAtual() {
  const { registros, modelo } = await carregar();
  const r = registros[Math.floor(Math.random() * registros.length)];
  const valores = normalizar(r);
  return {
    source: { type: "csv", historical: true, file: "dados.csv" },
    station: { name: "Primavera", location: "Recife" },
    recordedAt: r.recordedAt, timeZone: "America/Sao_Paulo",
    Estado_do_inversor: nomeado(ESTADOS, r.Estado_do_inversor),
    Classificacao: nomeado(CLASSES, r.Classificacao),
    environment: { Temperatura_C: r.Temperatura_C, Umidade_pct: r.Umidade_porcentagem, Solar_W_m2: r.Solar_W_m2, Producao_diaria_ativa_kWh: r.Producao_diaria_ativa_kWh },
    converter: { Voltagem_DC_PV1_V: r.Voltagem_DC_PV1_V, Corrente_DC_PV1_A: r.Corrente_DC_PV1_A, Potencia_DC_PV1_W: r.Potencia_DC_PV1_W, Voltagem_AC_R_U_A_V: r.Voltagem_AC_R_U_A_V },
    normalizedInputs: { names: NOMES, values: valores },
    prediction: prever(modelo, valores),
  };
}

const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const txt = (x) => (typeof x === "string" && x.trim() ? x : null);
const bool = (x) => (typeof x === "boolean" ? x : null);
const horaSP = (d) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium" }).format(d).replace(" ", "T") + "-03:00";

// Login anônimo via REST, renovado antes de expirar.
let sessao = { token: "", refresh: "", expira: 0 };
async function tokenFirebase() {
  if (sessao.token && Date.now() < sessao.expira - 60000) return sessao.token;
  const k = encodeURIComponent(FIREBASE_API_KEY);
  const [url, init] = sessao.refresh
    ? [`https://securetoken.googleapis.com/v1/token?key=${k}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: sessao.refresh }) }]
    : [`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${k}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) }];
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10000) });
  if (!r.ok) { sessao = { token: "", refresh: "", expira: 0 }; throw new Error(`login ${r.status}`); }
  const d = await r.json();
  sessao = { token: d.id_token ?? d.idToken, refresh: d.refresh_token ?? d.refreshToken, expira: Date.now() + Number(d.expires_in ?? d.expiresIn ?? 3600) * 1000 };
  return sessao.token;
}

async function lerFirebase(caminho) {
  const resp = await fetch(`${FIREBASE_URL}/${caminho}.json?auth=${encodeURIComponent(await tokenFirebase())}`, { signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!resp.ok) throw new Error();
  return resp.json();
}

async function sensoresAtual() {
  let dado;
  try {
    dado = await lerFirebase(FIREBASE_CAMINHO);
  } catch { throw new Error("Não foi possível consultar as medições do Firebase."); }
  // A radiação vem de outro ESP32; se falhar, as demais medições continuam.
  const solar = await lerFirebase(FIREBASE_SOLAR).catch(() => null);
  if (dado === null || typeof dado !== "object" || Array.isArray(dado)) throw new Error("Nenhuma medição de sensores disponível.");
  const ts = Number.isSafeInteger(dado.timestamp_ms) && dado.timestamp_ms > 0 ? dado.timestamp_ms : null;
  const res = {
    timestamp_ms: ts, data: txt(dado.data), Hora: txt(dado.Hora),
    Tensao_CA: num(dado.Tensao_CA), Corrente_CA: num(dado.Corrente_CA), Potencia_CA_W: num(dado.Potencia_CA_W),
    Potencia_Aparente_CA_VA: num(dado.Potencia_Aparente_CA_VA), Fator_Potencia_CA: num(dado.Fator_Potencia_CA), Energia_CA_kWh: num(dado.Energia_CA_kWh),
    Tensao_CC: num(dado.Tensao_CC), Corrente_CC: num(dado.Corrente_CC), Potencia_CC_W: num(dado.Potencia_CC_W), Energia_CC_kWh: num(dado.Energia_CC_kWh),
    Temperatura_C: num(dado.Temperatura_C), Umidade_pct: num(dado.Umidade_pct),
    ca_valida: bool(dado.ca_valida), cc_valida: bool(dado.cc_valida), dht_valido: bool(dado.dht_valido),
    Irradiancia_W_m2: num(solar?.Irradiancia_W_m2), Irradiacao_Diaria_Wh_m2: num(solar?.Irradiacao_Diaria_Wh_m2), Tensao_CMP3_mV: num(solar?.Tensao_CMP3_mV),
    source: { type: "firebase" }, registradoEm: ts === null ? null : horaSP(new Date(ts)), consultadoEm: horaSP(new Date()),
  };
  const medidas = ["Temperatura_C", "Umidade_pct", "Tensao_CA", "Corrente_CA", "Potencia_CA_W", "Potencia_Aparente_CA_VA", "Fator_Potencia_CA", "Energia_CA_kWh", "Tensao_CC", "Corrente_CC", "Potencia_CC_W", "Energia_CC_kWh"];
  if (medidas.every((k) => res[k] === null)) throw new Error("O Firebase não forneceu medições numéricas válidas.");
  return res;
}

const rotas = {
  "/csvmonitor/atual": csvAtual,
  "/csvmonitor/series": async () => montarSeries((await carregar()).registros),
  "/sensors/atual": sensoresAtual,
};
export const consultar = (caminho) => rotas[caminho]();
