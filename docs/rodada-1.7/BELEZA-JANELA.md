# Crítico de Beleza — Janela Principal (Antigravity Issac)

Escopo: oportunidades de estética, acabamento, tipografia e microinteração na **janela principal** do AVDP Busca (barra superior, abas Letras/Bíblia/Mensagens/Textos/Mídia, painel Ao vivo/Prévia, lista de reprodução, Busca Global `Ctrl+K`, estados vazios e tela de Boas-vindas), sem repetir o que já está em andamento em `BRIEF-ERAS-PAGINA.md` e mantendo intactos paleta (`:root`), logo, telão, temas, funções e atalhos.

Base: gosto visual do Isaac (`GOSTOS.md` e `gosto-visual-sites.md`: escuro denso bem acabado, arredondado, profundidade/vidro sutil, borda de luz, fluidez e personalidade própria) + fotos reais em `docs/rodada-1.7/fotos/design/1366/` e `docs/rodada-1.7/issac/fotos/`.

## Resumo por impacto

| Impacto | Quantidade |
|---|---:|
| **Alto** | 5 |
| **Médio** | 6 |
| **Sutil** | 5 |
| **Total** | **16** |

---

## Impacto alto

### 1. Painéis da cabine com fio de luz no topo e profundidade de vidro escuro
- **Tela:** Janela principal (todas as abas — as 3 colunas).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-mensagens.png` e `docs/rodada-1.7/issac/fotos/1920-01-letras.png`.
- **O que pode ficar mais bonito:** Os três painéis arredondados têm borda plana de 1 px e superfície fosca uniforme, podendo ganhar sensação de volume e acabamento de estúdio.
- **Mudança concreta:** Em `app/src/styles.css:2767-2772` (`.pane, .pane.left, .pane.right`), adicionar:
  ```css
  background: linear-gradient(180deg, color-mix(in srgb, var(--text) 2.5%, var(--panel)), var(--panel) 56px);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.045), 0 1px 3px rgb(0 0 0 / 0.35);
  ```
- **Ganho:** Dá leitura de superfície polida/translúcida sobre o fundo `--chrome` (gosto do Isaac por painéis escuros densos com acabamento de vidro) sem alterar a paleta.
- **Impacto:** alto.

### 2. Monitores "Ao vivo" e "Prévia" com moldura de tela física e halo contido no ar
- **Tela:** Painel direito (Ao vivo e Prévia).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-12-aovivo-f10.png` e `docs/rodada-1.7/fotos/design/1366/depois1366-biblia.png`.
- **O que pode ficar mais bonito:** Os dois monitores são o coração da régie, mas ainda parecem caixas comuns com borda de 1 px.
- **Mudança concreta:** Em `app/src/styles.css:3014-3023`:
  ```css
  .preview-frame {
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.06), 0 6px 16px rgb(0 0 0 / 0.42);
  }
  .live-panel:has(> .live-head .live-dot.on) > .preview-frame,
  .preview-frame.on-air {
    border-color: var(--live);
    box-shadow: 0 0 0 1px var(--live), 0 0 18px -4px rgb(229 72 77 / 0.42);
  }
  ```
- **Ganho:** Eleva os monitores acima das listas ao redor e reforça a assinatura "cabine à noite" com o fio vermelho vivo sem ofuscar o texto do slide.
- **Impacto:** alto.

