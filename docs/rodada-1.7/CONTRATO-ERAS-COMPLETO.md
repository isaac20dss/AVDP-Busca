# Contrato: Eras Completo (create-project, Modo C — funcionalidade nova)

Pedido: `BRIEF-ERAS-COMPLETO.md`. Entrada "Uma Exposição das Sete Eras da Igreja - Completo", a primeira da coleção
Eras, que junta os 10 capítulos (ERAS-01 a ERAS-10) num livro só, no mesmo leitor de mensagens.

Classe de risco 0 (sem login, sem rede nova, sem dado de terceiro). Classe de distribuição 1, indo para 2 (o AVDP roda
em outros PCs da igreja): o formato de lista, `.avdpfila` e banco **não mudam**.

## Decisões travadas (respeitadas)

- **Livro virtual, nada no banco.** O Completo é montado na hora, a partir dos parágrafos dos 10 capítulos (o mesmo
  cache por tradução que o leitor já usa). Copiar no banco duplicaria a busca (FTS), as páginas e as correções.
- **Banco, comandos IPC e `.avdpfila` sem mudança.** Nenhum comando Rust novo; nenhuma coluna nova.
- **O que sai do Completo aponta para o capítulo real** (grupo, tradução e bloco do ERAS-0N): item da lista,
  `.avdpfila`, envio ao Holyrics e rodapé do telão. Por isso funcionam em outro PC e na versão antiga.
- Mensageiro e período: só o que o livro diz (quadro da folha 6 e o texto do capítulo). Laodiceia: o quadro deixa a
  estrela sem nome e o texto diz "talvez não o conheçamos por enquanto" (ERAS-09, bloco 30) → sem mensageiro.

## Camadas

| Camada | Arquivo | O que faz |
|---|---|---|
| Núcleo (sem IO) | `app/src/lib/erasBook.ts` | id virtual, quadro das eras, juntar capítulos (seq global, origem de cada bloco), capítulo de um bloco, slides com o rodapé do capítulo |
| Porta | `app/src/state/msg.ts` | lê os 10 capítulos (`msgList` coleção eras + `msgGroup` + `rawParas`), monta o livro, `open(ERAS_BOOK_ID)` |
| Casca de ações | `app/src/lib/open.ts`, `MessageReader.tsx` (ações) | lista, Holyrics, edição: traduzem o bloco do livro para o capítulo real |
| Tela | `MessageReader.tsx`, `MessagesPanel.tsx`, `GlobalSearch.tsx`, `styles.css` | divisórias, indicador/sumário, entrada na lista (design-combo Modo A) |

## Contrato da tela — leitor no Completo

**Recebe** (de `useMsg`):
- `group`: grupo virtual `{ id: ERAS_BOOK_ID, code: 'ERAS', title: 'Uma Exposição das Sete Eras da Igreja - Completo',
  variants: [uma tradução virtual, source 'livro'] }`.
- `paras`: os 1.372 blocos em ordem; cada um com `seq` global (0…1371), o `num` e a `page` do capítulo e a origem
  `ch` (índice do capítulo) e `srcSeq` (seq no capítulo). "§60" acha o bloco 60 de cada capítulo.
- `bookChapters`: os 10 capítulos `{ n, groupId, variantId, code, title, short, first, last, pages, era? }`.

**Chama:**
- `useMsg.open(ERAS_BOOK_ID, null, seq?)` — abrir (lista, Ctrl+K, "eras 60", item salvo).
- `messageItem()` / trecho — slides com o rodapé do capítulo de cada bloco.
- `addCurrentToPlaylist()` — guarda `{ groupId, variantId, seq, num }` **do capítulo**.
- `api.holyricsShowSlides` — texto com o código do capítulo.
- `api.msgParaSave/msgParaJoin(variantIdDoCapitulo, srcSeq)` — corrigir um bloco; recarrega o livro.

**Estados:**

| Estado | Quando | O que a tela mostra |
|---|---|---|
| Carregando | lendo os capítulos | "Carregando…" no leitor (o mesmo de hoje); a lista não trava |
| Vazio | Eras não importadas (nenhum capítulo com texto) | a entrada Completo não aparece; abrir por item salvo ou "eras 60" avisa "O livro das Eras não está no banco" |
| Parcial | algum capítulo sem texto | o livro abre com os que têm texto; o sumário lista só esses |
| Erro | falha ao ler um capítulo | aviso de erro (o `fail` de sempre); o leitor fica como estava |
| Capítulo editado | correção feita no Completo ou no capítulo | o Completo lê o mesmo cache por tradução; corrigir num lado tira do cache e o outro mostra o texto novo ao abrir. Corrigido no Completo, o livro recarrega no mesmo bloco. "Desfazer correções" fica no capítulo (é por tradução) |
| Sem permissão | — | não se aplica (app local de um operador) |

**O que fica igual ao capítulo:** trecho, Projetar, Começar, Slides/Parágrafos, Ctrl+F, ↑/↓, Esc, Prévia.
**O que muda no Completo:** sem abas de tradução nem Comparar (uma só); página procurada nunca está "em outro
capítulo"; o contador da busca diz o capítulo do resultado; divisória de capítulo; indicador fixo com sumário.

## Fronteiras de confiança

Nada de fora entra novo: os dados vêm do banco local já validado na importação. O número da página vem do campo de
busca (regex de até 4 dígitos, como hoje). O id virtual é negativo e nunca vai ao Rust: toda chamada IPC usa o id do
capítulo real.

## Testes de criação

- **Núcleo, teste primeiro** — `app/tools/erasBook.test.mjs` (Node lê o `.ts`, como o `slides.test.mjs`):
  1. juntar 3 capítulos: seq global contínuo, `num` e página do capítulo preservados, origem certa;
  2. capítulo de um bloco (primeiro, meio, último, fora);
  3. slides do livro: cada slide com o rodapé do capítulo de onde o bloco vem (`ERAS-03 · … · pág. 60`), e a mesma
     quantidade de slides que os capítulos somados;
  4. trecho que atravessa capítulos: cada pedaço com o rodapé do seu capítulo;
  5. quadro das eras: 7 eras na ordem, Laodiceia sem mensageiro; capítulo sem era (Patmos) sem período;
  6. ordem dos capítulos pelo código (ERAS-02 antes de ERAS-10), mesmo vindo fora de ordem do banco.
- **Fluxo (`app/tools/flow24.mjs`, cópia do banco real):** Completo é a 1ª entrada das Eras; abre com 10 divisórias
  e o sumário; `60` vai à pág. 60 sem "outro capítulo"; o indicador muda ao rolar; projetar um bloco do cap. 5
  mostra o rodapé do ERAS-05; adicionar à lista guarda o capítulo real; palavra procurada diz o capítulo.
- **Medição só desta abertura:** abrir o Completo até a tela pronta e rolar (tempo e quadros longos).
- Durante o trabalho: `tsc`, o teste do núcleo, `flow24` e o `flow23` (Eras por página, área vizinha). A suíte
  inteira roda uma vez, antes do build final (depois do crítico).

## Suspeitas não medidas

- `findMatches` dobra (sem acento) o texto dos 1.372 blocos a cada tecla. Se a busca engasgar, guardar o texto
  dobrado por bloco.
