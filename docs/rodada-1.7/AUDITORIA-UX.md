# Auditoria de UX/UI — AVDP Busca (Rodada 1.7 · Somente Leitura)

Base revisada: código atual de `app/src/` (pós-entregas A–E registradas em `docs/rodada-1.7/STATUS-claude.md`), `docs/DESIGN.md`, `GOSTOS.md` e capturas `docs/gauntlet-r5/ours-principal.png`, `ours-mensagens.png` e `ours-biblia.png`.
Escopo: foco prático para velocidade e segurança do operador ao vivo no culto (`tapa-de-ux` + `anti-burro`). Paleta atual e logo foram mantidas intactas conforme `GOSTOS.md`. Não foi revisada a renderização pós-rodada 1.7 (app não foi aberto).

---

## Bloqueantes (risco de erro ao vivo, perda de trabalho ou projeção acidental)

### 1. Diálogo de confirmação foca e destaca em azul o botão destrutivo ("Excluir")
- **Onde:** `app/src/components/Confirm.tsx:40` e `app/src/components/Confirm.tsx:75`
- **Origem:** visto no código
- **Problema:** Ao abrir qualquer confirmação (`Excluir música`, `Excluir lista`, `Remover Bíblia`, `Desfazer correções`), o foco vai automaticamente para o botão de confirmação (`okRef.current?.focus()`) com `className="primary"`, permitindo apagar dados com um `Enter` acidental.
- **Correção:** Adicionar opção `danger?: boolean` em `confirm(msg, { danger })` (ou inferir quando o verbo for `Excluir`/`Remover`/`Tirar`/`Desfazer`): nesses casos, focar no botão **Cancelar** e aplicar `className="danger"` (em vez de `primary`) no botão destrutivo.
- **Esforço:** pequeno

### 2. Clique simples projeta direto em Letras/Textos, mas só seleciona prévia em Bíblia e Lista
- **Onde:** `app/src/components/SlidesView.tsx:84-87` vs `app/src/components/BibleCenter.tsx:143-159` e `app/src/components/PlaylistPanel.tsx:195-199`
- **Origem:** visto no código
- **Problema:** A mesma ação (1 clique num item) joga o slide direto no telão em Letras/Textos, mas apenas prepara a prévia em Bíblia e na Lista de reprodução — quem alterna abas no culto pode projetar o slide errado sem querer.
- **Correção:** Unificar o modelo (ou tornar configurável em `Configurações → Projeção`, com padrão único): 1 clique = prévia, duplo clique ou `Enter` = projetar (como já ocorre na Bíblia e na Lista), destacando visualmente a borda de "prévia" diferente de "ao vivo".
- **Esforço:** pequeno

### 3. Seletor de monitor não detecta cabo HDMI ligado depois e troca o telão ao vivo na hora
- **Onde:** `app/src/components/TopBar.tsx:23-25`, `app/src/components/TopBar.tsx:41-45` e `app/src/components/TopBar.tsx:91-99`
- **Origem:** visto no código
- **Problema:** A lista de monitores só é buscada uma vez ao abrir o app (`useEffect` vazio) e qualquer mudança no `<select>` (inclusive roda do mouse sem querer) move imediatamente a janela de projeção em cima do monitor escolhido.
- **Correção:** Recarregar `api.monitorsList()` ao focar/abrir o seletor (`onFocus` / botão atualizar) e exigir confirmação quando `projectionOpen` já estiver ativo e o operador escolher o monitor principal (`m.primary`), evitando cobrir a tela do operador no meio do culto.
- **Esforço:** pequeno

### 4. Fechar editores clicando fora ou com `Esc` descarta alterações sem avisar
- **Onde:** `app/src/components/Modal.tsx:10-19`, `app/src/components/SongEditor.tsx:19`, `app/src/components/TextEditor.tsx:18` e `app/src/components/ThemeEditor.tsx:26`
- **Origem:** visto no código
- **Problema:** Um clique fora da janela ou um `Esc` acidental fecha `SongEditor`, `TextEditor` e `ThemeEditor` descartando toda a digitação feita sem perguntar.
- **Correção:** Rastrear estado `dirty` nos três editores e passar `onClose` protegido por `confirm('Descartar as alterações não salvas?')` quando houver mudança, ou bloquear fechamento por clique no backdrop em modais de edição.
- **Esforço:** pequeno

### 5. Botão "Excluir lista" fica colado em "Enviar ao Holyrics" e confirmação omite a quantidade de itens
- **Onde:** `app/src/components/PlaylistPanel.tsx:144` e `app/src/components/PlaylistPanel.tsx:176-181`
- **Origem:** visto no código e visto na foto (`docs/gauntlet-r5/ours-principal.png`)
- **Problema:** A lixeira de excluir a lista inteira do culto fica encostada no botão de enviar ao Holyrics com o mesmo visual neutro, e a confirmação diz apenas `Excluir a lista "X"?` sem informar quantos itens serão apagados.
- **Correção:** Separar visualmente a lixeira (ou mover para um menu `⋯` da lista) com estilo `.danger` discreto, e incluir o impacto na confirmação: `Excluir a lista "SEX, 16/10/2026" com N itens? Isto não pode ser desfeito.`.
- **Esforço:** pequeno

