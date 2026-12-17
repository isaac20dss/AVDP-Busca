# Crítico VISUAL — Rodada 1.7 (Antigravity Issac)

- **Build avaliado:** `app/src-tauri/target/release/avdp-busca.exe` (versão `1.6.0`, pós-reforma 5b "régie noturna").
- **Ambiente isolado:** cópia do banco em `docs/rodada-1.7/issac/dados/` via `AVDP_DATA_DIR`, `monitor = null` (sem monitor externo), sem Holyrics real.
- **Resoluções verificadas:** `1366×768` (23 capturas) e `1920×1080` (5 capturas), além da Tela de Palco e Boas-vindas. O app possui apenas tema escuro (`color-scheme: dark` em `app/src/styles.css:12`).
- **Fotos e script:** `docs/rodada-1.7/issac/fotos/` e `docs/rodada-1.7/issac/critico-visual.mjs` (+ `critico-visual-part2.mjs`).
- **Impressão geral:** em `1920×1080`, a reforma 5b está limpa, calma, com ótima hierarquia e sem cara de AI slop (destaque positivo para Créditos, Busca Global, Confirmação e Palco). Os problemas reais concentram-se em `1366×768` (estouro da barra superior e cortes em modais/cabeçalhos) e em especificidade de CSS.

## Resumo por gravidade

| Gravidade | Quantidade | Vistos na tela | Suspeitas |
|---|---:|---:|---:|
| **Bloqueante** | 1 | 1 | 0 |
| **Importante** | 6 | 6 | 0 |
| **Acabamento** | 8 | 8 | 0 |
| **Total** | **15** | **15** | **0** |

---

## Bloqueante

### 1. Barra superior estoura 121 px à direita em 1366×768 e esconde Projeção, Palco e Configurações
- **Tela/estado:** Todas as abas em `1366×768` (ex.: Letras, Bíblia, Mensagens, Textos, Mídia).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-01-letras.png` (também `1366-03-biblia-grade.png`, `1366-06-mensagens-leitor.png`).
- **Problema:** Em `1366×768`, `.topbar` mede `1487 px` (`scrollWidth = 1487`), empurrando os botões **Projetar**, **Palco** e **Configurações (engrenagem)** para fora da janela, tornando-os inacessíveis sem rolagem horizontal.
- **Correção concreta:** Em `app/src/styles.css:2721`, subir o breakpoint que oculta `.bl-label` de `@media (max-width: 1180px)` para `@media (max-width: 1520px)` (ou usar `container-type: inline-size` na `.topbar` / reduzir `min-width` do `.global-search` e do `<select>` de monitor), garantindo `topbar.scrollWidth <= window.innerWidth` a partir de `1280 px`.
- **Gravidade:** bloqueante · **visto na tela**.

---

## Importante

### 2. Botões F8/F9/F10 perdem o vermelho de "ativo" enquanto o mouse está em cima
- **Tela/estado:** Barra superior com `F10 Preto` ligado após clique do operador (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-12-aovivo-f10.png`.
- **Problema:** Ao clicar em `F10 Preto` com o mouse, o monitor Ao vivo exibe `TELA PRETA (F10)`, mas o botão `F10 Preto` continua cinza porque `.live-controls > .blank-btn:hover:not(:disabled)` tem especificidade `(0,4,0)` e sobrescreve `.live-controls > .blank-btn.on` `(0,3,0)`.
- **Correção concreta:** Em `app/src/styles.css:2942`, alterar o seletor de hover para `.live-controls > .blank-btn:not(.on):hover:not(:disabled)` (ou adicionar `.live-controls > .blank-btn.on:hover { background: var(--live); border-color: var(--live); color: #fff; }`).
- **Gravidade:** importante · **visto na tela**.

