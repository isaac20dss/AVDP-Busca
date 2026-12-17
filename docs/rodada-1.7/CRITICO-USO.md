# Rodada 2 — Crítico de USO (`AVDP Busca 1.7.0`)

Execução ponta a ponta no build release `app\src-tauri\target\release\avdp-busca.exe` (v1.7.0), com banco isolado em `docs/rodada-1.7/caqui/dados/` (`AVDP_DATA_DIR`), perfil WebView2 isolado, saída travada em **Em janela** (nenhum monitor externo usado) e **Holyrics simulado** em `127.0.0.1:18091` (pasta de imagens isolada em `docs/rodada-1.7/caqui/holyrics-img/`).
Roteiro reaproveitável: `docs/rodada-1.7/caqui/critico-uso.mjs`.
Resultado do roteiro na rodada final: **36 OK / 4 FALHA**, **0 erros de console**, **0 page errors**. Todas as instâncias do AVDP foram encerradas ao término (`AVDP_LEFT=0`).

## Tempos cronometrados (tecla / ação → slide novo pintado na janela de projeção)

| Caminho principal | Mediana | Amostras / detalhe |
|---|---:|---|
| Letras: Seta `→`/`←` → slide novo pintado (`.projection-layer:last-child`) | **15,0 ms** | 15,0 · 19,6 · 61,7 · 11,5 · 13,9 ms (5 amostras) |
| Bíblia: `Enter` + setas `→` → slide novo pintado | **28,5 ms** | 26,1 · 30,9 · 24,4 · 32,4 ms (4 amostras) |
| Mensagem: duplo clique no § → slide novo pintado | **45,3 ms** | 1 amostra (parágrafo da mensagem aberta) |
| Cortes rápidos: `F8` / `F9` / `F10` | **15–21 ms** | F8: 20,7 ms · F9: 15,1 ms · F10: 14,9 ms |
| Botão **Retomar** após `Esc` | **80,8 ms** | Voltou exatamente o mesmo slide (`Castelo Forte · 2 (2/2)`) |
| Busca global (`Ctrl+K`) para referência `jo 3 16` | **871,4 ms** | Travado em `"Buscando..."` esperando FTS5 (ver achado #4) |

*(Observação: o que funciona bem e rápido no uso real: projeção de slides em 15–45 ms, `F8/F9/F10`, `Esc` + `Retomar`, troca de aba mantendo slide no ar, `1co 13:4-7` com `Ctrl+clique`/`Shift+clique`, `Ctrl+B` e `Ctrl+Alt+1/2`, busca avançada de Mensagens `"sétimo selo"`, `65-1127B`, `"anjo luz"~5`, `graça -lei`, `(arrebatamento OU rapto)`, seleção de Trecho com o mouse, proteção de descarte em editores, `Ctrl+F` em Textos, Lista com `Desfazer`, exportação/importação `.avdpfila`, envio ao Holyrics simulado, busca sem acento nas Configurações, Créditos `@isaac.dss` e Tela de Palco `Ctrl+Shift+O` com relógio e "A seguir".)*

---

## Achados (ordenados por gravidade)

### Bloqueantes

#### 1. Duplo `Esc` rápido saindo da Busca Global (`Ctrl+K`) derruba a projeção no telão
- **Tela/estado:** Busca Global (`Ctrl+K`) aberta com slide no ar (`O Sétimo Selo · §4`), fechada com `Esc` seguido de outro `Esc` em ~80 ms.
- **Foto:** `docs/rodada-1.7/caqui/shots/08b-duplo-esc-ctrlk.png`
- **Problema:** O segundo `Esc` atravessa para a janela principal e encerra a projeção no meio do culto (`Ao vivo` fica preto e aparece `"Projeção encerrada · Retomar"`), porque a Busca Global não passa pelo cooldown de 0,4 s do `Esc` usado em `<Modal>`.
- **Correção:** Em `app/src/components/GlobalSearch.tsx:148`, chamar `e.preventDefault(); e.stopPropagation()` e acionar o mesmo marcador de fechamento recente de modal (`escGuard` / cooldown de 400 ms usado em `Modal.tsx` e `Confirm.tsx`) antes de chamar `close()`.
- **Gravidade:** bloqueante
- **Origem:** visto na tela

#### 2. Ponteiro do mouse parado no meio da tela sequestra a seleção na Busca Global (`Ctrl+K`)
- **Tela/estado:** Busca Global (`Ctrl+K`) após digitar `jo 3 16` com o cursor do mouse parado sobre a área onde a lista de resultados aparece.
- **Foto:** `docs/rodada-1.7/caqui/shots/08-busca-global.png`
- **Problema:** O evento `onMouseEnter={() => setSel(i)}` dispara sobre o item que nasceu embaixo do mouse parado, trocando a seleção de `João 3:16` (1º item) para `63-0606 Mostra-nos o Pai §1` (3º item) — se o operador der `Enter` ou `Ctrl+Enter` rápido, abre ou projeta o item errado.
- **Correção:** Em `app/src/components/GlobalSearch.tsx:167`, usar `onMouseMove` com detecção de movimento real do ponteiro (só atualizar `sel` se `clientX/clientY` mudou desde a abertura/atualização da lista), mantendo `sel = 0` firme até o usuário mover o mouse ou usar as setas.
- **Gravidade:** bloqueante
- **Origem:** visto na tela

---

### Importantes

#### 3. Trecho selecionado em Mensagens não aparece no painel Prévia nem é projetado pelo `Enter`
- **Tela/estado:** Aba Mensagens com trecho selecionado no §5 via arrasto do mouse (barra `Trecho` visível com 2 slides).
- **Foto:** `docs/rodada-1.7/caqui/shots/05-mensagem-trecho.png`
- **Problema:** Enquanto a barra `Trecho` mostra os 2 slides recortados (`agora, se você não...`), o painel `Prévia` à direita continua exibindo o parágrafo inteiro (`E, agora...`) e apertar `Enter` ou clicar no botão azul `Projetar` projeta o parágrafo inteiro em vez do trecho (diferente da Bíblia, onde `Enter` projeta o trecho escolhido).
- **Correção:** Em `app/src/lib/open.ts:55-64` (`projectPreview`) e `app/src/components/PreviewPanel.tsx`, integrar o trecho ativo de Mensagens (via store `useMsg` ou estado compartilhado) para que a Prévia mostre o 1º slide do trecho e `Enter` / botão `Projetar` projetem o trecho enquanto ele estiver ativo.
- **Gravidade:** importante
- **Origem:** visto na tela

#### 4. Busca Global (`Ctrl+K`) trava ~870 ms em `"Buscando..."` para uma referência direta (`jo 3 16`)
- **Tela/estado:** Busca Global (`Ctrl+K`) ao digitar `jo 3 16`.
- **Foto:** `docs/rodada-1.7/caqui/shots/08-busca-global.png` (e medição `871,4 ms` no roteiro)
- **Problema:** O operador fica quase 1 segundo olhando `"Buscando..."` porque `Promise.all` aguarda `msgSearch` e `bibleSearch` (FTS5 completo) terminarem antes de exibir `João 3:16` (que `bibleParseRef` resolve em ~1 ms).
- **Correção:** Em `app/src/components/GlobalSearch.tsx:49-63`, disparar as 4 buscas de forma independente (atualizando `ref` e `songs` assim que chegam, conferindo `my === seq.current`), sem esperar `msgSearch`/`bibleSearch` para mostrar a referência bíblica e as músicas.
- **Gravidade:** importante
- **Origem:** visto na tela

#### 5. Janela `Importar` exige passo extra escondido ("Adicionar texto colado") com `Importar` desabilitado
- **Tela/estado:** Modal `Importar` (aba Letras/Textos) logo após colar duas letras separadas por `---` no campo de texto.
- **Foto:** `docs/rodada-1.7/caqui/shots/01-importar-musicas.png`
- **Problema:** Mesmo com o texto já colado na caixa, o rodapé continua mostrando `0 de 0 selecionado(s)` com o botão principal `Importar` desabilitado até o operador perceber e clicar no botão cinza `Adicionar texto colado`.
- **Correção:** Em `app/src/components/ImportDialog.tsx:47-55` e `:90`, ou preencher a prévia automaticamente (com debounce curto de 250 ms) enquanto o usuário cola texto, ou habilitar `Importar` quando `paste.trim()` tiver conteúdo, incorporando `importPasted(paste)` automaticamente ao clicar em `Importar`.
- **Gravidade:** importante
- **Origem:** visto na tela

#### 6. Reimportar `.avdpfila` empilha sufixos `(de COMPUTADOR)` repetidos no nome da lista
- **Tela/estado:** Exportação e importação de `.avdpfila` de uma lista que já havia sido importada com sufixo de origem.
- **Foto:** evidência de texto no roteiro (`resultado.json`: `"QUA, 02/12/2026 (de DESKTOP-SKVT1RM) (de DESKTOP-SKVT1RM)"`).
- **Problema:** Quando uma fila já renomeada com `(de PC)` é exportada novamente e importada como lista nova, o importador acrescenta outro `(de PC)` ao final, poluindo o seletor estreito de listas.
- **Correção:** Em `app/src-tauri/src/transfer.rs` (na montagem do nome com sufixo `from`), remover eventual sufixo ` (de ...)` anterior ou só adicionar `(de <from>)` se o nome ainda não terminar com esse sufixo.
- **Gravidade:** importante
- **Origem:** visto na tela

---

### Acabamento

#### 7. Pilha de 4 toasts simultâneos cobre parte da área central em ações rápidas
- **Tela/estado:** Aba Textos após criar texto, adicionar itens à lista e remover item em sequência rápida.
- **Foto:** `docs/rodada-1.7/caqui/shots/06-lista-desfazer-toast.png`
- **Problema:** Quatro toasts ficam empilhados ao mesmo tempo sobre a parte inferior do centro da tela, distraindo o operador durante o preparo rápido.
- **Correção:** Em `app/src/store.ts:424-428`, limitar a pilha visível a no máximo 2 toasts simultâneos (substituindo o mais antigo sem ação quando um novo chega, preservando toasts com ação como `Desfazer`/`Retomar`).
- **Gravidade:** acabamento
- **Origem:** visto na tela

#### 8. Botão Favoritar (`★`) na Bíblia alterna sem confirmação visual de estado (toast)
- **Tela/estado:** Aba Bíblia, barra de ações de `BibleCenter` (`★`).
- **Foto:** `docs/rodada-1.7/caqui/shots/04-biblia-trecho.png`
- **Problema:** Clicar na estrela favorita ou desfavorita o versículo/trecho silenciosamente; se o operador já tinha favoritado antes e clica de novo por reflexo, remove dos favoritos sem perceber.
- **Correção:** Em `app/src/components/BibleCenter.tsx:82-84`, exibir toast curto (`"Adicionado aos favoritos: João 3:16"` / `"Removido dos favoritos"`) ao acionar `toggleFav(mark)`.
- **Gravidade:** acabamento
- **Origem:** visto na tela

#### 9. Prévia do Editor de Tema em 1280×720 encosta o texto na borda superior com letra em 14%
- **Tela/estado:** Modal `Tema` (`Clássico escuro`, tamanho 14%, janela 1280×720).
- **Foto:** `docs/rodada-1.7/caqui/shots/09-editor-tema.png`
- **Problema:** Com o texto de exemplo de 4 linhas (`Grandioso és Tu…`) em 14%, as palavras quebram em 6 linhas e quase tocam o topo/rodapé da prévia, enquanto os controles de `Contorno` e `Rodapé` ficam escondidos abaixo da dobra da coluna esquerda.
- **Correção:** Em `app/src/components/ThemeEditor.tsx`, manter um indicador discreto de rolagem ou seções recolhíveis na coluna de controles, e oferecer um botão rápido de exemplo curto (2 linhas) vs longo (parágrafo) para o operador testar como o tema se comporta em Letras e em Mensagens.
- **Gravidade:** acabamento
- **Origem:** visto na tela

PRONTO
