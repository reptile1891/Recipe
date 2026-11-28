from pathlib import Path
root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (root / "style.css").read_text(encoding="utf-8") + '\n</style>')
import re
for name in re.findall(r'<script src="([^"]+)"></script>', html):
    source = (root / name).read_text(encoding="utf-8")
    html = html.replace('<script src="' + name + '"></script>', '<script>\n' + source + '\n</script>')
(root / "vkus_azii.html").write_text(html, encoding="utf-8")
print("vkus_azii.html")
