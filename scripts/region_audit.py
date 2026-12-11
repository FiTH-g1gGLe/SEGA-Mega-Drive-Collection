"""Compare our game list with Sega Retro's region categories and report games with no UK/EU release."""
import json, re, time, urllib.parse, urllib.request
API = 'https://segaretro.org/api.php'
UA = {'user-agent': 'MDPALArchive-audit/1.0 (personal collection site)'}

def members(cat):
    out, cont = [], {}
    while True:
        q = {'action': 'query', 'list': 'categorymembers', 'cmtitle': f'Category:{cat}', 'cmlimit': '500', 'format': 'json', **cont}
        with urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q), headers=UA), timeout=60) as r:
            d = json.load(r)
        out += [m['title'] for m in d['query']['categorymembers']]
        if 'continue' not in d: return out
        cont = {'cmcontinue': d['continue']['cmcontinue']}; time.sleep(0.5)

def redirects(titles):
    """Map every redirect title (alternate names) -> page title, for the given pages."""
    alias = {}
    for i in range(0, len(titles), 50):
        q = {'action': 'query', 'titles': '|'.join(titles[i:i+50]), 'prop': 'redirects', 'rdlimit': 'max', 'format': 'json'}
        with urllib.request.urlopen(urllib.request.Request(API + '?' + urllib.parse.urlencode(q), headers=UA), timeout=60) as r:
            d = json.load(r)
        for p in d['query']['pages'].values():
            for rd in p.get('redirects', []): alias[rd['title']] = p['title']
        time.sleep(0.5)
    return alias

norm = lambda t: re.sub(r'[^a-z0-9]', '', t.lower().replace('&', 'and').replace(' ii', ' 2').replace(' iii', ' 3'))
cats = {r: members(f'{r} Mega Drive games') for r in ['UK', 'EU', 'AU', 'BR', 'US', 'JP', 'FR', 'DE', 'ES', 'IT', 'SE', 'PT']}
for r, v in cats.items(): print(r, len(v))
allpages = sorted(set(sum(cats.values(), [])))
alias = redirects(allpages)
index = {}
for t in allpages: index.setdefault(norm(t), t)
for a, t in alias.items(): index.setdefault(norm(a), t)
regions_of = {}
for r, v in cats.items():
    for t in v: regions_of.setdefault(t, set()).add(r)

games = json.load(open('data/games.json'))
rows = []
for g in games:
    page = index.get(norm(g['title']))
    if not page:  # try dropping subtitles / "The"
        for cand in [g['title'].split(':')[0], re.sub(r'^the ', '', g['title'], flags=re.I), g['title'].split(' - ')[0]]:
            page = index.get(norm(cand))
            if page: break
    rg = sorted(regions_of.get(page, [])) if page else []
    rows.append({'key': g['key'], 'title': g['title'], 'page': page, 'regions': rg})
json.dump(rows, open('region_audit.json', 'w'), indent=1)
print('\n=== NOT UK or EU ===')
for r in rows:
    if r['page'] and not ({'UK', 'EU'} & set(r['regions'])): print(f"{r['key']} | {r['title']} | {r['page']} | {','.join(r['regions'])}")
print('\n=== NO MATCH ON SEGA RETRO ===')
for r in rows:
    if not r['page']: print(f"{r['key']} | {r['title']}")
print('\n=== EU but not UK-tagged ===')
for r in rows:
    if r['page'] and 'EU' in r['regions'] and 'UK' not in r['regions']: print(f"{r['key']} | {r['title']} | {','.join(r['regions'])}")
