# Crítico de Beleza — Janelas por Cima (`AVDP Busca 1.7.0`)

Escopo: tudo o que abre por cima da janela principal — **Configurações** (cada aba), **Créditos**, **editores** (música, texto, tema), **Importar**, **perguntas (`Confirm`)**, **avisos (`Toasts`)**, **tela de palco (`Stage`)** e **seletor de monitor**.
Foco: **oportunidades de beleza e acabamento** alinhadas ao gosto do Isaac (`GOSTOS.md` + `gosto-visual-sites.md`: vidro escuro com profundidade e borda de luz sutil, superfícies arredondadas e calmas, painéis densos bem acabados, fluidez, `tabular-nums`, cara própria sem parecer template de IA), sem alterar paleta, logo, telão ou atalhos, e sem repetir o que já está em execução no `BRIEF-ERAS-PAGINA.md`.

---

## Impacto alto

### 1. Janelas de vidro com borda de luz superior (especular) e sombra em camadas
- **Tela:** Todas as janelas modais e diálogos (`Configurações`, `Tema`, `Importar`, `Editores`, `Confirm`)
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-projecao.png` e `docs/rodada-1.7/caqui/shots/02-editor-descartar.png`
- **O que pode ficar mais bonito:** As janelas já têm vidro translúcido, mas a borda uniforme e a sombra única deixam o vidro meio plano — um fio de luz superior de 1 px e sombra em duas camadas dão a sensação tátil de "liquid glass" escuro.
- **Mudança concreta:** Em `app/src/styles.css` nos blocos `.modal` (`:1412` / reforma 5b) e `.ask` (`:2026`), aplicar:
  ```css
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #fff 9%, transparent),
    0 24px 60px rgba(0, 0, 0, 0.55),
    0 2px 10px rgba(0, 0, 0, 0.35);
  border: 1px solid color-mix(in srgb, #fff 10%, var(--border));
  ```
- **Ganho:** Eleva instantaneamente todas as janelas por cima com profundidade real de vidro polido, direto no gosto do Isaac ("arredondado, translúcido, liquid glass, escuro").
- **Impacto:** alto

### 2. Aba Créditos: aura radial sutil atrás do lockup `;}` para o Isaac ser realmente o palco da página
- **Tela:** Configurações → Créditos
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-creditos.png`
- **O que pode ficar mais bonito:** O lockup `;}` `isaac.dss` já tem ótima escala e presença, mas repousa sobre um retângulo chapado; uma luz radial azul muito suave nascendo atrás da marca (efeito que vira fundo, sem card em volta) dá presença de assinatura autoral.
- **Mudança concreta:** Em `app/src/styles.css` (`.credits-hero`, `:1718`), adicionar um fundo radial contido na cor `--accent` da paleta e melhorar o contraste/respiro do botão `@isaac.dss`:
  ```css
  .credits-hero {
    background: radial-gradient(420px 180px at 50% 34%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 72%);
    padding: 36px 20px 30px;
  }
  .credits-ig {
    background: color-mix(in srgb, var(--accent) 10%, var(--panel2));
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 10%, transparent);
    transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease;
  }
  .credits-ig:hover { transform: translateY(-1px); background: color-mix(in srgb, var(--accent) 18%, var(--panel2)); }
  ```
- **Ganho:** Casa perfeitamente com o gosto do Isaac ("efeito que vira fundo", "a própria marca como personagem", vidro escuro com profundidade) sem adicionar nenhum enfeite solto.
- **Impacto:** alto

