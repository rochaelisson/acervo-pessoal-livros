# Acervo Pessoal de Livros

Aplicação web de página única para organizar sua biblioteca pessoal. Cadastro de livros com título, autor, ano e status de leitura, e os dados ficam salvos no navegador.

## Funcionalidades

- **Cadastro completo (CRUD):** criar, listar, editar e excluir livros.
- **Status de leitura:** *Quero Ler*, *Lendo* e *Lido*, com botões que alternam entre as opções direto no card.
- **Busca de livros na internet:** consulta a API pública [Open Library](https://openlibrary.org/developers/api) e preenche título, autor, ano e capa.
- **Filtros:** exibe todos os livros ou apenas os de um status, com a contagem de cada um.
- **Paginação:** 8 livros por página.
- **Persistência:** os dados são guardados no `localStorage` e continuam lá depois de atualizar ou fechar a página.
- **Layout responsivo:** funciona em computador e celular.

## Como usar

1. Baixe os arquivos e mantenha-os na mesma pasta.
2. Abra o `index.html` no navegador.
3. É preciso ter internet para a busca de livros e para carregar a fonte do título.

## Estrutura do projeto

```
acervo-livros/
├── index.html   # estrutura semântica da página
├── style.css    # estilos e responsividade
├── script.js    # lógica: CRUD, localStorage, API, filtros e paginação
└── README.md
```

## Tecnologias

- HTML5 semântico, com validações nativas nos formulários
- CSS3 (Flexbox e Grid)
- JavaScript puro (DOM, `fetch`, `localStorage`, métodos de array)
- [Open Library API](https://openlibrary.org/developers/api) para dados e capas
- Fonte [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) (Google Fonts)

## Como os dados são guardados

Os livros ficam em um array de objetos, convertido com `JSON.stringify()` ao salvar e `JSON.parse()` ao carregar. Cada livro tem este formato:

```json
{
  "id": 1733250000000,
  "titulo": "Dom Casmurro",
  "autor": "Machado de Assis",
  "ano": 1899,
  "status": "Lido",
  "capa": "https://covers.openlibrary.org/b/id/12345-M.jpg"
}
```

O `id` é gerado com `Date.now()`. Como o `localStorage` é específico de cada navegador, os livros cadastrados em um navegador não aparecem em outro.

## Inspiração

O visual dos cards, com destaque para as capas, foi inspirado no site [Antenne Books](https://antennebooks.com/).
