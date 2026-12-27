"""Siteyi tek dosyaya toplar: python3 paketle.py cikti.html"""
import base64, json, pathlib, re, sys
K = pathlib.Path(__file__).parent
oku = lambda p: (K / p).read_text(encoding='utf-8')
g = {f'veri/{n}.json': json.loads(oku(f'veri/{n}.json')) for n in ('ayar', 'anketler', 'ikili-anketler', 'olaylar', 'kararsizlar', 'gecenler', 'gecis-oranlari', 'fotograflar')}
g |= {f'asamalar/{n}.html': oku(f'asamalar/{n}.html') for n in ('genel', 'son10', 'son5', 'son1', 'secim', 'sonuc')}
g |= {f['dosya']: f"data:image/{'jpeg' if f['dosya'].endswith(('jpg', 'jpeg')) else f['dosya'].rsplit('.', 1)[1]};base64," + base64.b64encode((K / f['dosya']).read_bytes()).decode() for f in g['veri/fotograflar.json']['kisiler'].values()}
css = re.sub(r'url\((yazi/[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((K / m[1]).read_bytes()).decode() + ')', oku('site.css'))
h = oku('index.html')
h = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', '', h)  # tek dosyada kodlar sayfanın içinde
h = h.replace('</title>', '</title>\n<meta name="claude:search" content="Türkiye seçim geri sayımı. Seçime kalan süreyi, seçilen iki adayın anketlerdeki yarışını aylara göre bir animasyonla, parti anketlerini, seçim sistemini ve oy verme adımlarını gösterir. Deneme sayfasında dönem seçilir, tarih ve bileşenler değiştirilir.">')
h = h.replace('<link rel="stylesheet" href="site.css">', f'<style>\n{css}</style>')
h = h.replace('<script src="yaris.js"></script>', '<script>\n' + oku('yaris.js') + '</script>')
h = h.replace('<script src="site.js"></script>', '<script>window.GOMULU = ' + json.dumps(g, ensure_ascii=False).replace('</', '<\\/') + ';</script>\n<script>\n' + oku('site.js') + '</script>')
pathlib.Path(sys.argv[1]).write_text(h, encoding='utf-8')
