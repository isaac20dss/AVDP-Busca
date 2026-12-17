# Eras por página + motions e uso no leitor (pedido do Isaac, 2026-12-02 manhã)

Pedido: "aplique alguns motions, melhoria no uso e coisas desse tipo /design-combo. Melhore a pesquisa das Eras e a forma
em que fica organizado, mantenha a mesma divisão de parágrafo, mas quando eu pesquisar 60 por exemplo, que eu vá para a
página 60 e não parágrafo 60, e daí indo para o 60 apareça de alguma forma representando que todos os parágrafos que são
da pág. 60, ou seja todos entre 60 e 61."

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.

## Dados novos (já gravados pelo maestro)
- O banco real (`%APPDATA%\br.avdp.busca\avdp.db`) agora é o banco completo (1.310 mensagens, 6 Bíblias). Os 1.372
  parágrafos das Eras (`source = 'livro'`) têm `page` = **página impressa** do livro, casada pelo texto com o PDF
  `C:\Users\User\Downloads\Uma Exposição das Sete Eras da Igreja.pdf` (pág. impressa = folha do PDF − 10).
  Mapa e scripts: `docs/rodada-1.7/eras-paginas/` (`paginas.csv`, `casar.py`, `gravar.py`).
- Faixas: ERAS-01 1–28 · ERAS-02 29–49 · ERAS-03 51–89 · ERAS-04 91–133 · ERAS-05 135–184 · ERAS-06 185–211 ·
  ERAS-07 213–252 · ERAS-08 253–281 · ERAS-09 283–325 · ERAS-10 327–340. Vários parágrafos por página; a divisão dos
  parágrafos **não muda**.
- **Testes:** copie esse banco real para uma pasta sua e use `AVDP_DATA_DIR` (as cópias antigas de teste têm páginas
  fictícias). Nunca altere o banco real. O Isaac pode estar com o AVDP aberto: antes de abrir o seu, feche a instância
  dele (o app só abre uma) e reabra o release normal no fim.

## Rota `/design-combo`
Sem `DESIGN.md` → **Modo B1** (polir tela existente) com a trava do `GOSTOS.md`: paleta, logo, telão e temas, funções e
atalhos iguais; tela ao vivo densa de propósito. Motion pelo `emil-design-eng` (120–200 ms, ease-out, só transform/
opacity, `prefers-reduced-motion` respeitado; nada atrasa a projeção). Portão: peças nativas, `count_tells`, flows.

## O que fazer
1. **Busca por página nas Eras** (`MessageReader.tsx:23-27`, hoje `^§?\s*(\d{1,4})$` = parágrafo):
   - Em mensagem `livro`: número sozinho (`60`), `pág 60`, `pag. 60` ou `p60` = **página 60**. `§60` continua sendo o
     parágrafo 60 (saída para quem quer o bloco). Mensagens comuns: nada muda (número = parágrafo).
   - Ir para a página: rola até o 1º bloco da pág. 60 e **marca todos os blocos da pág. 60 como um grupo** (do início da
     60 até antes da 61): por exemplo um trilho vertical na margem cobrindo os blocos, com o rótulo "pág. 60" no topo e um
     fundo bem leve no grupo. O contador da busca mostra "pág. 60 · 4 blocos" (no lugar de "1/1"); ↑/↓ e Enter/Shift+Enter
     vão para a página anterior/seguinte.
   - Página fora deste capítulo: dizer onde ela está e oferecer abrir ("pág. 60 está em A Era da Igreja de Éfeso ·
     Abrir"), abrindo já na página. Página que não existe: "O livro vai da pág. 1 à 340".
   - Placeholder nas Eras: `Procurar: palavras, "frase" ou nº da página`.
2. **Organização do leitor das Eras:** separador discreto onde cada página começa (fio fino + "pág. 61" na margem, que
   já existe: melhore em vez de duplicar). A etiqueta do cabeçalho (hoje "livro · 93§") vira "Eras · pág. 51–89 · 139
   blocos". Trecho e projeção continuam por bloco.
3. **Atalho de fora (se for barato):** na pesquisa de Mensagens e no Ctrl+K, "eras 60" / "eras pág 60" abre o capítulo
   certo já na página 60.
4. **Motions e uso no leitor (sem exagero):** rolagem suave até o alvo (instantânea com reduced-motion), o grupo da
   página aparece com fade curto, contador muda sem pulo de largura (`tabular-nums`). Procure 3–5 atritos de uso no
   leitor/pesquisa de Mensagens e corrija (ex.: Esc limpa a busca do leitor **sem** atravessar para o telão; foco volta
   ao campo; seleção do texto do campo ao focar). Registre cada um.
5. **Provas:** flow novo (busca `60` nas Eras → 1º bloco da pág. 60 visível, grupo marcado com N blocos, ↑/↓ troca de
   página, `§60` ainda acha o parágrafo, pág. de outro capítulo oferece abrir, mensagem comum com `60` = parágrafo 60),
   flows antigos verdes, fotos antes/depois em `docs/rodada-1.7/fotos/eras-pagina/`.
5b. **Pedido seguinte do Isaac (mesma rodada):** "aplica motions e animações e uma UI bonita nos botões superiores e
   coisas do tipo, deixe um app apresentável. Nas configurações também, aplique de forma simples, não exagere."
   - **Barra superior:** botões com acabamento caprichado e coerente:
     - mesma altura e raio;
     - ícone e rótulo alinhados;
     - estados repouso, mouse em cima, pressionado, ligado e foco bem distintos (F8/F9/F10 ligados continuam
       inconfundíveis);
     - grupos visuais claros (navegação × tela ao vivo × ferramentas);
     - microinterações curtas: pressionar com leve escala 0,97, troca de estado com transição de cor 120–160 ms,
       indicador da aba ativa que desliza entre as abas.
   - **Resto da janela:** o mesmo cuidado onde fizer diferença, sem cansar no culto:
     - abrir e fechar de janelas e menus com fade e escala curtos;
     - lista de reprodução e toasts com entrada suave;
     - abas trocando sem salto.
   - **Configurações, simples:**
     - menu lateral com indicador da aba ativa;
     - seções em blocos com título e respiro consistentes;
     - linhas de opção alinhadas (rótulo à esquerda, controle à direita);
     - interruptores no lugar de caixas onde for liga/desliga;
     - troca de aba com fade curto.
     - Nada de enfeite novo.
   - **Trava (igual à de cima):**
     - paleta, logo, telão e temas, funções e atalhos não mudam;
     - nada atrasa a projeção;
     - `prefers-reduced-motion` desliga o movimento;
     - só transform e opacity animam.
   - **Provas:** fotos antes/depois da barra superior e das Configurações em `docs/rodada-1.7/fotos/apresentavel/` e flows
     verdes.
6. **Fim:** `npx tauri build`, feche as suas instâncias, reabra o release normal (sem `AVDP_DATA_DIR`) para o Isaac,
   escreva no `STATUS-claude.md` a seção "Eras por página" com provas e arquivos tocados, a linha
   `ETAPA: eras por página pronta — {exe}` e termine com PRONTO (ou PARCIAL: motivo). `advisor reply` curto.

Sem commit/push/tag/publicação, sem elevação. Não pergunte nada: decida pelo mais prático para o operador ao vivo.
