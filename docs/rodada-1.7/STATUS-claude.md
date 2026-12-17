# STATUS — Claude MAXCOM (rodada 1.7: A, B, C, D, E)

Teste: `tauri dev` com `AVDP_DATA_DIR=teste-dados\br.avdp.busca` e `WEBVIEW2_USER_DATA_FOLDER=teste-dados\webview`; Holyrics só simulado
(servidor local na 18091). Máquina: notebook com tela 1536×864 em escala 125%, build debug.

## Incidente (2026-12-01 23:31)

- Um teste meu de foto (fora da régua) ligou o modo Holyrics com a pasta de imagens padrão do banco de teste e gravou **1 arquivo**
  em `C:\Holyrics\Holyrics\files\media\image\AVDP ao vivo\slide-2940-46.jpg` (232 KB; a pasta foi criada pelo teste). O Holyrics
  **não** foi chamado (banco de teste sem token). A trava de apagar barrou a remoção: a pasta ficou. A limpeza do item B apaga essa
  pasta sozinha quando o AVDP abrir no modo Holyrics; ou apague à mão. Depois disso a pasta de imagens do banco de teste aponta para
  o scratchpad.

## Itens

- **A — velocidade da projeção: FEITO.** Réguas novas `app/tools/perf-projecao.mjs` (projeção normal, janela fora da tela) e
  `app/tools/perf-reabrir.mjs` (1º slide depois do Esc); `app/tools/perf-holyrics.mjs` (modo Holyrics, simulado) já existia.
  Cada número conferido com o cenário rodando (a régua para se o slide não aparece).
  | Caminho | Antes | Depois |
  |---|---|---|
  | Modo Holyrics: projetar → `ShowImage` (mediana de 11, 2–3 rodadas) | 138 / 176 ms | 102 / 104 / 105 ms |
  | Modo Holyrics: só o comando foto+arquivo+HTTP (10×) | ~110 ms | ~86 ms |
  | 1º slide depois do Esc (janela comum 960×540, mediana de 7, 2 rodadas) | 441 / 454 ms | 65 / 69 ms (a 1ª projeção do dia ainda cria a janela) |
  | Projeção normal: projetar → slide pintado (mediana de 11) | 16–17 ms (1 quadro) | 15 ms (sem mudança; já era 1 quadro) |
  Onde ia o tempo e o que mudou: (1) a tela deste PC está em 125% e a janela escondida de 1920×1080 *lógicos* virava foto de
  2400×1350 (56% mais pixels para tirar e comprimir) → tamanho em pixels de verdade (`capture_open`, `PhysicalSize`); a foto sai
  1920×1080 (flow11 confere) e o slide mede em `cqh`, então o desenho é o mesmo. (2) dois quadros de espera antes da foto → um
  (`Projection.tsx`; prova de fidelidade: 3 × 40 slides seguidos, **0** fotos iguais à anterior), e o aviso vai só para a janela
  principal (`emitTo`). (3) um cliente HTTP só para o Holyrics (`holyrics.rs`, `OnceLock`). (4) Esc **esconde** a janela de
  projeção em vez de fechar (`projection_close` → `hide`): o próximo slide não espera a janela nascer. O que sobra no modo
  Holyrics é a foto do WebView2 (~75 ms, `CapturePreview` JPEG); a foto pelo DevTools medida como alternativa foi mais lenta
  (136–148 ms). A transição de 300 ms (Configurações) é escolha do operador e não foi mexida.
- **B — imagens não ficam guardadas: FEITO.** `holyrics_show_capture`: com a foto nova no ar (`ShowImage` ok) as anteriores saem;
  se o Holyrics recusar, sai a nova. Esc (`CloseCurrentPresentation` ok) → `holyrics_clear_shots` apaga as deste AVDP e a pasta
  `AVDP ao vivo` vazia. Fechar o app (janela principal destruída) apaga as deste processo. Abrir em modo Holyrics (Plugin ou
  `--holyrics`) apaga todas as `slide-*.jpg` (sobras de queda) e a pasta vazia. Só apaga `slide-*.jpg` dentro de `AVDP ao vivo`.
  Provas: teste `shot_tests::clear_shots_only_touches_slide_photos` (cargo test --lib 39 ok); flow11 18/18 com "Só a foto que está
  no ar fica no disco" e "Esc: a foto sai do disco e a pasta também"; app real: fechar com foto no ar → foto apagada; abrir o exe
  com `--holyrics` com 3 sobras de uma instância morta → pasta apagada.
  Varredura do resto: `avdp-consulta` grava respostas grandes em `%TEMP%\avdp-consulta\*.json` (texto, não imagem; apaga as de mais
  de 30 min); `avdp-consulta visual` copia fundo e papel de parede para `{aba Imagens}\AVDP` (fundos do usuário, usados pelo tema
  do Holyrics: ficam); `theme_store_image` copia fundos para `{dados}\fundos` (do usuário: ficam). Nenhuma outra imagem temporária.
  Limite: com dois AVDP em modo Holyrics ao mesmo tempo (Plugin + AVDP com `--holyrics`), abrir o segundo apaga a foto no ar do
  primeiro. O que o `ShowImage` faz se o arquivo some com a imagem no ar não dá para ver no simulador: por isso a que está no ar fica.
  Teste antigo corrigido no flow11: abas no modo Holyrics agora são 3 (Textos, desde a 1.5.0) e a volta da janela minimizada usa a
  2ª instância (a página não tem permissão de `unminimize`).
- **C — Trecho: FEITO.** (1) Prévia: com o trecho escolhido, a barra lista o texto de cada slide na ordem (número + texto;
  rola se passar de 34% da tela; o que está no ar fica marcado; duplo clique projeta aquele slide). (2) Selecionar o texto
  arrastando o mouse (pode pegar vários §) vira o trecho sozinho, na palavra inteira, sem clicar em "Trecho"; espaço nas pontas
  não puxa a palavra vizinha; duplo clique continua "projetar daqui"; só no modo Parágrafos (em Slides e Editar, não).
  (3) Divisor (`slides.ts` `keepClosers` e `avdp-consulta/src/slides.rs` `keep_closers`, mesma regra): fechamento (`]`, `)`, `}`,
  `»`, `”`, `’`, `"`) com a pontuação grudada que começaria um slide volta para o slide anterior (sem espaço; slide que fica vazio
  sai); com palavras antes dele, fica. A aspa reta só conta como fechamento se há uma aberta antes no parágrafo (texto real
  `princípio. " " E…`: a 1ª fecha, a 2ª abre); o `'` reto ficou de fora (é apóstrofo). Vale para mensagem, trecho, texto,
  versículo dividido e o módulo do Holyrics (música não usa esse divisor).
  Provas: `node tools/slides.test.mjs` 14/14 (7 casos falham no `slides.ts` do HEAD); `avdp-consulta` `cargo test` 39 ok
  (novo `closers_do_not_start_a_slide_alone`); `tools/flow15.mjs` 5/5 no app real: arrasto do §3 ao §4 → trecho na palavra
  inteira; prévia 8 itens = 8 slides projetados; duplo clique não vira trecho; varredura de 120 mensagens / 20.802 § / 144.312
  slides: **910** slides começavam com fechamento sozinho no divisor antigo, **0** agora (ex.: 47-???? §72 `…na fita - ed.` |
  `] estava sorrindo…`). `tsc` ok. Arquivos: `app/src/components/MessageReader.tsx`, `app/src/lib/slides.ts`, `app/src/styles.css`,
  `app/avdp-consulta/src/slides.rs`, `app/tools/slides.test.mjs`, `app/tools/flow15.mjs`.
