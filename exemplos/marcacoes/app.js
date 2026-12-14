/* =========================================================
   DEMONSTRAÇÃO · ASSISTENTE DE MARCAÇÕES
   Tudo corre no navegador de quem abre a página.
   As marcações ficam guardadas no próprio telemóvel (localStorage),
   por isso cada pessoa vê a sua própria demonstração.
   ========================================================= */

/* ---------------------------------------------------------
   ✏️ CONFIGURAÇÃO (muda aqui para outro negócio)
   --------------------------------------------------------- */
const CONFIG = {
  negocio: "Barbearia do Zé",
  dono: "Zé",
  morada: "Rua do Souto, 45, Braga",
  servicos: [
    { nome: "Corte clássico", preco: 12 },
    { nome: "Degradê (fade)", preco: 14 },
    { nome: "Barba à navalha", preco: 10 },
    { nome: "Corte + Barba", preco: 20 },
    { nome: "Corte criança", preco: 9 }
  ],
  // 0 = Domingo, 1 = Segunda ... 6 = Sábado. null = fechado.
  // A última marcação é meia hora antes de fechar.
  horario: {
    0: null,
    1: null,
    2: ["09:30", "19:30"],
    3: ["09:30", "19:30"],
    4: ["09:30", "19:30"],
    5: ["09:30", "19:30"],
    6: ["09:00", "18:00"]
  },
  intervaloMinutos: 30,
  diasParaMostrar: 6
};

// Nomes fictícios para encher a agenda de exemplo
const CLIENTES_EXEMPLO = ["Rui M.", "Tiago S.", "Miguel A.", "João P.", "Diogo F.", "Pedro L.", "Nuno C.", "Bruno R.", "Hugo T.", "André V.", "Filipe G.", "Ricardo N."];

const CHAVE = "alas-demo-marcacoes-v1";
const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/* ---------------------------------------------------------
   PEQUENAS AJUDAS
   --------------------------------------------------------- */
const $ = (seletor) => document.querySelector(seletor);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const doisDigitos = (n) => String(n).padStart(2, "0");
const emMinutos = (hora) => { const [h, m] = hora.split(":").map(Number); return h * 60 + m; };
const paraHora = (min) => doisDigitos(Math.floor(min / 60)) + ":" + doisDigitos(min % 60);
const chaveDia = (d) => d.getFullYear() + "-" + doisDigitos(d.getMonth() + 1) + "-" + doisDigitos(d.getDate());
const deChave = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
const horaAgora = () => { const d = new Date(); return doisDigitos(d.getHours()) + ":" + doisDigitos(d.getMinutes()); };

function nomeDoDia(chave, curto) {
  const d = deChave(chave);
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const diff = Math.round((d - hoje) / 86400000);
  const data = d.getDate() + " " + MESES[d.getMonth()];
  if (diff === 0) return curto ? "Hoje" : "Hoje, " + data;
  if (diff === 1) return curto ? "Amanhã" : "Amanhã, " + data;
  return (curto ? DIAS_CURTOS[d.getDay()] : DIAS_SEMANA[d.getDay()]) + ", " + data;
}

/* ---------------------------------------------------------
   MARCAÇÕES (guardadas no navegador)
   --------------------------------------------------------- */
let marcacoes = carregar();

function carregar() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(guardado)) return limparAntigas(guardado);
  } catch (e) { /* ignora e cria de novo */ }
  return criarExemplo();
}

function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(marcacoes)); } catch (e) { /* modo privado: funciona na mesma, só não guarda */ }
}

function limparAntigas(lista) {
  const hoje = chaveDia(new Date());
  const filtradas = lista.filter((m) => m.data >= hoje);
  // Se a demonstração ficou "vazia" com o tempo, volta a encher
  return filtradas.some((m) => !m.cliente) ? filtradas : criarExemplo().concat(filtradas);
}

// Cria uma agenda fictícia, sempre a partir de hoje, para parecer real
function criarExemplo() {
  const lista = [];
  let n = 0;
  diasAbertos(5, true).forEach((chave, i) => {
    const horas = todasAsHoras(chave);
    const quantas = 4 + ((i * 3) % 4); // entre 4 e 7 por dia
    for (let j = 0; j < quantas; j++) {
      const hora = horas[(j * 7 + i * 3) % horas.length];
      if (lista.some((m) => m.data === chave && m.hora === hora)) continue;
      const servico = CONFIG.servicos[(i + j * 2) % CONFIG.servicos.length];
      lista.push({ id: "ex" + n, data: chave, hora, nome: CLIENTES_EXEMPLO[n % CLIENTES_EXEMPLO.length], servico: servico.nome, preco: servico.preco });
      n++;
    }
  });
  return lista;
}

