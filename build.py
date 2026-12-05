from pathlib import Path
import re
import base64
import json
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")

def source(url):
    parsed = urlsplit(url)
    if parsed.scheme or parsed.netloc:
        raise ValueError(f"External resource: {url}")
    path = (root / parsed.path).resolve()
    if not path.is_relative_to(root):
        raise ValueError(f"Resource outside project: {url}")
    return path.read_text(encoding="utf-8")

def inline_cuisine_covers(css):
    def cover(match):
        path = root / match[1]
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return 'url("data:image/webp;base64,' + data + '")'
    return re.sub(r'url\("(assets/cuisines/[a-z-]+\.webp)"\)', cover, css)

def inline_photos(script):
    for directory, variable in [("ingredients", "ingredientPhotoAssets"), ("dishes", "recipePhotoAssets")]:
        photos = {}

        def photo(match):
            path = match[1]
            name = path.rsplit("/", 1)[1]
            if name not in photos:
                encoded = base64.b64encode((root / path).read_bytes()).decode("ascii")
                photos[name] = "data:image/webp;base64," + encoded
            return f'{variable}["{name}"]'

        script = re.sub(rf'"(assets/{directory}/[a-f0-9]{{12}}\.webp)"', photo, script)
        if photos:
            script = f"const {variable} = " + json.dumps(photos) + ";\n" + script
    return script

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + inline_cuisine_covers(source(m[1])) + '\n</style>', html)
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + inline_photos(source(m[1])) + '\n</script>', html)
# A single-file build does not use a web manifest or a service worker.
html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)" href="[^"]+">', '', html)
(root / "vkus_azii.html").write_text(html, encoding="utf-8")
print("vkus_azii.html")