### 6. `Esc` encerra a projeção inteira na hora (risco de duplo `Esc` ao sair de busca/modal)
- **Onde:** `app/src/App.tsx:103-104`, `app/src/lib/hotkeys.ts:65` e `app/src/store.ts:320-341`
- **Origem:** visto no código
- **Problema:** Quem aperta `Esc` duas vezes para sair da busca global, de Configurações ou para limpar uma seleção derruba o telão inteiro no meio do culto (sem opção de desfazer/retomar o último slide).
- **Correção:** Guardar `lastLive` / `lastLiveIndex` ao chamar `endPresentation()` e exibir toast discreto `"Projeção encerrada · Retomar"` (5 s) ou atalho de retomada rápida, além de aplicar um cooldown curto (~300 ms) após fechar qualquer modal para que um duplo `Esc` não atravesse para o telão.
- **Esforço:** médio

---

## Confusão (atrasam o operador ou geram dúvida durante o culto)

### 7. Botões de emergência (`F8`, `F9`, `F10`, `Esc`) exibem só ícone + tecla, sem rótulo
- **Onde:** `app/src/components/TopBar.tsx:68-79`
- **Origem:** visto na foto (`docs/gauntlet-r5/ours-principal.png`) e visto no código
- **Problema:** Os quatro cortes rápidos de tela mostram apenas `[ícone] F8`, `[ícone] F9`, `[ícone] F10`, `[×] Esc`; sob pressão ou com outro operador no PC, é fácil confundir "papel de parede" (`F8`) com "sem texto" (`F9`) e "tela preta" (`F10`).
- **Correção:** Mostrar rótulo curto ao lado da tecla em telas largas (`F8 Fundo`, `F9 Limpo`, `F10 Preto`, `Esc Sair`), recolhendo para só tecla/ícone apenas abaixo de `1180px`, mantendo a paleta atual.
- **Esforço:** pequeno

### 8. Trocar tema no painel "Ao vivo" altera o telão imediatamente e muda o padrão do módulo sem avisar
- **Onde:** `app/src/components/LivePanel.tsx:24-29` e `app/src/components/LivePanel.tsx:64-99`
- **Origem:** visto no código e visto na foto (`docs/gauntlet-r5/ours-principal.png`)
- **Problema:** Clicar por engano numa miniatura `.theme-thumb` logo abaixo da navegação de slides muda instantaneamente o visual no telão e sobrescreve silenciosamente `settings.themeByKind[kind]` para todos os itens daquele tipo.
- **Correção:** Separar visualmente a área de temas da barra de navegação `Anterior / Próximo` (maior margem ou bloco colapsável "Tema"), e exibir toast curto informando `"Tema de Letras alterado para X"` (com `Desfazer`).
- **Esforço:** pequeno

### 9. Desfazer/Refazer na lista usam ícones de seta `←`/`→` e tirar item não oferece "Desfazer" visível
- **Onde:** `app/src/components/PlaylistPanel.tsx:161-166`, `app/src/components/PlaylistPanel.tsx:207-216` e `app/src/store.ts:401`
- **Origem:** visto no código e visto na foto (`docs/gauntlet-r5/ours-principal.png`)
- **Problema:** Os botões `undoPlaylist`/`redoPlaylist` usam os ícones `prev`/`next` (iguais a "slide anterior/próximo" logo acima), e clicar no `×` de um item da lista apaga o item silenciosamente sem avisar que dá para desfazer.
- **Correção:** Trocar para ícones curvos de desfazer/refazer (`undo`/`redo`) em `icons.tsx` e disparar um toast `"Removido da lista: <item> · Desfazer (Ctrl+Z)"` em `removeFromPlaylist`.
- **Esforço:** pequeno

### 10. Busca global (`Ctrl+K`) pisca "Nada encontrado" antes da resposta chegar
- **Onde:** `app/src/components/GlobalSearch.tsx:37-65` e `app/src/components/GlobalSearch.tsx:175`
- **Origem:** visto no código
- **Problema:** Como não há estado `loading`, durante o debounce de 120 ms e as 4 consultas assíncronas o componente renderiza `Nada encontrado.` enquanto o operador ainda está digitando ou esperando o banco responder.
- **Correção:** Adicionar estado `searching` setado antes do debounce/busca e limpar ao receber o resultado mais recente (`my === seq.current`), exibindo `"Buscando…"` em vez de `"Nada encontrado."` enquanto a consulta corre.
- **Esforço:** pequeno

