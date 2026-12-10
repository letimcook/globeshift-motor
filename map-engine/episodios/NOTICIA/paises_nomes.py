"""Nome de país → ISO3 (8 Dez 2026). A IA escreve nomes como «United States», «UK», «South Korea»; o motor
usa os ISO3 de dados/paises_info.json. Aceita: ISO3, ISO2, o nome do ficheiro, os apelidos abaixo e diferenças de
maiúsculas, acentos, pontuação e «the». Devolve None se não houver correspondência segura."""
import re
import unicodedata

APELIDOS = {
    "us": "USA", "usa": "USA", "u s": "USA", "united states": "USA", "america": "USA", "united states of america": "USA",
    "uk": "GBR", "u k": "GBR", "britain": "GBR", "great britain": "GBR", "united kingdom": "GBR", "england": "GBR",
    "russian federation": "RUS", "south korea": "KOR", "republic of korea": "KOR", "north korea": "PRK", "dprk": "PRK",
    "czech republic": "CZE", "czechia": "CZE", "iran": "IRN", "syria": "SYR", "turkey": "TUR", "turkiye": "TUR",
    "taiwan": "TWN", "vietnam": "VNM", "viet nam": "VNM", "laos": "LAO", "moldova": "MDA", "bolivia": "BOL",
    "venezuela": "VEN", "tanzania": "TZA", "ivory coast": "CIV", "cote d ivoire": "CIV", "cote divoire": "CIV", "congo": "COG",
    "dr congo": "COD", "drc": "COD", "democratic republic of the congo": "COD", "uae": "ARE",
    "united arab emirates": "ARE", "saudi arabia": "SAU", "ksa": "SAU", "palestine": "PSE", "gaza": "PSE",
    "west bank": "PSE", "macedonia": "MKD", "north macedonia": "MKD", "bosnia": "BIH", "eswatini": "SWZ",
    "swaziland": "SWZ", "myanmar": "MMR", "burma": "MMR", "cape verde": "CPV", "east timor": "TLS",
    "timor leste": "TLS", "the netherlands": "NLD", "holland": "NLD", "vatican": "VAT", "holy see": "VAT",
}


def _norma(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    return re.sub(r"^the ", "", s)


def iso3(nome, info):
    """ISO3 do país chamado «nome», ou None."""
    if not nome:
        return None
    bruto = str(nome).strip()
    if bruto.upper() in info:
        return bruto.upper()
    n = _norma(bruto)
    if n in APELIDOS and APELIDOS[n] in info:
        return APELIDOS[n]
    for k3, v in info.items():
        if _norma(v.get("nome", "")) == n or v.get("iso2", "").lower() == n:
            return k3
    return None