### 3. Cards de seleção de monitor (`Projeção`) com miniatura proporcional de tela e selo de ativo
- **Tela:** Configurações → Projeção ("Tela do público" e "Tela de palco")
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-projecao.png`
- **O que pode ficar mais bonito:** Os dois cards (`Em janela` e `Principal 1920×1080`) parecem botões grandes iguais; dar a cada card uma moldura 16:9 sutil no topo com ponto indicador de selecionado e `tabular-nums` na resolução transforma a escolha de monitor numa peça de produto de áudio/vídeo.
- **Mudança concreta:** Em `app/src/styles.css` (`.monitor`, `:1879` e `.monitor.on`, `:1886`):
  ```css
  .monitor {
    border-radius: 12px;
    background: color-mix(in srgb, var(--panel2) 72%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 5%, transparent);
    font-variant-numeric: tabular-nums;
  }
  .monitor.on {
    background: color-mix(in srgb, var(--accent) 14%, var(--panel2));
    border-color: color-mix(in srgb, var(--accent) 75%, #fff 10%);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent), 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent);
  }
  ```
- **Ganho:** O operador bate o olho e distingue na hora qual tela está ativa, com estética de painel escuro denso bem acabado.
- **Impacto:** alto

### 4. Cards de KPI em `Configurações → Mensagens` com hierarquia numérica de painel profissional
- **Tela:** Configurações → Mensagens (topo com `1.310`, `737`, `184`, `305.339`)
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-mensagens.png`
- **O que pode ficar mais bonito:** Os 4 cards de estatística já têm ótimo layout em grade, mas os números ficam em caixa escura quase sem separação do fundo; dar um fio de luz superior, `tabular-nums`, tracking levemente negativo nos números (`-0.02em`) e um destaque sutil no card principal (`305.339 parágrafos pesquisáveis`) traz exatamente a cara dos dashboards que o Isaac aprovou.
- **Mudança concreta:** Em `app/src/styles.css` nos cards de estatística de Mensagens (`.stat-card` / `.stats > div`):
  ```css
  border-radius: 11px;
  border: 1px solid color-mix(in srgb, #fff 7%, var(--border));
  background: linear-gradient(180deg, color-mix(in srgb, var(--panel2) 85%, transparent), color-mix(in srgb, var(--bg) 60%, transparent));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 6%, transparent);
  ```
  E nos números: `font-size: 22px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums;`.
- **Ganho:** Remete diretamente às referências de "painel escuro, denso e calmo com KPI limpo por card" em `gosto-visual-sites.md`.
- **Impacto:** alto

### 5. Prévia vazia dos editores (`Novo texto` / `Nova música`) com moldura convidativa em vez de vazio preto
- **Tela:** Editor de Texto (`Novo texto`) e Editor de Música (`Nova música`)
- **Foto:** `docs/rodada-1.7/fotos/design/depois-editor-texto.png`
- **O que pode ficar mais bonito:** Metade direita da janela inteira fica um vazio escuro com apenas `0 slides` solto no canto esquerdo; dar à coluna `.editor-preview` um painel suave com borda sutil e um estado vazio centralizado com silhueta de card 16:9 faz a janela parecer completa já ao abrir.
- **Mudança concreta:** Em `app/src/styles.css` (`.editor-preview`, `:1509`) envolver a coluna em superfície arredondada (`background: color-mix(in srgb, var(--bg) 55%, transparent); border: 1px solid var(--border); border-radius: 12px; padding: 14px;`), e em `TextEditor.tsx` / `SongEditor.tsx` mostrar um mini placeholder centralizado quando `slides.length === 0` ("Os slides aparecem aqui conforme você escreve").
- **Ganho:** Elimina a sensação de "meia tela vazia" e equilibra o peso visual das duas colunas do editor.
- **Impacto:** alto

### 6. Tela de palco (`Stage`) com barra superior em vidro escuro e relógio tabular mais legível à distância
- **Tela:** Tela de palco / retorno (`Ctrl+Shift+O`)
- **Foto:** `docs/rodada-1.7/caqui/shots/12-tela-palco.png`
- **O que pode ficar mais bonito:** A tela de palco é limpa e funcional, mas as duas linhas divisórias secas (`border-bottom` / `border-top` cinza duro) e o rótulo `A SEGUIR` colado no texto dão cara de protótipo; transformar a barra superior e o rodapé "A seguir" em faixas translúcidas suaves com selo arredondado para `A SEGUIR` e `tabular-nums` no relógio deixa o retorno com cara de software profissional de palco.
- **Mudança concreta:** Em `app/src/styles.css` nas regras `.stage-top`, `.st-clock` e `.stage-next` (usadas por `Stage.tsx:38-52`):
  - `.stage-top`: `background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.07); padding: 14px 24px;`
  - `.st-clock`: `font-variant-numeric: tabular-nums; letter-spacing: -0.02em;`
  - `.stage-next`: `background: rgba(255,255,255,0.03); border-top: 1px solid rgba(255,255,255,0.07); padding: 14px 24px; gap: 14px;` com `.stage-next b` em pílula discreta (`padding: 3px 8px; border-radius: 6px; background: color-mix(in srgb, #f59e0b 16%, transparent);`).
- **Ganho:** Mantém 100% do contraste preto de palco para o pregador, mas com acabamento visual digno da 1.7.0.
- **Impacto:** alto

---

## Impacto médio

### 7. Teclas de atalho (`.keycap`) em `Configurações → Atalhos` com aspecto tátil de tecla física
- **Tela:** Configurações → Atalhos
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-atalhos.png`
- **O que pode ficar mais bonito:** As teclas (`Ctrl + →`, `F8`, `Enter`) hoje parecem pílulas planas; dar uma base inferior de 2 px (`box-shadow: inset 0 -2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)`), largura mínima consistente e fonte monoespaçada deixa a tabela de atalhos deliciosa de escanear.
- **Mudança concreta:** Em `app/src/styles.css` (`.keycap`, `:2187`):
  ```css
  .keycap {
    min-width: 30px;
    border-radius: 7px;
    background: linear-gradient(180deg, var(--panel2), color-mix(in srgb, var(--bg) 60%, var(--panel2)));
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 8%, transparent), inset 0 -2px 0 rgba(0, 0, 0, 0.42);
    font-variant-numeric: tabular-nums;
  }
  ```
- **Ganho:** Contraste tátil claro entre "tecla clicável" e o rótulo da ação, elevando uma das abas mais densas das Configurações.
- **Impacto:** médio

### 8. Zona de soltar arquivos (`.dropzone`) no `Importar` com resposta visual viva e chips de formato
- **Tela:** Modal `Importar`
- **Foto:** `docs/rodada-1.7/fotos/design/depois-importar.png`
- **O que pode ficar mais bonito:** A lista de formatos (`PDF · Word (.docx) · PowerPoint…`) está em texto corrido miúdo dentro de uma caixa tracejada dura; suavizar o tracejado, adicionar fundo levemente elevado no hover/drag e alinhar o ícone dentro de um medalhão circular translúcido deixa a janela bem mais refinada.
- **Mudança concreta:** Em `app/src/styles.css` (`.dropzone`, `:1544` e `.dropzone.over`, `:1558`):
  ```css
  .dropzone {
    border-radius: 12px;
    border: 1.5px dashed color-mix(in srgb, var(--border) 90%, #fff 10%);
    background: color-mix(in srgb, var(--bg) 48%, transparent);
    transition: border-color 140ms ease, background-color 140ms ease, transform 140ms ease;
  }
  .dropzone:hover, .dropzone.over {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 10%, var(--bg));
  }
  ```
- **Ganho:** Mais polimento e resposta imediata no hover/arrasto sem perder a densidade compacta das 3 colunas.
- **Impacto:** médio

### 9. Aba `Bíblias`: alinhar contagens (`31.102 vers.`) com `tabular-nums` e transformar sigla (`ACF`, `KJA`, `NVI`) em pílula
- **Tela:** Configurações → Bíblias
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-biblias.png`
- **O que pode ficar mais bonito:** Na tabela de Bíblias instaladas e livres, as siglas (`ACF`, `BLIVRE`, `NBV-O`) e a coluna `31.102 vers.` ganham muito ritmo visual se as siglas vierem num badge fixo discreto e os números alinhados à direita com `tabular-nums`, além de hover suave na linha inteira.
- **Mudança concreta:** Em `app/src/styles.css` nas linhas da tabela de Bíblias (`SettingsDialog.tsx`), aplicar `font-variant-numeric: tabular-nums; text-align: right;` na coluna de versículos, `border-radius: 6px; padding: 2px 7px; background: var(--panel2); font-size: 11.5px;` na sigla e `tr:hover td { background: color-mix(in srgb, #fff 3%, transparent); }`.
- **Ganho:** Ritmo de leitura limpo de "grade intocável" e escaneabilidade imediata das versões do `Ctrl+B`.
- **Impacto:** médio

