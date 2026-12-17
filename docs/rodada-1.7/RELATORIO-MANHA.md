# Bom dia — o que a noite fez no AVDP Busca 1.7.0 (2026-12-02)

Nada publicado, nenhum commit, push ou tag. O app está fechado. Detalhe completo e provas: `STATUS-claude.md`.

## Para instalar e conferir
- **Instalador:** `app\src-tauri\target\release\bundle\nsis\AVDP Busca_1.7.0_x64-setup.exe`
  - Para testar sem instalar: `app\src-tauri\target\release\avdp-busca.exe`.
- **Depois de instalar:** Configurações → Mensagens → Livros e séries → **Importar zip** de novo com o `Selos e Eras.zip`.
  - É isso que grava as páginas, e aí as Eras mostram "pág. 91".
  - Sem reimportar, as Eras ficam sem número, e a tela avisa.
  - Reimportar não duplica nada.
  - O teste da noite usou páginas fictícias numa cópia, porque o zip real não está neste PC.

## O que mudou
1. **Créditos:** você é o destaque. Sua assinatura fica grande no topo, o nome com peso de título e o `@isaac.dss` como botão.
   Os créditos de terceiros ficam menores, embaixo.
2. **Eras com "pág.", Mensagens com "par.":** aparece no telão, no leitor, no trecho, na lista, no envio ao Holyrics e no plugin.
3. **Projeção:** a foto do slide é apagada depois de ir ao Holyrics. A pasta é limpa no Esc, ao fechar e ao abrir.
   Também foram corrigidas as corridas da revisão (Esc × captura, foto que sobrava, 2ª instância).
4. **Trecho:** os colchetes e parênteses que fecham (inclusive `].)`, `] )` e `]—e`) não ficam sozinhos no slide seguinte.
   Selecionar com o mouse aplica o trecho, e a Prévia, o Enter e o Projetar usam o trecho também nas Mensagens.
5. **UX:**
   - Esc continua encerrando na hora e aparece o aviso **Retomar**.
   - A busca geral (Ctrl+K) mostra João 3:16 em ~0,2 s (antes ~0,9 s).
   - O mouse parado não troca mais o resultado escolhido.
   - Importar texto colado não pede mais o clique extra.
   - Também entraram:
     - perguntas próprias (no lugar das janelas do Windows);
     - editores que perguntam antes de perder alteração;
     - avisos com Desfazer;
     - busca nas Configurações.
6. **Reforma de design anti-cara-de-IA** (paleta, logo, telão, funções e atalhos iguais):
   - Mudou tipografia, espaços, títulos fora da caixa alta e caixas de marcar com o desenho do app.
   - A barra de cima cabe em telas de 1366×768.
   - **Fotos antes/depois:** `fotos/design/antes-*.png` × `depois-*.png` (17 telas) e `fotos/design/1366/`.
   - **Não gostou?** A reforma mora quase toda em `app/src/styles.css`, e o estado de antes está em
     `reforma-5b/antes/src/styles.css`.
     - Voltar o arquivo desfaz a reforma.
     - As correções dos críticos ficam no bloco "crítico visual" do fim do CSS e em 5 componentes, só textos e classes.

## Críticos (2 rodadas, aplicadas)
- **Visual** (Antigravity Issac): 15 achados, todos corrigidos (`CRITICO-VISUAL.md`). O principal era a barra de cima
  estourando em 1366×768.
- **Uso** (Antigravity Caqui): 9 achados, todos corrigidos (`CRITICO-USO.md`). O principal era o Esc duplo saindo da
  busca geral, que derrubava o telão.
  - O roteiro dele rodou de novo depois: **40 OK / 0 FALHA**.
- **Tempo da tecla ao slide:** Letras 15 ms, Bíblia 28 ms, Mensagem 45 ms, F8/F9/F10 15–21 ms.

## Para você decidir
- Manter ou desfazer a reforma de design (fotos acima).
- O teste flow17 falha 1 de 4 só porque o banco de teste já tem o capítulo da rodada anterior. Não é defeito do app.
