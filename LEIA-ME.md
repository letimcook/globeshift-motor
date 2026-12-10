# GlobeShift — motor de render (nuvem)

Cópia pública do motor de vídeo do GlobeShift, para renderizar nas máquinas do GitHub Actions sem depender do PC.

- **O que está aqui:** o motor (`map-engine/episodios/NOTICIA`), fotos e miniaturas com licença livre, o código de som (Lemo-Opuscar, MIT).
- **O que NÃO está aqui:** chaves, tokens, roteiros por publicar, vídeos. O roteiro entra encriptado e o vídeo sai encriptado; o único segredo (`GS_CHAVE_NUVEM`) só abre esses pacotes.
- **Quem manda renderizar:** só o repositório privado do bot, com token do dono (`workflow_dispatch`). Propostas de alteração e visitas não accionam nada.
- **Actualização:** este repositório é refeito a partir do PC por `AUTOMACAO/pc/publicar_motor.py` — não editar aqui.

Licenças: imagens com o crédito em `map-engine/episodios/_FOTOS/fotos.json` e nos ficheiros `*_CREDITO.txt`; satélite NASA Blue Marble / EOX Sentinel-2 cloudless; fronteiras Natural Earth; bandeiras flagcdn; tipos de letra OFL; amostras de instrumentos VSCO 2 CE (descarregadas na hora).