### 10. Editor de Tema: moldura de monitor na prévia 16:9 com cantos arredondados e legenda discreta
- **Tela:** Modal `Tema`
- **Foto:** `docs/rodada-1.7/fotos/design/depois-tema.png`
- **O que pode ficar mais bonito:** A prévia 16:9 à direita tem cantos secos quase colados no textarea de exemplo abaixo; arredondar a moldura da prévia (`border-radius: 12px`), dar uma borda fina de vidro (`1px solid rgba(255,255,255,0.12)`) e separar o campo de texto de exemplo com `gap: 12px` e rótulo sutil `"Texto de teste"` dá cara de estúdio.
- **Mudança concreta:** Em `app/src/styles.css` no contêiner da prévia do `ThemeEditor` (`.theme-preview .stage`): `border-radius: 12px; border: 1px solid color-mix(in srgb, #fff 12%, var(--border)); box-shadow: 0 12px 32px rgba(0,0,0,0.4);` (mantendo `.stage.full` do telão real 100% intocado).
- **Ganho:** A prévia vira uma peça de destaque dentro do editor, coerente com os monitores arredondados do painel direito.
- **Impacto:** médio

### 11. Diálogo `Confirm` (`AskHost`): ícone contextual discreto e hierarquia clara entre mensagem e consequência
- **Tela:** Perguntas de confirmação (`Descartar alterações?`, `Enviar para o Holyrics?`, `Excluir lista?`)
- **Foto:** `docs/rodada-1.7/caqui/shots/02-editor-descartar.png` e `docs/rodada-1.7/caqui/shots/07-holyrics-export-confirm.png`
- **O que pode ficar mais bonito:** Em `07-holyrics-export-confirm.png`, a pergunta e o destino (`Vai para a programação aberta…`) têm exatamente o mesmo peso e cor; destacar a 1ª linha como título (`15px`, `font-weight: 600`, `--text`) e a 2ª linha como detalhe secundário (`13px`, `--muted`) deixa o diálogo muito mais elegante e rápido de ler.
- **Mudança concreta:** Em `app/src/components/Confirm.tsx:69` (separar por `\n\n` em título `<p className="ask-title">` + corpo `<p className="ask-sub">`) e em `app/src/styles.css` (`.ask`, `:2026`): `padding: 20px 22px; border-radius: 16px;` com `.ask-title { font-size: 14.5px; font-weight: 600; color: var(--text); }` e `.ask-sub { font-size: 13px; color: var(--muted); }`.
- **Ganho:** Diálogo limpo, calmo e imediato de ler sob pressão no culto.
- **Impacto:** médio

