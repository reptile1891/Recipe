from pathlib import Path
import re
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

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + source(m[1]) + '\n</style>', html)
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + source(m[1]) + '\n</script>', html)
# A single-file build does not use a web manifest or a service worker.
html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)" href="[^"]+">', '', html)
(root / "vkus_azii.html").write_text(html, encoding="utf-8")
print("vkus_azii.html")
