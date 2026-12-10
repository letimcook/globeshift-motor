"""V32: remove o fundo do retrato de Tusk e guarda PNG transparente em dados/fotos."""
from pathlib import Path
from PIL import Image
from rembg import new_session, remove

A = Path(__file__).parent / "dados"
s = new_session("u2net_human_seg")
for n, f in (("tusk", "tusk.jpg"),):
    r = remove(Image.open(A / "pessoas_orig" / f).convert("RGB"), session=s)
    r = r.crop(r.getbbox())
    r.thumbnail((900, 1200))
    r.save(A / "fotos" / f"{n}.png")
    print(n, r.size)
