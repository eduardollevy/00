import re
from pathlib import Path

raiz = Path(__file__).resolve().parent
pagina = raiz / "index.html"
html = pagina.read_text(encoding="utf-8")
for tag, nome in (("style", "style.css"), ("script", "app.js")):
    codigo = (raiz / nome).read_text(encoding="utf-8")
    html = re.sub(rf'(<{tag} data-src="{nome}">).*?(</{tag}>)', lambda m: m.group(1) + codigo + m.group(2), html, count=1, flags=re.S)
pagina.write_text(html, encoding="utf-8")
