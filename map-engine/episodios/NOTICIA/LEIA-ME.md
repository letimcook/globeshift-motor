# Motor NOTICIA (GlobeShift): guia para usar sem o Claude

Este motor faz o Short de notícia do GlobeShift (9:16) a partir de um `episodio.json`, gerado pela app (`animações\AUTOMACAO\globeshift.py roteiro Pn`). Não precisa de nenhuma IA: só Python, Node, ffmpeg e os modelos locais.

## Uso rápido
```
cd "D:\Projectos Claude 1\videos\map-engine\episodios\NOTICIA"
python render_noticia.py "<pasta do episódio>\episodio.json"              # MP4 completo
python render_noticia.py "<pasta do episódio>\episodio.json" --so-prova    # só 8 quadros-chave (rápido)
```
A saída fica em `SÉRIES\GLOBE SHIFT\AUTO_NOTICIAS\<id>\` (muda-se com `--saida` ou com a variável `GS_SAIDA`):
- `<id>.mp4`: o vídeo final, com a capa no fotograma 0;
- `<id>_capa.png`: a capa;
- `relatorio.json`: os passos, a duração, os LUFS, a concordância da voz e os avisos.

**Códigos de saída:**

| Código | Significado | O que fazer |
|---|---|---|
| 0 | pronto | — |
| 2 | faltam fotos ou miniaturas | ver `relatorio.json` |
| 3 | a voz no MP4 ficou abaixo de 90 % | ver `palavras_trocadas` e acrescentar a grafia fonética em `"voz"` no episodio.json |
| 1 | outro erro | — |

## O que faz cada ficheiro
| Ficheiro | Função |
|---|---|
| `render_noticia.py` | Corre tudo em sequência e escreve o relatório. Bloqueia execuções em paralelo com `diag/EM_USO.lock`, que se apaga se ficar preso mais de 3 h. |
| `noticia.py` | Converte o `episodio.json` para `dia.json` e escreve `narracao.txt`, `legendas.json` e `mapa_frases.json`. Copia as fotos (de `_FOTOS` ou do ficheiro indicado) e as miniaturas (de `BIBLIOTECA_MINIATURAS`, ou do ficheiro indicado). Transforma códigos como F-16 em "F-sixteen" na voz. |
| `narrar.py` | Voz Kokoro (am_michael) + tempo de cada palavra (`tempos.json`). |
| `montar.py` → `_cabecalho.py`, `_short20.py`, `cenas.py` | Gera `cfg.json`, a linha de tempo de todas as cenas. |
| `render.mjs` + `index.html` + `*.js` | Desenha cada fotograma no Chromium (Playwright) e grava o vídeo. |
| `som.py` | Música original baixa, efeitos e ducking por baixo da voz → `mix.wav`. |
| `../capa_gs.py` | Capa 1080×1920 (pílula + 2 linhas). O texto vem de `"capa"` e `"capa_pilula"` no episodio.json. |
| `verificar_voz.py` | Whisper (small.en) no MP4 final, comparado com o texto do ecrã. |

## Formato do episodio.json
O formato completo está em `D:\Bluetooh 2026\animações\SÉRIES\GLOBE SHIFT\ESPEC_APP_NOTICIAS.md`, secção «Formato acordado». O essencial:

**Topo:**
- `id`, `formato` ("short"), `titulo`, `capa`;
- `frases` (palavras a vermelho entre `*asteriscos*`);
- `voz` (grafia fonética);
- `gancho`, `reabre`, `revelacao`.

**`cenas[]`:**
- `frase` (índice ABSOLUTO onde a cena começa), `vista {lat, lon, r}`;
- `paises`, `pinos`, `rotas`, `fotos`, `miniaturas`, `cartoes`, `janela`.

Cada elemento leva `palavra` (a palavra da frase que o faz aparecer) e `frase` (índice absoluto).

**Fecho:** é sempre "Like and subscribe so you don't miss the next episode." e o motor acrescenta-o sozinho.

## Requisitos (para instalar num PC novo)
- **Windows, Python 3.13, Node 20+**, ffmpeg e ffprobe no PATH, e **uv** (`pip install uv`).
- **Pacotes Node:** `npm install` em `map-engine` (Playwright/Chromium).
- **Pacotes Python:** `render_noticia.py` usa `uv run --offline` com a cache `D:\Projectos Claude 1\videos\.uvcache` (variável `GS_UV_CACHE`). Num PC novo, correr uma vez SEM `--offline`, ou `uv pip install kokoro-onnx faster-whisper soundfile numpy scipy soxr`.
- **Modelos Kokoro:** `%USERPROFILE%\lemo-opuscar\core\tts\kokoro-v1.0.onnx` e `voices-v1.0.bin`.
- **Som:** `D:\Projectos Claude 1\videos\lemo-audio` (sampler e efeitos).
- **Imagens:** fotos em `map-engine\episodios\_FOTOS` (`fotos.json` com nome, cargo e crédito); miniaturas em `D:\Bluetooh 2026\animações\SÉRIES\GLOBE SHIFT\BIBLIOTECA_MINIATURAS`.
- **Placa gráfica:** o render usa a GPU (`ANGULO=gpu`). Sem GPU, apagar essa variável: fica mais lento (swiftshader).

## Diagnóstico
- **«palavra 'X' não está na frase N»** (aviso): a peça aparece no início da cena. Corrigir a `palavra` no episodio.json.
- **«NÃO PRONTO — falta: …»:** foto ou miniatura em falta. Pôr a imagem em `_FOTOS` ou na biblioteca, ou retirar a referência.
- **Voz errada numa palavra:** acrescentar `"voz": {"Palavra": "Grafia-fonética"}`, sempre com uma só palavra por palavra.
- **Ver um fotograma:** `node render.mjs quadros 3.5 10` → `diag\grade.jpg`.
