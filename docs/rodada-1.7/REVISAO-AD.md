# Revisão Independente — Rodada 1.7 (Itens A, B, C e D)

Revisor: Antigravity Issac (somente leitura em `app/`).
Escopo: `docs/rodada-1.7/BRIEF.md` (itens A–D), `docs/rodada-1.7/STATUS-claude.md`, `git diff` atual e kit oficial `C:\Users\User\Documents\Claude\Isaac\Logo`.

## Resumo de achados

| Gravidade | Confirmados | Suspeitas | Total |
|---|---:|---:|---:|
| **Bloqueante** | 0 | 0 | 0 |
| **Importante** | 7 | 1 | 8 |
| **Detalhe** | 4 | 1 | 5 |

## Testes executados (somente leitura)

- `cd app && node tools/slides.test.mjs` → **14/14 OK**.
- `cd app/src-tauri && cargo test --lib` → **39 passed, 0 failed, 2 ignored**.
- Sonda de casos de borda em `app/src/lib/slides.ts` via Node (sem editar `app/`) confirmou as falhas C.3 listadas abaixo.

---

## Achados confirmados

### 1. [IMPORTANTE · Item B] Corrida entre `Esc` (`endPresentation`) e `holyrics_show_capture` pode apagar a foto que está no ar ou deixar foto órfã no disco
- **Onde:** `app/src/store.ts:320-328` e `app/src/App.tsx:228-248`
- **Cenário 1 (apaga foto que está no ar):** no modo Holyrics, o operador aperta `Esc` e logo em seguida projeta outro slide (ex.: errou o slide → `Esc` → projeta o certo). `CloseCurrentPresentation` (HTTP assíncrono) resolve depois que o novo slide já entrou no ar e chama `api.holyricsClearShots(get().settings.holyricsImageDir)` **sem verificar `!get().live` nem `liveSeq`** (diferente do `setTimeout` logo abaixo em `store.ts:333-336`, que valida `s.live || s.liveSeq !== seq`). Resultado: `clear_shots` roda com `keep = None` e apaga a foto do slide novo que está no ar.
- **Cenário 2 (foto órfã e slide volta ao telão após `Esc`):** o operador aperta `Esc` enquanto `holyricsShowCapture` (~85 ms) está em voo. Se `CloseCurrentPresentation` + `holyricsClearShots` terminarem antes do `ShowImage` em voo, a captura atrasada grava `slide-{pid}-{n}.jpg`, envia `ShowImage` (recolocando o slide após o `Esc`) e deixa o arquivo no disco até outro `Esc` ou fechamento do app.

### 2. [IMPORTANTE · Item B] Trocar de slide (foto) direto para versículo via Holyrics (`ShowVerse`) deixa a foto anterior no disco
- **Onde:** `app/src/store.ts:283-289`
- **Cenário:** em `holyricsMode` com `bibleViaHolyrics` ativado, o operador projeta um slide de Mensagem (grava `slide-{pid}-N.jpg` e chama `ShowImage`) e, sem apertar `Esc`, projeta um versículo da Bíblia (`api.holyricsShowVerse`). O Holyrics troca a tela para o versículo, mas `holyricsClearShots` não é chamado nesse fluxo, mantendo a foto antiga no disco sem estar mais no ar.

### 3. [IMPORTANTE · Item B] Entrar no modo Holyrics via 2ª instância (`single_instance`) não limpa sobras de queda
- **Onde:** `app/src-tauri/src/lib.rs:1260-1263` e `app/src-tauri/src/lib.rs:1299-1301`
- **Cenário:** o AVDP Busca comum já está aberto (então `setup()` rodou sem `--holyrics` e não executou `clear_shots`). O operador clica no botão "AVDP Busca" no Holyrics (`--holyrics`): o callback `single_instance` apenas emite `holyrics-mode` para a janela principal, sem chamar `clear_shots(&st.shot_folder(), None, None)`. Fotos `slide-*.jpg` deixadas por uma queda anterior permanecem no disco.