### 12. Avisos (`Toasts`) em vidro mais refinado com linha de acento lateral por estado (ok / erro / info)
- **Tela:** Avisos flutuantes (`Toasts`) sobre a janela principal e sobre modais
- **Foto:** `docs/rodada-1.7/caqui/shots/06-lista-desfazer-toast.png` e `docs/rodada-1.7/caqui/shots/07-holyrics-export-confirm.png`
- **O que pode ficar mais bonito:** Hoje o toast de sucesso (`ok`) usa borda verde inteira em volta da caixa toda, que pesa um pouco no vidro escuro; trocar a borda toda colorida por vidro neutro + ponto ou filete esquerdo de 3 px em `--ok` / `--live` / `--accent` fica muito mais sofisticado e discreto.
- **Mudança concreta:** Em `app/src/styles.css` (`.toast`, `:2054`, `.toast.ok`, `:2072`, `.toast.error`, `:2075`):
  ```css
  .toast {
    border: 1px solid color-mix(in srgb, #fff 10%, var(--border));
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 8%, transparent), 0 12px 32px rgba(0, 0, 0, 0.45);
    border-left-width: 3px;
  }
  .toast.ok { border-left-color: var(--ok); }
  .toast.error { border-left-color: var(--live); }
  ```
- **Ganho:** Reduz ruído visual colorido sem perder a leitura instantânea de sucesso vs erro.
- **Impacto:** médio

### 13. Aba `Sobre`: cartões compactos de caminhos com botão "Copiar" em 1 clique e selo de versão
- **Tela:** Configurações → Sobre
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-sobre.png`
- **O que pode ficar mais bonito:** Os caminhos `Dados: C:\Users\...` e `Banco: C:\Users\...` aparecem como texto corrido longo; colocá-los num bloco de metadados com fonte monoespaçada, `AVDP Busca` + pílula `v1.7.0` ao lado do logo e um botão discreto para copiar o caminho deixa a aba com acabamento de produto maduro.
- **Mudança concreta:** Em `SettingsDialog.tsx` (`AboutTab`) + `app/src/styles.css`: cabeçalho com logo `28px` + `AVDP Busca` + badge `1.7.0`, e bloco `.about-paths` com `background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; font-family: ui-monospace, Consolas, monospace; font-size: 12px;`.
- **Ganho:** Transforma a aba mais crua das Configurações numa tela coesa com a aba Créditos logo abaixo dela.
- **Impacto:** médio

---

## Impacto sutil

### 14. Aba `Holyrics`: agrupar `Endereço`, `Porta` e `Token` num bloco de conexão com selo de status
- **Tela:** Configurações → Holyrics
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-holyrics.png`
- **O que pode ficar mais bonito:** Os três campos (`Endereço`, `Porta`, `Token`) dividem largura igual (1/3 cada), deixando `Porta` (`8091`) enorme e `Token` apertado; ajustar o grid para `1.2fr 100px 1.8fr` e colocar `Porta` em `tabular-nums` equilibra as proporções na hora.
- **Mudança concreta:** Em `app/src/styles.css` (`.row3` dentro da aba Holyrics): `grid-template-columns: 1.2fr 96px 1.8fr; gap: 10px;` e no campo da pasta de imagens um botão discreto de pasta ao lado do input.
- **Ganho:** Proporção fiel ao tamanho real de cada dado — menos espaço morto e mais espaço para o token.
- **Impacto:** sutil

