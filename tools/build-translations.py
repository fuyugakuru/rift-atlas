"""Build an offline English dictionary. Never sends profiles or database content.
Run with Python 3: tools/build-translations.py [--translate] [--install]
Only public, checked-in site content is read; visitors make no translation requests.
"""
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
import json,re,urllib.request,urllib.parse,time,concurrent.futures,sys,collections
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'locales';OUT.mkdir(exist_ok=True)
CYR=re.compile('[А-Яа-яЁё]')
def norm(s):return re.sub(r'\s+',' ',s).strip()
texts=set();preferred={}
def add(s):
 s=norm(s)
 if any(x in s for x in ('querySelector','=>','function numericText','function loadSitePresence')) or s.startswith("';"):return
 if CYR.search(s) and len(s)<12000 and not s.startswith(('http','assets/')):texts.add(s)
class Extract(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.skip=0
 def handle_starttag(self,t,a):
  if t in ('script','style','code','pre'):self.skip+=1
  if not self.skip:
   for k,v in a:
    if k in ('title','aria-label','alt','placeholder','content') and v:add(v)
 def handle_endtag(self,t):
  if t in ('script','style','code','pre'):self.skip=max(0,self.skip-1)
 def handle_data(self,s):
  if not self.skip:add(s)
def html(s):
 try:Extract().feed(s)
 except Exception:pass
class RichExtract(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[]
 def handle_starttag(self,t,a):
  attrs=dict(a);classes=attrs.get('class','').split()
  rich=bool(set(classes)&{'ability-description','item-description','item-effects'}) or t=='p' and any('item-detail-effects' in c for _,c,_ in self.stack)
  if t=='br':
   for _,_,buf in self.stack:
    if buf is not None:buf.append('\n')
  if t not in ('img','br','input','meta','link','hr','source','wbr','area','embed','param','track','col'):self.stack.append((t,classes,[] if rich else None))
 def handle_startendtag(self,t,a):pass
 def handle_data(self,s):
  if any(t in ('script','style','svg') for t,_,_ in self.stack):return
  for _,_,buf in self.stack:
   if buf is not None:buf.append(s)
 def handle_endtag(self,t):
  index=next((i for i in range(len(self.stack)-1,-1,-1) if self.stack[i][0]==t),None)
  if index is None:return
  for _,_,buf in self.stack[index:]:
   if buf is not None:add(''.join(buf))
  del self.stack[index:]
def walk(v):
 if isinstance(v,str):html(v) if '<' in v and '>' in v else add(v)
 elif isinstance(v,list):
  for x in v:walk(x)
 elif isinstance(v,dict):
  for x in v.values():walk(x)
for p in ROOT.glob('*.html'):
 source=p.read_text(encoding='utf-8-sig');html(source);RichExtract().feed(source)
for p in ROOT.glob('*.json'):
 if any(x in p.name for x in ('before-','errors','stats','history')):continue
 try:walk(json.loads(p.read_text(encoding='utf-8-sig')))
 except Exception:pass
# Strings and template text; executable code/identifiers are never rewritten.
literal=re.compile(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|`(?:\\.|[^`\\])*`',re.S)
for p in ROOT.glob('*.js'):
 if p.name=='i18n.js':continue
 for m in literal.finditer(p.read_text(encoding='utf-8-sig')):
  s=m.group()[1:-1]
  if not CYR.search(s):continue
  s=s.replace('\\n','\n').replace('\\"','"').replace("\\'","'")
  for part in re.split(r'\$\{[^}]*\}',s):
   if '<' in part and '>' in part:html(part)
   elif not any(x in part for x in ('document.','querySelector','=>','function(')):add(part)
if (ROOT/'tools/translation-strings.json').exists():
 for s in json.loads((ROOT/'tools/translation-strings.json').read_text(encoding='utf-8')):
  if '<' in s and '>' in s:html(s)
  else:add(s)
def prefer(a,b):
 if not a or not b:return
 a,b=norm(a),norm(b)
 if CYR.search(a) and not CYR.search(b):preferred[a]=b;texts.add(a)
# Existing English identities are more accurate than back-translating game terms.
labels=json.loads((ROOT/'build-labels-ru.json').read_text(encoding='utf-8-sig'))
for en,ru in labels.get('names',{}).items():prefer(ru,en)
for p in ROOT.glob('item-*.html'):
 s=p.read_text(encoding='utf-8-sig')
 ru=re.search(r'<h1[^>]*>(.*?)</h1>',s,re.S)
 en=re.search(r'<p[^>]*class="item-detail-english"[^>]*>(.*?)</p>',s,re.S)
 if ru and en:prefer(unescape(ru[1]),unescape(en[1]))
runesText=(ROOT/'runes-data.js').read_text(encoding='utf-8-sig')
runes=json.JSONDecoder().raw_decode(runesText[runesText.index('{'):])[0]
for id,rune in runes['runes'].items():prefer(rune['name'],id)
skins=json.loads((ROOT/'champion-skins.json').read_text(encoding='utf-8-sig'))['champions']
names={}
for id,entries in skins.items():
 for skin in entries:
  en=skin.get('englishName','');champ=skin.get('championEnglish','')
  if champ:names[id]=champ.title()
  prefer(skin.get('officialName'),en)
  if skin.get('rarity')=='base':prefer(skin.get('name'),champ.title()+' · Default skin')
  elif en:
   short=en.rsplit(',',1)[-1].strip() if ',' in en else en
   prefer(skin.get('name'),short.title())
catalog=json.loads((ROOT/'champion-catalog.json').read_text(encoding='utf-8-sig'))
for c in catalog:
 en=names.get(c['id']) or c['id'].replace('-',' ').title()
 en={'Dr Mundo':'Dr. Mundo','Kaisa':"Kai’Sa",'Khazix':"Kha’Zix",'Chogath':"Cho’Gath",'Kogmaw':"Kog’Maw",'Reksai':"Rek’Sai",'Jarvan Iv':'Jarvan IV','Aurelion Sol':'Aurelion Sol','Master Yi':'Master Yi','Nunu Willump':'Nunu & Willump','K Sante':"K’Sante"}.get(en,en)
 for ru in (c['name'],c['name'].title(),c['name'].lower()):prefer(ru,en.upper() if ru.isupper() else en)
 for ru in (c['name'],c['name'].title()):
  prefer('Открыть страницу '+ru,'Open '+en+' page')
  prefer('Добавить '+ru+' в избранное','Add '+en+' to favorites')
  prefer('Убрать '+ru+' из избранного','Remove '+en+' from favorites')
 base=next((s for s in skins.get(c['id'],[]) if s.get('rarity')=='base'),{})
 if ',' in base.get('englishName',''):prefer(c.get('subtitle'),base['englishName'].split(',',1)[1].strip().title())
# Match ability names by champion and slot, not by a machine translation.
abilities=json.loads((ROOT/'champion-abilities.json').read_text(encoding='utf-8-sig'))['champions']
values=json.loads((ROOT/'ability-values.json').read_text(encoding='utf-8-sig'))['champions']
numbers=lambda s:collections.Counter(x.replace(',','.') for x in re.findall(r'\d+(?:[.,]\d+)?',s))
def originalDescriptions(v):
 if isinstance(v,dict):
  ru,en=v.get('description'),v.get('original')
  if isinstance(ru,str) and isinstance(en,str) and numbers(ru)==numbers(en):prefer(ru,en)
  for x in v.values():originalDescriptions(x)
 elif isinstance(v,list):
  for x in v:originalDescriptions(x)
originalDescriptions(values)
originalDescriptions(json.loads((ROOT/'build-asset-details.json').read_text(encoding='utf-8-sig')))
for id,c in abilities.items():
 for a,b in zip(c.get('abilities',[]),values.get(id,{}).get('abilities',[])):prefer(a.get('name'),b.get('name'))
overrides={
 'Обзор':'Overview','Чемпионы':'Champions','Предметы':'Items','Руны':'Runes','Матчапы':'Matchups','Тир-лист':'Tier list','Патчи':'Patches','Таймеры':'Timers',
 'Войти':'Sign in','Мой профиль':'My profile','Личный кабинет':'My account','Друзья':'Friends','НАВИГАЦИЯ':'NAVIGATION','К содержанию':'Skip to content',
 'Линия':'Lane','Линии':'Lanes','Роль':'Role','Роли':'Roles','Барон':'Baron','Барон линия':'Baron lane','Линия Барона':'Baron lane','Линия барона':'Baron lane','Линия Дракона':'Dragon lane','Линия дракона':'Dragon lane','Мид':'Mid','Лес':'Jungle','Поддержка':'Support',
 'МАГ':'MAGE','УБИЙЦА':'ASSASSIN','ТАНК':'TANK','БОЕЦ':'FIGHTER','СТРЕЛОК':'MARKSMAN','ПОДДЕРЖКА':'SUPPORT','Сложность':'Difficulty','Низкая':'Easy','Средняя':'Moderate','Высокая':'Hard',
 'Алмаз':'Diamond','Мастер':'Master','Грандмастер':'Grandmaster','Претендент':'Challenger','Суверен':'Sovereign',
 'Победы':'Win rate','Пики':'Pick rate','Баны':'Ban rate','Поражения':'Loss rate','Победа':'Victory','Поражение':'Defeat','Сборки':'Builds','Сборки игроков':'Community builds','Прокачка навыков':'Skill order','Заклинания':'Summoner spells','Навыки':'Abilities','Хорошая синергия':'Good synergy',
 'АП':'AP','АД':'AD','ХП':'HP','силы умений':'AP','силы атаки':'AD','магического урона':'magic damage','физического урона':'physical damage','чистого урона':'true damage',
 'Казнь электричеством':'Electrocute','Завоеватель':'Conqueror','Удар на опережение':'First Strike','Легенда: рвение':'Legend: Alacrity','Легенда: ускорение':'Legend: Haste',
 'Проверено':'Reviewed','Не проверено':'Not reviewed','Администратор':'Administrator','Гл. администратор':'Head administrator','Модератор':'Moderator',
 'Обычный':'Standard','Базовый':'Default','Эпический':'Epic','Легендарный':'Legendary','Престижный':'Prestige','Эксклюзивный':'Exclusive',
 'Текущий патч':'Current patch','ПАТЧ':'PATCH','Патч':'Patch','СПРАВОЧНИК WILD RIFT':'WILD RIFT COMPANION','Карта Ущелья':'Wild Rift map','Уведомления':'Notifications',
 'января':'January','февраля':'February','марта':'March','апреля':'April','мая':'May','июня':'June','июля':'July','августа':'August','сентября':'September','октября':'October','ноября':'November','декабря':'December',
 'г.':'','Приостановить движение чемпионов':'Pause champion carousel','Продолжить движение чемпионов':'Resume champion carousel',
 'Убийца':'Assassin','Маг':'Mage','Танк':'Tank','Боец':'Fighter','Стрелок':'Marksman','Барона':'Baron','Барона (топ)':'Baron (top)','Дракона (бот)':'Dragon (bot)',
 'Сборка':'Build','Сборки по позиции':'Builds by lane','Создать сборку':'Create build','Изменить сборку':'Edit build','Фонтан':'Fountain','игровой вид':'in-game view','Официальная публикация Riot':'Official Riot release',
 'Данные задерживаются, показаны последние доступные.':'Data is delayed; showing the latest available snapshot.','Выборка источника':'Source sample',
 'Официальная публикация':'Official release','последнее значение':'last known value','обновляем соединение':'reconnecting','из':'of','ряд':'row','Объектов':'Objects','Китай':'China','через':'after',
 'Конфиденциальность':'Privacy',
 'Точность':'Precision','Храбрость':'Resolve','Колдовство':'Sorcery','Доминирование':'Domination','Речной краб':'Rift Scuttler','Стихийный дракон':'Elemental Dragon','Герольд Бездны':'Rift Herald','Барон Нашор':'Baron Nashor','Старший дракон':'Elder Dragon','Синий страж':'Blue Sentinel','Красный огнедрев':'Red Brambleback','Громп':'Gromp','Остроклювы':'Raptors','Круги':'Krugs','Каменные круги':'Krugs','Лагеря':'Camps',
 'Не помогло':'Not helpful','Помогло':'Helpful','Сохранить':'Save','Отмена':'Cancel','Закрыть':'Close','Назад':'Back','Далее':'Next','Все':'All','Поиск':'Search',
}
for a,b in overrides.items():prefer(a,b)
if (OUT/'manual-en.json').exists():
 for a,b in json.loads((OUT/'manual-en.json').read_text(encoding='utf-8')).items():prefer(a,b)
cachePath=OUT/'en.json'
cache=json.loads(cachePath.read_text(encoding='utf-8')) if cachePath.exists() else {}
cache.update(preferred)
missing=sorted(texts-cache.keys())
print(json.dumps({'strings':len(texts),'known':len(cache),'missing':len(missing),'characters':sum(map(len,missing))}),flush=True)
if '--translate' in sys.argv:
 # Numbered batches preserve independent labels. Retry individual strings if delimiters change.
 def translate(s):
  if len(urllib.parse.quote(s))>6500:
   chunks=[];chunk=''
   for word in s.split(' '):
    if chunk and len(urllib.parse.quote(chunk+' '+word))>6000:chunks.append(chunk);chunk=''
    chunk+=(' ' if chunk else '')+word
   if chunk:chunks.append(chunk)
   return ' '.join(translate(chunk) for chunk in chunks)
  url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=en&dt=t&q='+urllib.parse.quote(s)
  for attempt in range(4):
   try:
    with urllib.request.urlopen(url,timeout=40) as r:j=json.load(r)
    return ''.join(x[0] or '' for x in j[0])
   except Exception:
    if getattr(sys.exc_info()[1],'code',0)==400 or attempt==3:raise
    time.sleep(2*(attempt+1))
 batches=[];batch=[];length=0
 for s in missing:
  if batch and (length+len(s)>1050 or len(batch)>=15):batches.append(batch);batch=[];length=0
  batch.append(s);length+=len(s)+15
 if batch:batches.append(batch)
 def task(batch):
  payload='\n'.join(f'[{i:04d}] {s}' for i,s in enumerate(batch))
  result=translate(payload)
  parts=re.split(r'\[\s*(\d{4})\s*\]\s*',result)
  got={int(parts[i]):norm(parts[i+1]) for i in range(1,len(parts)-1,2)}
  output={}
  for i,s in enumerate(batch):
   en=got.get(i)
   if not en or CYR.search(en):en=norm(translate(s))
   if not CYR.search(en):output[s]=en
  return output
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
  for i,future in enumerate(concurrent.futures.as_completed([pool.submit(task,b) for b in batches])):
   try:cache.update(future.result())
   except Exception as e:print('Translation batch failed:',str(e),flush=True)
   if i%10==0 or i==len(batches)-1:
    cache.update(preferred);cachePath.write_text(json.dumps(cache,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(f'Batches {i+1}/{len(batches)}; translated {len(cache)}',flush=True)
cache.update(preferred)
for source,en in list(cache.items()):
 for pattern,replacement in [(r'\bmurder\b','kill'),(r'\bskill power\b','Ability Power'),(r'\battack power\b','Attack Damage'),(r'\bskill acceleration\b','Ability Haste'),(r'\bability acceleration\b','Ability Haste'),(r'\bphysical vampirism\b','Physical Vamp'),(r'\bmagical vampirism\b','Magic Vamp')]:
  en=re.sub(pattern,replacement,en,flags=re.I)
 en=en.replace('K/Da','K/DA')
 en=re.sub(r'\bassembly\b',lambda m:'Build' if m[0][0].isupper() else 'build',en,flags=re.I)
 en=re.sub(r'\bassemblies\b',lambda m:'Builds' if m[0][0].isupper() else 'builds',en,flags=re.I)
 en=en.replace('Barona','Baron')
 cache[source]=en
cache={a:b for a,b in cache.items() if a in texts}
for a,b in list(cache.items()):
 clean=a.strip(' ·:;,.!?…↗←→▶—–-');english=b.strip(' ·:;,.!?…↗←→▶—–-')
 if clean and clean!=a and CYR.search(clean):cache.setdefault(clean,english)
cachePath.write_text(json.dumps(cache,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(OUT/'translation-audit.json').write_text(json.dumps({'strings':len(texts),'translated':len(texts&cache.keys()),'missing':sorted(texts-cache.keys())},ensure_ascii=False,indent=2),encoding='utf-8')
if '--install' in sys.argv:
 for p in ROOT.glob('*.html'):
  s=p.read_text(encoding='utf-8-sig')
  s=re.sub(r'i18n\.js\?v=\d+','i18n.js?v=3',s).replace('i18n.css?v=1','i18n.css?v=2')
  s=re.sub(r'src="app\.js(?:\?[^" ]*)?"','src="app.js?v=20261130-languages"',s)
  if 'src="i18n.js' not in s:
   s=s.replace('<head>','<head>\n    <link rel="stylesheet" href="i18n.css?v=2">\n    <script src="i18n.js?v=3" defer></script>',1)
  p.write_text(s,encoding='utf-8')
 print('Installed language switcher on all HTML pages',flush=True)