### 4. [IMPORTANTE · Item C.3] Fechamentos aninhados com pontuação entre eles (`].) `, `).]`, `”.)`) escapam de `keepClosers` e `keep_closers`
- **Onde:** `app/src/lib/slides.ts:145` e `app/avdp-consulta/src/slides.rs:85`
- **Cenário (reproduzido em Node):**
  - `chunkText('Ele disse (citando [em Atos 2.].) E então o povo ouviu tudo.', 32)` → `["Ele disse (citando [em Atos 2.", "].) E então o povo ouviu tudo."]` (o segundo slide começa com `].)` sozinho).
  - No fim do parágrafo (`max = 30`): `chunkText('Ele disse (citando [em Atos 2.].)', 30)` → `["Ele disse (citando [em Atos 2. ].)"]` (`keepClosers` não casa e o bloco de último pedaço curto cola com espaço indevido).
- **Causa:** `CLOSER = /^[\])}»”’"]+[.,;:!?…]*(?=\s|$)/` exige todos os fechamentos antes da pontuação e falha quando há pontuação intercalada entre dois fechamentos.

### 5. [IMPORTANTE · Item C.3] Dois fechamentos separados por espaço (`] )`) deixam o segundo fechamento órfão no slide seguinte
- **Onde:** `app/src/lib/slides.ts:153-160` e `app/avdp-consulta/src/slides.rs:86-103`
- **Cenário (reproduzido em Node):** `chunkText('Ele disse assim (nota [Amém.] ) E então o irmão continuou falando.', 34)` → `["Ele disse assim (nota [Amém.]", ") E então o irmão continuou falando."]`.
- **Causa:** após devolver o primeiro fechamento (`]`) para `out[i - 1]`, o laço avança `i` (`i++` / `i += 1`) sem reavaliar o novo começo de `out[i]`, deixando `)` sozinho no slide seguinte.

### 6. [IMPORTANTE · Item C.2] Selecionar texto na tradução comparada (`<p class="cmp">`) apaga a seleção e cria trecho com o parágrafo principal inteiro
- **Onde:** `app/src/components/MessageReader.tsx:562-575`
- **Cenário:** com a comparação de traduções ligada (`compareId`), o operador arrasta o mouse para selecionar texto na coluna comparada (`<p class="cmp">`). `row?.querySelector('p')` pega sempre o `<p>` principal; `offsetOf` retorna `-1` nas duas pontas; a linha 569 converte `-1` para `0` e `p.text.length`; `sel.removeAllRanges()` limpa a seleção do usuário e aplica o parágrafo principal inteiro como trecho.

### 7. [IMPORTANTE · Item C.2] Arrasto que começa/termina na margem entre parágrafos ou solta o mouse fora de `.reader-body` é ignorado
- **Onde:** `app/src/components/MessageReader.tsx:563-576` e `app/src/components/MessageReader.tsx:798`
- **Cenário A:** em seleção multi-parágrafo onde `startContainer` ou `endContainer` cai em `.reader-body` (espaço entre linhas `.para`), `closest('[data-seq]')` retorna `null` e `if (!pos[0] || !pos[1]) return` descarta a seleção mesmo com vários parágrafos destacados.
- **Cenário B:** se o operador arrasta até o fim da linha/tela e solta o botão do mouse fora da `div.reader-body` (barra de rolagem, painel lateral ou barra superior), o `onMouseUp` em `.reader-body` não dispara e o trecho não é criado.

### 8. [DETALHE · Item C.2] Arrasto que começa após o fim de §A ou termina em offset 0 de §B puxa palavra vizinha não selecionada
- **Onde:** `app/src/components/MessageReader.tsx:288` e `app/src/components/MessageReader.tsx:572-573`
- **Cenário:** seleção multi-parágrafo começando no espaço após o último caractere de §1 (`off = p1.text.length`) até §2: `wordStart(p1.text, p1.text.length)` recua sobre a última palavra de §1 e a inclui no trecho. O simétrico ocorre ao terminar em `off = 0` de §2 (`wordEnd(p2.text, 0)` inclui a 1ª palavra de §2).

