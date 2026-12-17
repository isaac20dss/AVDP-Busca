// Teste do divisor de slides (src/lib/slides.ts) sem abrir o app: node tools/slides.test.mjs
// (Node 23.6+ lê o .ts direto). Mesmos casos no `avdp-consulta/src/slides.rs` (keep_closers_*).
import assert from 'node:assert/strict'
import { chunkText, messageSlides, msgFooter, paraChunks, paraMark } from '../src/lib/slides.ts'

let n = 0
const eq = (got, want, name) => {
  assert.deepEqual(got, want, name)
  n++
}

// fechamento sozinho no começo do slide seguinte volta para o de antes (abre, a frase inteira e só o fecha do outro lado)
eq(chunkText('Ele disse assim. [Congregação: Amém.] E então o irmão continuou falando.', 38), ['Ele disse assim. [Congregação: Amém.]', 'E então o irmão continuou falando.'], 'colchete')
eq(chunkText('Primeira frase aqui (como está escrito.) E segue o resto da frase.', 40), ['Primeira frase aqui (como está escrito.)', 'E segue o resto da frase.'], 'parênteses (já ia junto)')
eq(chunkText('Leia isto {veja o capítulo.} Depois volte ao começo do texto.', 28), ['Leia isto {veja o capítulo.}', 'Depois volte ao começo do texto.'], 'chaves')
eq(chunkText('Ele gritou: «Olha o Cordeiro!» E todos olharam para lá.', 30), ['Ele gritou: «Olha o Cordeiro!»', 'E todos olharam para lá.'], 'aspas angulares')
// com a pontuação grudada no fechamento
eq(chunkText('Está escrito [em Atos 2.]. Então Pedro se levantou e falou.', 26), ['Está escrito [em Atos 2.].', 'Então Pedro se levantou e falou.'], 'fecha + ponto')
// o fechamento era o slide inteiro: o slide some
eq(chunkText('Começa aqui [nota do editor.]', 28), ['Começa aqui [nota do editor.]'], 'só o fechamento (antes: "editor. ]" com espaço)')
eq(chunkText('Começa aqui [nota do editor.] Depois vem outra frase longa.', 28), ['Começa aqui [nota do editor.]', 'Depois vem outra frase longa.'], 'fechamento + frase seguinte')
// frase gigante cortada por palavras: o "]" grudado na palavra continua com ela (tem palavra antes dele)
eq(chunkText('[a b c d e f g h i j k l m n o p]', 12), ['[a b c d e f', 'g h i j k l', 'm n o p]'], 'palavra + fechamento fica')
// fechamento com mais palavras antes, no slide seguinte: deixa como está
eq(chunkText('Primeira frase curta. (Segunda frase entre parênteses aqui.)', 40), ['Primeira frase curta.', '(Segunda frase entre parênteses aqui.)'], 'frase inteira no seguinte')
// abre aspas no começo do slide não é fechamento
eq(chunkText('Fim da primeira frase. "Começo da citação que segue."', 32), ['Fim da primeira frase.', '"Começo da citação que segue."'], 'aspas de abrir ficam')
// aspa reta: só fecha se há uma aberta antes (texto real 54-…§77: `princípio. " " E…` = a 1ª fecha, a 2ª abre)
eq(chunkText('Ele disse: "Eles entraram no princípio. " " E lembrem-se, foi no entardecer."', 44), ['Ele disse: "Eles entraram no princípio."', '" E lembrem-se, foi no entardecer."'], 'aspas retas: fecha e abre')
eq(chunkText('Fim aqui agora. " Abre com espaço e segue a citação."', 18), ['Fim aqui agora.', '" Abre com espaço', 'e segue a', 'citação."'], 'aspa reta de abrir com espaço fica')
// revisão REVISAO-AD (C3): pontuação entre fechamentos, fechamentos separados por espaço e travessão colado
eq(chunkText('Ele disse (citando [em Atos 2.].) E então o povo ouviu tudo.', 32), ['Ele disse (citando [em Atos 2.].)', 'E então o povo ouviu tudo.'], 'fechamentos aninhados com ponto no meio')
eq(chunkText('Ele disse (citando [em Atos 2.].)', 30), ['Ele disse (citando [em Atos 2.].)'], 'aninhados no fim do parágrafo, sem espaço')
eq(chunkText('Ele disse assim (nota [Amém.] ) E então o irmão continuou falando.', 34), ['Ele disse assim (nota [Amém.] )', 'E então o irmão continuou falando.'], 'dois fechamentos separados por espaço')
eq(chunkText('Ele disse [nota do editor.]—e continuou falando muito.', 28), ['Ele disse [nota do editor.]', '—e continuou falando muito.'], 'fechamento com travessão colado')
// vale para a mensagem/trecho/texto (paraChunks usa o mesmo divisor)
eq(paraChunks('Ele disse assim. [Congregação: Amém.] E então o irmão continuou falando.', 38), ['Ele disse assim. [Congregação: Amém.]', 'E então o irmão continuou falando.'], 'paraChunks')
// nada mudou no que não tem fechamento
eq(chunkText('Primeira frase aqui. Segunda frase um pouco maior que a primeira! Terceira? Quarta frase final.', 40), ['Primeira frase aqui.', 'Segunda frase um pouco maior que a', 'primeira! Terceira? Quarta frase final.'], 'sem fechamento: igual a antes')