### 15. Aba `Créditos` — lista de terceiros em duas colunas limpas e menos densa de texto corrido
- **Tela:** Configurações → Créditos (metade inferior)
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-creditos.png`
- **O que pode ficar mais bonito:** A lista de licenças de terceiros atravessa quase 800 px de ponta a ponta (nome na extrema esquerda e `MIT` na extrema direita, difícil ligar os dois com o olho); adicionar uma linha pontilhada muito sutil ou um leve hover na linha inteira guia o olhar sem pesar.
- **Mudança concreta:** Em `app/src/styles.css` (`.credits-list li`, `:1778`): `padding: 5px 8px; border-radius: 6px; transition: background-color 120ms ease;` + `.credits-list li:hover { background: color-mix(in srgb, #fff 3%, transparent); }`, mantendo `font-size: 11.5px` e a cor discreta para não competir com o bloco do Isaac no topo.
- **Ganho:** Mantém o Isaac como foco absoluto da aba e deixa o rodapé técnico ainda mais polido.
- **Impacto:** sutil

### 16. Seletor de monitor (`.monitor-select`) na barra superior com seta customizada e largura mais estável
- **Tela:** Barra superior → seletor `Em janela / Monitor`
- **Foto:** `docs/rodada-1.7/caqui/shots/04-biblia-trecho.png`
- **O que pode ficar mais bonito:** O `<select className="monitor-select">` ainda tem largura meio folgada quando exibe `"Em janela"`, deixando um vazio interno à direita do texto; ajustar o `padding-right` e uma seta SVG fina coerente com os ícones do app elimina o aspecto de select genérico.
- **Mudança concreta:** Em `app/src/styles.css` (`.monitor-select`, `:537`): `min-width: 116px; max-width: 176px; border-radius: 8px; transition: border-color 140ms ease, background-color 140ms ease;` com `border-color: color-mix(in srgb, #fff 8%, var(--border))` no hover.
- **Ganho:** Integra o seletor de monitor ao mesmo nível de acabamento dos botões ao lado dele.
- **Impacto:** sutil

### 17. Chips de rodapé (`§`, `¶`, `nº`, `#`, `par.`) em `Configurações → Projeção` com estado ativo destacado
- **Tela:** Configurações → Projeção (bloco "Rodapé das mensagens")
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-projecao.png`
- **O que pode ficar mais bonito:** Os botões de símbolo (`§`, `¶`, `nº`, `#`, `par.`, `sem símbolo`) aparecem todos iguais, mesmo quando `par.` está atualmente em uso no campo acima; acender o chip correspondente ao símbolo atual no modelo (`className="on"`) e colocar o `Exemplo:` dentro de uma pílula de prévia escura deixa a personalização do rodapé muito mais gostosa de usar.
- **Mudança concreta:** Em `SettingsDialog.tsx` (`FooterEditor`), comparar o símbolo atual do template para marcar o botão ativo com `.on` (`background: color-mix(in srgb, var(--accent) 18%, var(--panel2)); border-color: var(--accent); color: var(--text);`), e estilizar o exemplo em `background: var(--bg); padding: 4px 10px; border-radius: 6px; border: 1px solid var(--border);`.
- **Ganho:** Feedback imediato de qual formato está ativo e prévia visual limpa do rodapé que vai para o telão.
- **Impacto:** sutil

### 18. Barra de rolagem fina translúcida dentro dos modais (`Configurações`, `Tema`, `Importar`)
- **Tela:** Todas as janelas roláveis (`Configurações`, `Tema`, `Importar`, `Editores`)
- **Foto:** `docs/rodada-1.7/fotos/design/depois-config-projecao.png` e `docs/rodada-1.7/fotos/design/depois-config-creditos.png`
- **O que pode ficar mais bonito:** A barra de rolagem à direita dos modais tem largura e contraste um pouco marcados sobre o fundo de vidro; afiná-la para 6 px com `thumb` translúcido que só acende no hover reduz a distração lateral.
- **Mudança concreta:** Em `app/src/styles.css` para `.modal-body::-webkit-scrollbar` e `.settings-body::-webkit-scrollbar`:
  ```css
  width: 6px;
  ```
  e `::-webkit-scrollbar-thumb { background: color-mix(in srgb, #fff 14%, transparent); border-radius: 99px; }` / `:hover { background: color-mix(in srgb, #fff 26%, transparent); }`.
- **Ganho:** Reforça a leveza e a limpeza visual dos painéis escuros arredondados.
- **Impacto:** sutil

PRONTO
