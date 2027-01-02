# The Map Today: REGRAS DO MOTOR (modelo Cuba)
2 Jan 2027, ordem do utilizador: «deve usar todas regras e correções como regras do motor para este e os próximos».
Cada regra diz onde é cumprida. `verifica.py` corre em todos os vídeos. **BLOQUEIA** = o vídeo não sai deste motor (sai o de reserva). **REPARA** = o motor corrige sozinho e avisa.

| # | Regra | Onde | Se falhar |
|---|---|---|---|
| 1 | Mínimo 60 s | plano.py escolhe a velocidade da voz; verifica.py | BLOQUEIA |
| 2 | A voz nunca pára para a imagem: silêncios até 0,45 s | narrar.py (GS_APARA) | AVISA |
| 3 | País dito = bandeira em cena na palavra. No mapa: pano projectado só no solo do país, ~3 s, depois fronteira. Fora do mapa: bandeira de tecido com o nome | plano.py, mt.js | REPARA |
| 4 | Pessoa dita = retrato recortado, pequeno, no canto, ~1,2 s, nunca sobre o acontecimento | mt.js | AVISA se não houver foto livre |
| 5 | Câmara sempre viva e com motivo: aproxima-se do que se nomeia | plano.py | BLOQUEIA se houver imagem parada |
| 6 | Nada atravessa nada | montagem.js mede as caixas dos objectos | AVISA com o instante |
| 7 | Navio só na água | mt.js procura a água mais próxima | REPARA |
| 8 | Míssil desaparece no impacto; avião dispara e sai; nada pára no fim do caminho | mt.js | — |
| 9 | Até 4 veículos ao mesmo tempo | plano.py | REPARA |
| 10 | Veículos 3D com luz e sombra próprias. Sem emoji, tracejado, néon, mãos, olhos em bandeiras ou vídeo real | mt.js | — |
| 11 | Legendas brancas grandes com contorno; a palavra dita a amarelo | mt.js | BLOQUEIA se faltarem palavras |
| 12 | Fontes no ecrã; CLAIMED / CONFIRMED / UNVERIFIED; posição estimada = ILLUSTRATIVE | plano.py | REPARA |
| 13 | Números e anos em serifa dourada que assenta | mt.js | — |
| 14 | Linhas só para medir ou para uma barreira, finas, cor de marfim | mt.js | — |
| 15 | Satélite nítido nas aproximações (até ~40 m por ponto) | dados3.py | AVISA |
| 16 | Som grave de gravações reais, sem música, sem agudos; voz à frente | som3.py | AVISA |
| 17 | Fecho único «Like and subscribe so you don't miss the next episode.» com o botão certo na palavra; nunca anunciar o próximo | plano.py, mt.js | BLOQUEIA |
| 18 | Revelação entre 55 e 75 % | plano.py | AVISA |
| 19 | Capa no fotograma 0, 2 a 4 palavras, um foco | mt.js | REPARA |
| 20 | Textos não se sobrepõem nem saem do ecrã | mt.js (lugares escolhidos antes) | REPARA |
| 21 | Motor nunca falha: repara e avisa; se não der, sai o motor NOTICIA | render.yml | reserva |
| 22 | Bandeiras juntas seguem o mapa: oeste à esquerda, leste à direita; 4 ou mais na mesma frase vão todas em pano, em duas filas | mt.js (grupos de bandeiras) | REPARA |

Cada correcção nova do utilizador entra nesta tabela E como medida em `verifica.py`.