### 11. Aba Textos não obedece ao `Ctrl+F`, não tem botão limpar (`×`) nem navegação por teclado
- **Onde:** `app/src/components/TextsPanel.tsx:23-25` e `app/src/components/TextsPanel.tsx:45-58`
- **Origem:** visto no código
- **Problema:** Diferente de Letras, Bíblia e Mensagens, a aba Textos ignora `focusRequest.kind === 'focus-search'`, não oferece botão `×` para limpar a busca e não permite escolher/abrir textos com `↑`/`↓`/`Enter`.
- **Correção:** Replicar o mesmo padrão de `SongsPanel.tsx` em `TextsPanel.tsx`: `inputRef` reagindo a `focus-search`, botão `×` quando `query` não estiver vazio e navegação `ArrowUp`/`ArrowDown`/`Enter`/`Escape`.
- **Esforço:** pequeno

### 12. Botão só com ícone `>` ao lado de "Projetar" em Letras/Textos tem comportamento ambíguo
- **Onde:** `app/src/components/SlidesView.tsx:61-67`
- **Origem:** visto na foto (`docs/gauntlet-r5/ours-principal.png`) e visto no código
- **Problema:** O botão de ícone `next` ao lado de `Projetar` muda de comportamento conforme o item já está no ar ou não (`step(1)` vs `project(item, cursor)`), sem texto que explique o que fará.
- **Correção:** Exibir rótulo curto `Próximo` quando o item estiver no ar (desabilitando quando não estiver no ar, já que o botão `Projetar` ao lado já projeta o slide selecionado), eliminando a duplicação de função.
- **Esforço:** pequeno

---

## Acabamento (clareza extra, acessibilidade e polimento operacional)

### 13. Faixa de miniaturas de temas (`.theme-strip`) corta cards na borda direita e varia o tamanho do `Aa`
- **Onde:** `app/src/components/LivePanel.tsx:89-107` e `app/src/styles.css:1250`
- **Origem:** visto na foto (`docs/gauntlet-r5/ours-principal.png`)
- **Problema:** As miniaturas ficam numa faixa com barra de rolagem horizontal que corta o 6º tema ao meio, e o `Aa` de alguns temas (como o 4º na captura) aparece deslocado/menor conforme o alinhamento do tema.
- **Correção:** Forçar `align: 'center'`, `valign: 'middle'` e `size` fixo na prévia `Aa` dentro de `LivePanel.tsx:97`, e usar grade compacta de 4–5 colunas ou botões discretos de rolagem para evitar corte seco de miniatura.
- **Esforço:** pequeno

### 14. Banner de "2 traduções" em Mensagens ocupa faixa inteira acima da busca interna
- **Onde:** `app/src/components/MessageReader.tsx:676-710`
- **Origem:** visto na foto (`docs/gauntlet-r5/ours-mensagens.png`)
- **Problema:** Quando uma mensagem tem mais de uma tradução ainda não fixada, uma faixa amarela de linha inteira empurra a busca interna e o texto da mensagem para baixo, roubando ~45 px de altura útil de leitura.
- **Correção:** Substituir o banner inteiro por uma dica curta em linha ao lado do botão `Usar esta tradução` (ou recolher após o operador dispensar/escolher), liberando mais parágrafos visíveis na tela.
- **Esforço:** pequeno

### 15. Toasts não permitem fechar manualmente nem executar ação rápida (como "Desfazer")
- **Onde:** `app/src/components/Toasts.tsx:3-14` e `app/src/store.ts:424-429`
- **Origem:** visto no código
- **Problema:** Avisos de erro ficam 7 s fixos na tela sem botão de fechar e avisos de ação destrutiva/reversível não suportam botão de ação (`Desfazer` / `Retomar`).
- **Correção:** Estender o tipo de toast em `store.ts` com `action?: { label: string; onClick: () => void }` e botão discreto `×` em `Toasts.tsx` para dispensar imediatamente.
- **Esforço:** pequeno

### 16. Campos de filtro (ano/local em Mensagens) e metadados de Bíblia usam apenas `placeholder` sem rótulo
- **Onde:** `app/src/components/MessagesPanel.tsx:302-308` e `app/src/components/SettingsDialog.tsx:483-485`
- **Origem:** visto no código
- **Problema:** Assim que o operador digita nos campos de ano (`1947`/`1965`), local (`Jeffersonville…`) ou sigla/nome/licença na importação de Bíblia, o `placeholder` some e não há `<label>` visível indicando o que cada campo espera.
- **Correção:** Envolver esses `<input>` em `<label>` curtos e persistentes (`De`, `Até`, `Local`, `Sigla`, `Nome`, `Licença`), mantendo o `placeholder` apenas como exemplo de formato.
- **Esforço:** pequeno

---

## Verificação mecânica executada (somente leitura)
- `python "C:\Users\User\.gemini\config\skills\anti-burro\scripts\checar_anti_burro.py" "app\src" --max 50`: exit code `0`, 18 achados brutos (10 `AB03` descartados como falsos positivos porque `confirm`/`prompt` já usam o modal próprio `Confirm.tsx` da rodada 1.7; 6 `AB04` incorporados no achado #16; 2 `AB06` avaliados e incorporados no achado #5).

PRONTO
