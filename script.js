// ===================== Configurações e estado =====================
const CHAVE_ARMAZENAMENTO = "acervoLivros";
const LIVROS_POR_PAGINA = 8;
const STATUS_DISPONIVEIS = ["Quero Ler", "Lendo", "Lido"];
const NOMES_FILTRO = { "Todos": "Todos", "Lido": "Lidos", "Lendo": "Lendo", "Quero Ler": "Quero ler" };
const URL_API_BUSCA = "https://openlibrary.org/search.json";

let livros = carregarLivros();
let paginaAtual = 1;
let idLivroEmEdicao = null; // null = modo cadastro
let capaSelecionada = ""; // capa vinda da busca na API
let filtroAtual = "Todos"; // "Todos" ou um dos status

// ===================== Elementos do DOM =====================
const formularioLivro = document.querySelector("#formulario-livro");
const campoTitulo = document.querySelector("#titulo");
const campoAutor = document.querySelector("#autor");
const campoAno = document.querySelector("#ano");
const campoStatus = document.querySelector("#status");
const botaoSalvar = document.querySelector("#botao-salvar");
const botaoCancelar = document.querySelector("#botao-cancelar");
const tituloFormulario = document.querySelector("#titulo-form");

const formularioBusca = document.querySelector("#formulario-busca");
const campoBusca = document.querySelector("#campo-busca");
const mensagemBusca = document.querySelector("#mensagem-busca");
const listaSugestoes = document.querySelector("#lista-sugestoes");

const listaLivros = document.querySelector("#lista-livros");
const navegacaoPaginas = document.querySelector("#paginacao");
const resumo = document.querySelector("#resumo");
const botoesFiltro = document.querySelectorAll(".filtro");

// ===================== Persistência (localStorage) =====================
function carregarLivros() {
  const dadosSalvos = localStorage.getItem(CHAVE_ARMAZENAMENTO);
  return dadosSalvos ? JSON.parse(dadosSalvos) : [];
}

function salvarLivros() {
  localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(livros));
}

// ===================== CRUD =====================
// Create
function criarLivro(dados) {
  livros.push({ id: Date.now(), ...dados });
}

// Update
function atualizarLivro(id, dados) {
  livros = livros.map((livro) => (livro.id === id ? { ...livro, ...dados } : livro));
}

// Delete
function excluirLivro(id) {
  livros = livros.filter((livro) => livro.id !== id);
}

// Atualiza apenas o status (botões alternadores)
function alterarStatus(id, novoStatus) {
  atualizarLivro(id, { status: novoStatus });
  salvarLivros();
  renderizarTudo();
}

// ===================== Formulário =====================
function lerDadosDoFormulario() {
  return {
    titulo: campoTitulo.value.trim(),
    autor: campoAutor.value.trim(),
    ano: Number(campoAno.value),
    status: campoStatus.value,
    capa: capaSelecionada,
  };
}

function tratarEnvioFormulario(evento) {
  evento.preventDefault();
  const dados = lerDadosDoFormulario();

  if (idLivroEmEdicao === null) {
    criarLivro(dados);
    filtroAtual = "Todos"; // garante que o novo livro apareça
    paginaAtual = Math.ceil(livros.length / LIVROS_POR_PAGINA); // vai para a última página
  } else {
    atualizarLivro(idLivroEmEdicao, dados);
  }

  salvarLivros();
  limparFormulario();
  renderizarTudo();
}

// Carrega os dados do livro no formulário para edição
function iniciarEdicao(id) {
  const livro = livros.find((item) => item.id === id);
  if (!livro) return;

  idLivroEmEdicao = id;
  capaSelecionada = livro.capa || "";
  campoTitulo.value = livro.titulo;
  campoAutor.value = livro.autor;
  campoAno.value = livro.ano;
  campoStatus.value = livro.status;

  tituloFormulario.textContent = "Editar livro";
  botaoSalvar.textContent = "Salvar alterações";
  botaoCancelar.hidden = false;
  formularioLivro.scrollIntoView({ behavior: "smooth", block: "center" });
  campoTitulo.focus();
}

function limparFormulario() {
  formularioLivro.reset();
  idLivroEmEdicao = null;
  capaSelecionada = "";
  tituloFormulario.textContent = "Novo livro";
  botaoSalvar.textContent = "Adicionar livro";
  botaoCancelar.hidden = true;
}

function confirmarExclusao(id) {
  const livro = livros.find((item) => item.id === id);
  if (!livro || !confirm(`Excluir "${livro.titulo}"?`)) return;

  excluirLivro(id);
  if (idLivroEmEdicao === id) limparFormulario();
  salvarLivros();
  renderizarTudo();
}

