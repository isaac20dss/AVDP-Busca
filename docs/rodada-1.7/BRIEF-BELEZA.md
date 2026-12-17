# Crítico de beleza: o que pode ficar mais bonito (pedido do Isaac, 2026-12-02 manhã)

Pedido: "faça mais vários ajustes no design, analise e faça um crítico procurando coisas para melhorar e não coisas com
problema. Ou seja, procure coisas que você pode deixar mais bonito baseado nos meus gostos."

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.

## O foco é oportunidade, não defeito
Os defeitos já passaram por dois críticos (`CRITICO-VISUAL.md` e `CRITICO-USO.md`, aplicados). Agora a pergunta é outra:
**onde a tela pode ficar mais bonita, mais caprichada e com mais cara própria, do jeito que o Isaac gosta?**
- Exemplos do que vale: hierarquia que pode respirar melhor, um detalhe de acabamento que eleva a peça (borda de luz
  sutil, sombra em camadas, vidro onde cabe), ritmo de espaçamento, tipografia (peso, tamanho, `tabular-nums`, entrelinha),
  ícones de um traço só, estados vazios com mais personalidade, microinterações que dão vida sem cansar.
- Não vale: trocar paleta, logo, o que vai para o telão, função ou atalho; enfeite gratuito; cortar informação que o
  operador usa ao vivo (densidade deliberada não é defeito).

## Gosto do Isaac (leia antes)
- `GOSTOS.md` na raiz do projeto.
- `C:\Users\User\Meu Drive\11-Inteligência Artificial\11.01 - Segundo Cérebro\11.01.01 - Obsidian\Obsidian
  MAXCOM\wiki\preferencias\gosto-visual-sites.md`. Em resumo: arredondado, translúcido/vidro, escuro, painéis densos bem
  acabados, fluidez; controle de alternar no mesmo lugar nos dois estados; campo numérico sem setinhas; cada projeto com
  cara própria (nada de cara genérica de IA).
- Skills de referência: `impeccable` (polish), `emil-design-eng` (acabamento e movimento), `better-typography`.

## Regras
- **Não abra o AVDP**: o Claude MAXCOM está usando o app agora (só abre uma instância).
  - Trabalhe com as fotos e o código: `docs/rodada-1.7/fotos/design/depois-*.png`, `fotos/design/1366/`,
    `fotos/flow2*-*.png`, `issac/fotos/`, `caqui/shots/`, `caqui-reteste/shots/`.
  - O CSS está em `app/src/styles.css` e os componentes em `app/src/components/`.
  - O Claude MAXCOM está mexendo agora na barra superior, nas Configurações e no leitor das Eras
    (`BRIEF-ERAS-PAGINA.md`). Não repita o que já está pedido lá; proponha o que vai além.
- **Não edite `app/`** (o Claude MAXCOM aplica). Sem commit/push.
- **Cada oportunidade traz:**
  - tela;
  - foto (caminho);
  - o que pode ficar mais bonito, em uma frase;
  - a mudança concreta, com seletor/arquivo e valores (ex.: `.panel { box-shadow: … }`, `arquivo:linha`);
  - o ganho (por que fica mais bonito, ligado a um gosto do Isaac);
  - **impacto** (alto / médio / sutil).
- Até 25 oportunidades, das de maior impacto para as sutis. Termine com `PRONTO` e responda com `advisor reply` curto
  (quantas por impacto).

## Divisão
- **Antigravity Issac** → `docs/rodada-1.7/BELEZA-JANELA.md`: janela principal. Inclui:
  - barra superior e abas Letras, Bíblia, Mensagens (lista, pesquisa, leitor), Textos e Mídia;
  - painel Ao vivo/Prévia, lista de reprodução e busca geral (Ctrl+K);
  - estados vazios e tela de boas-vindas.
- **Antigravity Caqui** → `docs/rodada-1.7/BELEZA-JANELAS.md`: tudo que abre por cima. Inclui:
  - Configurações (cada aba) e Créditos (o Isaac é o foco);
  - editores (música, texto, tema) e Importar;
  - perguntas (Confirm), avisos (toast), menus, tela de palco e seletor de monitor.