// Próximos dias em que a barbearia abre (a contar de hoje)
function diasAbertos(quantos, incluirHojeSempre) {
  const dias = [];
  const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; dias.length < quantos && i < 30; i++) {
    const chave = chaveDia(d);
    if (CONFIG.horario[d.getDay()] && (incluirHojeSempre || horasLivres(chave).length)) dias.push(chave);
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

function todasAsHoras(chave) {
  const h = CONFIG.horario[deChave(chave).getDay()];
  if (!h) return [];
  const horas = [];
  for (let m = emMinutos(h[0]); m <= emMinutos(h[1]) - CONFIG.intervaloMinutos; m += CONFIG.intervaloMinutos) horas.push(paraHora(m));
  return horas;
}

function horasLivres(chave) {
  const agora = new Date();
  const ehHoje = chave === chaveDia(agora);
  const limite = agora.getHours() * 60 + agora.getMinutes() + 30; // pelo menos 30 min de antecedência
  return todasAsHoras(chave).filter((hora) =>
    !(ehHoje && emMinutos(hora) < limite) &&
    !marcacoes.some((m) => m.data === chave && m.hora === hora)
  );
}

/* ---------------------------------------------------------
   CONVERSA
   --------------------------------------------------------- */
const elMensagens = $("[data-mensagens]");
const elOpcoes = $("[data-opcoes]");
const elEstado = $("[data-estado]");
const elCampo = $("[data-campo]");

// O que o assistente está a pedir neste momento
let pedido = { passo: null };
let ocupado = false;

function rolarParaBaixo() { elMensagens.scrollTop = elMensagens.scrollHeight; }

function adicionarBalao(texto, deMim) {
  const b = document.createElement("div");
  b.className = "balao " + (deMim ? "balao--eu" : "balao--eles");
  b.textContent = texto;
  const hora = document.createElement("span");
  hora.className = "balao__hora";
  hora.textContent = horaAgora();
  if (deMim) {
    const visto = document.createElement("span");
    visto.className = "balao__visto";
    visto.textContent = "✓✓";
    hora.appendChild(visto);
  }
  b.appendChild(hora);
  elMensagens.appendChild(b);
  rolarParaBaixo();
  return b;
}

// O assistente "escreve" e depois envia cada mensagem
async function bot(...textos) {
  ocupado = true;
  for (const texto of textos) {
    elEstado.textContent = "a escrever…";
    const ind = document.createElement("div");
    ind.className = "balao balao--eles escrevendo";
    ind.innerHTML = "<span></span><span></span><span></span>";
    elMensagens.appendChild(ind);
    rolarParaBaixo();
    await esperar(Math.min(450 + texto.length * 12, 1300));
    ind.remove();
    if (texto) adicionarBalao(texto, false);
  }
  elEstado.textContent = "online";
  ocupado = false;
}

// Mostra botões de resposta rápida
function mostrarOpcoes(opcoes, estilo) {
  elOpcoes.innerHTML = "";
  elOpcoes.className = "opcoes" + (estilo === "grelha" ? " opcoes--grelha" : "");
  opcoes.forEach((o) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "opcao" + (estilo ? " opcao--" + estilo : "") + (o.destaque ? " opcao--destaque" : "");
    if (o.extra) {
      const t = document.createElement("span"); t.textContent = o.texto;
      const s = document.createElement("small"); s.textContent = o.extra;
      btn.append(t, s);
    } else {
      btn.textContent = o.texto;
    }
    btn.addEventListener("click", () => {
      if (ocupado) return;
      elOpcoes.innerHTML = "";
      if (!o.semBalao) adicionarBalao(o.resposta || o.texto, true);
      o.acao();
    });
    elOpcoes.appendChild(btn);
  });
  rolarParaBaixo();
}

function limparOpcoes() { elOpcoes.innerHTML = ""; }

/* ---------- MENU PRINCIPAL ---------- */
function menu() {
  pedido = { passo: null };
  mostrarOpcoes([
    { texto: "📅 Marcar", acao: iniciarMarcacao, destaque: true },
    { texto: "💶 Preços", acao: mostrarPrecos },
    { texto: "🕒 Horário", acao: mostrarHorario },
    { texto: "📍 Onde ficam?", acao: mostrarMorada },
    { texto: "🙋 Falar com o " + CONFIG.dono, acao: falarComDono }
  ]);
}

