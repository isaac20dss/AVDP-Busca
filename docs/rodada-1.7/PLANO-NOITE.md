# Plano da noite — Claude MAXCOM (2026-12-02)

O Isaac foi dormir: "continue fazendo todas as alterações e aplicações e adiantamentos que conseguir sem fazer perguntas,
aplique todas as melhorias que achar necessário". Não pergunte nada a ninguém: decida pelo que é mais prático para o
operador ao vivo e registre a decisão no `STATUS-claude.md`.

Continua valendo: **paleta atual** (Isaac: "combina com o Holyrics"; as 3 direções de `design/` não viram paleta),
**logo do app intocada** (`app/public/logo.svg`, `favicon.svg`, `app/src-tauri/icons/`; as pastas `logo/` e `logo-v2/` foram
descartadas), sem commit/push/tag/release/publicação, sem elevação, testes com `AVDP_DATA_DIR` e Holyrics simulado (nunca
gravar na pasta real de imagens do Holyrics). A foto `C:\Holyrics\...\AVDP ao vivo\slide-2940-46.jpg` já foi para a Lixeira.

Ao fim de cada item: uma linha no `STATUS-claude.md` com a prova e `advisor reply` curto. Se o limite da conta acabar,
grave o estado e o que falta antes de parar. Termine o STATUS com `PRONTO` ou `PARCIAL: motivo`.

## 1. Créditos com o Isaac em destaque
Pedido: "nos créditos aumente os créditos sobre mim e minha logo, ela não está destacada, o foco sou eu". Na aba Créditos o
Isaac é o protagonista: lockup do kit grande e no topo (bem maior que hoje, com respiro), "Desenvolvido por Isaac dos Santos
Silva" com peso de título, `@isaac.dss` como botão visível; terceiros descem para uma seção menor e discreta embaixo.
Geometria do kit intocada; `;` e nome em `currentColor`, `}` no `--accent`. Fora da aba Créditos nada muda. Foto antes/depois.

## 2. Eras com "pág.", Mensagens com "par."
Pedido: "quero que nas eras apareça pág ao invés de par. mas nas mensagens apareça par. veja como fazer isso possível e aplique."
- No TXT das Eras as linhas vêm `91-1  texto` (página 91, parágrafo 1); `parse_eras` (`app/src-tauri/src/books.rs:104`)
  apaga esse número e numera em sequência. Guardar a página (coluna nova `page` em `msg_paragraphs` com migração segura,
  padrão 0, ou forma melhor que não quebre busca, trecho, fila `.avdpfila` e plugin). Linha sem número (título, versículo)
  herda a página da linha numerada anterior (ou da seguinte, se vier antes da primeira). `num`/`seq` não mudam de sentido.
- Mostrar: em mensagens de source `livro` (Eras), rodapé no telão, rótulo do slide, número no leitor e onde mais aparece
  "§/par." usam `pág. {página}`; mensagens comuns seguem com o símbolo das Configurações (`app/src/lib/slides.ts:194` e `:220`).
  O mesmo no plugin (`app/avdp-consulta`) se ele mostra o número.
- Banco com Eras já importadas sem página: mostrar sem número (nunca número de linha disfarçado de página) e avisar em
  Configurações → Mensagens → Livros e séries que basta reimportar o zip; reimportar atualiza sem duplicar.
- Teste: `parse_eras` (linha numerada, título, versículo); rodapé de Eras com "pág." e de mensagem com o símbolo configurado.

## 3. Correções da revisão `REVISAO-AD.md`
Reproduza cada achado confirmado antes de mexer (é afirmação de outro agente; se não reproduzir, diga por quê) e corrija os
reais, com teste: B1 corrida Esc × captura; B2 foto que sobra ao trocar para `ShowVerse`; B3 2ª instância com `--holyrics`
sem limpar sobras; C3 fechamentos aninhados com pontuação no meio (`].)`), separados por espaço (`] )`) e travessão colado
(`]—e`) nos dois divisores (`slides.ts` e `avdp-consulta/src/slides.rs`); C2 seleção na coluna comparada, seleção que
começa/termina na margem ou solta o mouse fora do leitor, palavra vizinha puxada no offset de borda; B10 `clear_shots` com
pasta vazia; A11 se for barato. Suspeita A1 (um só rAF antes de `projection-painted`): meça sob carga e só mexa se a foto
pegar o quadro anterior.

## 4. Acabamento que ficou
`::selection` no tema e estilo de autopreenchimento no campo do `AudioPlayer`.