// Eras (source "livro") com "pág.", mensagens com o símbolo das Configurações (Isaac, 2026-12-02)
const info = { codigo: 'ERAS-03', titulo: 'A Era de Esmirna', num: 5 }
eq(msgFooter('{codigo} · {titulo} · par. {num}', { ...info, book: true, page: 91 }), 'ERAS-03 · A Era de Esmirna · pág. 91', 'rodapé das Eras: pág. no lugar de par.')
eq(msgFooter('{codigo} · {titulo} · §{num}', { ...info, book: true, page: 91 }), 'ERAS-03 · A Era de Esmirna · pág. 91', 'rodapé das Eras: pág. no lugar de §')
eq(msgFooter('{codigo} · {titulo} · par. {num}', { ...info, codigo: '63-0324N', num: 12 }), '63-0324N · A Era de Esmirna · par. 12', 'rodapé de mensagem: símbolo configurado')
eq(msgFooter('{codigo} · {titulo} · par. {num}', { ...info, book: true, page: 0 }), 'ERAS-03 · A Era de Esmirna', 'Eras sem página: sem número (nunca o nº da linha)')
eq(paraMark({ num: 7, page: 92 }, true), 'pág. 92', 'marca das Eras')
eq(paraMark({ num: 7, page: 0 }, false, 'par. '), 'par. 7', 'marca de mensagem')
const eras = messageSlides([{ id: 1, num: 3, seq: 2, text: 'Texto curto.', page: 91 }], { code: 'ERAS-03', title: 'T', footer: '{codigo} · par. {num}', book: true }, { chunkChars: 400 })
eq([eras[0].label, eras[0].footer], ['pág. 91', 'ERAS-03 · pág. 91'], 'slide das Eras: rótulo e rodapé com pág.')
const msg = messageSlides([{ id: 1, num: 3, seq: 2, text: 'Texto curto.', page: 0 }], { code: '63-0324N', title: 'T', footer: '{codigo} · par. {num}' }, { chunkChars: 400 })
eq([msg[0].label, msg[0].footer], ['§3', '63-0324N · par. 3'], 'slide de mensagem: igual a antes')

// cache da divisão: a 2ª chamada devolve o mesmo, e mexer no que voltou não estraga a próxima
const longo = 'Primeira frase do bloco. '.repeat(30)
const d1 = paraChunks(longo, 120, 20)
d1.push('lixo')
eq(paraChunks(longo, 120, 20), d1.slice(0, -1), 'paraChunks com cache: mesmo resultado e cópia independente')
eq(paraChunks(longo, 200, 20).length < d1.length - 1, true, 'paraChunks com cache: outro tamanho de slide, outra divisão')

console.log(`slides: ${n}/${n} OK`)
