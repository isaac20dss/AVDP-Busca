//! Cortes de slide iguais aos do telão do AVDP (`app/src/lib/slides.ts`): parágrafo longo dividido
//! no fim de frases, letra na ordem dos parágrafos, texto em blocos.

use once_cell::sync::Lazy;
use regex::Regex;

/// Tamanho como no JavaScript (unidades UTF-16; igual ao nº de caracteres no português).
fn len(s: &str) -> usize {
    s.encode_utf16().count()
}

/// Referência bíblica não se parte entre slides ("Mat. 16:17", "Is. 54:13", "I Cor. 2:6-16", "João 6:45"):
/// o ponto da abreviação vira U+E000 (não fecha frase) e os espaços viram U+00A0 (não separam palavra).
/// Mesma regra do `glueRefs` do app.
pub fn glue_refs(t: &str) -> String {
    static ABBR: Lazy<Regex> = Lazy::new(|| Regex::new(r"(^|[^\p{L}\d])(\p{Lu}\p{Ll}{0,5})\.( ?)(\d{1,3}:\d)").unwrap());
    static BOOK: Lazy<Regex> = Lazy::new(|| Regex::new(r"(\p{L}) (\d{1,3}:\d)").unwrap());
    static ORD: Lazy<Regex> = Lazy::new(|| Regex::new(r"(^|[^\p{L}\d])(I{1,3}|[1-3]) (\p{Lu}\p{Ll}{1,12}\x{E000}?\x{A0}?\d)").unwrap());
    let t = ABBR.replace_all(t, |c: &regex::Captures| {
        format!("{}{}\u{E000}{}{}", &c[1], &c[2], if c[3].is_empty() { "" } else { "\u{A0}" }, &c[4])
    });
    let t = BOOK.replace_all(&t, "${1}\u{A0}${2}");
    ORD.replace_all(&t, "${1}${2}\u{A0}${3}").into_owned()
}

/// Quebra um texto longo em pedaços de até `max` caracteres, no fim de frases, sem partir
/// referência bíblica (`chunkText`).
pub fn chunk_text(text: &str, max: usize) -> Vec<String> {
    let t = crate::text::squash_spaces(text);
    if t.is_empty() {
        return vec![];
    }
    if len(&t) <= max {
        return vec![t];
    }
    chunk_glued(&glue_refs(&t), max).into_iter().map(|s| s.replace('\u{E000}', ".").replace('\u{A0}', " ")).collect()
}

