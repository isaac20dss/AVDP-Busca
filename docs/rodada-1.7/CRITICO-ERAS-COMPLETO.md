# Crítico de Design — Eras Completo (Antigravity Issac)

- **Peça avaliada:** entrada virtual **"Uma Exposição das Sete Eras da Igreja - Completo"** (build release `1.7.0`, `app/src-tauri/target/release/avdp-busca.exe`).
- **Ambiente:** cópia do banco real em `docs/rodada-1.7/issac/dados-eras/` via `AVDP_DATA_DIR`, `monitor = null` (sem monitor externo), sem Holyrics real, 0 erros de console.
- **Resoluções e fotos:** `1366×768` (11 capturas) e `1920×1080` (2 capturas) em `docs/rodada-1.7/issac/fotos-eras/`, geradas por `docs/rodada-1.7/issac/critico-eras.mjs`.
- **Verificação do contrato (`CONTRATO-ERAS-COMPLETO.md`):** os estados e regras do contrato funcionam na tela — 1ª entrada da categoria Eras, 10 divisórias com dados fiéis ao livro (Laodicéia sem mensageiro e `1906–`), busca por página (`60` → grupo `pág. 60 · 4 blocos`), aviso fora da faixa (`500` → `O livro vai da pág. 1 à 340`), `Ctrl+K` com `eras 60`, e rodapé do telão/prévia com o capítulo real (`ERAS-03 · A Era da Igreja de Éfeso · pág. 60`).
- **Respostas às 4 perguntas-guia:**
  1. *Dá para saber em 1 s a era e a página?* Sim pelo indicador `Éfeso · pág. 60`, mas ele pode ficar 1 página atrás quando a busca centraliza o resultado no meio da tela (Defeito #3) e não mostra o nº do capítulo (Oportunidade #2).
  2. *Sumário rápido com o culto rolando?* Muito rápido e limpo; melhorar a separação entre Introdução/7 Eras/Resumo (Oportunidade #3) deixa ainda mais imediato.
  3. *Divisórias com cara própria?* Boas com Merriweather, mas os 3 chips soltos ainda têm leve cara de card/template (Oportunidade #1).
  4. *Tipografia confortável para ler longo?* Muito confortável em `1920×1080` (`80ch` + Merriweather); o principal atrito de leitura é o engasgo na rolagem rápida e na busca por palavra (Defeitos #1 e #2).

## Resumo

| Lista | Quantidade | Detalhe |
|---|---:|---|
| **Defeitos** | **5** | 0 bloqueantes · 3 importantes · 2 acabamento (todos vistos na tela) |
| **Oportunidades** | **7** | 3 alto impacto · 3 médio · 1 sutil (todos vistos na tela) |
| **Total** | **12** | |

---

## Defeitos

### 1. [IMPORTANTE] Busca por palavra no Completo leva ~1,06 s no build release
- **Tela/estado:** Leitor do Eras Completo → digitar `"estrela"` no campo `Procurar` (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-06-busca-palavra.png` (medido em `docs/rodada-1.7/issac/fotos-eras/report.json`: `word_search_ms: 1064`).
- **Problema:** Confirmou-se a suspeita do contrato (`CONTRATO-ERAS-COMPLETO.md:84`): `findMatches` normaliza (`NFD` + regex + `toLowerCase`) os 1.372 blocos a cada busca, causando ~1 s de atraso ao procurar uma palavra no livro inteiro durante o culto.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx:25,503`, pré-computar `const folded = useMemo(() => paras.map((p) => fold(p.text)), [paras])` e reutilizá-lo dentro de `findMatches`, derrubando a busca para poucos milissegundos.
- **Gravidade:** importante · **visto na tela**.

### 2. [IMPORTANTE] Rolagem rápida no Completo ainda apresenta quadros lentos no release (`avg 70 ms`, `max 138 ms`)
- **Tela/estado:** Leitor do Eras Completo rolando 40 quadros × 400 px (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-02-completo-aberto.png` (medido em `report.json`: `scroll_release: { max_ms: 138, over50: 36, avg_ms: 70 }`).
- **Problema:** Rolar rápido pelos 1.372 blocos ainda engasga acima de 50 ms na maioria dos quadros no build release.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx:290-350` (`BookNav`), trocar a varredura de `getBoundingClientRect()` no scroll por `IntersectionObserver` (ou busca binária em `offsetTop` dentro de `requestAnimationFrame`) e adicionar `contain: layout style;` em `.reader-body.whole .para` (`app/src/styles.css:4119`).
- **Gravidade:** importante · **visto na tela**.

### 3. [IMPORTANTE] Indicador `BookNav` mostra `pág. 1` enquanto o resultado da busca destacado e a Prévia estão na `pág. 2`
- **Tela/estado:** Busca por `"estrela"` no Completo → resultado `1/32 · Revelação` (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-06-busca-palavra.png`.
- **Problema:** A busca centraliza o bloco 16 (`pág. 2`) no meio do leitor e a Prévia exibe o rodapé `pág. 2`, mas o indicador do topo continua marcando `Revelação · pág. 1` porque lê o bloco encostado no topo da viewport.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx:290-335` (`BookNav`), usar como ponto de referência ~25% abaixo do topo do leitor (ou priorizar a página do bloco `.para.focus` enquanto ele estiver visível na viewport), mantendo indicador, foco e Prévia sempre na mesma página.
- **Gravidade:** importante · **visto na tela**.

### 4. [ACABAMENTO] No modo Slides, a divisória `.chapter-head` fica recuada diferente da borda do bloco `pág. 1`
- **Tela/estado:** Eras Completo no modo **Slides** (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-10-modo-slides.png`.
- **Problema:** `.chapter-head` usa `margin-left: 62px` fixo, que alinha bem no modo Parágrafos mas fica visualmente solto acima do contorno do cartão de slide `pág. 1` no modo Slides.
- **Mudança concreta:** Em `app/src/styles.css:4125-4131`, ajustar `.reader-body.slides .chapter-head` para acompanhar o alinhamento esquerdo da coluna de slides (alinhado ao início do texto dentro do cartão).
- **Gravidade:** acabamento · **visto na tela**.

### 5. [ACABAMENTO] Em 1366×768, o cabeçalho do leitor e a Prévia truncam o título antes de mostrar "- Completo" ou o capítulo atual
- **Tela/estado:** Cabeçalho central e cabeçalho do monitor Prévia (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-04-cap3-efeso.png`.
- **Problema:** O `<h1>` corta em `ERAS Uma Exposição das Sete...` (escondendo "- Completo"), e o cabeçalho da Prévia repete `Uma Exposição das Sete Eras da Igrej...` em vez de informar de relance qual capítulo/página está pronto para ir ao ar (`anti-burro`).
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx` (cabeçalho) e `app/src/components/PreviewPanel.tsx`, mostrar um selo curto `Completo` ao lado de `ERAS` e exibir o nome curto do capítulo + página no cabeçalho da Prévia (`Éfeso · pág. 51`) quando o item for o livro inteiro.
- **Gravidade:** acabamento · **visto na tela**.

---

## Oportunidades (beleza e clareza pelo gosto do Isaac)

### 6. [ALTO] Divisória de capítulo com presença editorial própria (trocar os 3 chips soltos por faixa limpa de metadados)
- **Tela/estado:** Abertura do Cap. 3 (`Éfeso`) e Cap. 9 (`Laodicéia`) em `1366×768` e `1920×1080`.
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1920-01-cap3-efeso.png` e `1366-08-cap9-laodiceia.png`.
- **Oportunidade:** Os três chips arredondados (`1ª era · Éfeso`, `53–170`, `mensageiro: Paulo`) ainda lembram um conjunto de tags genéricas de card; uma composição editorial limpa dá cara própria de livro.
- **Mudança concreta:** Em `app/src/styles.css:4125-4178`, adicionar um filete curto de acento (`32px × 2px` em `var(--accent)` via `::before` sobre o kicker), subir `.chapter-head h2` para `23px; letter-spacing: -0.015em;`, manter pílula só no 1º item (`1ª era`) e renderizar período e mensageiro em texto limpo separado por `·` (`53–170 · Mensageiro: Paulo`, sem borda/caixa em volta de cada um).
- **Impacto:** alto · **visto na tela**.

### 7. [ALTO] Indicador `BookNav` com número do capítulo e sugestão visual mais clara de que abre o Sumário
- **Tela/estado:** Barra `.book-nav` no topo do leitor (`1366×768` e `1920×1080`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-04-cap3-efeso.png` e `1920-01-cap3-efeso.png`.
- **Oportunidade:** Exibir `Cap. 3 · Éfeso · pág. 51` dentro de `.book-where` com fio de luz no topo deixa a localização completa em 1 segundo e torna o botão mais convidativo como seletor do Sumário.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx:357-365` e `app/src/styles.css:4190-4215`, incluir `Cap. {c.n} · ` em `var(--muted)` antes do nome em negrito e adicionar `box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06);` ao `.book-where`.
- **Impacto:** alto · **visto na tela**.

### 8. [ALTO] Sumário agrupando visualmente Introdução (1–2), Sete Eras (3–9) e Resumo (10)
- **Tela/estado:** Menu do Sumário aberto (`.book-toc`, `1366×768` e `1920×1080`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-03-sumario.png` e `1920-02-sumario.png`.
- **Oportunidade:** Os 10 capítulos estão muito nítidos, mas separar visualmente as 7 Eras (3–9) dos capítulos introdutórios (1–2) e do Resumo (10) acelera ainda mais a localização durante o culto.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx:370-398` e `app/src/styles.css:4252-4288`, adicionar um divisor fino (`border-top: 1px solid var(--line); margin-top: 4px; padding-top: 4px;`) antes do Cap. 3 e antes do Cap. 10, e destacar o capítulo atual com fio lateral de acento (`box-shadow: inset 3px 0 0 var(--accent);`).
- **Impacto:** alto · **visto na tela**.

### 9. [MÉDIO] Entrada "Completo" na lista esquerda com selo diferenciado de "Livro completo"
- **Tela/estado:** Lista de Mensagens na coleção `Eras` (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-01-lista-eras.png`.
- **Oportunidade:** A primeira entrada usa o mesmo selo cinza `Livro` dos 10 capítulos abaixo dela; um selo próprio com tom suave de acento destaca imediatamente o livro unificado.
- **Mudança concreta:** Em `app/src/components/MessagesPanel.tsx` e `app/src/styles.css:4307`, exibir `Livro completo` na `.book-line .badge` com `background: color-mix(in srgb, var(--accent) 14%, var(--field)); border-color: color-mix(in srgb, var(--accent) 35%, var(--line)); color: var(--text);`.
- **Impacto:** médio · **visto na tela**.

### 10. [MÉDIO] Suavizar a repetição visual do título no início do Cap. 1
- **Tela/estado:** Início do livro aberto (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-02-completo-aberto.png`.
- **Oportunidade:** A divisória exibe `Capítulo 1 / Revelação de Jesus, o Cristo` e o bloco 1 logo colado abaixo repete `Capítulo 1 - A Revelação de Jesus, O Cristo`.
- **Mudança concreta:** Em `app/src/styles.css:4125-4136`, dar um respiro ligeiramente maior após `.chapter-head` (`margin-bottom: 16px;`) para separar a abertura editorial do 1º bloco projetável sem remover o bloco.
- **Impacto:** médio · **visto na tela**.

### 11. [MÉDIO] Micro-destaque curto (180 ms) na divisória ao saltar pelo Sumário
- **Tela/estado:** Clique num capítulo do Sumário (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-04-cap3-efeso.png`.
- **Oportunidade:** Um pulso breve de opacidade/luz (`180 ms`, desligado com `prefers-reduced-motion`) na `.chapter-head` recém-chegada ancora o olhar do operador assim que o Sumário fecha.
- **Mudança concreta:** Em `app/src/components/MessageReader.tsx` (`goChapter`) e `app/src/styles.css`, aplicar classe temporária `.arrived` com `@keyframes ch-arrive { from { opacity: 0.45; transform: translateY(4px); } to { opacity: 1; transform: none; } }`.
- **Impacto:** médio · **visto na tela**.

### 12. [SUTIL] `Ctrl+K` com `eras 60` informar o capítulo/era no subtítulo antes de abrir
- **Tela/estado:** Busca Global (`Ctrl+K`) digitando `eras 60` (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos-eras/1366-11-ctrl-k-eras.png`.
- **Oportunidade:** Hoje o subtítulo diz apenas `"Abrir o livro completo nesta página"`; mostrar `"Cap. 3 · A Era da Igreja de Éfeso · abrir no livro completo"` confirma a era antes mesmo do Enter.
- **Mudança concreta:** Em `app/src/components/GlobalSearch.tsx`, incluir o título/número do capítulo dono da página no subtítulo do item `eras <n>` (dado já disponível no índice das páginas).
- **Impacto:** sutil · **visto na tela**.

PRONTO