### 3. Cartões de slide (Letras e Textos) com superfície tátil e micro-elevação no hover
- **Tela:** Centro de Letras e Textos (`SlidesView`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1920-01-letras.png` e `docs/rodada-1.7/fotos/design/1366/depois1366-textos.png`.
- **O que pode ficar mais bonito:** Os cartões de slide têm fundo quase plano e pouca resposta física quando o operador passa o mouse antes de clicar.
- **Mudança concreta:** Em `app/src/styles.css:2980-2998`:
  ```css
  .slide-card {
    background: linear-gradient(180deg, color-mix(in srgb, var(--text) 3%, var(--bg)), var(--bg));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.04);
    transition: border-color 0.12s var(--ease), box-shadow 0.14s var(--ease), transform 0.12s var(--ease);
  }
  .slide-card:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.34), inset 0 1px 0 rgb(255 255 255 / 0.07);
  }
  ```
- **Ganho:** Traz a fluidez e resposta tátil imediata que o Isaac valoriza em apps de trabalho, deixando cada estrofe convidativa ao clique.
- **Impacto:** alto.

### 4. Busca Global (`Ctrl+K`) com acabamento de Command Palette
- **Tela:** Modal Busca Global (`Ctrl+K`).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-busca-geral.png`.
- **O que pode ficar mais bonito:** O campo no topo do `Ctrl+K` tem o mesmo peso visual de um input comum e a lista termina abruptamente sem rodapé de orientação.
- **Mudança concreta:** Em `app/src/components/GlobalSearch.tsx` e `app/src/styles.css` (seção da busca global / `.modal`):
  - Aumentar a entrada para `font-size: 15.5px; padding: 13px 16px;` com borda inferior `1px solid var(--line)`.
  - No item selecionado, aplicar `box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.08)` e `border-radius: 9px`.
  - Adicionar rodapé discreto de 30 px com `<kbd>↑↓</kbd> navegar · <kbd>Enter</kbd> abrir · <kbd>Ctrl+Enter</kbd> projetar · <kbd>Esc</kbd> fechar (movendo as dicas do topo para a base e liberando respiro no campo).
- **Ganho:** Deixa o `Ctrl+K` com presença de ferramenta profissional moderna (vidro, proporção e ritmo), coerente com o gosto do Isaac.
- **Impacto:** alto.

### 5. Estados vazios (Letras, Textos, Mídia) com medalhão translúcido e hierarquia clara
- **Tela:** Centro vazio de Letras, Textos e Mídia.
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-letras.png` e `docs/rodada-1.7/issac/fotos/1366-11-midia-vazio.png`.
- **O que pode ficar mais bonito:** O ícone cinza solto no meio do painel vazio parece um placeholder genérico.
- **Mudança concreta:** Em `app/src/styles.css:1039-1055` (`.center-empty`) e `app/src/components/SlidesView.tsx` / `MediaPanel.tsx`:
  - Envolver o ícone num medalhão squircle: `width: 60px; height: 60px; border-radius: 16px; display: grid; place-items: center; background: var(--raise); border: 1px solid var(--line-2); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06), 0 8px 24px rgb(0 0 0 / 0.28);`.
  - Subir o título para `font-size: 14.5px; font-weight: 500; color: var(--text);` mantendo a linha de atalhos em `12px` `var(--muted)` com `gap: 8px`.
- **Ganho:** Elimina o aspecto "vazio inacabado" na primeira abertura e dá identidade própria de produto pronto.
- **Impacto:** alto.

---

## Impacto médio

