import json,re,difflib
rows=json.load(open('data/pricecharting_raw.json'))
lst=json.loads(json.load(open('/tmp/claude-tool-results/2330eed7-40a2-5a11-a587-454ff1b67b9c/toolu_01PmqVtZzMkvhTYpzL6Y6ji3-1d1657ac.json'))[0]['text'])['entries']
covers=sorted(e['name'][7:-4] for e in lst if e['name'].startswith('covers/') and 'placeholder' not in e['name'])
gt=[l.split('=',1) for l in open('/mnt/user-data/uploads/project/games.txt').read().splitlines() if '=' in l]
ROM={'ii':'2','iii':'3','iv':'4','v':'5','vi':'6'}
def norm(t):
    t=t.lower().replace('&',' and ').replace("'",'')
    t=re.sub(r',\s*the$','',t); t=re.sub(r'^the\s+','',t)
    w=re.findall(r'[a-z0-9]+',t); return ''.join(ROM.get(x,x) for x in w if x!='the')
MANUAL={'NHL Hockey':'eahockey','NHL Hockey 94':'nhl94','Steel Empire':'empireofsteel','Tintin in Tibet':'tintinautibet',
 'Separation Anxiety':'venomspidermanseparationanxiety','Zombies Ate My Neighbors':'zombies',"Williams Arcade's Greatest Hits":'midwaypresentsarcadesgreatesthits',
 'Mazin Saga: Mutant Fighter':'mazinwars','Sensible Soccer: European Champions':'sensiblesoccer','International Sensible Soccer':'sensiblesoccerinternationaledition',
 'Winter Olympics: Lillehammer 94':'winterolympics','Knockout Boxing':'jamesbusterdouglasknockoutboxing','Davis Cup Tennis':'daviscamptennisdaviscampworldtour',
 'Sonic Spinball':'sonicthehedgehogspinball','Lethal Enforcers II':'lethalenforcersiigunfighters','Phantasy Star III':'phantasystariii','Lotus II: R.E.C.S.':'lotusii','Zool':'zoolninjaofthnthdimension','Double Dragon 3':'doubledragon3thearcadegame','Quackshot starring Donald Duck':'quackshotstarringdonaldduckquackshotilovedonaldduckguruziaouuohihou'}
BAD_FUZZY={'Fatal Fury 2','Hardball!','Super Monaco GP II','Double Dragon'}
gmap={}
for title,fn in gt: gmap.setdefault(norm(title),fn)
cset=set(covers)
for c in covers: gmap.setdefault(norm(c),c)
used=set()
for r in rows: r['cover']=None; r['how']=None
def assign(r,fn,how):
    if fn and fn in cset and fn not in used: r['cover']=fn; r['how']=how; used.add(fn); return True
for r in rows:
    if r['title'] in MANUAL: assign(r,MANUAL[r['title']],'manual')
for r in rows:
    if not r['cover']: assign(r,gmap.get(norm(r['title'])),'exact')
# prefix pass
for r in rows:
    if r['cover']: continue
    k=norm(r['title']); c=[x for x in covers if x not in used and len(k)>=5 and r['title'] not in BAD_FUZZY and (norm(x).startswith(k) or k.startswith(norm(x)) and len(norm(x))>=6)]
    if len(c)==1: assign(r,c[0],'prefix')
    elif len(c)>1: assign(r,sorted(c,key=lambda x:abs(len(x)-len(k)))[0],'prefix?')
for r in rows:
    if r['cover'] or r['title'] in BAD_FUZZY: continue
    k=norm(r['title']); pool=[x for x in covers if x not in used]
    m=difflib.get_close_matches(k,[norm(x) for x in pool],n=1,cutoff=0.8)
    if m: assign(r,pool[[norm(x) for x in pool].index(m[0])],'fuzzy')
json.dump(rows,open('data/games_matched.json','w'),indent=1)
print('matched',sum(1 for r in rows if r['cover']),'/',len(rows))
for h in ['prefix','prefix?','fuzzy']: print(h,[(r['title'],r['cover']) for r in rows if r['how']==h])
print('NO COVER:',[r['title'] for r in rows if not r['cover']])
print('UNUSED COVERS:',sorted(cset-used))