## 5. Auditoria de UX do Antigravity Caqui (pronta)
`docs/rodada-1.7/AUDITORIA-UX.md` (16 achados, só código e fotos antigas). Triagem do maestro:
- **Aplicar:** 1 (Confirm destrutivo: foco em Cancelar, botão `.danger`), 3 (recarregar monitores ao abrir o seletor;
  confirmar só ao mandar a projeção para o monitor principal com ela aberta), 4 (editores com alteração não salva perguntam
  antes de fechar por Esc/clique fora), 5 (excluir lista longe do enviar + quantidade de itens na pergunta), 6 (Esc
  continua encerrando na hora, como no Holyrics; somar só o aviso "Projeção encerrada · Retomar" e o intervalo curto que
  impede o Esc de fechar um modal atravessar para o telão), 7 (rótulo curto F8 Fundo / F9 Limpo / F10 Preto / Esc Sair em
  tela larga), 8 (aviso com Desfazer ao trocar o tema pelo painel Ao vivo; separar da navegação), 9 (ícones próprios de
  desfazer/refazer + aviso com Desfazer ao tirar item), 10 ("Buscando…" em vez de "Nada encontrado" piscando), 11 (Textos
  igual às outras abas: Ctrl+F, ×, setas/Enter), 12 (só rótulo/dica no botão ao lado de Projetar; comportamento igual),
  13, 14 (recolher a faixa de traduções depois de escolher/dispensar, sem esconder a escolha), 15 (toast com × e ação),
  16 (rótulos visíveis).
- **Não aplicar:** 2. Um clique projetar em Letras/Textos é o jeito do Holyrics e o costume do operador; não muda.
- Confira cada achado no código antes (a auditoria não abriu o app) e marque no STATUS o que não se confirmou.

## 5b. Reforma de design anti-slop (`/design-combo`) — pedido do Isaac às 0h
"To achando muito AI slop em questão de design, então desbrave e mude tudo que quiser com o /design-combo baseado nos meus
gostos e nos anti AI slop, melhore todo o design, amanhã olho e verifico se deve manter ou mudar completamente, então pode
aplicar que amanhã decido se refaço."
- Liberdade total no **desenho** da janela do operador: tipografia, escala, espaçamento, raios, ícones, hierarquia, agrupamento,
  densidade, estados, motion, barra superior, painéis, listas, leitor, Configurações. Rota: `/design-combo` (tela vibecodada
  → modo B2, de preferência o combo `/unslops`), com a trava abaixo.
- **Travas:** paleta atual (cores e tema claro/escuro como estão: "combina com o Holyrics"); logo do app; telão/projeção e os
  temas do usuário (o que vai para a TV não muda); nenhuma função sai, nenhum atalho muda; tela de trabalho ao vivo
  (Contenção Densa: não cortar informação que o operador usa; nada pode atrasar a projeção).
- **Gosto do Isaac:** ler antes `C:\Users\User\Meu Drive\11-Inteligência Artificial\11.01 - Segundo Cérebro\11.01.01 -
  Obsidian\Obsidian MAXCOM\wiki\preferencias\gosto-visual-sites.md` e `GOSTOS.md`: arredondado, translúcido/vidro, escuro,
  painéis densos bem acabados, fluidez; controle de alternar no mesmo lugar nos dois estados; campo numérico sem setinhas;
  grade intocável; cada projeto com cara própria (nada de cara genérica de IA).
- Fotos antes/depois de **todas** as abas e janelas em `docs/rodada-1.7/fotos/design/`. Portão do design-combo (peças nativas,
  count_tells/visant-killer, tapa-de-ux) e todos os flows/testes verdes. Registre no STATUS o que mudou, por tela.
- O Isaac decide de manhã se mantém: deixe a reforma fácil de desfazer (descreva no STATUS quais arquivos ela tocou).

## 5c. Pausa para os críticos (o maestro coordena)
Depois do 5b: gere o build (`cd app && npx tauri build`), **feche todas as instâncias do AVDP**, escreva no STATUS a linha
`ETAPA: pronto para crítico visual` com o caminho do `avdp-busca.exe` e mande `advisor reply`. Enquanto os críticos usam o app
(o app só abre uma instância), **não abra o AVDP**: adiante só o que não precisa dele (versões e README do item 6). O maestro
manda os relatórios dos críticos (`CRITICO-VISUAL.md`, depois `CRITICO-USO.md`) para você aplicar; a cada rodada aplicada,
rebuild, feche o app e escreva `ETAPA: pronto para crítico de uso` (depois `ETAPA: críticas aplicadas`).

## 6. Adiantamento: versão 1.7.0 e instalador local (por último, depois das duas rodadas de crítico)
Versão 1.7.0 (package.json, tauri.conf.json, Cargo.toml do app e do avdp-consulta, onde a versão aparece) e "Novidades da
1.7.0" no README no estilo das anteriores. Por último `npx tauri build` (só gerar; não publicar) e o caminho do `.exe` no STATUS.
Copie as fotos antes/depois (`antes-*`, `depois-*`, `creditos.png`, `flow16-pergunta.png` e as novas) para
`docs/rodada-1.7/fotos/` e cite o caminho.