### 6. Grade de livros da Bíblia com brilho superior e seleção mais nítida
- **Tela:** Aba Bíblia — grade de 66 livros (coluna esquerda).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-biblia.png` e `docs/rodada-1.7/issac/fotos/1920-02-biblia.png`.
- **O que pode ficar mais bonito:** Os botões coloridos dos livros são chapados; um acabamento sutil de superfície os torna muito mais elegantes preservando 100% as cores do Holyrics.
- **Mudança concreta:** Em `app/src/styles.css:846-876`:
  ```css
  .book {
    border-radius: 7px;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.16), 0 1px 2px rgb(0 0 0 / 0.25);
    transition: transform 0.1s var(--ease), filter 0.12s var(--ease), box-shadow 0.12s var(--ease);
  }
  .book:hover { transform: translateY(-1px); filter: brightness(1.08); }
  .book.on { box-shadow: 0 0 0 2px #fff, 0 4px 12px rgb(0 0 0 / 0.45); }
  ```
- **Ganho:** Mantém a familiaridade imediata do Holyrics enquanto eleva a grade ao mesmo nível tátil do resto da interface.
- **Impacto:** médio.

### 7. Leitor de Mensagens com medida tipográfica editorial em telas largas (1920×1080)
- **Tela:** Aba Mensagens — leitor de parágrafos (centro).
- **Foto:** `docs/rodada-1.7/issac/fotos/1920-03-mensagens.png`.
- **O que pode ficar mais bonito:** Em `1920×1080`, cada linha do parágrafo ultrapassa 110 caracteres de largura, deixando a leitura densa cansativa para encontrar a frase que o pregador está lendo.
- **Mudança concreta:** Em `app/src/styles.css:1177` (`.para p`), definir `max-width: 72ch; line-height: 1.62;` (mantendo `max-width: none` dentro de `.reader-body.compare .para p`) e `font-variant-numeric: tabular-nums;` em `.pnum` (`app/src/styles.css:1192`).
- **Ganho:** Melhora muito o ritmo de leitura e a beleza da mancha de texto em monitores Full HD sem perder nenhum parágrafo na tela.
- **Impacto:** médio.

### 8. Faixa de miniaturas de temas mais polida e com destaque claro no tema ativo
- **Tela:** Painel direito — faixa horizontal de temas (`.theme-strip`).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-letras.png`.
- **O que pode ficar mais bonito:** As miniaturas têm contorno simples e a barra de rolagem horizontal embaixo delas chama atenção demais.
- **Mudança concreta:** Em `app/src/styles.css:1307-1325` e `3065-3071`:
  ```css
  .theme-strip::-webkit-scrollbar { height: 4px; }
  .theme-thumb { box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12); transition: transform 0.12s var(--ease), border-color 0.12s var(--ease), box-shadow 0.12s var(--ease); }
  .theme-thumb.on { transform: translateY(-1px); box-shadow: 0 0 0 2px var(--accent), 0 4px 10px rgb(0 0 0 / 0.38); }
  ```
- **Ganho:** Deixa a troca de tema mais limpa, reduz ruído visual entre os dois monitores e destaca de relance qual tema está ativo.
- **Impacto:** médio.

### 9. Lista de Mensagens com datas alinhadas (`tabular-nums`) e selos de tradução mais refinados
- **Tela:** Aba Mensagens — coluna esquerda (`.result-list`).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-mensagens.png` e `docs/rodada-1.7/issac/fotos/1920-03-mensagens.png`.
- **O que pode ficar mais bonito:** Os códigos de data (`47-0412`, `47-1102`) variam ligeiramente de largura e os selos de tradução (`GVD`, `CB`) parecem blocos cinzentos um pouco pesados.
- **Mudança concreta:** Em `app/src/styles.css:620-635` e `2863-2866`:
  - Aplicar `font-variant-numeric: tabular-nums; letter-spacing: -0.01em;` no código da data (`.code`).
  - Refinar `.badge` na lista: `font-size: 10.5px; padding: 1px 6px; border-radius: 5px; background: var(--field); border: 1px solid var(--line); color: var(--text-2);`.
  - Na linha selecionada (`.result-list li.sel`), usar `box-shadow: inset 2px 0 0 var(--accent);`.
- **Ganho:** Alinha a coluna de datas como uma tabela de precisão (gosto do Isaac por grades limpas) e deixa a lista mais leve de escanear.
- **Impacto:** médio.

### 10. Barra e destaque de Trecho com vidro âmbar translúcido
- **Tela:** Aba Mensagens — trecho selecionado no leitor.
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-07-mensagens-trecho.png`.
- **O que pode ficar mais bonito:** O destaque marrom-escuro da barra e do texto selecionado parece um pouco opaco/pesado frente ao restante do acabamento em vidro.
- **Mudança concreta:** Em `app/src/styles.css:2645-2665`:
  ```css
  .banner.trecho-bar {
    background: color-mix(in srgb, #f0b545 9%, var(--panel2));
    border: 1px solid color-mix(in srgb, #f0b545 28%, transparent);
    border-radius: 10px;
  }
  .para .trecho {
    background: rgb(240 181 69 / 0.16);
    box-shadow: inset 0 -1px 0 rgb(240 181 69 / 0.55);
    border-radius: 3px;
  }
  ```
- **Ganho:** Aumenta o contraste da leitura dentro do trecho selecionado e harmoniza a barra de trecho com a estética translúcida do app.
- **Impacto:** médio.

### 11. Tela de Boas-vindas com cartão de preparação mais acolhedor e organizado
- **Tela:** Modal "Bem-vindo ao AVDP Busca" (primeira abertura).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-22-welcome.png`.
- **O que pode ficar mais bonito:** É o primeiro contato de quem instala o app, mas hoje aparece como um formulário seco de checkboxes soltos.
- **Mudança concreta:** Em `app/src/components/Welcome.tsx` e `app/src/styles.css:1951`:
  - Exibir a logo do app (`/logo.svg`, `32px`) ao lado do título "Bem-vindo ao AVDP Busca".
  - Estilizar cada opção como uma linha-cartão (`padding: 9px 12px; border-radius: var(--r); background: var(--field); border: 1px solid var(--line);`), colocando o tempo/origem (`~1 min`, `~5 min`, `livre`) num `<small>` alinhado à direita (`margin-left: auto`).
- **Ganho:** Transforma a primeira impressão do app num onboarding limpo, com cara de software autoral bem cuidado.
- **Impacto:** médio.

---

## Impacto sutil

### 12. Barras de rolagem mais finas e silenciosas em toda a janela
- **Tela:** Todas as listas e leitores com rolagem.
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-mensagens.png` e `docs/rodada-1.7/fotos/design/1366/depois1366-biblia.png`.
- **O que pode ficar mais bonito:** A barra de rolagem atual é um pouco grossa e sempre presente, competindo com as bordas finas de 1 px dos painéis.
- **Mudança concreta:** Em `app/src/styles.css:2080-2093`:
  ```css
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgb(255 255 255 / 0.14); border-radius: 999px; }
  ::-webkit-scrollbar-thumb:hover { background: rgb(255 255 255 / 0.28); }
  ```
- **Ganho:** Deixa os painéis densos mais leves e modernos sem esconder a posição da rolagem.
- **Impacto:** sutil.

### 13. Anel de foco suave nos campos de busca e seletores
- **Tela:** Campos de busca (Letras, Bíblia, Mensagens, Textos, Mídia) e `<select>` da janela principal.
- **Foto:** `docs/rodada-1.7/issac/fotos/1920-01-letras.png`.
- **O que pode ficar mais bonito:** O foco atual muda apenas a cor da borda de 1 px, que passa quase despercebida em tela escura durante a correria do culto.
- **Mudança concreta:** Em `app/src/styles.css:2834-2838`:
  ```css
  input:focus-visible, select:focus-visible, textarea:focus-visible {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
    outline: none;
  }
  ```
- **Ganho:** Dá clareza imediata de onde está o cursor após `Ctrl+F` / `Ctrl+Shift+F` e um acabamento suave característico de interfaces modernas.
- **Impacto:** sutil.

### 14. Botão primário "Projetar" com gradiente sutil de topo
- **Tela:** Botões primários azuis (`Projetar` no centro e na Prévia).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-biblia.png`.
- **O que pode ficar mais bonito:** O botão azul chapado pode ganhar um toque de volume discreto mantendo exatamente o `#3b7be0`.
- **Mudança concreta:** Em `app/src/styles.css:2807-2809`:
  ```css
  button.primary {
    background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 92%, #fff), var(--accent));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.22), 0 1px 3px rgb(0 0 0 / 0.35);
  }
  ```
- **Ganho:** Destaca o botão de ação principal do culto com acabamento tátil refinado, sem brilho exagerado.
- **Impacto:** sutil.

### 15. Contadores de slide e números de versículo em `tabular-nums`
- **Tela:** Cabeçalho do Ao vivo / Prévia (`João 3 · v. 1 (1/36)`, `§1 (1/2017)`), lista de versículos e contador de parágrafos (`415 §`).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-mensagens.png`.
- **O que pode ficar mais bonito:** Ao avançar slides rapidamente com as setas, dígitos proporcionais fazem o texto do contador oscilar lateralmente alguns pixels.
- **Mudança concreta:** Em `app/src/styles.css:987` (`.vnum`) e `app/src/styles.css:3010-3013` (`.live-what`), adicionar `font-variant-numeric: tabular-nums;`.
- **Ganho:** Estabilidade visual e precisão numérica ao passar slides ao vivo.
- **Impacto:** sutil.

### 16. Linha ativa na Bíblia e Mensagens com fio lateral esquerdo mais leve
- **Tela:** Lista de versículos (Bíblia) e leitor de parágrafos (Mensagens).
- **Foto:** `docs/rodada-1.7/fotos/design/1366/depois1366-biblia.png` e `docs/rodada-1.7/fotos/design/1366/depois1366-mensagens.png`.
- **O que pode ficar mais bonito:** A marcação do versículo/parágrafo selecionado hoje usa um preenchimento azul-escuro relativamente pesado; um fio lateral nítido com fundo mais translúcido respira melhor.
- **Mudança concreta:** Em `app/src/styles.css:979-986`:
  ```css
  .verse-row.cursor {
    background: color-mix(in srgb, var(--accent) 13%, transparent);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .verse-row.live {
    background: color-mix(in srgb, var(--live) 12%, transparent);
    box-shadow: inset 3px 0 0 var(--live);
  }
  ```
- **Ganho:** Mantém a identificação instantânea de cursor (azul) e ao vivo (vermelho) com leitura mais limpa e elegante.
- **Impacto:** sutil.

PRONTO