### 3. Modal Importar quebra a instrução do separador `---` em três linhas e deixa a Prévia sem moldura
- **Tela/estado:** Modal **Importar** (aba Letras → Importar, `1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-19-importar.png`.
- **Problema:** O texto `Ou cole o texto (várias letras: separe com uma linha ---)` quebra `---` e o parêntese `)` em linhas separadas por causa do layout do `<label>`/`<code>`, e a coluna direita ("Prévia do texto") fica sem caixa/contorno enquanto a do meio tem borda.
- **Correção concreta:** Em `app/src/components/ImportDialog.tsx:128` e `app/src/styles.css`, manter o texto de instrução num `<p>` ou `<span>` inline (não `flex-direction: column` direto sobre texto + `<code>`), e aplicar a mesma superfície/borda sutil (`border: 1px solid var(--line); border-radius: var(--r);`) na coluna de prévia.
- **Gravidade:** importante · **visto na tela**.

### 4. Editor de Tema corta checkboxes na base em 1366×768 e exibe `<input type="color">` nativo
- **Tela/estado:** Modal **Tema** (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-18-editor-tema.png`.
- **Problema:** Em `1366×768`, os checkboxes `Negrito`, `Itálico`, `MAIÚSCULAS`, `Sombra` na coluna esquerda ficam cortados pela metade na borda inferior sem indício claro de rolagem, e o seletor de `Cor` aparece como retângulo nativo cru do WebView2.
- **Correção concreta:** Em `app/src/styles.css:1904` (`.theme-editor`), dar `overflow-y: auto; min-height: 0; padding-right: 6px;` à coluna esquerda de controles (reduzindo ligeiramente o gap vertical) e estilizar `input[type="color"]` (remover borda/padding nativos com `::-webkit-color-swatch-wrapper { padding: 2px; }` e `border-radius: 6px`).
- **Gravidade:** importante · **visto na tela**.

### 5. Botão "Abrir projeção" em Configurações → Projeção estica por 100% da largura
- **Tela/estado:** Configurações → aba **Projeção** (`1366×768` e `1920×1080`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-15-config-projecao.png` (também `1920-04-config-projecao.png`).
- **Problema:** O botão azul `Abrir projeção` estica por toda a largura do conteúdo (~900 px) com ícone e texto colados à esquerda, criando um banner desproporcional abaixo dos dois cards de monitor.
- **Correção concreta:** Em `app/src/components/SettingsDialog.tsx:181` (ou na regra `.form > button` em `app/src/styles.css`), definir `align-self: flex-start; width: fit-content;` para o botão primário de abrir/mover projeção.
- **Gravidade:** importante · **visto na tela**.

### 6. Cabeçalho central de Letras em 1366×768 trunca o título cedo demais e derruba "Holyrics" para 2ª linha
- **Tela/estado:** Aba **Letras** com música aberta (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-01-letras.png`.
- **Problema:** Com 5 botões na barra de ações (`Projetar`, `Começar`, `Lista`, `Editar`, `Holyrics`), o título `Grandioso És Tu` corta em `Grandioso És ...` e o botão `Holyrics` cai sozinho para uma segunda linha desalinhada à direita.
- **Correção concreta:** Em `app/src/components/SlidesView.tsx` e `app/src/styles.css` (`.center-head`), reduzir ligeiramente o padding horizontal dos botões secundários da toolbar em `max-width: 1440px` ou permitir que a toolbar inteira fique numa linha compacta (ex.: ícone+tooltip em `Lista`/`Editar` abaixo de 1440 px) dando `min-width: 160px` ao título.
- **Gravidade:** importante · **visto na tela**.

### 7. Seletor de lista de reprodução no canto inferior direito fica cortado ("QUA, 02/12/")
- **Tela/estado:** Coluna direita, painel **Lista de reprodução** (`1366×768` e `1920×1080`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-01-letras.png` e `docs/rodada-1.7/issac/fotos/1920-01-letras.png`.
- **Problema:** Os 6 botões de ícone + divisor competem com o `<select>` do nome da lista na mesma linha de 360 px, truncando até a data curta (`QUA, 02/12,`) colada na seta do seletor.
- **Correção concreta:** Em `app/src/components/PlaylistPanel.tsx` e `app/src/styles.css`, diminuir `gap` e `padding` dos botões de ícone da barra da playlist (ex.: `24×24 px`, `gap: 2px`) e dar `min-width: 0; flex: 1 1 120px;` ao `<select>` com `padding-right: 22px` para não encostar na seta.
- **Gravidade:** importante · **visto na tela**.

---

## Acabamento

### 8. Toast flutua por cima da borda inferior de modais abertos
- **Tela/estado:** Qualquer modal aberto (Editar música, Configurações, Busca Global) logo após ação que dispara toast (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-02-editor-musica.png`, `docs/rodada-1.7/issac/fotos/1366-15-config-projecao.png`.
- **Problema:** `.toasts` (`z-index: 100`) sobrepõe a borda inferior e o rodapé dos modais (`z-index: 50`), criando ruído visual sobre o vidro do modal.
- **Correção concreta:** Em `app/src/styles.css:2002-2010`, posicionar `.toasts` no canto inferior direito (`right: 16px; left: auto; transform: none;`) ou reduzir a distância da base quando fora da área central do modal.
- **Gravidade:** acabamento · **visto na tela**.

### 9. Aba Textos vazia exibe ícone de nota musical no centro
- **Tela/estado:** Aba **Textos** sem texto selecionado (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-10-textos.png`.
- **Problema:** O estado vazio central de Textos reutiliza `SlidesView` com o ícone `music` (nota musical) e o texto "Escolha uma música ou texto à esquerda".
- **Correção concreta:** Em `app/src/components/SlidesView.tsx:20-26`, escolher o ícone e o texto conforme `tab === 'textos'` (`<Icon name="text" size={40} />` e "Escolha um texto à esquerda.").
- **Gravidade:** acabamento · **visto na tela**.

### 10. Placeholder da busca interna de Mensagens corta o atalho no meio em 1366×768
- **Tela/estado:** Aba **Mensagens** → leitor aberto (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-06-mensagens-leitor.png`.
- **Problema:** O placeholder `Procurar nesta mensagem: palavras, "frase" ou §número (Ctrl + Shift + F)` fica cortado em `(Ctrl + Shift +`.
- **Correção concreta:** Em `app/src/components/MessageReader.tsx`, encurtar o placeholder para `Procurar na mensagem ("frase" ou §nº)` e mostrar o atalho num `<kbd>` discreto à direita do campo (igual à busca geral).
- **Gravidade:** acabamento · **visto na tela**.

### 11. Campo "Pasta Imagens do Holyrics" fica espremido ao lado do rótulo longo
- **Tela/estado:** Configurações → aba **Holyrics** (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-15-config-holyrics.png`.
- **Problema:** O rótulo explicativo e o `<input>` do caminho dividem a mesma linha horizontal, reduzindo o campo de caminho a ~250 px e cortando o endereço da pasta.
- **Correção concreta:** Em `app/src/components/SettingsDialog.tsx` (aba `HolyricsTab`), colocar o campo de pasta em bloco vertical (`label` em cima, `input` com `width: 100%` embaixo), igual ao campo `Banco local (database-mensagens)` da aba Mensagens.
- **Gravidade:** acabamento · **visto na tela**.

### 12. Busca nas Configurações mantém a aba anterior destacada na barra lateral
- **Tela/estado:** Configurações com texto digitado em "Buscar opção" (`rodape`, `1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-16-config-busca-ok.png`.
- **Problema:** Enquanto os resultados da busca global de opções estão visíveis (vindos de `Projeção`), o botão `Créditos` continua com classe `.on` destacada na barra lateral esquerda.
- **Correção concreta:** Em `app/src/components/SettingsDialog.tsx:95`, aplicar `className={tab === id && !q.trim() ? 'on' : ''}` nos botões de `.settings-nav` enquanto houver busca ativa.
- **Gravidade:** acabamento · **visto na tela**.

### 13. Linha "Sincronizar automaticamente" em Configurações → Mensagens quebra o rótulo em duas linhas estreitas
- **Tela/estado:** Configurações → aba **Mensagens** (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-15-config-mensagens.png`.
- **Problema:** O `<b>Sincronizar automaticamente</b>` quebra em duas linhas à esquerda enquanto o texto explicativo `— ao abrir o programa…` corre em bloco à direita, gerando alinhamento irregular com o checkbox.
- **Correção concreta:** Em `app/src/components/SettingsDialog.tsx` (`MessagesTab`), manter `<b>Sincronizar automaticamente</b>` e a descrição no mesmo fluxo inline dentro de um `<span>` (ou `white-space: nowrap` no `<b>` com a descrição em `<small>` abaixo).
- **Gravidade:** acabamento · **visto na tela**.

### 14. Botão `×` de limpar atalho em Configurações → Atalhos está desalinhado e colado ao `+`
- **Tela/estado:** Configurações → aba **Atalhos** (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-15-config-atalhos.png`.
- **Problema:** O `×` sem borda fica deslocado para cima em relação aos chips de tecla e muito próximo do botão `+`.
- **Correção concreta:** Em `app/src/styles.css` (`.hotkey-row` / `.hk-clear`), alinhar verticalmente com `display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; margin-left: 4px;` e cor `--muted` com hover suave.
- **Gravidade:** acabamento · **visto na tela**.

### 15. Checkboxes nativos do WebView2 destoam do acabamento escuro/arredondado
- **Tela/estado:** Pesquisa de Mensagens, Configurações (Projeção, Bíblias, Mensagens, Holyrics) e tela de Boas-vindas (`1366×768`).
- **Foto:** `docs/rodada-1.7/issac/fotos/1366-09-mensagens-pesquisa.png`, `docs/rodada-1.7/issac/fotos/1366-22-welcome.png`.
- **Problema:** Os `input[type="checkbox"]` usam o desenho quadrado nativo azul/branco do WebView2, contrastando com o estilo arredondado e silencioso da reforma 5b (gosto visual do Isaac).
- **Correção concreta:** Em `app/src/styles.css`, aplicar `accent-color: var(--accent)` combinado com estilo customizado leve (`appearance: none; width: 15px; height: 15px; border-radius: 4px; border: 1px solid var(--line-3); background: var(--field);` + marca de check em `:checked`) para todos os checkboxes do app.
- **Gravidade:** acabamento · **visto na tela**.

PRONTO
