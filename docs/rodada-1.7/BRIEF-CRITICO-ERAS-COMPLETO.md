# Crítico de design: Eras Completo (pedido do Isaac, 2026-12-02)

Pedido: "aplique o design crítico nisso das Eras Completo que vai fazer, usando o design-combo e o create-project".
O Claude MAXCOM construiu a entrada "Uma Exposição das Sete Eras da Igreja - Completo" (`BRIEF-ERAS-COMPLETO.md`;
o que foi feito está na seção "Eras completo" do `STATUS-claude.md`). Agora o crítico olha **só essa peça**.

**Estilo:** andamento em 文言 curto; resultado, número e aviso em pt-BR claro; arquivo que fica em pt-BR normal.

## Como julgar
- **Lentes:** `/design-combo` em **Modo C** (auditar: portão com peças nativas, `count_tells`, `visant-killer`,
  `tapa-de-ux` nos assuntos tocados, `anti-burro` para o risco de projetar a parte errada) e o contrato de tela que a
  `/create-project` escreveu (os estados existem e se comportam como o contrato diz?).
- **Gosto do Isaac:** `GOSTOS.md` e `gosto-visual-sites.md` (do cofre). Paleta, logo e telão são fixos.
- **Duas listas no mesmo arquivo:**
  - **Defeitos:** corte, sobreposição, estado faltando, engasgo ao rolar, rodapé errado no telão.
  - **Oportunidades:** o que deixaria mais bonito e mais fácil de saber onde se está (era, capítulo, página).
- **Perguntas que guiam:**
  - Dá para saber em 1 segundo em que era e página se está?
  - O sumário é rápido de usar com o culto rolando?
  - As divisórias têm cara própria ou cara de template?
  - A tipografia do livro está confortável para ler longo?

## Regras
- **Rodar:** só o build da última linha `ETAPA:` do `STATUS-claude.md`. Use uma cópia de `%APPDATA%\br.avdp.busca\` com
  `AVDP_DATA_DIR` e controle por CDP na porta 9222. Telas em 1366×768 e 1920×1080.
  - O banco real já tem as Eras com páginas.
- **Não use** o Holyrics real nem monitor externo. **Não edite** `app/`. Ao terminar, **feche o AVDP**.
- **Cada item traz:** a tela ou o estado, a foto, o problema ou a oportunidade em uma frase, a mudança concreta
  (`arquivo:linha` quando souber), a gravidade ou o impacto, e se foi visto na tela ou é suspeita.
- No máximo 25 itens. Escreva em `docs/rodada-1.7/CRITICO-ERAS-COMPLETO.md`, termine com `PRONTO` e mande um
  `advisor reply` curto.