fn chunk_glued(t: &str, max: usize) -> Vec<String> {
    static SENTENCE: Lazy<Regex> = Lazy::new(|| Regex::new(r#"[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$"#).unwrap());
    let sentences: Vec<&str> = {
        let v: Vec<&str> = SENTENCE.find_iter(t).map(|m| m.as_str()).collect();
        if v.is_empty() { vec![t] } else { v }
    };
    let mut out: Vec<String> = vec![];
    let mut cur = String::new();
    for s in sentences {
        if len(&cur) + len(s) > max && !cur.is_empty() {
            out.push(cur.trim().to_string());
            cur.clear();
        }
        if len(s) > max {
            // frase gigante: corta por palavras
            for w in s.split(' ') {
                if len(&cur) + 1 + len(w) > max && !cur.is_empty() {
                    out.push(cur.trim().to_string());
                    cur.clear();
                }
                if !cur.is_empty() {
                    cur.push(' ');
                }
                cur.push_str(w);
            }
        } else {
            cur.push_str(s);
        }
    }
    if !cur.trim().is_empty() {
        out.push(cur.trim().to_string());
    }
    keep_closers(&mut out);
    // evita último pedaço minúsculo
    if out.len() > 1 && len(out.last().unwrap()) * 4 < max {
        let last = out.pop().unwrap();
        let prev = out.last_mut().unwrap();
        prev.push(' ');
        prev.push_str(&last);
    }
    out
}

/// O fechamento (`]`, `)`, `}`, `»`, aspas; a reta só com uma aberta antes; com a pontuação grudada) não começa slide sozinho: volta para o pedaço de
/// antes, sem espaço; pedaço que fica vazio sai. Com palavras antes dele, fica. Mesma regra do `keepClosers` do app.
fn keep_closers(out: &mut Vec<String>) {
    // pontuação grudada e até entre os fechamentos ("].)"); depois: espaço, fim ou travessão colado ("]—e")
    static CLOSER: Lazy<Regex> = Lazy::new(|| Regex::new(r#"^(?:[\])}»”’"][.,;:!?…]*)+"#).unwrap());
    let mut i = 1;
    let mut again = false;
    while i < out.len() {
        // aspa reta só fecha se há uma aberta antes no parágrafo (nº ímpar delas)
        let quotes_before: usize = out[..i].iter().map(|s| s.matches('"').count()).sum();
        let m = CLOSER.find(&out[i]).filter(|m| {
            let after = out[i][m.end()..].chars().next();
            after.is_none_or(|c| c.is_whitespace() || c == '—' || c == '–') && (!m.as_str().contains('"') || quotes_before % 2 == 1)
        });
        let Some(m) = m else {
            i += 1;
            again = false;
            continue;
        };
        let closer = m.as_str().to_string();
        let rest = out[i][m.end()..].trim().to_string();
        if again {
            out[i - 1].push(' ');
        }
        out[i - 1].push_str(&closer);
        if rest.is_empty() {
            out.remove(i);
            again = false;
        } else {
            // confere de novo o mesmo pedaço: em "[Amém.] ) E…" o ")" também volta (com o espaço que tinha)
            out[i] = rest;
            again = true;
        }
    }
}

/// Parágrafos da letra (separados por linha em branco), sem a linha de etiqueta ("Refrão:").
fn lyric_paragraphs(lyrics: &str) -> Vec<Vec<String>> {
    static LABEL: Lazy<Regex> = Lazy::new(|| {
        Regex::new(r"(?i)^\s*[\[(]?\s*(refr[aã]o|coro|chorus|ponte|bridge|pr[eé]-?refr[aã]o|final|intro|verso|estrofe|parte)\b[^\n\]):]*[\])]?:?\s*$").unwrap()
    });
    static BLANK: Lazy<Regex> = Lazy::new(|| Regex::new(r"\n\s*\n+").unwrap());
    let norm = lyrics.replace("\r\n", "\n").replace('\r', "\n");
    let mut out = vec![];
    for b in BLANK.split(&norm) {
        let mut lines: Vec<String> = b.split('\n').map(|l| l.trim().to_string()).filter(|l| !l.is_empty()).collect();
        if lines.is_empty() {
            continue;
        }
        if lines.len() > 1 && LABEL.is_match(&lines[0]) {
            lines.remove(0);
        }
        out.push(lines);
    }
    out
}

/// "1,2,3,2" → índices válidos; vazio = todos na ordem (`parseOrder`).
fn parse_order(order: &str, count: usize) -> Vec<usize> {
    let nums: Vec<usize> = order
        .split(|c: char| c.is_whitespace() || c == ',' || c == ';')
        .filter_map(|s| s.parse::<i64>().ok())
        .filter(|&n| n >= 1 && (n as usize) <= count)
        .map(|n| n as usize - 1)
        .collect();
    if nums.is_empty() { (0..count).collect() } else { nums }
}

/// Letra na ordem dos slides (refrão repetido), um slide por parágrafo, separados por linha em branco.
pub fn song_text(lyrics: &str, order: &str) -> String {
    let paras = lyric_paragraphs(lyrics);
    parse_order(order, paras.len()).into_iter().map(|i| paras[i].join("\n")).collect::<Vec<_>>().join("\n\n")
}

/// Texto avulso em blocos; bloco maior que `max` é cortado como as mensagens (`textSlides`).
pub fn text_slides(body: &str, max: usize) -> Vec<String> {
    static BLANK: Lazy<Regex> = Lazy::new(|| Regex::new(r"\n\s*\n+").unwrap());
    let norm = body.replace("\r\n", "\n").replace('\r', "\n");
    let mut out = vec![];
    for b in BLANK.split(&norm).map(str::trim).filter(|b| !b.is_empty()) {
        if len(b) <= max {
            out.push(b.to_string());
        } else {
            out.extend(chunk_text(b, max));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn short_text_is_one_slide() {
        assert_eq!(chunk_text("  Uma  frase\ncurta. ", 420), vec!["Uma frase curta."]);
        assert!(chunk_text("   ", 420).is_empty());
    }

    #[test]
    fn same_cut_as_the_app() {
        // saídas do chunkText do app (slides.ts) rodado no Node com estes mesmos textos (2026-10-18)
        let w7 = "palavra palavra palavra palavra palavra palavra palavra";
        let cases: Vec<(String, usize, Vec<&str>)> = vec![
            (
                "Primeira frase aqui. Segunda frase um pouco maior que a primeira! Terceira? Quarta frase final.".into(),
                40,
                vec!["Primeira frase aqui.", "Segunda frase um pouco maior que a", "primeira! Terceira? Quarta frase final."],
            ),
            ("palavra ".repeat(30) + "fim.", 60, vec![w7, w7, w7, w7, "palavra palavra fim."]),
            (
                "E Ele disse: “Eu sou a luz do mundo.” Quem me segue não andará em trevas… Mas terá a luz da vida. Amém!".into(),
                50,
                vec!["E Ele disse: “Eu sou a luz do mundo.”", "Quem me segue não andará em trevas…", "Mas terá a luz da vida. Amém!"],
            ),
            (
                "...Começa com reticências. E segue, sem parar, com uma frase bem comprida que passa do limite de caracteres permitido aqui".into(),
                50,
                vec!["Começa com reticências.", "E segue, sem parar, com uma frase bem comprida que", "passa do limite de caracteres permitido aqui"],
            ),
        ];
        for (text, max, want) in cases {
            assert_eq!(chunk_text(&text, max), want, "{text}");
        }
    }

    #[test]
    fn closers_do_not_start_a_slide_alone() {
        // mesmos casos e saídas do tools/slides.test.mjs do app (keepClosers), 2026-12-01
        let cases: Vec<(&str, usize, Vec<&str>)> = vec![
            ("Ele disse assim. [Congregação: Amém.] E então o irmão continuou falando.", 38, vec!["Ele disse assim. [Congregação: Amém.]", "E então o irmão continuou falando."]),
            ("Leia isto {veja o capítulo.} Depois volte ao começo do texto.", 28, vec!["Leia isto {veja o capítulo.}", "Depois volte ao começo do texto."]),
            ("Ele gritou: «Olha o Cordeiro!» E todos olharam para lá.", 30, vec!["Ele gritou: «Olha o Cordeiro!»", "E todos olharam para lá."]),
            ("Está escrito [em Atos 2.]. Então Pedro se levantou e falou.", 26, vec!["Está escrito [em Atos 2.].", "Então Pedro se levantou e falou."]),
            ("Começa aqui [nota do editor.]", 28, vec!["Começa aqui [nota do editor.]"]),
            ("[a b c d e f g h i j k l m n o p]", 12, vec!["[a b c d e f", "g h i j k l", "m n o p]"]),
            ("Primeira frase curta. (Segunda frase entre parênteses aqui.)", 40, vec!["Primeira frase curta.", "(Segunda frase entre parênteses aqui.)"]),
            ("Fim da primeira frase. \"Começo da citação que segue.\"", 32, vec!["Fim da primeira frase.", "\"Começo da citação que segue.\""]),
            ("Ele disse: \"Eles entraram no princípio. \" \" E lembrem-se, foi no entardecer.\"", 44, vec!["Ele disse: \"Eles entraram no princípio.\"", "\" E lembrem-se, foi no entardecer.\""]),
            ("Fim aqui agora. \" Abre com espaço e segue a citação.\"", 18, vec!["Fim aqui agora.", "\" Abre com espaço", "e segue a", "citação.\""]),
            ("Ele disse (citando [em Atos 2.].) E então o povo ouviu tudo.", 32, vec!["Ele disse (citando [em Atos 2.].)", "E então o povo ouviu tudo."]),
            ("Ele disse (citando [em Atos 2.].)", 30, vec!["Ele disse (citando [em Atos 2.].)"]),
            ("Ele disse assim (nota [Amém.] ) E então o irmão continuou falando.", 34, vec!["Ele disse assim (nota [Amém.] )", "E então o irmão continuou falando."]),
            ("Ele disse [nota do editor.]—e continuou falando muito.", 28, vec!["Ele disse [nota do editor.]", "—e continuou falando muito."]),
        ];
        for (text, max, want) in cases {
            assert_eq!(chunk_text(text, max), want, "{text}");
        }
    }

    #[test]
    fn bible_reference_stays_in_one_slide() {
        // saídas do chunkText do app (slides.ts) no Node com o mesmo texto (2026-10-28)
        let t = "Volte porém a Is. 54:13 de onde isto foi tirado e assim se lê: \"E todos os teus filhos serão discípulos do Senhor.\" Os TODOS de Deus são os FILHOS de Deus. Veja Mat. 16:17 e I Cor. 2:6-16 também, e Mat.16:17.";
        assert_eq!(
            chunk_text(t, 60),
            vec![
                "Volte porém a Is. 54:13 de onde isto foi tirado e assim se",
                "lê: \"E todos os teus filhos serão discípulos do Senhor.\"",
                "Os TODOS de Deus são os FILHOS de Deus.",
                "Veja Mat. 16:17 e I Cor. 2:6-16 também, e Mat.16:17.",
            ]
        );
        assert_eq!(chunk_text("a b c d e f g h i j em João 6:45 e mais", 22), vec!["a b c d e f g h i j em", "João 6:45 e mais"]);
    }

    #[test]
    fn song_order_and_labels() {
        // "Estrofe 1" sozinho na linha também é etiqueta (mesma regra do app)
        let lyrics = "Primeira linha\nlinha dois\n\nRefrão:\nSanto, santo\n\nEstrofe 2\nÚltima";
        assert_eq!(song_text(lyrics, ""), "Primeira linha\nlinha dois\n\nSanto, santo\n\nÚltima");
        assert_eq!(song_text(lyrics, "1,2,3,2"), "Primeira linha\nlinha dois\n\nSanto, santo\n\nÚltima\n\nSanto, santo");
        assert_eq!(song_text(lyrics, "9, x"), song_text(lyrics, ""));
    }

    #[test]
    fn text_blocks() {
        let body = "Título\n\nBloco curto\ncom duas linhas\r\n\r\n\r\nOutro.";
        assert_eq!(text_slides(body, 420), vec!["Título", "Bloco curto\ncom duas linhas", "Outro."]);
    }
}
