# Briefs dos críticos — rodada 1.7 (noite de 2026-12-02)

O Isaac está dormindo e pediu: "passe 2 rodadas de crítico, uma de visual em todas as abas e coisas possíveis, outra de uso
em todas as coisas e usos possíveis". Não pergunte nada; decida e registre.

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.

## Regras comuns
- **Não edite `app/`** (o Claude MAXCOM aplica). Scripts e fotos seus ficam na sua pasta em `docs/rodada-1.7/`.
- **Rodar o app:** só o build que o Claude MAXCOM deixou (`app/src-tauri/target/release/avdp-busca.exe`; o caminho exato está
  na última linha `ETAPA:` de `docs/rodada-1.7/STATUS-claude.md`). Antes, leia `HANDOFF.md` seção 6 e `README.md` "Testes".
  - Dados: copie `%APPDATA%\br.avdp.busca\` inteiro para uma pasta sua (ex.: `docs/rodada-1.7/{seu-nome}/dados/`) e abra com
    `AVDP_DATA_DIR` apontando para ela. Nunca use nem altere o banco real.
  - Controle: `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222` e CDP (`app/tools/cdp.mjs` e os
    `app/tools/flow*.mjs` mostram como achar a página e clicar). Fotos por CDP (`Page.captureScreenshot`).
  - **Telão:** não projete em monitor externo (se houver um, escolha "Em janela"/teste local antes de projetar). Holyrics:
    nunca o real; use o simulador do `app/tools/flow4.mjs`. Nada na pasta real de imagens do Holyrics.
  - O app abre **uma instância só**: ao terminar, **feche o AVDP** (todas as janelas e o processo).
- Sem elevação (RunAs/UAC); bloqueio de permissão = pare e responda o erro. Sem commit/push.
- Cada achado: **tela/estado**, **foto** (caminho), **o problema** em uma frase, **a correção concreta** (o que mudar e onde,
  com `arquivo:linha` quando souber), **gravidade** (bloqueante / importante / acabamento) e se foi **visto na tela** ou é
  **suspeita**. No máximo 30 achados, ordenados por gravidade. Termine o arquivo com `PRONTO` e responda ao maestro com
  `advisor reply` curto (quantos por gravidade).
- Se o limite da conta acabar: grave o que já tem, a lista do que não viu e `PARCIAL: motivo`.

## Rodada 1 — Crítico VISUAL (Antigravity Issac) → `docs/rodada-1.7/CRITICO-VISUAL.md`
Percorra e fotografe **todas** as abas, painéis, janelas e estados: Letras, Bíblia (com Favoritos/Histórico, comparação,
trecho), Mensagens (lista, pesquisa com Selos/Eras, leitor, trecho com a prévia, comparação de traduções), Textos, Mídia,
lista de reprodução, painel Ao vivo/prévia, barra superior (F8/F9/F10/Esc), busca global (Ctrl+K), Configurações (cada aba,
com a busca de opção), Créditos, editores (música, texto, tema), importação, perguntas (Confirm), avisos (toast), estados
vazios, carregando e erro, tela de boas-vindas, tela de palco. Em 1366×768 e 1920×1080, e nos temas claro e escuro se o app
tiver os dois.
Critério: o design acabou de ser reformado contra "AI slop" (veja o que mudou no `STATUS-claude.md`, item 5b). Julgue com o
gosto do Isaac (`GOSTOS.md`; `C:\Users\User\Meu Drive\11-Inteligência Artificial\11.01 - Segundo Cérebro\11.01.01 -
Obsidian\Obsidian MAXCOM\wiki\preferencias\gosto-visual-sites.md`) e as regras anti-slop (skills `design-combo`, `unslop`,
`tapa-de-ux`): cara genérica de IA, hierarquia, alinhamento, espaçamento, tipografia, contraste, peças nativas sem tema
(barra de rolagem, select, campo de data, menu), cortes e sobreposições, coerência entre abas. Paleta e logo são fixas: não
sugira trocar. Tela de trabalho ao vivo: densidade deliberada não é defeito.

## Rodada 2 — Crítico de USO (Antigravity Caqui) → `docs/rodada-1.7/CRITICO-USO.md`
Use **todas** as funções como um operador num culto, ponta a ponta: buscar (música, versículo `1co 13:4-7`, mensagem por
frase/código `65-1127B`/sintaxe `"anjo luz"~5`, `-excluir`, `OU`), projetar e navegar (setas, clique, Ctrl+clique e Shift+clique
na Bíblia), F8/F9/F10/Esc e o "Retomar", lista de reprodução (adicionar de cada aba, reordenar, tirar, desfazer/refazer,
exportar e importar `.avdpfila`, enviar ao Holyrics simulado), Trecho (clicando e selecionando com o mouse; colchetes),
favoritos/histórico, Ctrl+B e Ctrl+Alt+1/2/3, temas (trocar, editar, fonte), editores (criar, editar, salvar, fechar com
alteração), importações (música por texto colado; Bíblia de arquivo de teste), Configurações (cada opção muda o que diz),
tela de palco (Ctrl+Shift+O), modo Holyrics (simulado), atalhos de teclado, mudar de aba no meio da projeção. Cronometre os
caminhos principais (tecla → slide no ar). Procure: erro, travamento, ação que não faz o que diz, passo a mais, risco de
projetar a coisa errada ou perder trabalho, mensagem confusa. Escreva o roteiro como script reaproveitável em
`docs/rodada-1.7/caqui/critico-uso.mjs`.
