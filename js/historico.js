// Regras do histórico dos sensores: médias de 5 min e totais por dia, acumulados no navegador.
import { LACUNA_MAXIMA_MS } from "./servico.js";

const BALDE_MS = 5 * 60 * 1000;
const CHAVE = "maidai-historico-v1";
const formatoIso = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", dateStyle: "short" });

export const estadoInicial = () => ({
  cursor: { m: 0, r: 0 }, // último timestamp_ms lido de cada ESP32
  ult: { m: null, r: null }, // m: [energia, dia]; r: [t, irradiância, dia]
  buckets: {}, // t => [soma, n] de pcc, pca e irradiância
  dias: {}, // dia => [energia_kWh, sol_kWh_m2]
});

// no: "m" (inversor) ou "r" (radiação).
export function agregar(estado, no, registros) {
  for (const r of [...registros].sort((a, b) => a.timestamp_ms - b.timestamp_ms)) {
    const t = r.timestamp_ms;
    // shortcut: registro atrasado (anterior ao cursor) é ignorado; limpe os dados do site para refazer.
    if (!(t > estado.cursor[no])) continue;
    estado.cursor[no] = t;
    const dia = formatoIso.format(t);
    const doDia = () => (estado.dias[dia] ??= [0, 0]);
    const somar = (i, v) => {
      const b = (estado.buckets[t - (t % BALDE_MS)] ??= [0, 0, 0, 0, 0, 0]);
      b[i] += Math.max(0, v);
      b[i + 1]++;
      doDia();
    };
    const ult = estado.ult[no];

    if (no === "m") {
      if (r.cc_valida && Number.isFinite(r.Potencia_CC_W)) somar(0, r.Potencia_CC_W);
      if (!r.ca_valida) continue; // leitura inválida pareceria um reset do contador
      if (Number.isFinite(r.Potencia_CA_W)) somar(2, r.Potencia_CA_W);
      const kwh = r.Energia_CA_kWh;
      if (!Number.isFinite(kwh)) continue;
      const d = doDia();
      // queda = contador reiniciado: o delta é descartado
      if (ult && ult[1] === dia && kwh > ult[0]) d[0] += kwh - ult[0];
      estado.ult.m = [kwh, dia];
    } else {
      if (r.qualidade !== "valida" || !Number.isFinite(r.Irradiancia_W_m2)) continue;
      const irr = Math.max(0, r.Irradiancia_W_m2);
      somar(4, irr);
      if (ult && ult[2] === dia && t - ult[0] <= LACUNA_MAXIMA_MS) {
        estado.dias[dia][1] += ((ult[1] + irr) / 2) * ((t - ult[0]) / 3_600_000) / 1000;
      }
      estado.ult.r = [t, irr, dia];
    }
  }
}

export function resumo({ buckets, dias }) {
  const media = (soma, n) => (n ? Math.round((soma / n) * 100) / 100 : null);
  return {
    buckets: Object.keys(buckets).map(Number).sort((a, b) => a - b)
      .map((t) => { const b = buckets[t]; return [t, media(b[0], b[1]), media(b[2], b[3]), media(b[4], b[5])]; }),
    dias: Object.keys(dias).sort().map((dia) => [dia, ...dias[dia]]),
  };
}

export function carregarEstado() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) ?? estadoInicial(); } catch { return estadoInicial(); }
}

async function pagina(no, desde) {
  const resposta = await fetch(`api/historico.php?no=${no}&desde=${desde}`, { signal: AbortSignal.timeout(30_000), cache: "no-store" });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !Array.isArray(dados?.registros)) throw new Error(dados?.erro || `HTTP ${resposta.status}`);
  return dados;
}

// Busca só o que falta desde a última vez. Retorna false se foi interrompida.
export async function sincronizar(estado, aoAvancar, parado) {
  const pendentes = new Set(["m", "r"]);
  while (pendentes.size) {
    if (parado()) return false;
    const no = [...pendentes].sort((a, b) => estado.cursor[a] - estado.cursor[b])[0]; // o mais atrasado primeiro
    const { registros, fim } = await pagina(no, estado.cursor[no]);
    const antes = estado.cursor[no];
    agregar(estado, no, registros);
    if (fim || estado.cursor[no] === antes) pendentes.delete(no);
    // Sem espaço no navegador, segue só em memória.
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* cota cheia */ }
    if (pendentes.size) aoAvancar(Math.min(estado.cursor.m, estado.cursor.r));
  }
  return true;
}
