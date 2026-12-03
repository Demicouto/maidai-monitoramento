import { consultar } from "./servico.js";
const formatoNumero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function preencher(id, valor) {
  const elemento = document.getElementById(id);
  if (!elemento) return;
  elemento.textContent = valor === null || valor === undefined ? "--"
    : typeof valor === "number" ? formatoNumero.format(valor) : String(valor);
}

export function mostrarHorario(instante) {
  if (!instante || !Number.isFinite(Date.parse(instante))) {
    preencher("current-date", "--/--/----");
    preencher("current-time", "--:--:--");
    return;
  }
  const data = new Date(instante);
  preencher("current-date", new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(data));
  preencher("current-time", new Intl.DateTimeFormat("pt-BR", { timeStyle: "medium", timeZone: "America/Sao_Paulo" }).format(data));
}

export function iniciarAtualizacao(caminho, exibir, segundos = 30) {
  const mensagem = document.getElementById("api-status");
  const botao = document.getElementById("api-refresh");
  let consultando = false;
  let possuiDados = false;
  let encerrado = false;
  let intervalo;

  // Consulta automática, depois da primeira carga, não mostra "Consultando…" nem desativa o botão.
  async function atualizar(automatica = false) {
    if (consultando || encerrado) return;
    consultando = true;
    if (!(automatica && possuiDados)) {
      botao.disabled = true;
      botao.textContent = "Atualizando…";
      mensagem.textContent = "Consultando a API…";
      mensagem.className = "api-status";
      mensagem.setAttribute("role", "status");
    }
    try {
      const dados = await Promise.race([consultar(caminho), new Promise((_, rej) => AbortSignal.timeout(15000).addEventListener("abort", () => rej(new DOMException("", "TimeoutError"))))]);
      if (encerrado) return;
      exibir(dados);
      possuiDados = true;
      mensagem.textContent = `Dados atualizados. Nova consulta a cada ${segundos} segundos.`;
      mensagem.className = "api-status";
      mensagem.setAttribute("role", "status");
      botao.textContent = "Atualizar";
    } catch (erro) {
      if (encerrado) return;
      mensagem.textContent = "Não foi possível consultar as medições. " +
        (possuiDados ? "A última medição carregada continua visível. " : "Use Tentar novamente. ") +
        (erro.name === "TimeoutError" ? "O serviço demorou a responder." : erro.message);
      mensagem.className = "api-status api-error";
      mensagem.setAttribute("role", "alert");
      botao.textContent = "Tentar novamente";
    } finally {
      consultando = false;
      botao.disabled = false;
    }
  }

  function iniciar() {
    encerrado = false;
    intervalo = window.setInterval(() => atualizar(true), segundos * 1000);
    atualizar();
  }
  botao.addEventListener("click", () => atualizar());
  window.addEventListener("pagehide", () => {
    encerrado = true;
    window.clearInterval(intervalo);
  });
  window.addEventListener("pageshow", evento => { if (evento.persisted) iniciar(); });
  iniciar();
}