// ===================== API pública (Open Library) =====================
async function buscarLivrosNaApi(termo) {
  const parametros = new URLSearchParams({
    title: termo,
    fields: "title,author_name,first_publish_year,publish_year,cover_i",
    limit: 12,
  });
  const resposta = await fetch(`${URL_API_BUSCA}?${parametros}`);
  if (!resposta.ok) throw new Error("Falha na consulta");
  const dados = await resposta.json();

  return dados.docs.map((item) => ({
    titulo: item.title,
    autor: obterAutor(item),
    ano: obterAnoPublicacao(item),
    capa: item.cover_i ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` : "",
  }));
}

// Junta os autores retornados pela API (ou string vazia se não houver)
function obterAutor(item) {
  return Array.isArray(item.author_name) ? item.author_name.join(", ") : "";
}

// Usa o ano da primeira publicação; se faltar, usa o menor ano listado nas edições
function obterAnoPublicacao(item) {
  if (item.first_publish_year) return item.first_publish_year;
  return Array.isArray(item.publish_year) && item.publish_year.length
    ? Math.min(...item.publish_year)
    : "";
}

async function tratarBusca(evento) {
  evento.preventDefault();
  mensagemBusca.textContent = "Buscando...";
  listaSugestoes.innerHTML = "";

  try {
    const resultados = await buscarLivrosNaApi(campoBusca.value.trim());
    mensagemBusca.textContent = resultados.length
      ? "Clique em uma capa para preencher o formulário."
      : "Nenhum livro encontrado.";
    renderizarSugestoes(resultados);
  } catch (erro) {
    mensagemBusca.textContent = "Não foi possível buscar agora. Verifique sua conexão.";
  }
}

// Preenche o formulário com o livro escolhido
function selecionarSugestao(sugestao) {
  campoTitulo.value = sugestao.titulo;
  campoAutor.value = sugestao.autor || "";
  campoAno.value = sugestao.ano || "";
  capaSelecionada = sugestao.capa;
  formularioLivro.scrollIntoView({ behavior: "smooth", block: "center" });
  campoStatus.focus();
}

// ===================== Renderização =====================
// Cria a capa (imagem ou espaço reservado com o título)
function criarElementoCapa(livro) {
  const criarReserva = () => {
    const reserva = document.createElement("div");
    reserva.className = "capa";
    reserva.textContent = livro.titulo;
    return reserva;
  };

  if (!livro.capa) return criarReserva();

  const imagem = document.createElement("img");
  imagem.className = "capa";
  imagem.src = livro.capa;
  imagem.alt = `Capa de ${livro.titulo}`;
  imagem.loading = "lazy";
  imagem.addEventListener("error", () => imagem.replaceWith(criarReserva()));
  return imagem;
}

// Cria um texto com tooltip (title) mostrando o valor completo
function criarTextoInformativo(tag, classe, texto) {
  const elemento = document.createElement(tag);
  elemento.className = classe;
  elemento.textContent = texto;
  elemento.title = texto;
  return elemento;
}

// Bloco com título, autor e ano, usado nas sugestões e nos livros cadastrados
function criarBlocoInformacoes(livro, tagTitulo) {
  const bloco = document.createElement("div");
  bloco.className = "informacoes";
  bloco.append(
    criarTextoInformativo(tagTitulo, "info-titulo", livro.titulo),
    criarTextoInformativo("span", "info-autor", `Autor: ${livro.autor || "Não informado"}`),
    criarTextoInformativo("span", "info-ano", `Ano: ${livro.ano || "Não informado"}`)
  );
  return bloco;
}

function renderizarSugestoes(sugestoes) {
  listaSugestoes.innerHTML = "";
  sugestoes.forEach((sugestao) => {
    const item = document.createElement("li");
    const botao = document.createElement("button");

    botao.type = "button";
    botao.className = "sugestao";
    botao.append(criarElementoCapa(sugestao), criarBlocoInformacoes(sugestao, "span"));
    botao.addEventListener("click", () => selecionarSugestao(sugestao));

    item.appendChild(botao);
    listaSugestoes.appendChild(item);
  });
}

// Botões que alternam entre Quero Ler / Lendo / Lido
function criarAlternadorStatus(livro) {
  const alternador = document.createElement("div");
  alternador.className = "alternador";
  alternador.setAttribute("role", "group");
  alternador.setAttribute("aria-label", "Status de leitura");

  STATUS_DISPONIVEIS.forEach((status) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = status;
    botao.dataset.status = status;
    botao.setAttribute("aria-pressed", String(livro.status === status));
    botao.classList.toggle("ativo", livro.status === status);
    botao.addEventListener("click", () => alterarStatus(livro.id, status));
    alternador.appendChild(botao);
  });
  return alternador;
}

function criarBotaoAcao(texto, classe, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = `botao ${classe}`;
  botao.textContent = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

function criarCartaoLivro(livro) {
  const cartao = document.createElement("article");
  cartao.className = "livro";

  const acoes = document.createElement("div");
  acoes.className = "acoes-livro";
  acoes.append(
    criarBotaoAcao("Editar", "botao-editar", () => iniciarEdicao(livro.id)),
    criarBotaoAcao("Excluir", "botao-excluir", () => confirmarExclusao(livro.id))
  );

  cartao.append(criarElementoCapa(livro), criarBlocoInformacoes(livro, "h3"), criarAlternadorStatus(livro), acoes);
  return cartao;
}

// ===================== Filtros =====================
// Retorna apenas os livros do status selecionado
function obterLivrosFiltrados() {
  return filtroAtual === "Todos"
    ? livros
    : livros.filter((livro) => livro.status === filtroAtual);
}

function selecionarFiltro(filtro) {
  filtroAtual = filtro;
  paginaAtual = 1;
  renderizarTudo();
}

// Marca o filtro ativo e mostra a quantidade de livros de cada um
function renderizarFiltros() {
  botoesFiltro.forEach((botao) => {
    const filtro = botao.dataset.filtro;
    const quantidade = filtro === "Todos"
      ? livros.length
      : livros.filter((livro) => livro.status === filtro).length;

    botao.textContent = `${NOMES_FILTRO[filtro]} (${quantidade})`;
    botao.classList.toggle("ativo", filtro === filtroAtual);
    botao.setAttribute("aria-pressed", String(filtro === filtroAtual));
  });
}

function renderizarLista() {
  listaLivros.innerHTML = "";
  const livrosFiltrados = obterLivrosFiltrados();

  if (livrosFiltrados.length === 0) {
    const mensagem = livros.length === 0
      ? "Nenhum livro cadastrado. Busque um título ou preencha o formulário."
      : "Nenhum livro nesta categoria.";
    listaLivros.innerHTML = `<p class="vazio">${mensagem}</p>`;
    return;
  }

  const inicio = (paginaAtual - 1) * LIVROS_POR_PAGINA;
  const livrosDaPagina = livrosFiltrados.slice(inicio, inicio + LIVROS_POR_PAGINA);
  livrosDaPagina.forEach((livro) => listaLivros.appendChild(criarCartaoLivro(livro)));
}

// ===================== Paginação =====================
function criarBotaoPagina(texto, pagina, desativado = false) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao";
  botao.textContent = texto;
  botao.disabled = desativado;
  botao.classList.toggle("ativo", pagina === paginaAtual && !isNaN(texto));
  botao.addEventListener("click", () => {
    paginaAtual = pagina;
    renderizarTudo();
  });
  return botao;
}

function renderizarPaginacao() {
  navegacaoPaginas.innerHTML = "";
  const totalPaginas = Math.ceil(obterLivrosFiltrados().length / LIVROS_POR_PAGINA);
  if (totalPaginas <= 1) return;

  navegacaoPaginas.appendChild(criarBotaoPagina("Anterior", paginaAtual - 1, paginaAtual === 1));
  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    navegacaoPaginas.appendChild(criarBotaoPagina(String(pagina), pagina));
  }
  navegacaoPaginas.appendChild(criarBotaoPagina("Próxima", paginaAtual + 1, paginaAtual === totalPaginas));
}

// ===================== Resumo (usa reduce) =====================
function renderizarResumo() {
  const contagem = livros.reduce((total, livro) => {
    total[livro.status] = (total[livro.status] || 0) + 1;
    return total;
  }, {});

  resumo.textContent = livros.length
    ? `${livros.length} livros · ${contagem["Lido"] || 0} lidos · ${contagem["Lendo"] || 0} lendo · ${contagem["Quero Ler"] || 0} para ler`
    : "";
}

function renderizarTudo() {
  const totalPaginas = Math.max(1, Math.ceil(obterLivrosFiltrados().length / LIVROS_POR_PAGINA));
  if (paginaAtual > totalPaginas) paginaAtual = totalPaginas; // evita página vazia após excluir/filtrar

  renderizarFiltros();
  renderizarLista();
  renderizarPaginacao();
  renderizarResumo();
}

// ===================== Inicialização =====================
formularioLivro.addEventListener("submit", tratarEnvioFormulario);
formularioBusca.addEventListener("submit", tratarBusca);
botaoCancelar.addEventListener("click", limparFormulario);
botoesFiltro.forEach((botao) =>
  botao.addEventListener("click", () => selecionarFiltro(botao.dataset.filtro))
);
renderizarTudo();