### 9. [DETALHE · Item C.3] Travessão colado ao fechamento (`]—e...`) não volta para o slide anterior
- **Onde:** `app/src/lib/slides.ts:145` e `app/avdp-consulta/src/slides.rs:85`
- **Cenário (reproduzido em Node):** `chunkText('Ele disse [nota do editor.]—e continuou falando muito.', 28)` → `["Ele disse [nota do editor.", "]—e continuou falando muito."]`. O lookahead `(?=\s|$)` não aceita travessão (`—`/`–`) colado ao fechamento (comum em notas de transcrição).

### 10. [DETALHE · Item B] `holyrics_clear_shots` sem fallback `DEFAULT_IMAGE_DIR` quando `dir` é vazio
- **Onde:** `app/src-tauri/src/lib.rs:1062-1064`
- **Cenário:** se `holyricsImageDir` estiver vazio/espaços, `PathBuf::from(dir.trim()).join(SHOT_DIR)` resolve para `./AVDP ao vivo` no diretório de trabalho atual, divergindo de `AppState::shot_folder()` (`lib.rs:79-88`) que usa `DEFAULT_IMAGE_DIR`.

### 11. [DETALHE · Item A] `open_output` com `monitor: None` não reposiciona janela escondida que veio de `capture_open`
- **Onde:** `app/src-tauri/src/lib.rs:985,1003` e `app/src-tauri/src/lib.rs:1232-1237`
- **Cenário:** como `projection_close` agora apenas esconde a janela (`w.hide()`), se a janela `projection` tiver sido movida para `(-30000, -30000)` por `capture_open` e depois reaberta por `projection_open(None)`, `open_output` não redefine posição e a janela ficaria fora da tela. (Hoje não há botão para sair do modo Holyrics na UI, mas fica o risco latente.)

---

## Suspeitas (não confirmadas como falha reprodutível agora)

### 1. [IMPORTANTE · Suspeita · Item A] Único `requestAnimationFrame` antes de `projection-painted` pode correr com o compositor em slides pesados
- **Onde:** `app/src/components/Projection.tsx:59`
- **Risco:** `requestAnimationFrame` dispara *antes* do paint daquele quadro. No teste do Claude (3×40 slides seguidos) não houve foto repetida porque o IPC + `CapturePreview` acabou caindo após o commit, mas em máquina sob carga ou com imagem de fundo grande/troca de fonte há chance de capturar o quadro anterior.

### 2. [DETALHE · Suspeita · Item B] Troca de `holyricsImageDir` nas Configurações com foto ainda gravada na pasta anterior
- **Onde:** `app/src-tauri/src/lib.rs:1309-1311`
- **Risco:** ao fechar o app, `shot_folder()` limpa apenas a pasta atual salva em `ui`; se o operador mudou a pasta sem apertar `Esc` antes, a foto antiga fica na pasta anterior.

---

## Verificação do Item D (Créditos `isaac.dss`) — sem defeitos

- **Geometria do kit:** `app/src/components/IsaacSignature.tsx` conferido contra `C:\Users\User\Documents\Claude\Isaac\Logo\01-svg-producao\lockup-horizontal\isaac-horizontal-currentcolor.svg` — `viewBox`, `transform`, pontos de `;`, `}` e `WORDMARK` idênticos.
- **Cores:** `;` e nome em `currentColor` (`--text`), `}` em `var(--accent)` (`#3b7be0`).
- **Conteúdo e link:** aba **Créditos** em `SettingsDialog.tsx:863-896` traz "Desenvolvido por Isaac dos Santos Silva", botão `@isaac.dss` chamando `open_author` (`lib.rs:1068-1077`, URL fixa `https://instagram.com/isaac.dss` no navegador do sistema) e licenças de terceiros compatíveis com `package.json` e `Cargo.toml`.

PRONTO