async function boasVindas() {
  const chip = document.createElement("div");
  chip.className = "data-chip";
  chip.textContent = "Hoje";
  elMensagens.appendChild(chip);
  await bot("Olá! 👋 Sou o assistente da " + CONFIG.negocio + ".", "Posso marcar o seu corte em menos de 1 minuto, a qualquer hora. Como posso ajudar?");
  menu();
}

async function mostrarPrecos() {
  const lista = CONFIG.servicos.map((s) => "• " + s.nome + " — " + s.preco + " €").join("\n");
  await bot("Os nossos preços:\n" + lista);
  await bot("Quer aproveitar e marcar?");
  mostrarOpcoes([
    { texto: "📅 Sim, marcar", acao: iniciarMarcacao, destaque: true },
    { texto: "Agora não", acao: async () => { await bot("Sem problema! Estou por aqui. 🙂"); menu(); } }
  ]);
}

async function mostrarHorario() {
  await bot("🕒 Horário:\nTerça a Sexta: 09:30 – 19:30\nSábado: 09:00 – 18:00\nDomingo e Segunda: fechado", "Mas pode marcar aqui a qualquer hora, até de madrugada. 😉");
  menu();
}

async function mostrarMorada() {
  await bot("📍 " + CONFIG.morada + "\nEstamos mesmo no centro, ao pé da Sé.");
  menu();
}

async function falarComDono() {
  await bot("Claro! Já avisei o " + CONFIG.dono + ". ✅", "Ele responde assim que acabar o corte que está a fazer (normalmente em menos de 1 hora).");
  menu();
}

/* ---------- MARCAÇÃO, PASSO A PASSO ---------- */
async function iniciarMarcacao() {
  pedido = { passo: "servico" };
  await bot("Boa! Que serviço quer marcar?");
  mostrarOpcoes(CONFIG.servicos.map((s) => ({
    texto: s.nome, extra: s.preco + " €",
    acao: () => escolherServico(s)
  })), "larga");
}

async function escolherServico(servico) {
  pedido.servico = servico;
  pedido.passo = "dia";
  const dias = diasAbertos(CONFIG.diasParaMostrar, false);
  await bot("Para que dia?");
  mostrarOpcoes(dias.map((chave) => ({
    texto: nomeDoDia(chave, true),
    resposta: nomeDoDia(chave, false),
    acao: () => escolherDia(chave)
  })).concat([{ texto: "← Mudar serviço", acao: iniciarMarcacao }]));
}

async function escolherDia(chave) {
  pedido.dia = chave;
  pedido.passo = "hora";
  const livres = horasLivres(chave);
  if (!livres.length) {
    await bot("Esse dia já está cheio, desculpe! 😕 Escolha outro:");
    return escolherServico(pedido.servico);
  }
  await bot("Horas livres para " + nomeDoDia(chave, false).toLowerCase() + ":");
  mostrarOpcoes(livres.map((hora) => ({ texto: hora, acao: () => escolherHora(hora) })), "grelha");
}

async function escolherHora(hora) {
  pedido.hora = hora;
  // Outra pessoa pode ter marcado entretanto (noutro separador, por exemplo)
  if (!horasLivres(pedido.dia).includes(hora)) {
    await bot("Ups, essa hora acabou de ser ocupada. Escolha outra, por favor:");
    return escolherDia(pedido.dia);
  }
  pedido.passo = "nome";
  await bot("Perfeito. Só falta o seu nome. ✍️\n(escreva em baixo)");
  elCampo.focus();
}

async function receberNome(texto) {
  const nome = texto.trim().replace(/\s+/g, " ").slice(0, 30);
  if (nome.length < 2) {
    await bot("Não percebi o nome. Pode escrever outra vez?");
    return;
  }
  pedido.nome = nome.charAt(0).toUpperCase() + nome.slice(1);
  pedido.passo = "confirmar";
  await bot("Confirma a marcação?\n\n✂ " + pedido.servico.nome + " (" + pedido.servico.preco + " €)\n📅 " + nomeDoDia(pedido.dia, false) + "\n🕒 " + pedido.hora + "\n👤 " + pedido.nome);
  mostrarOpcoes([
    { texto: "✅ Confirmar", acao: confirmar, destaque: true },
    { texto: "Mudar algo", acao: iniciarMarcacao }
  ]);
}

