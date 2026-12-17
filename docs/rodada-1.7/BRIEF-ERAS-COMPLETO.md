# Eras completo: um livro só (pedido do Isaac, 2026-12-02)

Pedido: "Quero uma opção das Eras unificadas, onde vai ser meio que um livro só. Quero isso na primeira opção das
categorias Eras; pode chamar de **Uma Exposição das Sete Eras da Igreja - Completo**. Vai conter todos. Faça o design de
uma forma que dê de entender onde é cada parte, de que era fala etc."

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.
**Rota (Isaac: "usando o design-combo e o create-project"):**
1. **Antes de codar, `/create-project` para a funcionalidade.** Ele escreve:
   - o contrato da tela: o que o leitor Completo recebe e chama, e os estados carregando, vazio (Eras não importadas),
     erro e capítulo editado;
   - as fronteiras: banco, IPC e `.avdpfila` não mudam de formato;
   - os testes de criação.
2. **Depois, `/design-combo` modo A em cima desse contrato.** Antes do markup, o *constraint brief*. Os donos da
   camada são `impeccable`, `better-typography` e motion pelo `emil-design-eng`. Portão com peças nativas.

Tudo dentro da cara atual do app (`GOSTOS.md`).
**Crítico de design depois:** quando você escrever a ETAPA, o maestro manda um crítico de design (Antigravity) olhar só o
Eras Completo e devolver o que melhorar. Você aplica e faz um build só no fim. Por isso, deixe o app fechado ao escrever
a ETAPA desta vez: não reabra para o Isaac até a rodada do crítico acabar.
**Testes:** regra nova do Isaac: durante o trabalho, só os testes da área tocada. A suíte inteira roda uma vez, antes do
build final.

## O que fazer
1. **Entrada nova, primeira da categoria Eras:**
   - Nome: "Uma Exposição das Sete Eras da Igreja - Completo".
   - Conteúdo: os 10 capítulos (ERAS-01 a ERAS-10) em ordem, como um livro só.
   - Os blocos e as páginas são os mesmos de hoje: nada é copiado nem redividido.
   - Prefira uma **entrada virtual** que junta os capítulos na hora. Copiar no banco duplicaria a busca e o FTS. Se
     escolher outro caminho, justifique no STATUS.
2. **Dar para entender onde é cada parte:**
   - **Abertura de cada capítulo:** uma divisória clara com o número do capítulo e o título ("Capítulo 3 · A Era da
     Igreja de Éfeso").
   - **Nas eras (Éfeso a Laodiceia):** a divisória também mostra o período e o mensageiro.
     - Fonte desses dados: o quadro do próprio livro (folha 6 do PDF
       `C:\Users\User\Downloads\Uma Exposição das Sete Eras da Igreja.pdf`) e o texto do capítulo.
     - Não invente: o que não estiver lá fica de fora.
   - **Sumário** (lateral recolhível ou menu no cabeçalho):
     - um capítulo por linha, com a faixa de páginas (`pág. 51–89`);
     - a parte atual acesa enquanto se rola;
     - clicar leva ao começo do capítulo.
   - **Indicador fixo no topo do leitor** com o capítulo e a página de onde se está lendo ("Éfeso · pág. 63"). Ele muda
     ao rolar.
3. **Busca e navegação no livro inteiro:**
   - `60`, `pág 60` e `p60` vão à página dentro do Completo, sem o aviso "está em outro capítulo".
   - Palavras e "frase" procuram no livro inteiro. O contador diz em qual capítulo está cada resultado.
   - "eras 60" no Ctrl+K e na pesquisa de Mensagens pode abrir no Completo.
4. **Projeção, trecho, lista e Holyrics:**
   - O rodapé do telão leva o código e o título **do capítulo** de onde o bloco vem, com `pág.`
     (ex.: `ERAS-03 · A Era da Igreja de Éfeso · pág. 60`).
   - Item adicionado à lista, exportação `.avdpfila` e envio ao Holyrics apontam para o capítulo e o bloco reais. Assim
     funcionam em outro PC e na versão antiga.
   - Trecho e "Começar" funcionam igual.
5. **Desempenho:** o livro inteiro tem 1.372 blocos.
   - Abrir e rolar não podem engasgar: use `content-visibility` ou outra técnica que já exista no leitor.
   - Meça só esta abertura (abrir o Completo até a tela pronta, e rolar).
6. **Provas:**
   - **Flow novo (`flow24`):**
     - o Completo é a primeira entrada das Eras;
     - abre com as 10 divisórias e o sumário;
     - `60` vai à pág. 60;
     - o indicador do topo muda ao rolar;
     - projetar um bloco do cap. 5 mostra o rodapé do ERAS-05;
     - adicionar à lista guarda o capítulo real.
   - **Fotos antes/depois:** em `docs/rodada-1.7/fotos/eras-completo/`.
7. **Fim da 1ª parte:**
   - Rode o `npx tauri build`.
   - Feche **todas** as instâncias do AVDP e não reabra.
   - No `STATUS-claude.md`, escreva a seção "Eras completo" e a linha
     `ETAPA: eras completo pronto para crítico — {exe}`.
   - Mande um `advisor reply` curto.
8. **Depois do crítico** (o maestro manda o `CRITICO-ERAS-COMPLETO.md`):
   - Aplique filtrando pelo gosto e pelo anti-slop.
   - Rode a suíte inteira uma vez e depois o build final.
   - Reabra o release normal para o Isaac, sem `AVDP_DATA_DIR`.
   - Escreva `ETAPA: eras completo com crítico aplicado — {exe}`, termine com PRONTO e mande um `advisor reply`.

Testes numa cópia do banco real com `AVDP_DATA_DIR`. Antes, feche o AVDP do Isaac (o app só abre uma instância).
Sem commit, push, tag ou publicação, sem elevação. Não pergunte nada.