- **D — Créditos isaac.dss: FEITO.** Configurações → aba **Créditos** (só lá; nada na projeção nem no telão): lockup do kit
  (geometria idêntica a `Logo\01-svg-producao\lockup-horizontal\isaac-horizontal-currentcolor.svg`, conferida por diff do
  traçado; `;` e nome em `currentColor` = `--text`, `}` em `--accent` #3b7be0, conferido na tela: `rgb(59,123,224)`),
  "Desenvolvido por Isaac dos Santos Silva", botão `@isaac.dss` que abre https://instagram.com/isaac.dss no navegador do sistema
  (comando novo `open_author`, endereço fixo, sem dependência nova; testado: `ok` em 30 ms) e terceiros com licença conferida no
  `package.json`/`cargo metadata` (Tauri, React, Zustand, SQLite + rusqlite, rust-stemmers, strsim, reqwest, tokio, pdf.js,
  mammoth, JSZip, ttf-parser, Feather; fontes Fontsource OFL 1.1 / Roboto Slab Apache-2.0; Bíblias livres do eBible.org com a
  licença de cada uma; mensagens e Bíblias do usuário/Holyrics). Portão: `grep -ri "isaac.dss" app/src` acha
  `SettingsDialog.tsx:877` (`@isaac.dss`, na tela). Foto: `scratchpad\shots\creditos.png`. Registro na wiki do cofre feito:
  linha nova em `wiki/preferencias/creditos-isaac-dss.md` ("Onde já está") + `log.md`. Arquivos: `app/src/components/IsaacSignature.tsx`
  (novo), `SettingsDialog.tsx`, `styles.css`, `api.ts`, `app/src-tauri/src/lib.rs`.
- **E — /design-combo (modo B1, desenho do AVDP mantido; logo do app intocada): FEITO.**
  - **Configurações:** busca de opção no topo da lista de abas (sem acento: "rodape" acha "Rodapé"; mostra só as linhas que
    batem, de todas as abas, com o nome da aba clicável; "Nenhuma opção com …" quando não acha; 1º Esc limpa a busca, 2º
    fecha). Hierarquia: abas de trabalho com ícone em cima, Sobre e Créditos embaixo e mais discretas; cada seção da aba com
    respiro e divisória. Nenhuma opção saiu nem mudou de lugar dentro da aba. Prova: `tools/shots-config.mjs` 8/8.
  - **Caixas do sistema → caixa do app:** os 10 `confirm()` e o `prompt()` (caixa branca do WebView2, "tauri.localhost
    diz", OK/Cancelar) viraram uma pergunta no tema, com o verbo no botão (Excluir, Remover, Enviar…), foco no botão,
    Esc/Cancelar/clique fora = cancelar; enquanto ela está aberta, os atalhos do app e o Esc das outras janelas esperam
    (não projeta por trás). Prova: `tools/flow16.mjs` 6/6 (nada apagado: tudo cancelado); portão
    `checar_pecas_nativas.py`: 10 achados graves → 0.
  - **Motion (só na janela do operador; nada na projeção, nada ao fechar):** janela abrindo 160 ms (opacidade +
    6 px), fundo 120 ms, troca de aba 100 ms, aviso (toast) 160 ms, pergunta 140 ms; `prefers-reduced-motion` desliga.
  - Fotos antes/depois: `scratchpad\shots\antes-*.png`, `depois-*.png`, `flow16-pergunta.png`.
  - Arquivos: `app/src/components/SettingsDialog.tsx`, `Modal.tsx`, `Confirm.tsx` (novo), `App.tsx`, `BiblePanel.tsx`,
    `PlaylistPanel.tsx`, `SongsPanel.tsx`, `TextsPanel.tsx`, `ThemeEditor.tsx`, `MessageReader.tsx`, `styles.css`;
    `tools/shots-config.mjs`, `tools/flow16.mjs` (novos).
  - Fica para depois (achados baixos do portão, não mexidos): sem `::selection` no tema; sem estilo de autopreenchimento
    no campo do `AudioPlayer`.
- **Verificação final (2026-12-02):** `npx tsc -b` ok; `npm run build` ok; `cargo test --lib` 39 ok; `avdp-consulta`
  `cargo test` 39 ok; `node tools/slides.test.mjs` 14/14; flow11 18/18; flow15 5/5; flow16 6/6; shots-config 8/8.
  Sem commit, push, tag nem release.

## Plano da noite (2026-12-02, PLANO-NOITE.md)

- **1 — Créditos com o Isaac em destaque: FEITO.** Aba Créditos: assinatura do kit centralizada no topo, 84 px de altura
  (era 30 px), com respiro; "Desenvolvido por Isaac dos Santos Silva" como título (22 px, peso 650); subtítulo; botão
  `@isaac.dss` com borda no acento. Terceiros descem para "Créditos de terceiros", menor (11,5 px) e em cinza. Geometria
  intocada; `;` e nome em `currentColor` (`rgb(231,231,233)`), `}` em `--accent` (`rgb(59,123,224)`), conferido na tela.
  Fora da aba nada mudou. Fotos: `creditos.png` (antes) e `depois-creditos.png`. Wiki do cofre atualizada (linha do AVDP
  em `creditos-isaac-dss.md` + `log.md`). Arquivos: `SettingsDialog.tsx` (`CreditsTab`), `styles.css`.
- **2 — Eras com "pág.", Mensagens com "par.": FEITO.** A página do livro passa a ser guardada: coluna nova `page` em
  `msg_paragraphs` (e em `msg_backup`, para o "desfazer correções" não perder) na migração 6, padrão 0; `num`/`seq` não
  mudaram. `parse_eras` lê o "91" de "91-1"; título/versículo herda a página da linha numerada anterior (antes da 1ª, a da
  seguinte). Reimportar o zip põe a página nos capítulos já gravados, sem duplicar (capítulo editado pelo operador fica como
  está). Onde aparece: rodapé do telão (o que vem antes do `{num}` no modelo — §, ¶, "par.", "nº" — vira "pág."), rótulo do
  slide, margem do leitor ("pág. 91" só onde a página começa), barra do trecho, envio ao Holyrics, nome do item na lista e
  na exportação, e o plugin (`avdp-mensagens.js` + `"page"` no JSON do `avdp-consulta`; banco do plugin antigo, sem a
  coluna, segue funcionando com página 0). Eras sem página: sem número (nunca o nº da linha), e Configurações → Mensagens →
  Livros e séries avisa "N capítulo(s) … importe o zip de novo". Na pesquisa, resultado das Eras mostra "Eras" no lugar do
  "§nº" da linha. Provas: `cargo test --lib` 41 ok (novos `eras_pages`, `eras_reimport_puts_pages_without_duplicating`,
  `eras_lines` com páginas); `avdp-consulta` 39 ok; `node tools/slides.test.mjs` 22/22 (8 novos de rodapé/rótulo);
  `tools/flow17.mjs` 4/4 no app (reimporta sem duplicar: livro 10→10, sem página 10→9; leitor `pág. 91`…`pág. 92`; telão
  `ERAS-03 · … · pág. 91`; mensagem comum `63-0324N · O Sétimo Selo · par. 1`). O zip real (`Selos e Eras.zip`) não está
  neste PC: o teste usou um zip montado com o texto do ERAS-03 da cópia e **páginas fictícias** (91, 92…), só na cópia
  `teste-dados`. No banco real, depois de instalar a 1.7: Importar zip… de novo. Fotos: `flow17-eras-leitor.png`,
  `eras-aviso.png`. Arquivos: `src-tauri/src/{db,books,messages,msgedit}.rs`, `avdp-consulta/src/commands.rs`,
  `avdp-consulta/modulo/avdp-mensagens.js`, `src/lib/{slides,holyricsExport,open}.ts`, `src/state/msg.ts`, `src/types.ts`,
  `src/components/{MessageReader,MessagesPanel,GlobalSearch,SettingsDialog}.tsx`, `styles.css`; `tools/flow17.mjs`,
  `tools/slides.test.mjs`.
- **3 — Achados da REVISAO-AD: FEITO.** Cada um reproduzido antes de mexer; todos se confirmaram.
  - **B1/B2/B3 (corridas do modo Holyrics):** `tools/flow18.mjs` (Holyrics simulado que demora a responder) deu **0/4 no
    código antigo** e **4/4 depois**. Conserto: foto, Esc e versículo vão ao Holyrics **um de cada vez, na ordem pedida**
    (`holyricsSerial` em `store.ts`, usado no `App.tsx`); a foto que estava na fila depois de um Esc não é tirada; o Esc só
    apaga as fotos se nada novo entrou no ar; o versículo pelo Holyrics apaga a foto anterior; a 2ª instância com
    `--holyrics` apaga as sobras de **outro** processo (`clear_foreign_shots`) e não a foto no ar. Custo medido: nenhum
    passo a mais no caminho normal (a fila só espera quando há Holyrics em voo).
  - **C3 (fechamentos):** os 4 casos da revisão saíam errados no Node; agora `].)`, `] )` e `]—e` voltam para o slide de
    antes, no `slides.ts` e no `slides.rs` do plugin (mesma regra). `slides.test.mjs` 26/26 (+4), `avdp-consulta` 39 ok
    (+4 casos na tabela), varredura do `flow15` (regra nova): 144.312 slides, 0 começando com fechamento.
  - **C2 (seleção no leitor):** confirmados lendo o código (`querySelector('p')` pegava sempre o principal; ponta fora de
    parágrafo descartava; `onMouseUp` só no leitor). Decisões: seleção que toca a **tradução comparada** fica como está
    (para copiar) e não vira trecho; ponta na margem, no nº do § ou **fora do leitor** vale o parágrafo mais perto por
    dentro da seleção; ponta no fim de um § / começo do outro não puxa palavra vizinha; soltar o mouse em outro painel
    vale (`mouseup` na janela, só se o arrasto começou no leitor). `tools/flow19.mjs` 4/4; `flow15` 5/5 (arrasto de
    verdade continua igual).
  - **B10:** pasta vazia = a padrão do Holyrics (`shot_folder_of`, teste `empty_image_dir_is_the_holyrics_default`).
  - **A11:** "Em janela" depois da janela da foto (fora da tela) volta para o centro; janela que o operador já pôs na
    tela fica onde está. `flow18` A11 ok (janela em 288,153).
  - **A1 (suspeita, rAF único):** medido sob carga — `tools/perf-foto-carga.mjs`, 12 núcleos ocupados, 40 slides: 40/40
    fotos, **0 iguais à anterior**, mediana 197 ms (pior 348 ms). Não mudou (o plano manda mudar só se pegasse foto velha).
  - **Não feito:** suspeita 2 (trocar a pasta de imagens com foto no ar) — fora da lista do plano; risco baixo (uma foto
    na pasta antiga até o próximo Esc/fechar). Provas: `cargo test --lib` 43 ok (+2), `avdp-consulta` 39 ok, slides 26/26,
    `flow11` 19/19, `flow15` 5/5, `flow18` 5/5, `flow19` 4/4, `tsc -b` ok. Arquivos: `src/store.ts`, `src/App.tsx`,
    `src/components/MessageReader.tsx`, `src/lib/slides.ts`, `avdp-consulta/src/slides.rs`, `src-tauri/src/lib.rs`;
    `tools/flow18.mjs`, `tools/flow19.mjs`, `tools/perf-foto-carga.mjs`, `tools/flow15.mjs`, `tools/slides.test.mjs`.
- **4 — Acabamento (`::selection`, autopreenchimento): FEITO.** `styles.css`: texto selecionado na cor de destaque do app
  (`--accent` a 45%, letra branca), autopreenchimento do WebView com o mesmo fundo/texto dos campos, e (achado novo do
  portão, PN11, gosto do Isaac "campo numérico sem setinhas") os 15 campos de número sem as setinhas nativas (↑/↓ do teclado
  continuam). Portão `checar_pecas_nativas.py`: **3 → 0 achados**. Provas: `::selection` medido `rgb(59 123 224 / .45)`,
  campos `appearance: textfield`; fotos `item4-selecao.png`, `item4-numeros.png`. Arquivo: `src/styles.css`.
- **5 — Auditoria de UX (15 achados; o nº 2 não, como mandado): FEITO.** Conferidos no código antes; 14 se confirmaram.
  - **1** pergunta que apaga/perde trabalho (Excluir, Remover, Tirar, Desfazer, Descartar, Apagar): botão vermelho e foco
    em **Cancelar** (Enter sem querer não apaga). **3** a lista de monitores recarrega a cada vez que o seletor abre; com a
    projeção aberta, levar para o monitor principal pergunta antes. **4** Música, Texto e Tema com algo mudado: Esc,
    clique fora ou × perguntam "Descartar…?" (o botão Cancelar do editor continua saindo direto). **5** excluir lista
    separado do Holyrics por um traço, vermelho no passar do mouse, e a pergunta diz "com N itens… não pode ser desfeito".
    **6** Esc continua na hora (como no Holyrics); o aviso "Projeção encerrada · **Retomar**" volta o mesmo slide; um Esc
    até 0,4 s depois de fechar janela/pergunta não chega ao telão. **7** "F8 Fundo / F9 Limpo / F10 Preto / Esc Sair"
    (só a tecla abaixo de 1180 px; a busca geral encurta com reticências e o Ctrl K fica). **8** tema trocado pelo Ao vivo
    avisa "Tema de Mensagens: X · Desfazer"; um traço separa os temas das setas de slide. **9** ícones próprios de
    desfazer/refazer; tirar item da lista avisa com Desfazer. **10** "Buscando…" no lugar do "Nada encontrado" piscando.
    **11** Textos igual às outras abas (Ctrl+F, ×, ↑/↓/Enter, Esc limpa). **12** só rótulo: "Começar" fora do ar,
    "Próximo" no ar (comportamento igual). **13** miniaturas de tema numa linha com 6 inteiras e rolagem que para numa
    miniatura (nenhuma cortada); "Aa" centrado em todas. **14** a faixa amarela virou aviso curto em linha, ao lado de
    "Usar esta tradução", com × para dispensar (a escolha continua no botão e no ✓ da aba). **15** aviso com × e botão
    de ação (Desfazer/Retomar; 6 s quando tem ação). **16** importação de Bíblia com rótulos (Sigla, Nome da versão,
    Licença / origem). **Não se confirmou:** 16 nos filtros de Mensagens (Anos/a/Local já tinham rótulo visível).
  - **Achados no caminho:** (a) **defeito antigo da 1.6 em Letras**: depois de um Ctrl+F, cada letra digitada apagava a
    anterior (o efeito reselecionava o campo a cada busca); consertado em Letras e Textos (cada pedido de foco vale uma
    vez). (b) Em janela baixa (794 px úteis com a tela em 125%) a coluna da direita passava da janela e a janela inteira
    rolava (a barra de cima sumia); agora a coluna rola por dentro, a lista guarda 150 px e a janela nunca rola.
  - Provas: `tools/flow20.mjs` **20/20** (cada achado no app, projeção fora da tela), `flow16` 6/6, `shots-config` 8/8,
    `tsc -b` ok. Fotos `flow20-topbar.png`, `flow20-retomar.png`, `flow20-excluir-lista.png`, `flow20-traducoes.png`,
    `item5-topbar.png`. Arquivos: `src/store.ts`, `src/App.tsx`, `src/styles.css`, `src/components/{Confirm,Modal,Toasts,
    TopBar,LivePanel,PlaylistPanel,GlobalSearch,TextsPanel,SongsPanel,SlidesView,MessageReader,SettingsDialog,SongEditor,
    TextEditor,ThemeEditor,icons}.tsx`; `tools/flow20.mjs`.
- **5b — Reforma de design anti-slop (`/design-combo` modo B2 → `/unslops`): FEITO.** Direção "régie noturna":
  quem usa é o operador que passa letras, Bíblia e Mensagens no telão durante o culto. O caráter é firme, silencioso
  e pronto, como uma cabine de som à noite. O que recebe cor e acabamento são os dois monitores (Ao vivo e Prévia) e
  a grade de livros da Bíblia. A assinatura é o fio vermelho de "no ar" no monitor que está no telão. **Travas
  respeitadas:** a paleta (os tokens do `:root` não mudaram; os tons novos saem deles por `color-mix`), a logo, o
  telão e os temas (`.stage*`/`.projection*` intocados), todas as funções e atalhos, e a grade da Bíblia.
  - **O que mudou por tela.**
    - **Moldura:** as três colunas viraram painéis arredondados (12 px) com fio fino, soltos sobre o fundo escuro da
      barra de cima, que agora é um fundo só com o app (sem a linha preta).
    - **Barra de cima:** as abas viraram um seletor único, com a ativa em relevo e o ícone azul. F8/F9/F10/Esc ficaram
      como teclas de painel (fundo de campo; vermelho quando ligadas, com a tecla legível). A busca geral ficou no
      mesmo tom dos campos.
    - **Letras, Textos, Mídia e Mensagens (listas):** passar o mouse dá um tom leve e o selecionado fica em relevo.
    - **Bíblia:** a grade ficou como estava. "João — capítulos" saiu da caixa alta.
    - **Centro:** os cartões de slide têm fio fino, cantos 10 px e o estado (cursor azul, no ar vermelho) num anel de
      2 px sem brilho.
    - **Direita:** os rótulos "Ao vivo" e "Prévia" saíram da caixa alta. O monitor que está no ar ganha o contorno
      vermelho. "Próximo" virou uma linha só ao lado das setas. Os temas ficaram mais justos. A coluna ficou 20 px mais
      estreita (360) para **caber inteira em 1080 px a 125%**: antes ela passava 91 px da janela e escondia o "Ao vivo"
      no topo. Medido depois: sobra 0.
    - **Janelas (Configurações, editores, Importar, Tema, busca geral, perguntas):** vidro escuro (fundo 84% com
      desfoque) sobre o app desfocado e cantos 16 px. Os títulos das seções das Configurações ("Tela do público",
      "Slides"…) estão em texto normal, não em azul maiúsculo. O item escolhido no menu fica em relevo, com o ícone azul.
    - **Avisos:** vidro, cantos 10 px.
    - **Em todo o app:** peso 700 virou 600 (a hierarquia vem do tamanho e da cor), sem brilho em volta do ponto "no ar"
      (virou um anel sólido), botões com cantos 8 px e um afundar de 1 px no clique, movimento de 0,1 a 0,16 s só em
      cor/borda/posição e desligado com "reduzir movimento".
  - **Por que não mexi no resto:** é uma tela de trabalho ao vivo (Contenção Densa). Nenhum texto ou informação que o
    operador usa saiu, nada mudou de lugar e nada fica entre o clique e o telão.
  - **Portões:**
    - `count_tells.py --surface`: 110 → 107. O U1 (títulos em caixa alta espaçada) foi de 7 → 0.
    - Mantidos de propósito: U6 com "·" (linhas de dados reais, como "João 3 · v. 1 (1/36)"); travessões (pt-BR);
      ★ (marca do favorito e do monitor principal dentro de `<option>`); U17 (anéis de 1–2 px sem desfoque que o
      contador lê como brilho); 18 `div` clicáveis (antigas, a tarefa vai para o crítico de uso).
    - `visant-killer`: impeccable OK. A auditoria de tokens (hex nos tokens) e o ruído (instruções de uso que o
      operador lê) são antigos e ficam.
    - Peças nativas: 0 achados.
    - Sobra de rolagem da janela: 0 em todas as abas.
    - Flows: flow11 18/18, flow15 5/5, flow16 6/6, flow18 4/4 (B3 pede o .exe; o Rust não mudou), flow19 4/4,
      flow20 20/20, shots-config 8/8. flow17 3/4: o item 1 reimporta um capítulo que já está no banco de teste desde a
      rodada anterior (o teste não se repete; não é a reforma).
  - **Fotos:** `docs/rodada-1.7/fotos/design/antes-*.png` e `depois-*.png`, 17 pares: Letras, Bíblia, Mensagens
    (parágrafos e slides), Textos, Mídia, busca geral, as 7 abas das Configurações, Tema, novo Texto e Importar. O
    editor de música não aparece porque o banco de teste não tem música. Tiradas com `tools/shots-design.mjs`.
  - **Como desfazer:** a reforma mora só em `app/src/styles.css`:
    1. O bloco `/* ========== reforma 5b` vai da linha ~2743 até o fim.
    2. No próprio arquivo há 7 títulos que saíram da caixa alta e os pesos 700/650 → 600.
    3. Para voltar inteiro: copiar `docs/rodada-1.7/reforma-5b/antes/src/styles.css` para `app/src/styles.css`
       (é o estado do fim do item 5).
    4. O `prettier --write` reformatou o arquivo; nenhum `.tsx` mudou na 5b.
- **5c — build para os críticos** (`npx tauri build`, 7 min 18 s, saída 0; ainda com o número 1.6.0, que sobe no item 6).
  Todas as instâncias do AVDP fechadas (`tasklist`: nenhuma `avdp-busca.exe`). Não abro o AVDP enquanto os críticos usam.
ETAPA: pronto para crítico visual — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe`
- **6 (parte sem o app, adiantada durante os críticos):** versão **1.7.0** em `app/package.json` (+ `package-lock.json`),
  `app/src-tauri/tauri.conf.json`, `app/src-tauri/Cargo.toml` (+ `Cargo.lock`) e `app/avdp-consulta/Cargo.toml`
  (+ `Cargo.lock`; era 1.0.0, agora acompanha o app e aparece em `avdp-consulta version`). README: "Versão atual 1.7.0",
  tabela de download com os nomes 1.7.0 e "Novidades da 1.7.0" no estilo das anteriores. Fotos copiadas para
  `docs/rodada-1.7/fotos/` (antes/depois das Configurações, `creditos.png`, `flow15`–`flow20`, `item4-*`, `item5-topbar.png`,
  `eras-aviso.png`) e `docs/rodada-1.7/fotos/design/` (34 da reforma). Falta: aplicar as críticas e o build final.
- **Crítico visual (`CRITICO-VISUAL.md`, 15 achados): 15 aplicados.** Conferi cada achado no código; todos se confirmaram.
  O nº 12 era o estilo de "passar o mouse" com borda, que parecia aba escolhida; o código já tirava o destaque durante a
  busca.
  - **1 (bloqueante):** a barra de cima encolhe em degraus, e o que sai tem ícone e title.
    - ≤1520 px: os nomes Fundo/Limpo/Preto/Sair (a tecla fica).
    - ≤1440 px: o nome "AVDP Busca" (a logo fica), o seletor de monitor fica mais estreito e os botões Lista/Editar/
      Holyrics do centro ficam só com o ícone.
    - ≤1340 px: os nomes das abas (o ícone e o title "Letras (Ctrl+1)" ficam).
    - Medido: 1280, 1366, 1440 e 1920 de largura cabem inteiros, com Projetar e a engrenagem dentro da janela.
    - Em janela baixa (≤800 px) a lista de reprodução guarda 92 px. A coluna da direita cabe inteira em 1366×768; em
      1280×720 ela rola por dentro (o Ao vivo fica no topo).
  - **2** F10/F9/F8 ligado continua vermelho com o mouse em cima.
  - **3** No Importar, a instrução do `---` fica numa linha só e a Prévia tem moldura.
  - **4** Tema: seletor de cor com o desenho do app (normal, passar o mouse, foco). A prévia fica parada enquanto os
    controles rolam. Toda janela que rola mostra um esmaecido embaixo, que some no fim da rolagem (`animation-timeline`).
  - **5** "Abrir projeção" do tamanho do texto.
  - **6** O título do centro guarda 160 px e os botões secundários viram só ícone abaixo de 1440 px.
  - **7** Nome da lista inteiro ("QUA, 02/12/2026"): o ícone repetido saiu (o select tem `aria-label`), botões e seta
    mais justos.
  - **8** Com janela aberta, os avisos sobem para o topo, longe do rodapé da janela.
  - **9** Textos vazio: ícone de texto e "Escolha um texto à esquerda." (Letras: "Escolha uma música…").
  - **10** O campo de procurar na mensagem tem convite curto e a tecla do atalho numa tecla à direita.
  - **11** A pasta do Holyrics tem linha própria, na largura toda.
  - **12** No menu das Configurações, passar o mouse não tem borda (não parece aba escolhida).
  - **13** "Sincronizar automaticamente" corre como parágrafo ao lado da caixa.
  - **14** O × de tirar tecla está alinhado e afastado do +.
  - **15** Caixas de marcar e de opção com o desenho do app: desmarcada no fundo de campo com fio, marcada em azul com
    o ✓ branco; passar o mouse, desabilitada e foco pelo teclado também.
  - **Travas:** paleta, logo, telão, funções e atalhos iguais.
  - **Provas:**
    - `tools/flow21.mjs` **11/11**: barra de cima em 4 larguras, nº 2 com o mouse em cima, 5, 7, 8, 9, 12 e 15.
    - Outros flows: flow11 18/18, flow15 5/5, flow16 6/6, flow18 4/4, flow19 4/4, flow20 20/20, shots-config 8/8,
      flow17 3/4 (mesmo motivo de antes).
    - `tsc -b` ok, slides 26/26, peças nativas 0, `count_tells` 108.
  - **Fotos:** `docs/rodada-1.7/fotos/design/depois-*.png` (refeitas) e `docs/rodada-1.7/fotos/design/1366/` (17 telas
    em 1366×768); `docs/rodada-1.7/fotos/flow21-*.png`.
  - **Arquivos:** `src/styles.css` (bloco "crítico visual" no fim) e `src/components/{TopBar,SlidesView,ImportDialog,
    MessageReader,SettingsDialog}.tsx` (só `span` com classe, textos do vazio, o convite e a tecla); `tools/flow21.mjs`;
    `tools/shots-design.mjs` (VP=1366x768).
  - **Consertado no caminho:** um `prettier --write` meu (o projeto não usa prettier) tinha reformatado os 5 `.tsx` e o
    `styles.css` inteiros. Voltei os arquivos à cópia de segurança e reapliquei só as mudanças. Conferido: o CSS de
    agora e o testado dão o mesmo resultado (só uma quebra de linha difere).
  - Build: `npx tauri build`, 2 min 38 s, saída 0, já **1.7.0** (`AVDP Busca_1.7.0_x64-setup.exe`). Instâncias do AVDP:
    nenhuma.
ETAPA: pronto para crítico de uso — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe`
- **Crítico de uso (`CRITICO-USO.md`, 9 achados): 9 aplicados.** Conferi cada um no código; todos se confirmaram.
  - **1 (bloqueante)** O Esc da busca geral (Ctrl+K) agora passa pela mesma trava de 0,4 s das janelas (`guardEsc`) e não
    segue adiante. O 2º Esc de um duplo Esc não encerra o telão; um Esc sozinho, depois, continua encerrando
    (`GlobalSearch.tsx`).
  - **2 (bloqueante)** A seleção da busca geral só segue o mouse quando ele se mexe de verdade (`onMouseMove` com posição
    diferente da anterior). Item que nasce embaixo do mouse parado não rouba o 1º.
  - **3** Trecho de Mensagens: fica em `useMsg.trecho` enquanto está escolhido.
    - A Prévia mostra o começo dele, com o rótulo "Trecho · N slides".
    - O Enter (`projectPreview`), o Projetar da Prévia e o Projetar do leitor põem o trecho no ar.
    - Limpar o trecho devolve a Prévia ao cursor.
    - Arquivos: `state/msg.ts`, `MessageReader.tsx`, `PreviewPanel.tsx`, `lib/open.ts`.
  - **4** As 4 buscas da busca geral aparecem cada uma quando chega. A referência e as músicas não esperam a busca de texto
    (FTS) das mensagens e da Bíblia.
  - **5** Importar: o texto colado e ainda não adicionado entra junto. O botão fica liberado logo ao colar ("Importar (2)");
    o "Adicionar texto colado" continua para quem quer conferir item por item antes.
  - **6** Lista importada que já existe aqui: `with_origin` tira o "(de …)" que o nome já trazia antes de pôr o novo
    (`transfer.rs`, teste `origin_suffix_does_not_stack`).
  - **7** No máximo 2 avisos simples de uma vez; sai o mais antigo. Aviso com ação (Desfazer/Retomar) e de erro não saem
    (`store.ts`).
  - **8** A estrela da Bíblia avisa "Guardado nos favoritos: João 3:16" ou "Tirado dos favoritos: …" (`BibleCenter.tsx`).
  - **9** O editor de tema ganhou o exemplo **Letra / Mensagem** (texto curto e parágrafo longo) acima da caixa de texto.
    - A coluna de controles já tinha, desde o crítico visual, o esmaecido embaixo enquanto há o que rolar.
    - Não mexi na divisão do texto no telão (trava). A letra em 14% quebrando em 6 linhas é como o tema vai ficar no culto.
  - **Travas:** paleta, logo, telão e temas, funções e atalhos iguais. O Esc continua encerrando; só o 2º Esc logo depois de
    fechar uma janela é ignorado.
  - **Provas:**
    - `tools/flow22.mjs` **13/13**: nº 1 (com o Esc sozinho ainda encerrando), 2 (parado e mexendo), 3 (Prévia, Enter, botão,
      limpar), 4 (212 ms), 5, 7 e 8.
    - `cargo test --lib transfer` 2/2.
    - Outros flows: flow11 18/18, flow15 5/5, flow16 6/6, flow18 4/4, flow19 4/4, flow20 20/20, flow21 11/11 (ele passa a
      fechar o texto que o flow20 deixa aberto antes de olhar o vazio de Textos), shots-config 8/8, flow17 3/4 (mesmo
      motivo de antes).
    - `tsc -b` ok, slides 26/26, peças nativas 0. `count_tells` 109: +1 é o "Trecho · N slides" da Prévia, no formato com
      "·" que o app já usa ali.
  - **Roteiro do Caqui de novo:** cópia `docs/rodada-1.7/caqui-reteste/critico-uso.mjs`, para não apagar o resultado dele.
    - Rodou no **build release 1.7.0** com uma cópia de `caqui/dados` (AVDP_DATA_DIR na pasta temporária) e o Holyrics
      simulado em 127.0.0.1:18091.
    - Resultado: **40 OK / 0 FALHA**, 0 erros de console, 0 page errors. As 4 FALHA zeraram.
    - Busca "jo 3 16": 229,5 ms (era 871,4 ms).
    - Duplo Esc: o telão ficou com "O Sétimo Selo · §4".
    - Importar: liberado direto.
    - Favoritos: fav=1.
    - Lista importada: "QUA, 02/12/2026 (de DESKTOP-SKVT1RM)", um sufixo só.
    - Resultado e fotos em `docs/rodada-1.7/caqui-reteste/` (`resultado.json`, `shots/`).
  - **Consertado no caminho:** na 1ª versão do nº 3, pus o efeito do trecho depois do retorno antecipado do leitor ("sem
    mensagem aberta"). O React acusou ordem de hooks trocada. Os efeitos foram para antes do retorno; o flow22 roda sem
    erro de console.
  - **Fotos:** `docs/rodada-1.7/fotos/flow22-{busca-mouse-parado,trecho-previa,importar-colado}.png` e
    `docs/rodada-1.7/fotos/uso-tema-1280-mensagem.png`.
- **6 — Versão 1.7.0 e instalador local: FEITO.**
  - Versão 1.7.0 em todos os lugares (linha acima).
  - README "Novidades da 1.7.0" agora traz também o que os críticos pegaram: busca geral, trecho em todo lugar, importar
    colado, telas de 1366×768, caixas de marcar e cor, avisos, estrela, exemplo do tema e "(de PC)".
  - Build final: `npx tauri build`, saída 0. Só gerado; nada publicado, sem commit, push ou tag.
  - Fotos em `docs/rodada-1.7/fotos/` (e `fotos/design/`, `fotos/design/1366/`).
  - O crédito `isaac.dss` continua na tela (Configurações → Créditos).
  - Instâncias do AVDP abertas: nenhuma.
ETAPA: críticas aplicadas — exe `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe` · setup `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`

PRONTO

## Eras por página, apresentável (5b) e beleza — rodada 1.7 (2026-12-02, BRIEF-ERAS-PAGINA.md + BELEZA-JANELA(S).md)

Testes numa cópia do banco real (cópia de segurança do SQLite, só leitura no original) em `scratchpad/eras-dados`, com o
Holyrics apontado para uma porta morta e a pasta de imagens dentro da cópia. O AVDP do Isaac foi fechado (CloseMainWindow) antes
de abrir o de teste; o banco real não foi alterado.

- **1 — Busca por página nas Eras: FEITO.**
  - Nas Eras, `60`, `pág 60`, `pag. 60` e `p60` = página impressa 60; `§60` continua o bloco 60; mensagens comuns iguais.
  - O 1º bloco da página vai para o alto (rolagem suave até 2 telas de distância; longe ou com movimento reduzido, salta) e todos
    os blocos da página viram um grupo: fundo leve, trilho azul na margem, "pág. 60" aceso no topo, com fade de 180 ms.
  - Contador "pág. 60 · 4 blocos"; ↑/↓ no campo, Enter/Shift+Enter e os botões passam de página.
  - Página de outro capítulo: "pág. 30 está em A Visão de Patmos · Abrir" (Enter também abre), já na página.
  - Página que não existe: "O livro vai da pág. 1 à 340".
  - **Decisão:** 11 páginas não têm bloco próprio (50, 84, 90, 134, 167, 212, 236, 282, 293, 319, 326: figura ou bloco que
    atravessa a página). Procurar uma delas leva ao último bloco que começa antes ("pág. 84 · no bloco da 83"), que é onde o
    texto dela está. Mais prático do que dizer "não existe" com o pregador lendo a página.
  - Placeholder das Eras: `Procurar: palavras, "frase" ou nº da página`.
- **2 — Organização do leitor das Eras: FEITO.** Fio fino onde cada página começa (o "pág. 61" da margem ficou, mais claro); a
  etiqueta virou "Eras · pág. 51–89 · 139 blocos"; o contador sem busca diz "139 blocos". Trecho e projeção seguem por bloco.
- **3 — Atalho de fora: FEITO.** "eras 60" / "eras pág 60" no Ctrl+K (item "Uma Exposição das Sete Eras · pág. 60") e na
  pesquisa de Mensagens (linha no topo dos resultados + Enter). Com a coleção Eras ligada, só "60" também vale. O índice das
  páginas é lido uma vez dos 10 capítulos (refeito quando o texto muda) e já fica pronto ao abrir um capítulo das Eras.
- **4 — Motions e uso no leitor: FEITO.** Atritos corrigidos:
  1. Clicar no campo de procurar escolhe o texto todo: digitar outra página ou palavra já substitui.
  2. ↑/↓ dentro do campo passam de resultado (ou de página), sem tirar a mão do teclado.
  3. Botão × para limpar a busca, com o foco de volta no campo.
  4. Esc limpa a busca e fica no campo; agora entra na trava de 0,4 s, e um 2º Esc rápido não chega ao telão (o Esc no campo
     já não encerrava a projeção; a trava cobre o caso de o foco sair do campo no meio).
  5. Contador com `tabular-nums` e sem quebra de linha: não pula de largura.
  - Rolagem suave só para alvos perto; o grupo da página entra com fade curto. Nada espera animação: a Prévia vai para o começo
    da página no mesmo instante.
- **5 — Provas: FEITO.**
  - `tools/flow23.mjs` **21/21**: etiqueta, placeholder, grupo da pág. 60 (4 de 4 blocos), 1º bloco à vista, contador, ↓/Shift+Enter,
    Prévia no começo da página, `pág 60`/`pag. 60`/`p60`, `§60` = bloco 60, pág. 84 (sem bloco próprio), pág. 500, pág. 30
    de outro capítulo com Abrir, Esc, clique que escolhe o texto, Ctrl+K "eras 120", pesquisa "eras pág 200" + Enter,
    mensagem comum com "60" = parágrafo 60.
  - Flows antigos na mesma cópia: flow11 18/18, flow15 5/5, flow16 6/6, flow18 4/4, flow19 4/4, flow20 20/20, flow21 11/11,
    flow22 13/13, shots-config 8/8. flow17 não rodou: ele reimporta o zip das Eras e trocaria as páginas da cópia (não
    toca no que mudou aqui).
  - flow16 e flow20 falharam uma vez por causa do recarregamento a quente do dev (o módulo do Confirm perde o estado no HMR);
    depois de recarregar a página, verdes. No build não existe HMR.
  - Console: só "403 Forbidden" de recurso, da cópia (fundos dos temas apontam para a pasta de dados real, fora do escopo
    da cópia). Não aparece com os dados reais.
  - Fotos: `docs/rodada-1.7/fotos/eras-pagina/` (`antes-*` do release 1.7.0 anterior; `depois-eras-60`,
    `depois-outro-capitulo`, `depois-ctrl-k`).
- **5b — Apresentável: FEITO.**
  - Barra de cima em grupos: abas · busca · teclas do telão (F8/F9/F10/Esc num painel) · monitor e Projetar · engrenagem;
    tudo com 34 px de altura e o mesmo raio.
  - Indicador da aba ativa que desliza (só transform, 180 ms). Pressionar qualquer botão = escala 0,97.
  - F8/F9/F10 ligados: vermelho com fio de luz, inconfundíveis.
  - Janelas: entram (já entravam) e agora saem com fade e escala de 120 ms. A janela fica montada só para a animação, sem foco
    nem clique (`inert`); com movimento reduzido, some na hora.
  - Menus de sugestão e histórico entram com fade; item novo da lista e troca de aba com entrada suave.
  - Configurações: barra de acento na aba ativa, troca de aba com fade de 140 ms, seções com respiro igual, liga/desliga
    virou interruptor à direita da linha (as caixas de "Ctrl+B" nas Bíblias continuam caixas: não são liga/desliga de opção).
  - Fotos: `docs/rodada-1.7/fotos/apresentavel/` (`depois-barra`, `depois-config-projecao`). O "antes" da barra e das
    Configurações está em `fotos/eras-pagina/antes-janela.png` e `antes-config.png`.
- **Beleza (BELEZA-JANELA.md 16 + BELEZA-JANELAS.md 18): APLICADO COM FILTRO.**
  - **Aplicado:** J1 fio de luz nos painéis · J2 moldura dos monitores e luz contida no ar · J3 cartão de slide sobe 1 px ·
    J4 Ctrl+K maior, vidro, rodapé com as teclas · J6 livros com brilho em cima · J7 medida de leitura (80ch) e tabular-nums ·
    J8 faixa de temas · J9 selos e linha escolhida da lista · J10 trecho em âmbar translúcido · J11 logo e passos-cartão nas
    boas-vindas · J12/W18 rolagem mais fina · J13 anel de foco · J14 fio de luz no botão azul · J15 tabular-nums · J16 versículo
    · W1 vidro das janelas · W3 escolha de monitor · W5 prévia dos editores com aviso de vazio · W7 teclas físicas · W8 soltar
    arquivos · W9 linha da tabela · W10 (já coberto pela moldura dos monitores) · W11 pergunta e detalhe · W12 avisos com ponto
    de estado (o fio lateral grosso virou ponto: o hook de design marcou como enfeite) · W13 Sobre com logo, versão e caminhos · W14 proporção da conexão Holyrics · W15 lista de terceiros · W16
    seletor de monitor · W17 símbolo do rodapé aceso.
  - **Suavizado:** J5 estado vazio só com hierarquia (sem medalhão: ícone em caixa decorativa é enfeite); W2 Créditos com o
    botão do @isaac.dss em vidro, **sem a aura radial**; W4 números das Mensagens com fio de luz e tabular-nums, **sem número
    maior**; J12/W18 rolagem de 8 px, não 6 (fica fácil de pegar com o mouse no culto).
  - **Fora, e por quê:** J14 e W7 sem gradiente (U17 do anti-slop; o volume ficou no fio de luz); brilho verde no
    "Projetando" (enfeite); W6 tela de palco (é telão: travada); W13 botão "Copiar caminho" (função nova, fora do escopo de
    beleza).
  - Fotos: `docs/rodada-1.7/fotos/beleza/` (`antes-*`/`depois-*`). As fotos "antes" das abas Atalhos, Créditos, Sobre,
    Holyrics e Bíblias saíram erradas (o roteiro não trocava a aba) e foram apagadas; o "antes" delas são as fotos do crítico
    em `fotos/design/depois-config-*.png`.
- **Portões:** `tsc` ok; slides 26/26; peças nativas 0; `count_tells --surface` 121 (era 109). Sobe por "·" nos contadores
  novos ("pág. 60 · 4 blocos", etiqueta das Eras: mantidos, são estado real) e por U17 nos anéis de 1 px, no anel de foco e na
  luz de "no ar" (mantidos de propósito; os gradientes e o brilho verde saíram). O crédito `isaac.dss` continua na tela.
- **Arquivos tocados:** `app/src/components/{MessageReader,MessagesPanel,GlobalSearch,TopBar,Confirm,SettingsDialog,TextEditor,
  SongEditor,Welcome}.tsx`, `app/src/App.tsx`, `app/src/state/msg.ts`, `app/src/styles.css` (blocos "Eras por página",
  "apresentável" e "beleza" no fim), `app/tools/{flow23.mjs (novo), flow21.mjs (seletor da tecla do telão), cdp.mjs (aceita o
  release)}`, `README.md`.
- **Flows rodados em cada passo** (regra nova do Isaac, 2026-12-02: na rodada, só os testes da área do diff; a suíte inteira
  uma vez no fim, antes do build final):
  - Itens 1–4 (leitor das Eras, Ctrl+K, pesquisa): `tsc` + `flow23` (21/21) a cada mudança.
  - 5b (barra, janelas, Configurações): `tsc` + roteiro de olhar (alturas da barra = 34 px, fechamento da janela < 250 ms) +
    fotos.
  - Beleza (CSS e 5 arquivos .tsx): `tsc` + fotos `beleza-shots` (12 telas) + `flow21` (o azul do botão primário tinha virado
    só gradiente e a caixa de marcar perdeu a cor: consertado, 11/11).
  - Fim da rodada, uma vez: suíte inteira (`flow11`, `flow15`, `flow16`, `flow18`–`flow23`, `shots-config`), slides 26/26, peças
    nativas 0, `count_tells`.
  - Último ajuste depois da suíte (avisos: fio lateral grosso → ponto de estado, apontado pelo hook de design; só CSS): `tsc` +
    build. Não foi conferido em foto.
- **6 — Build e entrega: FEITO.** `npx tauri build` saída 0 (refeito uma vez para levar o ajuste dos avisos). Minhas instâncias
  de teste fechadas; o release normal reaberto para o Isaac sem `AVDP_DATA_DIR` (dados de verdade). Nada publicado, sem commit,
  push ou tag.
ETAPA: eras por página pronta — exe `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe` · setup `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`

PRONTO

## Eras completo (BRIEF-ERAS-COMPLETO.md), 1ª parte: pronto para o crítico

- **Rota:** `/create-project` modo C antes de codar → contrato em `docs/rodada-1.7/CONTRATO-ERAS-COMPLETO.md` (camadas,
  contrato da tela, estados, fronteiras, testes de criação, suspeitas). Depois `/design-combo` modo A sobre o contrato
  (constraint brief no topo do `ChapterHead` em `MessageReader.tsx`; tokens, fontes e paleta do app, nada novo).
- **Decisões:**
  - **Livro virtual:** id `-1`. Banco, IPC e `.avdpfila` não mudaram. O livro é montado na tela a partir dos 10 capítulos,
    com cache próprio. Toda saída (lista, `.avdpfila`, Holyrics, edição, "Desfazer correções") aponta para o capítulo
    real, com o grupo, a tradução e o bloco dele.
  - **Número do bloco (`§`) continua o do capítulo.** "60" na busca é a página 60, como nas Eras por página.
  - **"eras 60" no Ctrl+K e na pesquisa de Mensagens abre o Completo** na página. O "Abrir" de página de outro capítulo,
    dentro de um capítulo, continua abrindo o capítulo. O `flow23` foi ajustado a isso (2 verificações).
  - **Mensageiro só do livro:** quadro da folha 6 conferido no texto (Paulo, Irineu, Martin, Columba, Martinho Lutero,
    João Wesley). Laodicéia fica sem nome, porque o quadro deixa a estrela vazia e o texto diz "embora talvez não o
    conheçamos". Revelação, Patmos e Resumo não são eras e ficam sem a linha de era.
  - **Indicador e sumário** ocupam a linha das traduções (o Completo tem uma só), sem nada fixo por cima do texto. O
    indicador mostra "Éfeso · pág. 63" e abre o sumário: 10 capítulos, a página de cada um, era · período · mensageiro, o
    capítulo atual aceso e com o foco. Setas, Home e End andam pelo sumário. Esc fecha só o sumário: um 2º Esc logo depois
    não encerra o telão.
- **Feito:**
  - Entrada "Uma Exposição das Sete Eras da Igreja - Completo", a 1ª da categoria Eras.
  - 10 divisórias de capítulo: "Capítulo N · pág. a–b", o título e, nas eras, a era, o período e o mensageiro.
  - O livro abre do começo e o clique no sumário vai ao começo do capítulo, com o 1º bloco dele na prévia.
  - Busca no livro inteiro:
    - `60`, `pág 60` e `p60` vão à página, sem o aviso de "outro capítulo";
    - página sem bloco próprio cai no bloco que continua nela;
    - página fora do livro avisa "O livro vai da pág. 1 à 340";
    - palavra procura no livro todo e o contador diz o capítulo ("1/16 · Éfeso").
  - Telão: o rodapé é o do capítulo (`ERAS-05 · A Era da Igreja de Pérgamo · pág. 135`). Um trecho que passa de um
    capítulo para o outro leva o rodapé de cada um.
  - "Juntar" fica desligado no fim de um capítulo.
- **Desempenho (medido só esta abertura, no dev, com a cópia do banco):**

  | Medida | Antes | Depois |
  |---|---|---|
  | Abrir o Completo | 1.414 ms | 531 ms (763 ms na 1ª vez, que lê os 10 capítulos) |
  | Rolar, pior quadro (120 quadros × 400 px) | 255 ms | 55 ms |
  | Rolar, quadros acima de 50 ms | 58 | 3 |

  - Causa 1: o leitor de 1.372 linhas redesenhava a cada página que passava. O indicador e o sumário viraram um componente
    próprio (`BookNav`), que escuta a rolagem sozinho.
  - Causa 2: dividir os blocos em slides custava ~0,4 s por abertura (perfil de CPU). `paraChunks` ganhou cache (até 6.000
    blocos; devolve cópia).
  - Os blocos longe da tela usam `content-visibility: auto`.
  - Nada disso toca a projeção.
- **Flows por passo:**
  - Núcleo (`erasBook.ts`): `node tools/erasBook.test.mjs` 10/10 a cada mudança.
  - Tela e estado: `tsc` + `flow24` (novo, 19/19).
  - Ctrl+K e pesquisa: `flow23` (21/21, ajustado).
  - Leitor: `flow22` 13/13.
  - Cache do `paraChunks`: `tools/slides.test.mjs` 28/28 (2 testes novos) + `flow24`.
  - A suíte inteira **não** rodou: fica para depois do crítico, uma vez, antes do build final (item 8).
- **Portões:**
  - `tsc` ok; peças nativas 0.
  - `count_tells --surface` 124 (era 121). As 3 ocorrências novas ficam de propósito:
    - "·" na linha da era, que é dado do livro;
    - um `li` clicável na entrada do livro, no mesmo padrão das outras linhas da lista.
  - O foco do sumário ganhou anel; a margem da divisória entrou na grade de 4 px.
  - Crédito `isaac.dss` na tela (Configurações → Créditos).
- **Fotos:** `docs/rodada-1.7/fotos/eras-completo/`
  - antes: `antes-lista-eras`, `antes-capitulo`;
  - depois: `depois-lista-eras`, `depois-aberto`, `depois-sumario`, `depois-capitulo-3` (divisória de era),
    `depois-pag-60`, `depois-projetando-cap5`.
- **Arquivos tocados:**
  - Novos: `app/src/lib/erasBook.ts`, `app/tools/erasBook.test.mjs`, `app/tools/flow24.mjs`,
    `docs/rodada-1.7/CONTRATO-ERAS-COMPLETO.md`.
  - Alterados:
    - `app/src/types.ts` (`ch`, `srcSeq` no parágrafo);
    - `app/src/state/msg.ts`, `app/src/lib/open.ts`, `app/src/lib/slides.ts` (cache);
    - `app/src/components/{MessageReader,MessagesPanel,GlobalSearch,icons}.tsx`;
    - `app/src/styles.css` (bloco "Eras Completo" no fim);
    - `app/tools/{flow23,slides.test}.mjs`.
- **Não feito / não conferido:**
  - Abertura medida só no dev. O build de produção não tem os ganchos de teste, e o React de produção é mais leve.
  - Busca de palavra no livro inteiro não foi medida: dobra 1.372 blocos a cada tecla, com a espera de digitação que já
    existe. Ficou nas suspeitas do contrato.
  - Fotos com o tema claro não foram tiradas.
  - A foto do sumário é de antes do anel de foco (só CSS).
- **Build:** `npx tauri build` saída 0 (setup `app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`). Todas as instâncias do AVDP fechadas e **não** reabertas, à espera do crítico. Sem commit,
  push, tag ou publicação.
ETAPA: eras completo pronto para crítico — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe`

## Eras completo, 2ª parte: crítico aplicado (CRITICO-ERAS-COMPLETO.md)

- **Desempenho (defeitos 1 e 2)**, pela `/otimizar-projetos` em modo incremental: só a busca e a rolagem do Completo.
  - Régua nova `app/tools/perf-eras.mjs`: abre o exe numa cópia do banco e confere que a busca achou no livro todo e
    que a rolagem andou.
  - A/B alternado no release, 3 rodadas, A = build entregue ao crítico, B = com as correções. Mediana; nas linhas
    "melhorou" as faixas não se tocam.

  | Ação | Antes | Depois | Veredito |
  |---|---|---|---|
  | busca "estrela" | 619 ms | 98 ms | melhorou |
  | digitar "estrela" letra a letra | 4.048 ms | 229 ms | melhorou |
  | rolar rápido, p95 | 95 ms | 44 ms | melhorou |
  | rolar rápido, quadros acima de 50 ms | 69 | 0 | melhorou |
  | abrir o livro | 367 ms | 193 ms | dentro do ruído |

  - O build final mediu: busca 62 ms, digitar 247 ms, rolar p95 39 ms, 0 quadros acima de 50 ms, abrir 127 ms.
  - A causa saiu do perfil e do trace no release, não do palpite do crítico:
    - **Rolagem:** o layout de cada quadro refazia a janela inteira (~25 ms) → `contain: strict` no corpo do livro.
      `IntersectionObserver` no indicador não ajudaria: o rastreio custava ~1 ms por quadro.
    - **Busca:** ~260 ms eram o realce refeito em todas as 1.372 linhas. Agora as linhas sem resultado não recebem os
      termos e o `memo` não as redesenha. O texto dobrado de cada bloco fica em cache, e `useDeferredValue` deixa a
      digitação livre.
  - **Mudança de comportamento:** procurando dentro da mensagem com várias palavras, uma linha que tem só parte delas
    não recebe mais realce. O realce fica onde está o resultado. Com uma palavra só, nada muda.
  - Linha de base gravada no `HANDOFF.md`, seção "Linha de base de desempenho".
- **Defeito 3:** o indicador usa o bloco da prévia enquanto ele aparece no leitor. Fora disso, usa o bloco a 1/4 da
  altura. Indicador, foco e prévia dizem a mesma página depois da busca (verificação nova no `flow24`).
- **Defeito 4:** a divisória alinha com o texto do bloco: 65 px no modo Parágrafos, 78 px no modo Slides (dentro do
  cartão). Medido: diferença de até 2 px.
- **Defeito 5:** o cabeçalho do leitor diz "Livro completo · 10 capítulos". A prévia e o ao vivo dizem
  "Eras Completo · Éfeso · pág. 51 (n/N)": o rótulo do slide do livro leva o capítulo.
- **Oportunidades aplicadas:**
  - 6: filete de acento sobre o "Capítulo N"; título 23 px; só a era em pílula, e "53–170 · mensageiro: Paulo" em
    texto.
  - 7: "Cap. 3 · Éfeso · pág. 51" e o fio de luz no botão.
  - 8: fio fino entre a introdução (1–2), as sete eras (3–9) e o resumo (10).
  - 9: selo próprio "Livro completo".
  - 10: respiro de 16 px depois da divisória.
  - 11: a divisória acende em 180 ms ao chegar pelo sumário (só opacidade e deslocamento; desligada com
    `prefers-reduced-motion`).
  - 12: o Ctrl+K "eras 120" diz "Cap. 4 · A Era da Igreja de Esmirna · abrir no livro completo".
- **Filtrado pelo gosto e pelo anti-slop:**
  - Fio lateral de acento no capítulo atual do sumário (8): fora, é a faixa grossa na borda que o anti-slop recusa. O
    capítulo atual continua aceso pelo fundo.
  - Na lista, a explicação "· sumário e páginas" saiu da linha do livro.
- **Correção do Isaac no meio da rodada, o selo "Livro completo":**
  - A caixa alta e larga vinha de um conflito de nome: a classe `.book` é a da grade de livros da Bíblia (altura
    mínima de 40 px). Passou a `.badge.whole-book`.
  - Pílula de 18 px com recuo de 1×7 px, raio total, 11 px peso 600, fundo do acento a 14 %, texto do acento e sem
    borda, na linha de base do "10 capítulos em sequência".
  - O título de 2 linhas ganhou altura de linha 1,35 e quebra equilibrada.
  - Medido no release, 1366×768 e 1920×1080: selo com 18 px de altura, centro a 1 px do texto ao lado, título com
    37 px.
  - Fotos: `fotos/eras-completo/depois-selo-lista-1366.png`, `depois-selo-lista-1920.png`, os recortes
    `depois-selo-recorte-*.png` e `selo-antes-depois.png` (a foto dele ao lado das duas).
- **Flows por passo:**
  - Desempenho: `perf-eras` (A/B, 3 rodadas) + `tsc`.
  - Defeitos 3–5 e oportunidades: `tsc` + `erasBook` 10/10 + `flow24`. O `flow24` ganhou 6 verificações: cabeçalho,
    indicador = prévia na busca, prévia com o capítulo, alinhamento no modo Slides, Ctrl+K com o capítulo e o selo.
    Ficou 25/25.
  - O teste do rótulo no `erasBook.test.mjs` mudou de `pág. 60` para `Éfeso · pág. 60`: é o que o defeito 5 pede, e a
    verificação não ficou mais frouxa.
  - **Suíte inteira, uma vez antes do build final:** `flow11` 18/18, `flow15` 5/5, `flow16` 6/6, `flow18` 4/4, `flow19`
    4/4, `flow20` 20/20, `flow21` 11/11, `flow22` 13/13, `flow23` 21/21, `flow24` 25/25, `shots-config` 8/8,
    `erasBook` 10/10, `slides` 28/28.
  - Na suíte, o `flow24` falhou uma vez no Ctrl+K: o contador ainda não tinha atualizado com a busca em segundo plano.
    O teste passou a esperar o contador, e rodou de novo 25/25 depois do selo.
- **Portões:**
  - `tsc` ok; peças nativas 0; crédito `isaac.dss` na tela.
  - `count_tells --surface` 129 (era 124).
    - Sobe só por "·" em dado real que o crítico pediu (capítulo, era, página do slide, capítulo no Ctrl+K): mantidos.
    - O foco do sumário perdeu o achado de foco removido.
- **Arquivos tocados nesta parte:**
  - `app/src/components/{MessageReader,MessagesPanel,GlobalSearch}.tsx`;
  - `app/src/lib/erasBook.ts`, `app/src/state/msg.ts`, `app/src/styles.css`;
  - `app/tools/{perf-eras.mjs (novo), flow24.mjs, erasBook.test.mjs}`;
  - `HANDOFF.md` (linha de base).
- **Não feito / não conferido:**
  - Fotos do tema claro não foram tiradas.
  - A régua geral (`perf-release.mjs`) não foi refeita: a rodada foi incremental, só o Eras Completo.
  - A mudança de realce com várias palavras vale para todas as mensagens, não só para o livro. Os flows 20–24
    passaram, mas não houve foto dela.
- **Build final:** `npx tauri build` saída 0 (setup `app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`).
  - Instâncias de teste fechadas.
  - Release normal reaberto para o Isaac sem `AVDP_DATA_DIR` (dados de verdade).
  - Sem commit, push, tag ou publicação.
ETAPA: eras completo com crítico aplicado — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\avdp-busca.exe`

PRONTO

## Fechamento da 1.7.0 (versão final para instalar)

- **1. Regressão do realce com várias palavras, corrigida:**
  - Causa: a otimização da busca passava os termos só aos blocos que eram resultado. Um bloco com só parte das palavras
    ficava sem realce, em todas as mensagens.
  - Correção: `findMatches` devolve `lit`, os blocos com **ao menos uma** das palavras (na frase exata, os que têm todas
    as palavras da frase). Esses recebem os termos; os demais seguem com a constante vazia, e o `memo` não os redesenha.
    O resultado e o contador não mudaram.
  - Reproduzido antes no `flow24`: verificação nova falhou com 0 blocos parciais realçados. Depois: 74 blocos parciais
    realçados, os 6 resultados com marca, `flow24` 26/26.
  - Foto: `fotos/eras-completo/depois-realce-varias-palavras.png` ("estrela anjo": o §1 do cap. 1 tem só "anjo", não é
    resultado e mantém "anjo" realçado).
  - Ganho do Completo mantido no build final: busca 113 ms, digitar 277 ms, rolar p95 41 ms, 0 quadros acima de 50 ms
    (com a máquina carregada; o A/B anterior deu 98 / 229 / 44 / 0).
- **2. Rodada completa de entrega da `/otimizar-projetos`** (gatilho: o build vai ser instalado):
  - régua geral (`perf-release.mjs`) no release, 2 rodadas;
  - régua do Eras Completo (`perf-eras.mjs`) no release;
  - projeção e 1º slide depois do Esc no modo de teste.
  - A seção "Linha de base de desempenho" do `HANDOFF.md` foi regravada com tudo.
  - O `perf-release.mjs` era da 1.3.0 e não achava mais o campo de filtro: os seletores foram atualizados para a tela da
    1.7.0 (só a parte que abre a 63-0324N; as medidas são as mesmas).
  - Aviso: outros agentes estavam rodando testes na máquina (CPU 62–100 %). A 2ª rodada saiu até 2x mais lenta que a
    1ª. Os números servem de referência; uma comparação fina entre versões pede a máquina livre.
- **3. Suíte inteira, uma vez:**
  - flows: `flow11` 18/18, `flow15` 5/5, `flow16` 6/6, `flow18` 4/4, `flow19` 4/4, `flow20` 20/20, `flow21` 11/11,
    `flow22` 13/13, `flow23` 21/21, `flow24` 26/26, `shots-config` 8/8;
  - unitários: `erasBook` 10/10, `slides` 28/28;
  - Rust: `src-tauri` 44 ok (2 ignorados), `avdp-consulta` 39 ok (1 ignorado).
  - Portões: `tsc` ok; peças nativas 0; `count_tells --surface` 129 (igual à etapa anterior); crédito `isaac.dss` na tela
    (`IsaacSignature.tsx`).
- **4. Tema claro: N/A.** O app só tem a janela escura; o "Claro" é um tema do telão, que não muda a janela do operador.
- **5. Design aprovado pelo Isaac:** a reforma 5b e a beleza ficam. Registrado no `GOSTOS.md`. A pasta
  `docs/rodada-1.7/reforma-5b/antes/` foi mantida (581 KB, fotos de comparação).
- **6. Build final:**
  - `npx tauri build` saída 0, setup `AVDP Busca_1.7.0_x64-setup.exe` de 12:36.
  - Todas as instâncias fechadas (dev, vite, release de teste): nenhum `avdp-busca` aberto. O app **não** foi reaberto.
  - Sem commit, push, tag ou publicação.
- **Arquivos tocados nesta etapa:** `app/src/components/MessageReader.tsx`, `app/tools/flow24.mjs`,
  `app/tools/perf-release.mjs`, `HANDOFF.md`, `GOSTOS.md`.
- **Não feito / não conferido:**
  - A/B da régua geral contra a 1.6.0: o exe dela não foi guardado, só o setup.
  - Teste de mão no app instalado: fica para depois de o Isaac instalar.

ETAPA: versão final pronta para instalar — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`

PRONTO

## Trecho: continuar (BRIEF-TRECHO-CONTINUAR.md)

- **Contrato do Trecho (estados):**
  - **no trecho:** as setas andam nos slides do trecho;
  - **fim do trecho:** 1º toque além do último slide; nada muda no telão e o aviso acende;
  - **saindo:** 2º toque; segue para o resto do parágrafo (slides "continuação") e depois para a mensagem inteira, no
    parágrafo seguinte;
  - **limpo:** "Limpar" com o trecho no ar mostra "parou aqui" e → segue num toque só.
- **Dica de seleção:**
  - Mensagens/Eras: linha discreta na barra do Trecho, "Dica: selecione com o mouse o pedaço que quer projetar.".
  - Bíblia: linha acima dos versículos, "Dica: clique num versículo e Shift+clique em outro…". A Bíblia não escolhe
    por arrasto, então o texto diz o jeito dela.
  - Some no 3º trecho escolhido ou com ×; fica lembrado nas configurações (`tipTrechoMsg`, `tipTrechoBible`).
- **Dois toques para sair** (→, botão próximo, Page Down e passador passam todos por `step`, então valem os quatro):
  - 1º toque no último slide: fica. A barra do Trecho e o "Próximo" do Ao vivo dizem "Fim do trecho · → de novo
    continua".
  - Realce âmbar de 2 s, só na opacidade; sem animação com `prefers-reduced-motion`.
  - O aviso fica aceso até o próximo slide projetado, e o 2º toque vale a qualquer momento enquanto ele está aceso.
  - 2º toque: o resto do parágrafo depois do pedaço, dividido como o divisor normal faz, com o mesmo rodapé (§/par. nas
    mensagens, pág. nas Eras). Depois o 1º slide do parágrafo seguinte, já na mensagem inteira. Sem pular nem repetir:
    o `flow25` confere que o texto passado é o resto inteiro.
  - Trecho que termina no fim do parágrafo: o 2º toque vai direto ao seguinte.
  - Bíblia: o 2º toque segue no versículo seguinte (antes ia no 1º toque).
- **Decidi:**
  - **← no 1º slide do trecho:** simétrico. Dois toques; depois o começo do parágrafo antes do pedaço e, então, o fim
    do parágrafo anterior.
  - **Na continuação:** ← volta ao último slide do trecho, e → vindo de antes volta ao 1º slide do trecho.
  - **Depois do "Limpar":** a saída é num toque só. O operador já decidiu sair do trecho.
- **"Parou aqui":**
  - Ao limpar com o trecho (ou a continuação) no ar, o leitor rola até o fim do slide no ar e marca ali um fio de
    acento com o selo pequeno "parou aqui" (pílula de 18 px, regra dos selos do `GOSTOS.md`). O texto lido antes dele,
    no parágrafo, fica esmaecido.
  - → continua dali e ← volta ao último slide do trecho.
  - O marcador some ao projetar outra coisa ou trocar de mensagem: ele segue o item no ar.
  - Na Bíblia: "parou aqui" no fim do versículo no ar, e os versículos do trecho antes dele esmaecidos.
- **Provas:** `app/tools/flow25.mjs`, 27/27.
  - Cobre a dica (aparece, ×, some no 3º), os dois toques, o resto do parágrafo inteiro, o parágrafo seguinte, o
    trecho até o fim do parágrafo e "Limpar" com → e ←.
  - Roda nas Mensagens e nas Eras, com o rodapé conferido em cada uma, e na Bíblia (dica, dois toques, "parou aqui",
    → num toque).
  - Fotos em `docs/rodada-1.7/fotos/trecho/`: `trecho-dica`, `trecho-fim-aviso`, `trecho-parou-aqui`,
    `trecho-biblia-aviso`, `trecho-biblia-parou-aqui`.
- **Defeito pego na foto e corrigido:** a dica da Bíblia ocupava a altura inteira da coluna e empurrava os versículos
  (`flex-basis: 100%` fora da barra). Agora só dentro da barra.
- **Flows por passo:**
  - Durante o trabalho: `tsc` + `flow25`.
  - **Suíte inteira, uma vez:** `flow11` 18/18, `flow15` 5/5, `flow16` 6/6, `flow18` 4/4, `flow19` 4/4, `flow21` 11/11,
    `flow22` 13/13, `flow23` 21/21, `flow24` 26/26, `shots-config` 8/8, `erasBook` 10/10, `slides` 28/28, Rust 44 + 39.
  - `flow20`: 19/20 na suíte, com a máquina carregada. Falhou o item 10, que mede o tempo da busca geral, área não
    tocada. Rodado de novo com a máquina livre: 20/20.
- **Portões:**
  - `tsc` ok; peças nativas 0; crédito `isaac.dss` na tela.
  - `count_tells --surface` 132 (era 129): +3 em U6, o aviso "Fim do trecho · → de novo continua" nos 3 lugares. É o
    texto que o pedido manda; mantido.
- **Arquivos:**
  - `app/src/store.ts` (`edgeArmed`/`armEdge`, `tipTrecho*`);
  - `app/src/state/msg.ts` (`pieceItem`, saída do trecho);
  - `app/src/state/bible.ts` (dois toques, contagem da dica);
  - `app/src/components/{MessageReader,BibleCenter,LivePanel}.tsx`;
  - `app/src/styles.css`;
  - `app/tools/flow25.mjs` (novo).
- **Não feito / não conferido:**
  - "Parou aqui" no modo Slides do leitor: o marcador está no modo Parágrafos, que é o padrão.
  - Clique de passador físico e Page Down não foram testados à mão; passam pelo mesmo `step` que a seta, e o teste usou
    a seta e o botão.
  - O setup tem o mesmo número 1.7.0 do anterior: ele foi sobrescrito.
- **Build:**
  - `npx tauri build` saída 0, setup de 13:37.
  - Todas as instâncias fechadas, inclusive a do Isaac (`C:\Users\User\Documents\Claude\Isaac\AVDP-Busca-app\avdp-busca.exe`,
    fechada pela janela). Nada foi reaberto.
  - Sem commit, push ou publicação.

ETAPA: trecho pronto para instalar — `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca\app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`

PRONTO