async function confirmar() {
  const nova = {
    id: "m" + Date.now(),
    data: pedido.dia,
    hora: pedido.hora,
    nome: pedido.nome,
    servico: pedido.servico.nome,
    preco: pedido.servico.preco,
    cliente: true,
    nova: true
  };
  marcacoes.push(nova);
  guardar();
  avisarDono();

  await bot("");
  mostrarCartaoConfirmacao(nova);
  await bot("Fica marcado! Vai receber um lembrete aqui na véspera. 👍", "Se precisar de desmarcar, é só dizer.");
  pedido = { passo: null, ultima: nova.id };
  mostrarOpcoes([
    { texto: "📋 Ver como o " + CONFIG.dono + " recebe isto", acao: () => mudarVista("dono"), destaque: true, semBalao: true },
    { texto: "Desmarcar", acao: () => desmarcar(nova.id) },
    { texto: "Nova marcação", acao: iniciarMarcacao }
  ]);
}

function mostrarCartaoConfirmacao(m) {
  const b = document.createElement("div");
  b.className = "balao balao--eles balao--cartao";
  const topo = document.createElement("div");
  topo.className = "confirmacao__topo";
  topo.textContent = "✅ Marcação confirmada";
  const corpo = document.createElement("div");
  corpo.className = "confirmacao__corpo";
  [["Serviço", m.servico], ["Dia", nomeDoDia(m.data, false)], ["Hora", m.hora], ["Nome", m.nome], ["Preço", m.preco + " €"]].forEach(([r, v]) => {
    const linha = document.createElement("p");
    linha.className = "confirmacao__linha";
    const a = document.createElement("span"); a.textContent = r;
    const c = document.createElement("span"); c.textContent = v;
    linha.append(a, c);
    corpo.appendChild(linha);
  });
  const hora = document.createElement("span");
  hora.className = "balao__hora";
  hora.textContent = horaAgora();
  b.append(topo, corpo, hora);
  elMensagens.appendChild(b);
  rolarParaBaixo();
}

async function desmarcar(id) {
  const antes = marcacoes.length;
  marcacoes = marcacoes.filter((m) => m.id !== id);
  guardar();
  desenharPainel();
  atualizarContador();
  await bot(antes !== marcacoes.length ? "Pronto, ficou desmarcado. O " + CONFIG.dono + " já sabe e a hora fica livre para outra pessoa." : "Não encontrei essa marcação.");
  menu();
}

/* ---------- O QUE O CLIENTE ESCREVE ---------- */
$("[data-formulario]").addEventListener("submit", async (e) => {
  e.preventDefault();
  const texto = elCampo.value.trim();
  if (!texto || ocupado) return;
  elCampo.value = "";
  adicionarBalao(texto, true);
  limparOpcoes();

  if (pedido.passo === "nome") return receberNome(texto);

  // Percebe palavras simples (sem inteligência artificial, de propósito)
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/desmarc|cancel/.test(t)) {
    const minha = marcacoes.filter((m) => m.cliente).pop();
    if (minha) {
      await bot("Quer desmarcar " + minha.servico + " de " + nomeDoDia(minha.data, false) + " às " + minha.hora + "?");
      return mostrarOpcoes([
        { texto: "Sim, desmarcar", acao: () => desmarcar(minha.id) },
        { texto: "Não", acao: async () => { await bot("Ok, mantém-se! 🙂"); menu(); } }
      ]);
    }
    await bot("Não encontrei nenhuma marcação sua.");
    return menu();
  }
  if (/prec|quanto|custa|valor|€/.test(t)) return mostrarPrecos();
  if (/marc|cort|barba|vaga|fade|degrad|hora livre|disponib/.test(t)) return iniciarMarcacao();
  if (/horario|abre|aberto|fecha/.test(t)) return mostrarHorario();
  if (/onde|morada|local|fica|mapa/.test(t)) return mostrarMorada();
  if (/\bze\b|pessoa|humano|falar/.test(t)) return falarComDono();
  if (/obrigad|valeu|fixe|top/.test(t)) { await bot("Sempre às ordens! ✂️"); return menu(); }
  if (/^(ola|oi|boa|bom dia|boas|hey|hello)/.test(t)) { await bot("Olá! Como posso ajudar?"); return menu(); }

  await bot("Desculpe, não percebi bem. 🙂 Escolha uma das opções:");
  menu();
});

/* ---------------------------------------------------------
   PAINEL DO DONO
   --------------------------------------------------------- */
const elResumo = $("[data-resumo]");
const elAgenda = $("[data-agenda]");
const elContador = $("[data-contador]");

