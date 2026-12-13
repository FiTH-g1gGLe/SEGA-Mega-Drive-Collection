"""Download a front cover for every game that has no cover of its own yet, save it as
public/covers/<key>.webp (600px wide, like the owner's covers) and record it in data/games.json.
Uses the same order as the site: PAL ScreenScraper/hand-set scan via the live site, then PriceCharting's PAL photo."""
import io, json, sys, urllib.request
from PIL import Image

SITE = 'https://md-pal-archive.dj-giggle.workers.dev'
# ScreenScraper matched these to a related game (Bloodshot, NHL 95/96, Brian Lara 96), so use the PAL box photo.
PHOTO_ONLY = {'elitserien-95', 'elitserien-96', 'shane-warne-cricket', 'mike-ditka-power-football'}  # last one: ScreenScraper only has a fan-made box
# No PAL picture exists anywhere; the site shows its placeholder instead.
SKIP = {'miracle-piano-teaching-system'}
UA = {'user-agent': 'MDPALArchive-covers/1.0'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()

import time
# Opening the game list makes the site look up games still missing ScreenScraper info; give it time.
for _ in range(6):
    live = {g['key']: g for g in json.loads(get(SITE + '/api/games'))}
    missing = [g['key'] for g in json.load(open('data/games.json')) if not g.get('cover') and not g.get('hidden') and 'box-2D' not in (live.get(g['key'], {}).get('media') or [])]
    if not missing: break
    print('waiting for info on', missing); time.sleep(20)
data = json.load(open('data/games.json'))
done, failed = [], []
for g in data:
    if g.get('cover') or g.get('hidden') or g['key'] in SKIP:
        continue
    lg = live.get(g['key'], {})
    urls = []
    if 'box-2D' in (lg.get('media') or []) and g['key'] not in PHOTO_ONLY:
        urls.append(f"{SITE}/api/media/{g['key']}/box-2D")
    if g.get('pc_img'):
        urls.append(g['pc_img'].replace('/60.jpg', '/1600.jpg'))
    for u in urls:
        try:
            im = Image.open(io.BytesIO(get(u))).convert('RGB')
            if im.width > 600:
                im = im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS)
            im.save(f"public/covers/{g['key']}.webp", 'WEBP', quality=80)
            g['cover'] = g['key']
            done.append(f"{g['key']}  <- {u}")
            break
        except Exception as e:
            print('  failed', g['key'], u, e)
    else:
        failed.append(g['key'])
json.dump(data, open('data/games.json', 'w'), ensure_ascii=False, indent=1)
print(f'Saved {len(done)} covers'); print('\n'.join(done))
print('No cover found for:', failed)
