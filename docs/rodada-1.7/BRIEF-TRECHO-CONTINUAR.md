# Trecho: dica, saída com dois toques e "Limpar" que mostra onde parou (pedido do Isaac, 2026-12-02)

Pedido: "quando estiver usando o trecho explicar que dá de selecionar; e após chegar no último, caso aperte 2 vezes no
botão do próximo ele passa o slide fora do trecho, primeiro o resto do slide caso tenha e depois vai pro próximo slide.
E quando clicar em limpar mostrar exatamente onde parou, para se decidirem continuar lendo eu só continuar com as setas
seguindo."

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.
**Rota:**
- `/create-project` para o comportamento: contrato do Trecho com estados no trecho, fim do trecho, saindo e limpo.
- `/design-combo` modo D para a dica e o marcador.
- Testes só da área durante o trabalho; a suíte inteira uma vez antes do build.

Vale para Mensagens (e Eras/Completo) e para a Bíblia, onde houver Trecho.

## O que fazer
1. **Dica de seleção:** enquanto o Trecho está ativo, ou no primeiro uso, uma linha curta e discreta perto da barra do
   Trecho: "Dica: selecione com o mouse o pedaço que quer projetar". Ela some depois de 3 usos ou com ×, e é lembrada nas
   configurações locais.
   - Nada de balão grande.
   - Siga a regra dos selos do `GOSTOS.md`: pequeno e discreto.
2. **Saída do trecho com dois toques no "próximo"** (seta →, botão próximo, Page Down, clique de passador):
   - **No último slide do trecho, 1º toque:** não sai. A barra do Trecho mostra "Fim do trecho · → de novo continua".
     O realce dura uns 2 s e respeita reduced-motion.
   - **2º toque, dentro de ~2 s ou a qualquer momento enquanto o aviso está aceso:** sai do trecho e segue a leitura
     normal.
     - Se o parágrafo do trecho tem texto **depois** do pedaço escolhido, o próximo slide é **o resto desse parágrafo**,
       dividido como o divisor normal faz.
     - Só depois o próximo parágrafo, e daí em diante tudo como sempre.
   - **"Anterior" no 1º slide do trecho:** simétrico (dois toques, o começo do parágrafo antes do pedaço). Se ficar
     confuso, decida e registre.
   - O telão nunca pula conteúdo nem repete o pedaço já projetado.
3. **"Limpar" mostra onde parou:** ao limpar o Trecho, o leitor marca a **posição exata** onde a projeção estava.
   - **Marcador:** fio vertical de acento e o pedaço já lido levemente esmaecido até ali, com um selo pequeno "parou
     aqui". A posição é o fim do último slide do trecho projetado ou o slide atual.
   - **Seguir com as setas:** → projeta a partir dali, primeiro o resto do parágrafo e depois o próximo, sem precisar
     clicar. ← volta ao último slide do trecho.
   - **Quando o marcador some:** ao projetar outra coisa ou trocar de mensagem.
4. **Provas:**
   - flow novo cobrindo:
     - a dica aparece e some;
     - último slide + 1 toque fica, 2 toques vão ao resto do parágrafo, mais 1 vai ao parágrafo seguinte;
     - trecho que termina no fim do parágrafo vai direto ao seguinte;
     - "Limpar" mostra o marcador e → continua do lugar certo;
     - o mesmo na Bíblia;
     - o rodapé do telão segue certo (pág. nas Eras, par. nas mensagens).
   - Fotos em `docs/rodada-1.7/fotos/trecho/`.
5. **Fim:**
   - Rode a suíte inteira uma vez e depois o `npx tauri build`.
   - Feche **todas** as instâncias, inclusive a do Isaac (o app instalado), e não reabra: o maestro reinstala.
   - No `STATUS-claude.md`, escreva a seção "Trecho: continuar" e a linha `ETAPA: trecho pronto para instalar — {setup}`,
     termine com PRONTO e mande um `advisor reply`.

Testes numa cópia do banco com `AVDP_DATA_DIR`. Sem Holyrics real, sem commit, push ou publicação, sem elevação.
Não pergunte nada.
