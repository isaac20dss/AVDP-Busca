# Rodada 1.7 — AVDP Busca (pedido do Isaac, 2026-12-01)

Maestro: Claude Desktop (de fora do canvas). Workspace Advisor: **AVDP Busca**.
Projeto: `C:\Users\User\Documents\Claude\Isaac\Advisor\01 - Projetos\AVDP Busca` (git, branch `main`, versão 1.6.0).
Leia antes: `LEIA-ME.md`, `README.md`, `docs/DESIGN.md`, e o `HANDOFF.md` (seções do que for mexer; seção 6 = testes).

**Estilo (até ordem contrária):** falas de andamento entre ferramentas em chinês clássico (文言) de 2 a 10 caracteres.
Pergunta, explicação, decisão, resultado e número em pt-BR curto e claro; aviso de segurança e ação sem volta em pt-BR
completo. Código, comandos, caminhos e erros exatos. Arquivo que fica em pt-BR normal.

## Regras para todos

- Foco do app: **prático**. É tela de trabalho ao vivo (culto): nada pode atrasar o operador. Não corte informação que o
  operador usa; reagrupe e esconda o raro.
- Não use elevação (RunAs/UAC/sudo), não tente sair da caixa. Bloqueio de permissão = pare e responda o erro.
- Não faça commit, push, tag nem release. Não publique nada. Mudanças ficam na árvore de trabalho para o Isaac revisar.
- Testes no app real **sempre** com `AVDP_DATA_DIR={pasta com cópia do banco}` e sem projetar na TV (HANDOFF seção 6).
  Holyrics: use o simulador dos `tools/flow4.mjs`, nunca o Holyrics real.
- Se o limite da conta acabar: grave o estado e a lista do que não rodou no seu `STATUS-{nome}.md` antes de parar.
- Entrega = arquivos no disco + linha final `PRONTO` (ou `PARCIAL: motivo`) no seu `STATUS-{nome}.md` nesta pasta
  (`docs/rodada-1.7/`), e resposta curta ao maestro com `advisor reply`.
- Gemini: imagens com `gemini-api image ...` (`%LOCALAPPDATA%\Programs\gemini-api\gemini-api.exe`; `--help`,
  `--dry-run`). Só conteúdo do AVDP (logo, mockup); nada de dado de cliente da MAXCOM.

## Divisão

| Dono | Tarefa | Onde grava |
|---|---|---|
| Claude MAXCOM | A, B, C, D, E (código do app) | `app/` + `docs/rodada-1.7/STATUS-claude.md` |
| Antigravity Issac | F — 5 mockups da logo (lupa + águia) | `docs/rodada-1.7/logo/` + `STATUS-issac.md` |
| Antigravity Caqui | G — 3 mockups de design alternativo | `docs/rodada-1.7/design/` + `STATUS-caqui.md` |

Os Antigravity **não editam** `app/` (o Claude MAXCOM está mexendo lá).

---

## A. Velocidade da projeção (Claude MAXCOM, skill `/otimizar-projetos`)

"Melhorar a velocidade que ele manda para a tela a projeção." Medir antes/depois (régua com número, máquina sem outra
carga pesada; refazer o número final com a máquina livre). Caminhos a medir: clique/tecla → slide na janela de projeção;
e modo Holyrics: `projection-painted` → `holyrics_show_capture` (`app/src-tauri/src/lib.rs:1001`, foto JPEG por
`capture.rs` → arquivo → `ShowImage`). Achar onde o tempo vai (espera de fonte/fit, rAF duplo, foto, escrita, chamada
HTTP) e cortar sem perder a fidelidade (slide no telão igual à prévia). Conferir que o cenário rodou antes de guardar
cada número.

## B. Imagens não podem ficar guardadas (Claude MAXCOM)

Hoje o modo Holyrics grava `{aba Imagens do Holyrics}\AVDP ao vivo\slide-*.jpg` e **mantém as 3 últimas**. O Isaac quer:
gerar → projetar → apagar, sem gastar armazenamento. Fazer: apagar a anterior assim que a nova estiver no telão (a que
está no ar pode ter de existir enquanto o Holyrics a mostra — conferir no simulador/documentação da API o que o
`ShowImage` precisa), limpar a pasta inteira ao sair do modo Holyrics, ao fechar o app e ao abrir (sobras de queda).
Varrer o resto do app e do plugin (`app/avdp-consulta/`) atrás de qualquer outra imagem temporária que fique no disco
(fora os fundos dos temas, que são do usuário). Relatar o que achou.

## C. Trecho (Claude MAXCOM) — `app/src/components/MessageReader.tsx`, `app/src/lib/slides.ts`