function desenharPainel() {
  const hoje = chaveDia(new Date());
  const daquiA7 = new Date(); daquiA7.setDate(daquiA7.getDate() + 7);
  const limite = chaveDia(daquiA7);
  const futuras = marcacoes.filter((m) => m.data >= hoje).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const semana = futuras.filter((m) => m.data < limite);

  elResumo.innerHTML = "";
  [
    [futuras.filter((m) => m.data === hoje).length, "hoje"],
    [semana.length, "próximos 7 dias"],
    [semana.reduce((s, m) => s + m.preco, 0) + " €", "previsto (7 dias)"]
  ].forEach(([numero, rotulo]) => {
    const item = document.createElement("div");
    item.className = "resumo__item";
    const n = document.createElement("span"); n.className = "resumo__numero"; n.textContent = numero;
    const r = document.createElement("span"); r.className = "resumo__rotulo"; r.textContent = rotulo;
    item.append(n, r);
    elResumo.appendChild(item);
  });

  elAgenda.innerHTML = "";
  if (!futuras.length) {
    elAgenda.innerHTML = '<p class="agenda__vazia">Sem marcações.</p>';
    return;
  }
  let diaAtual = null, bloco = null;
  futuras.forEach((m) => {
    if (m.data !== diaAtual) {
      diaAtual = m.data;
      bloco = document.createElement("div");
      bloco.className = "dia";
      const t = document.createElement("h3");
      t.className = "dia__titulo";
      t.textContent = nomeDoDia(m.data, false);
      bloco.appendChild(t);
      elAgenda.appendChild(bloco);
    }
    const linha = document.createElement("div");
    linha.className = "marcacao" + (m.nova ? " marcacao--nova" : "");
    const hora = document.createElement("span"); hora.className = "marcacao__hora"; hora.textContent = m.hora;
    const info = document.createElement("div");
    const nome = document.createElement("p"); nome.className = "marcacao__nome"; nome.textContent = m.nome;
    if (m.nova) { const e = document.createElement("span"); e.className = "etiqueta-nova"; e.textContent = "NOVA"; nome.appendChild(e); }
    const serv = document.createElement("p"); serv.className = "marcacao__servico"; serv.textContent = m.servico + (m.cliente ? " · marcado pelo assistente" : "");
    info.append(nome, serv);
    const preco = document.createElement("span"); preco.className = "marcacao__preco"; preco.textContent = m.preco + " €";
    linha.append(hora, info, preco);
    bloco.appendChild(linha);
  });
}

function avisarDono() {
  desenharPainel();
  atualizarContador(true);
}

function atualizarContador(pulsar) {
  const novas = marcacoes.filter((m) => m.nova && !m.vista).length;
  elContador.textContent = novas;
  elContador.hidden = novas === 0;
  if (pulsar) { elContador.classList.remove("pulsar"); void elContador.offsetWidth; elContador.classList.add("pulsar"); }
}

/* ---------- MUDAR ENTRE CLIENTE / DONO ---------- */
function mudarVista(vista) {
  document.querySelectorAll(".separador").forEach((s) => {
    const ativo = s.dataset.vista === vista;
    s.classList.toggle("ativo", ativo);
    s.setAttribute("aria-selected", ativo);
  });
  document.querySelectorAll("[data-vista-conteudo]").forEach((v) => {
    v.hidden = v.dataset.vistaConteudo !== vista;
  });
  if (vista === "dono") {
    desenharPainel();
    const nova = elAgenda.querySelector(".marcacao--nova");
    if (nova) nova.scrollIntoView({ block: "center" });
    marcacoes.forEach((m) => { if (m.nova) m.vista = true; });
    guardar();
    atualizarContador();
  } else {
    rolarParaBaixo();
    // Se o cliente acabou de marcar, mostra outra vez as opções
    if (!elOpcoes.children.length && !ocupado && pedido.passo !== "nome") menu();
  }
}

document.querySelectorAll(".separador").forEach((s) => s.addEventListener("click", () => mudarVista(s.dataset.vista)));

/* ---------- RECOMEÇAR ---------- */
$("[data-repor]").addEventListener("click", () => {
  try { localStorage.removeItem(CHAVE); } catch (e) { /* nada */ }
  marcacoes = criarExemplo();
  guardar();
  elMensagens.innerHTML = "";
  limparOpcoes();
  pedido = { passo: null };
  atualizarContador();
  mudarVista("cliente");
  limparOpcoes();
  boasVindas();
});

/* ---------- ARRANCAR ---------- */
guardar();
desenharPainel();
atualizarContador();
boasVindas();
