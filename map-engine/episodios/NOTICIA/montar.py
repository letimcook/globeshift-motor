"""Gera o cfg.json do Short (9:16): cabeçalho comum, funções do V20 e as cenas deste Short."""
import json
from pathlib import Path

AQUI = Path(__file__).parent
exec(open(AQUI / "_cabecalho.py", encoding="utf-8").read())
exec(open(AQUI / "_short20.py", encoding="utf-8").read())