1. **Mostrar o que vai ser passado:** com o trecho escolhido, mostrar a prévia dos slides do trecho (miniaturas ou lista
   com o texto de cada slide), não só o começo/fim na barra.
2. **Selecionar o texto já aplica:** se o Isaac selecionar o texto com o mouse (arrastar/seleção nativa, inclusive
   pegando vários parágrafos), o trecho vira essa seleção sozinho, na palavra inteira, sem clicar em "Trecho" antes.
3. **Colchete/parênteses/chaves não ficam sozinhos:** ao dividir em slides (por tamanho e parágrafo), se um slide
   novo começaria só com o fechamento (`]`, `)`, `}`, `»`, aspas de fechamento, com ou sem pontuação colada) — o
   abre, a frase inteira e só o fecha do outro lado —, esse fechamento volta para o slide anterior, sem dividir.
   Se o fechamento está no slide seguinte **com mais palavras antes dele**, deixa como está (a divisão é por tamanho
   e parágrafo). Vale para mensagem, trecho, texto e música se usam o mesmo divisor. Teste automático cobrindo os casos.

## D. Créditos e logo do Isaac (Claude MAXCOM) — obrigatório

Aba **Créditos** (ou Sobre) nas Configurações, forma completa: lockup `;}` + nome, "Desenvolvido por Isaac dos Santos
Silva", link `@isaac.dss` (https://instagram.com/isaac.dss, aberto no navegador do sistema) e créditos de terceiros com
licença conferida (bibliotecas, fontes, Bíblias livres). Kit: `C:\Users\User\Documents\Claude\Isaac\Logo` (`README.md`,
`DESIGN.md`, `brand.json`, SVGs em `01-svg-producao/`, código em `05-codigo-dev/IsaacBrandMark.tsx`,
`credits-footer.html`). Usar a geometria do kit, nunca redesenhar `;}` nem o nome. Cor: `;` e nome na cor do texto do
tema; `}` na cor de acento **do AVDP**, claro e escuro pelos tokens do app. Discreto. Referência pronta: MaxNest
(`MaxNest2/apps/desktop/src/components/brand/IsaacSignature.tsx` e `CreditsPanel.tsx`; procure a pasta em
`C:\Users\User\Documents\Claude`). Portão: `grep -ri "isaac.dss" app/src` acha ocorrência que aparece na tela.

## E. Motion, UI/UX e Configurações (Claude MAXCOM, skill `/design-combo`)

Depois de A–D. Animações e transições curtas que ajudem (nunca atrasem a projeção nem o telão), melhorias de UI/UX que
facilitem o operador, e redesenho das **Configurações** (`SettingsDialog.tsx`, 904 linhas: agrupar, busca de opção,
hierarquia clara). Respeitar `docs/DESIGN.md`. Tela de trabalho: manter o que o operador usa. Conferir na tela real
(foto antes/depois) e rodar os testes existentes.

**Verificação de A–E:** `cd app && npx tsc -b && npm run build`, `cd app/src-tauri && cargo test --lib`, e os
`tools/flow*.mjs` que cobrem a área mexida. Número de desempenho antes/depois no STATUS.

---

## F. 5 mockups da logo do AVDP Busca (Antigravity Issac)

Manter a ideia de **lupa + águia** (logo atual: `app/public/logo.svg`, ícones em `app/src-tauri/icons/`). Cinco direções
diferentes entre si (ex.: águia dentro da lente; lente como olho da águia; asa formando o cabo; monoline; emblema),
cada uma legível em 16 px (ícone de janela) e em grande. Entregar por direção: SVG vetorial limpo (`logo-{n}-{nome}.svg`),
PNG 1024 e prévia em 32/64 px, claro e escuro. Pode usar `gemini-api image` para explorar, mas a entrega final é SVG.
Uma página `docs/rodada-1.7/logo/index.html` lado a lado, com uma linha do porquê de cada uma. Skill `make-logo` se ajudar.

## G. 3 mockups de design alternativo do app (Antigravity Caqui)

Três direções visuais diferentes que o Isaac aplicaria ao app inteiro, para decidir se troca tudo. **Foco: prático** —
operador ao vivo, leitura rápida, poucos cliques. Base: as telas atuais (fotos em `docs/gauntlet-r5/*.png`, CSS em
`app/src/styles.css`, `docs/DESIGN.md`). Cada direção: HTML estático da tela principal (busca + prévia + ao vivo +
lista) e das Configurações, com nota curta (paleta, tipografia, densidade, o que melhora na prática). Grave em
`docs/rodada-1.7/design/{1,2,3}-{nome}/` + `index.html` comparando. Imagens com `gemini-api` só se precisar. Rodapé
com o crédito mínimo `;}` Desenvolvido por isaac.dss · @isaac.dss (kit em `C:\Users\User\Documents\Claude\Isaac\Logo`).
