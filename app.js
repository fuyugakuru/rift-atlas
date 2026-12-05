const riftChampionDataVersion = encodeURIComponent(new URL(document.currentScript?.src || location.href).searchParams.get('v') || '20261205-champions');
// Shared personal appearance and Tavern navigation.
(()=>{const load=()=>{if(document.querySelector('script[src^="chat-backgrounds.js"]'))return;const css=document.createElement('link');css.rel='stylesheet';css.href='chat-backgrounds.css?v=20261204-nav3';document.head.append(css);const js=document.createElement('script');js.src='chat-backgrounds.js?v=20261204-settings2';document.head.append(js)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load()})();
const buildSkillsReady=window.RiftBuildSkills?Promise.resolve():new Promise((resolve,reject)=>{const css=document.createElement('link');css.rel='stylesheet';css.href='build-skill-order.css?v=20261128';document.head.append(css);const script=document.createElement('script');script.src='build-skill-order.js?v=20261128';script.onload=resolve;script.onerror=reject;document.head.append(script);});
// Shared tier-list navigation label.
(()=>{document.querySelectorAll('a[href="meta.html"]').forEach(a=>{if(a.querySelector(".nav-icon")){for(const n of a.childNodes)if(n.nodeType===3)n.textContent=n.textContent.replace("Мета","Тир-лист");}else if(a.textContent.trim()==="Мета")a.textContent="Тир-лист";});})();
// One shared menu entry keeps Runes immediately after Items on every page.
(()=>{const nav=document.querySelector('.sidebar nav');if(!nav)return;let link=nav.querySelector('a[href="runes.html"]');if(!link){const items=nav.querySelector('a[href="items.html"]');if(!items)return;link=document.createElement('a');link.href='runes.html';const icon=document.createElement('span');icon.className='nav-icon';const image=document.createElement('img');image.src='assets/runes-mark.svg';image.alt='';image.width=22;image.height=22;image.style.verticalAlign='middle';image.style.filter='grayscale(1)';icon.append(image);icon.setAttribute('aria-hidden','true');link.append(icon,document.createTextNode('Руны'));items.after(link);}if(location.pathname.endsWith('/runes.html'))link.setAttribute('aria-current','page');})();

/* Google Analytics — Wild Rift Atlas */

// Shared champion statistics: load only on individual champion pages.
if (document.querySelector('.character-profile')) {
  const statsVersion = new URL(document.currentScript.src).searchParams.get('v') || 'stats-20261120';
  const statsStyle = document.createElement('link');
  statsStyle.rel = 'stylesheet';
  statsStyle.href = 'champion-stats.css?v=20261128-fixed-cover';
  document.head.appendChild(statsStyle);
  const statsScript = document.createElement('script');
  statsScript.src = 'champion-stats.js?v=' + encodeURIComponent(statsVersion);
  statsScript.dataset.version = statsVersion;
  statsScript.async=false;
  document.head.appendChild(statsScript);
  const trendScript=document.createElement('script');
  trendScript.async=false;
  trendScript.src='champion-stats-trend.js?v=20261128-fixed-cover';
  document.head.appendChild(trendScript);
}


// Shared animated cover, without rewriting the individual champion pages.
if(document.querySelector('.character-profile .character-photo')){
 const css=document.createElement('link');css.rel='stylesheet';css.href='champion-motion.css?v=20261128-immersive-all';document.head.append(css);
 const manifest=document.createElement('script');manifest.src='champion-motion-data.js?v='+riftChampionDataVersion;manifest.onload=()=>{const script=document.createElement('script');script.src='champion-motion.js?v=20261128-immersive-all';document.head.append(script);};document.head.append(manifest);
}

// Analytics is sent only from the public site, never from local previews.
(() => {
  const measurementId = 'G-QNZ4VFYFE7';
  const publicSite = location.protocol === 'https:' && location.hostname === 'fuyugakuru.github.io';
  const events = new Set(['build_created','build_updated','build_bookmarked','build_unbookmarked','community_builds_open','saved_build_open']);
  window.RiftAnalytics = { track(name, details = {}) {
    if (!publicSite || !events.has(name)) return;
    const params = {};
    if (typeof details.champion === 'string' && /^[a-z0-9-]{1,40}$/.test(details.champion)) params.champion = details.champion;
    if (['baron','jungle','mid','dragon','support'].includes(details.lane)) params.lane = details.lane;
    if (typeof details.patch === 'string' && /^[0-9]{1,2}\.[0-9]{1,2}[a-z]?$/.test(details.patch)) params.patch = details.patch;
    try { window.gtag('event', name, params); } catch { /* Analytics must never interrupt saving a build. */ }
  }};

  window['ga-disable-' + measurementId] = !publicSite;
  if (!publicSite) {
    window.gtag = function() {};
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(script);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname.endsWith('/community-builds.html')) {
      window.RiftAnalytics.track('community_builds_open', {champion:url.searchParams.get('champion'),lane:url.searchParams.get('lane'),patch:url.searchParams.get('patch')});
    } else if (link.closest('.saved-builds') && url.pathname.endsWith('.html')) {
      window.RiftAnalytics.track('saved_build_open', {champion:url.pathname.split('/').pop().replace(/\.html$/, ''),lane:url.searchParams.get('buildLane'),patch:url.searchParams.get('buildPatch')});
    }
  });
})();

/* Конец подключения Google Analytics */


// Общие данные загружаются из data.js. Избранное хранится только в этом браузере.
const data = window.RIFT_DATA;
// Пробная галерея образов. YouTube подключается только по нажатию.
document.querySelectorAll('.champion-skins').forEach(section=>{
  const strip=section.querySelector('.skin-choices');
  strip.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.deltaX||!event.deltaY||strip.scrollWidth<=strip.clientWidth)return;
    const delta=event.deltaY*(event.deltaMode===1?28:event.deltaMode===2?strip.clientWidth:1);
    const next=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,strip.scrollLeft+delta));
    if(Math.abs(next-strip.scrollLeft)>0.5){event.preventDefault();strip.scrollLeft=next;}
  },{passive:false});
  const skins=JSON.parse(section.querySelector('.skin-data').textContent);
  const choices=[...section.querySelectorAll('.skin-choice')],image=section.querySelector('.skin-main-image'),name=section.querySelector('.skin-current-name'),watch=section.querySelector('.skin-watch'),slot=section.querySelector('.skin-video-slot'),source=section.querySelector('.skin-video-source'),missing=section.querySelector('.skin-video-missing');
  let selected=0;
  const bindSkin=(button,index)=>button.addEventListener('click',()=>{
    selected=index;const skin=skins[index];
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    image.src=skin.image+(skin.image.includes('?')?'&':'?')+'w=1280&auto=format';image.alt=skin.name;name.textContent=skin.name;
    const badges=section.querySelector('.skin-current-badges');
    if(badges){badges.replaceChildren();const labels={base:'Базовый',standard:'Обычный',epic:'Эпический',legendary:'Легендарный',prestige:'Престижный',special:'Особый',unknown:'Редкость уточняется'};
      const badge=document.createElement('span');badge.className='skin-badge rarity-'+(skin.rarity||'unknown');badge.textContent=labels[skin.rarity]||labels.unknown;badges.append(badge);
      if(skin.exclusive){const tag=document.createElement('span');tag.className='skin-badge skin-exclusive';tag.textContent='Эксклюзивный';tag.title='Особое или ограниченное получение; может возвращаться в событиях';badges.append(tag);}
    }
    slot.replaceChildren();slot.hidden=true;watch.hidden=!skin.video;watch.textContent='▶ Смотреть эффекты';watch.setAttribute('aria-expanded','false');missing.hidden=!!skin.video;source.hidden=!skin.video;
    if(skin.video)source.href=skin.videoSource;
  });
  choices.forEach(bindSkin);
  section.addEventListener('rift-skins-add',event=>{
    for(const skin of event.detail||[]){
      if(skins.some(s=>s.id===skin.id||s.image.split('?')[0]===skin.image.split('?')[0]||s.officialName?.toLowerCase()===skin.officialName?.toLowerCase()))continue;
      const index=skins.length;skins.push(skin);const button=document.createElement('button');button.type='button';button.className='skin-choice';button.setAttribute('aria-pressed','false');button.setAttribute('aria-controls','skin-viewer');button.dataset.skinIndex=index;
      const thumb=document.createElement('img');thumb.src=skin.image+(skin.image.includes('?')?'&':'?')+'w=320&auto=format';thumb.alt='';thumb.loading='lazy';const label=document.createElement('span');label.textContent=skin.name;const badges=document.createElement('span');badges.className='skin-choice-badges';const badge=document.createElement('span');badge.className='skin-badge rarity-unknown';badge.textContent='Редкость уточняется';badges.append(badge);button.append(thumb,label,badges);strip.append(button);choices.push(button);bindSkin(button,index);
    }
    const count=section.querySelector('.skins-heading>span');if(count)count.textContent=skins.length+' '+(skins.length%100>=11&&skins.length%100<=14?'образов':skins.length%10===1?'образ':skins.length%10>=2&&skins.length%10<=4?'образа':'образов');
  });
  watch.addEventListener('click',()=>{
    if(!slot.hidden){slot.replaceChildren();slot.hidden=true;watch.textContent='▶ Смотреть эффекты';watch.setAttribute('aria-expanded','false');return;}
    const skin=skins[selected];if(!skin.video)return;
    const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+skin.video+'?playsinline=1'+(skin.videoStart?'&start='+Number(skin.videoStart):'')+(skin.videoEnd?'&end='+Number(skin.videoEnd):'');frame.title='Эффекты образа: '+skin.name;frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';slot.append(frame);slot.hidden=false;watch.textContent='Скрыть видео';watch.setAttribute('aria-expanded','true');
  });
});
if(document.querySelector('.champion-skins')){const script=document.createElement('script');script.src='skin-updates.js?v=20261127-auto';document.head.append(script);}
// Keep the champion favourite action compact and anchored to the card corner.
const championFavorite=document.querySelector('.character-profile [data-favorite]');
if(championFavorite){championFavorite.classList.remove('button');championFavorite.classList.add('favorite','champion-favorite');championFavorite.closest('.character-profile').append(championFavorite);}
let favorites = [];
try {
  favorites = JSON.parse(localStorage.getItem("rift-favorites") || "[]");
  if (!Array.isArray(favorites)) favorites = [];
} catch {}
function paintFavorites() {
  document.querySelectorAll("[data-favorite]").forEach((b) => {
    const on = favorites.includes(b.dataset.favorite);
    b.setAttribute("aria-pressed", String(on));
    if(b.classList.contains('champion-favorite')){const label=on?'Убрать чемпиона из избранного':'Добавить чемпиона в избранное';b.setAttribute('aria-label',label);b.title=label;}
    b.textContent = b.classList.contains("favorite")
      ? on
        ? "★"
        : "☆"
      : on
        ? "★ В моём пуле"
        : "☆ В мой пул";
  });
}
window.addEventListener('rift-account-favorites',event=>{
  favorites=Array.isArray(event.detail)?event.detail:[];paintFavorites();
  if(document.querySelector('#champ-search'))filterChampions();
});
document.querySelectorAll("[data-favorite]").forEach((b) =>
  b.addEventListener("click", async () => {
    const id = b.dataset.favorite;
    const account=window.RiftAccount;
    if(account?.loading){account.message('Подожди, профиль ещё загружается.');return;}
    if(account?.user){b.disabled=true;try{await account.toggleFavorite(id);}catch{account.message('Не удалось сохранить избранное. Попробуй ещё раз.',true);}finally{b.disabled=false;}return;}
    favorites = favorites.includes(id)
      ? favorites.filter((x) => x !== id)
      : [...favorites, id];
    try {
      localStorage.setItem("rift-favorites", JSON.stringify(favorites));
    } catch {}
    paintFavorites();
    if (document.querySelector("#champ-search")) filterChampions();
  }),
);
paintFavorites();
const aliases = { mel: "Мэл", lissandra: "Лиссандра", syndra: "Синдра" };
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let scope = new URLSearchParams(location.search).get("favorites")
  ? "favorites"
  : "all";
const normalize = (x) => String(x).toLocaleLowerCase("ru").replaceAll("ё", "е");
let championLane = 'all', championRole = 'all';
function filterChampions() {
  const q = normalize(document.querySelector('#champ-search').value.trim());
  let count = 0;
  document.querySelectorAll('#champion-cards .champ-card').forEach(card => {
    const id = card.dataset.champion || card.querySelector('[data-favorite]').dataset.favorite;
    const name = card.dataset.name || aliases[id] || '';
    const isGuide = card.dataset.guide === 'true';
    const match = normalize(id + ' ' + name + ' ' + (aliases[id] || '')).includes(q)
      && (scope !== 'favorites' || favorites.includes(id))
      && (championLane === 'all' || (card.dataset.lanes || '').split(' ').includes(championLane))
      && (championRole === 'all' || (card.dataset.roles || '').split(' ').includes(championRole))
      && (scope !== 'guides' || isGuide);
    card.hidden = !match;
    if (match) count++;
  });
  document.querySelector('#empty').hidden = count > 0;
  document.querySelector('#search-count').textContent = count ? 'Чемпионов: ' + count : 'Нет результатов';
  document.querySelectorAll('[data-scope]').forEach(b => b.classList.toggle('active', b.dataset.scope === scope));
}
if (document.querySelector("#champ-search")) {
  const filterToggle=document.querySelector('#champ-filter-toggle');
  filterToggle?.addEventListener('click',()=>{
    const expanded=filterToggle.getAttribute('aria-expanded')!=='true';
    filterToggle.setAttribute('aria-expanded',String(expanded));
    document.querySelector('#champ-filters').hidden=!expanded;
  });
  document.querySelectorAll('.champ-filter').forEach(button=>button.addEventListener('click',()=>{
    const kind=button.hasAttribute('data-lane')?'lane':'role';
    if(kind==='lane')championLane=button.dataset.lane;else championRole=button.dataset.role;
    document.querySelectorAll('.champ-filter[data-'+kind+']').forEach(item=>{
      const active=item===button;
      item.classList.toggle('active',active);
      item.setAttribute('aria-pressed',String(active));
    });
    filterChampions();
  }));
  document
    .querySelector("#champ-search")
    .addEventListener("input", filterChampions);
  document.querySelectorAll("[data-scope]").forEach((b) =>
    b.addEventListener("click", () => {
      scope = b.dataset.scope;
      filterChampions();
    }),
  );
  filterChampions();
}
if (document.querySelector("#item-search")) {
  const cards = [...document.querySelectorAll('#items-list .item-card')];
  const itemList = document.querySelector('#items-list');
  const originalOrder = new Map(cards.map((card, index) => [card, index]));
  let itemKind = 'all', itemShop = 'all';
  const filterItems = () => {
    const query = normalize(document.querySelector('#item-search').value.trim());
    let count = 0;
    cards.forEach(card => {
      const boots = ['Ботинки', 'Улучшения ботинок'].includes(card.dataset.kind) || card.id === 'boots-of-speed';
      const kindMatches = itemKind === 'all' || (itemKind === 'Ботинки' ? boots : card.dataset.kind === itemKind);
      const shopMatches = itemShop === 'all' || card.dataset.shop.split(' ').includes(itemShop);
      card.hidden = !(normalize(card.dataset.name+' '+(window.RiftI18n?.t(card.dataset.name)||'')+' '+card.id.replaceAll('-',' ')).includes(query) && kindMatches && shopMatches);
      if (!card.hidden) count++;
    });
    const sorted = [...cards].sort((a, b) => itemShop === 'all'
      ? originalOrder.get(a) - originalOrder.get(b)
      : (JSON.parse(a.dataset.shopOrder)[itemShop] ?? 10000) - (JSON.parse(b.dataset.shopOrder)[itemShop] ?? 10000)
        || originalOrder.get(a) - originalOrder.get(b));
    sorted.forEach(card => itemList.append(card));
    document.querySelector('#items-empty').hidden = count > 0;
    document.querySelector('#item-filter-count').textContent = 'Найдено: ' + count + ' из ' + cards.length;
  };
  const toggle = document.querySelector('#item-filter-toggle');
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    document.querySelector('#item-filters').hidden = !expanded;
  });
  document.querySelectorAll('[data-item-filter]').forEach(button => button.addEventListener('click', () => {
    const group = button.dataset.itemFilter;
    if (group === 'kind') itemKind = button.dataset.value; else itemShop = button.dataset.value;
    document.querySelectorAll('[data-item-filter="' + group + '"]').forEach(other => {
      const active = other === button;
      other.classList.toggle('active', active);
      other.setAttribute('aria-pressed', String(active));
    });
    filterItems();
  }));
  document.querySelector('#item-search').addEventListener('input', filterItems);
  filterItems();
}
if (document.querySelector("#matchup-champion")) {
  const render = () => {
    const c = data.champions.find(
      (c) => c.id === document.querySelector("#matchup-champion").value,
    );
    document.querySelector("#matchup-result").innerHTML =
      `<section class="panel"><p class="eyebrow">${esc(c.name)} · АВТОРСКИЙ РАЗБОР</p><h2>Угрозы, которые стоит учитывать</h2><div class="item-grid">${c.counters.map(([n, t]) => `<article><h3>${esc(n)}</h3><p>${esc(t)}</p></article>`).join("")}</div><a class="button" href="${c.id}.html">Полный гайд ↗</a></section>`;
  };
  document
    .querySelector("#matchup-champion")
    .addEventListener("change", render);
  render();
}

// Один открытый навык; повторное нажатие скрывает описание.
document.querySelectorAll('.ability-picker').forEach(picker=>{
  const buttons=[...picker.querySelectorAll('.ability-button')];
  buttons.forEach((button,index)=>{
    button.addEventListener('click',()=>{
      const open=button.getAttribute('aria-expanded')!=='true';
      buttons.forEach(item=>{
        const selected=item===button&&open;
        item.setAttribute('aria-expanded',String(selected));
        const panel=document.getElementById(item.getAttribute('aria-controls'));
        panel.hidden=!selected;
        const video=panel.querySelector('.ability-video');
        if(video){
          if(!selected){video.pause();}
          else if(!video.getAttribute('src')){
            video.addEventListener('error',()=>{panel.querySelector('.ability-video-error').hidden=false;});
            video.src=video.dataset.videoSrc;
            video.load();
          }
        }
      });
    });
    button.addEventListener('keydown',event=>{
      let next;
      if(event.key==='ArrowRight')next=(index+1)%buttons.length;
      if(event.key==='ArrowLeft')next=(index-1+buttons.length)%buttons.length;
      if(event.key==='Home')next=0;
      if(event.key==='End')next=buttons.length-1;
      if(next!==undefined){event.preventDefault();buttons[next].focus();}
    });
  });
});

// Переключение сборки меняет предметы, руны и заклинания одновременно.
document.querySelectorAll('.champion-builds').forEach(section=>{
  const tabs=[...section.querySelectorAll('.build-tab')];
  function select(tab){tabs.forEach(item=>{const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!active;});}
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',event=>{
      let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;
      if(next!==undefined){event.preventDefault();select(tabs[next]);tabs[next].focus();}
    });
  });
});

// Подсказка по значку и ситуативная замена в выбранной сборке.
document.querySelectorAll('.build-panel').forEach(panel=>{
  const info=panel.querySelector('.build-item-info');
  function closeDetails(){info.hidden=true;panel.querySelectorAll('.build-item-button').forEach(b=>{b.setAttribute('aria-expanded','false');b.classList.remove('is-active');});info.querySelectorAll('.build-asset-detail').forEach(a=>a.hidden=true);}
  panel.querySelectorAll('.build-item-button').forEach(button=>{
    button.setAttribute('aria-controls',info.id);
    button.addEventListener('click',()=>{
      const wasOpen=button.getAttribute('aria-expanded')==='true';closeDetails();
      if(wasOpen)return;
      const detail=[...info.querySelectorAll('.build-asset-detail')].find(a=>a.dataset.detailKey===button.dataset.itemKey);
      if(!detail)return;
      const anchor=button.closest('.build-group')||button.closest('.situation-result');
      if(anchor)anchor.insertAdjacentElement('afterend',info);
      detail.hidden=false;info.hidden=false;button.setAttribute('aria-expanded','true');button.classList.add('is-active');
      info.scrollIntoView({block:info.offsetHeight>window.innerHeight*0.75?'start':'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
  });
  info.querySelector('.build-detail-close').addEventListener('click',closeDetails);
  panel.querySelectorAll('.equipment-button').forEach(button=>button.addEventListener('click',closeDetails));
  panel.closest('.champion-builds').querySelectorAll('.build-tab').forEach(button=>{button.addEventListener('click',closeDetails);button.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key))closeDetails();});});
  panel.addEventListener('keydown',event=>{if(event.key==='Escape'){const active=panel.querySelector('.build-item-button[aria-expanded="true"]');closeDetails();active?.focus();}});
  panel.querySelectorAll('.situation-button').forEach(button=>button.addEventListener('click',()=>{
    const open=button.getAttribute('aria-expanded')!=='true';
    panel.querySelectorAll('.situation-button').forEach(item=>item.setAttribute('aria-expanded',String(item===button&&open)));
    panel.querySelectorAll('.situation-result').forEach(result=>result.hidden=!(open&&result.dataset.situationResult===button.dataset.situation));
    closeDetails();
  }));
});

// Полные варианты предметов для выбранной позиции.
document.querySelectorAll('.equipment-chooser').forEach(chooser=>{
 chooser.querySelectorAll('.equipment-button').forEach(button=>button.addEventListener('click',()=>{
  chooser.querySelectorAll('.equipment-button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  chooser.querySelectorAll('[data-equipment-panel]').forEach(panel=>panel.hidden=panel.dataset.equipmentPanel!==button.dataset.equipment);
  const buildPanel=chooser.closest('.build-panel');
  buildPanel.querySelectorAll('[data-equipment-runes]').forEach(panel=>panel.hidden=panel.dataset.equipmentRunes!==button.dataset.equipment);
  buildPanel.querySelectorAll('[data-equipment-rune-situations]').forEach(panel=>panel.hidden=panel.dataset.equipmentRuneSituations!==button.dataset.equipment);
  buildPanel.querySelectorAll('.situation-button').forEach(item=>item.setAttribute('aria-expanded','false'));
  buildPanel.querySelectorAll('.situation-result').forEach(item=>item.hidden=true);
 }));
});
// Источник и версия данных принадлежат выбранной сборке.
document.querySelectorAll('.champion-builds').forEach(section=>{
 function updateSource(){const panel=section.querySelector('.build-panel:not([hidden])');if(!panel)return;const link=section.querySelector('.builds-footer a');if(link){link.href=panel.dataset.buildSource;link.textContent='Источник: '+panel.dataset.buildSourceLabel+' ↗';}const patch=section.querySelector('.build-patch');if(patch)patch.textContent='Патч '+panel.dataset.buildPatch;}
 section.querySelectorAll('.build-tab').forEach(tab=>{tab.addEventListener('click',updateSource);tab.addEventListener('keyup',updateSource);});
 updateSource();
});

// На телефоне боковая навигация открывается поверх страницы.
(() => {
 const sidebar=document.querySelector('.sidebar'),topbar=document.querySelector('.topbar');
 if(!sidebar||!topbar)return;
 const mobile=window.matchMedia('(max-width: 900px)');
 sidebar.id='site-sidebar';
 const toggle=document.createElement('button');toggle.type='button';toggle.className='mobile-nav-toggle';toggle.setAttribute('aria-label','Открыть меню');toggle.setAttribute('aria-controls',sidebar.id);toggle.setAttribute('aria-expanded','false');toggle.innerHTML='<span aria-hidden="true">☰</span>';
 topbar.prepend(toggle);
 const close=document.createElement('button');close.type='button';close.className='mobile-nav-close';close.setAttribute('aria-label','Закрыть меню');close.innerHTML='<span aria-hidden="true">×</span>';sidebar.prepend(close);
 const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='mobile-nav-backdrop';backdrop.setAttribute('aria-label','Закрыть меню');backdrop.tabIndex=-1;document.body.append(backdrop);
 const workspace=document.querySelector('.workspace');let open=false;
 function setOpen(value,restore=true){
  open=Boolean(value&&mobile.matches);document.body.classList.toggle('nav-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  sidebar.inert=mobile.matches&&!open;
  if(open){sidebar.setAttribute('role','dialog');sidebar.setAttribute('aria-modal','true');sidebar.setAttribute('aria-label','Навигация');if(workspace)workspace.inert=true;close.focus();}
  else{sidebar.removeAttribute('role');sidebar.removeAttribute('aria-modal');sidebar.removeAttribute('aria-label');if(workspace)workspace.inert=false;if(restore&&mobile.matches)toggle.focus();}
 }
 toggle.addEventListener('click',()=>setOpen(!open));close.addEventListener('click',()=>setOpen(false));backdrop.addEventListener('click',()=>setOpen(false));
 sidebar.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setOpen(false,false)));
 document.addEventListener('keydown',event=>{
  if(!open)return;if(event.key==='Escape'){event.preventDefault();setOpen(false);return;}
  if(event.key==='Tab'){const focusable=[...sidebar.querySelectorAll('button,a[href],input,select,[tabindex="0"]')].filter(e=>!e.disabled&&e.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
 });
 mobile.addEventListener('change',()=>setOpen(false,false));document.body.classList.add('nav-enhanced');setOpen(false,false);
})();

// Подключает порядок прокачки на страницах чемпионов.
if(document.querySelector('.champion-builds')){const script=document.createElement('script');script.src='skill-orders.js?v='+riftChampionDataVersion;document.body.append(script);}

// Матчапы имеют свои вкладки линий; синхронизируются со сборкой, если линия подтверждена.
document.querySelectorAll('.champion-matchups').forEach(section=>{
 const tabs=[...section.querySelectorAll('.matchup-role-tab')];
 function select(tab){tabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!active;});section.querySelectorAll('details[open]').forEach(d=>d.open=false);}
 tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',event=>{const n=event.key==='ArrowRight'?(i+1)%tabs.length:event.key==='ArrowLeft'?(i-1+tabs.length)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:null;if(n!==null){event.preventDefault();select(tabs[n]);tabs[n].focus();}});});
 const builds=document.querySelector('.champion-builds');
 function sync(){const tab=builds?.querySelector('.build-tab[aria-selected="true"]'),label=tab?.textContent.trim(),match=tabs.find(t=>t.textContent.trim()===label);if(match)select(match);}
 if(builds)new MutationObserver(sync).observe(builds.querySelector('.build-tabs'),{subtree:true,attributes:true,attributeFilter:['aria-selected']});
});

// Поиск по полным спискам контрпиков: русское имя или латинский идентификатор.
document.querySelectorAll('.champion-matchups').forEach(section=>{
 const input=section.querySelector('.matchup-search input');if(!input)return;
 const normalize=value=>value.normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
 const groups=[...section.querySelectorAll('.matchup-group')].map(group=>{const cards=[...group.querySelectorAll('.matchup-card')],count=group.querySelector('.matchup-count');let empty=null;if(cards.length){empty=document.createElement('p');empty.className='matchup-filter-empty';empty.textContent='Противник не найден.';empty.hidden=true;group.append(empty);}return{cards,count,empty};});
 input.addEventListener('input',()=>{const query=normalize(input.value);groups.forEach(({cards,count,empty})=>{let shown=0;cards.forEach(card=>{const text=normalize(card.querySelector('summary').textContent+' '+card.querySelector('a').getAttribute('href'));card.hidden=!text.includes(query);if(card.hidden)card.open=false;else shown++;});if(count)count.textContent=query?shown+' / '+cards.length:String(cards.length);if(empty)empty.hidden=shown!==0;});});
});

// Счётчик присутствия подключается на всех страницах с верхней панелью.
function loadSitePresence(){
 if(!document.querySelector('.topbar'))return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='site-presence.css?v=perf-20261121';document.head.append(css);
 const script=document.createElement('script');script.src='site-presence.js?v=perf-20261121';document.body.append(script);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadSitePresence,{once:true});else loadSitePresence();

// Конструктор пользователей загружается только на страницах чемпионов.
function loadPlayerBuilds(){
 if(!window.RiftBuildSkills){buildSkillsReady.then(loadPlayerBuilds);return;}
 const isProfile=!!document.querySelector('#account-member');
 if(!document.querySelector('.champion-builds')&&!isProfile)return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='player-builds.css';document.head.append(css);
 const catalog=document.createElement('script');catalog.src='player-build-catalog.js?v='+riftChampionDataVersion;catalog.async=false;
 const editor=document.createElement('script');editor.src=isProfile?'profile-builds.js?v=20261128-skills':'player-builds.js?v=20261129-retention';editor.async=false;
 if(!isProfile){const runeStyle=document.createElement('link');runeStyle.rel='stylesheet';runeStyle.href='rune-picker.css?v=20261127';document.head.append(runeStyle);for(const src of ['runes-data.js?v=20261127','rune-picker.js?v=20261127']){const runeScript=document.createElement('script');runeScript.src=src;runeScript.async=false;document.body.append(runeScript);}}
 document.body.append(catalog,editor);
 if(!isProfile){const officialStyle=document.createElement('link');officialStyle.rel='stylesheet';officialStyle.href='official-builds.css?v=20261127';document.head.append(officialStyle);const official=document.createElement('script');official.src='official-builds.js?v=20261127-rune-trees';official.async=false;document.body.append(official);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadPlayerBuilds,{once:true});else loadPlayerBuilds();

// Окна матчапов: стандартный dialog удерживает фокус и закрывается по Escape.
document.querySelectorAll('[data-matchup-open]').forEach(button=>button.addEventListener('click',()=>{
 const dialog=document.getElementById(button.dataset.matchupOpen);if(!dialog)return;dialog.showModal();document.body.classList.add('matchup-modal-open');
}));
document.querySelectorAll('.matchup-dialog').forEach(dialog=>{
 dialog.querySelector('.matchup-dialog-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
 dialog.addEventListener('close',()=>{if(!document.querySelector('.matchup-dialog[open]'))document.body.classList.remove('matchup-modal-open');dialog.querySelectorAll('details[open]').forEach(d=>d.open=false);});
});

// Общие цвета в статических и динамических описаниях.
(()=>{const script=document.createElement("script");script.src="stat-colors.js?v=20261130-i18n";script.defer=true;document.head.append(script);})();

// Shared patch label: release date, not a claim that all guide data was checked.
(() => {
  const currentPatch = {version:'7.3f',released:'11 ноября 2026'};
  document.querySelectorAll('.patch-pill').forEach(el=>{el.textContent='ПАТЧ '+currentPatch.version;});
  document.querySelectorAll('.sidebar-bottom').forEach(el=>{
    for(const node of el.childNodes) if(node.nodeType===Node.TEXT_NODE&&node.textContent.includes('Данные проверены')) node.textContent=node.textContent.replace('Данные проверены','Текущий патч');
    const date=el.querySelector('small');if(date)date.textContent=currentPatch.version+' · '+currentPatch.released;
  });
  const patchScript=document.createElement('script');
  patchScript.src='patch-updates.js?v=20261127-notice';
  document.head.append(patchScript);
})();
// Private friendship notifications, loaded after account initialization.
function loadFriendNotifications(){
 if(!document.querySelector('.topbar'))return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='friend-notifications.css';document.head.append(css);
 const script=document.createElement('script');script.src='friend-notifications.js?v=20261128-comfort';document.body.append(script);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadFriendNotifications,{once:true});else loadFriendNotifications();

// Saved community builds: account-owned bookmarks, separate from authored builds.
function loadSavedBuilds(){
 if(!window.RiftBuildSkills){buildSkillsReady.then(loadSavedBuilds);return;}
 const css=document.createElement('link');css.rel='stylesheet';css.href='saved-builds.css';document.head.append(css);
 const script=document.createElement('script');script.src='saved-builds.js?v=20261129-retention';document.body.append(script);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadSavedBuilds,{once:true});else loadSavedBuilds();

function loadBuildFeedback(){
 const css=document.createElement('link');css.rel='stylesheet';css.href='build-feedback.css';document.head.append(css);
 const script=document.createElement('script');script.src='build-feedback.js';document.body.append(script);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadBuildFeedback,{once:true});else loadBuildFeedback();

// Approved balance values on champion/item/rune pages and build tools.
(()=>{if(document.querySelector(".character-profile,.item-detail-page")||location.pathname.endsWith("/runes.html")||document.querySelector("script[src^=\"player-build-catalog.js\"]")){const s=document.createElement("script");s.src="balance-live.js?v=1";s.defer=true;document.head.append(s);}})();




// Riot fan-project attribution, shared by every page footer.
(() => {
  function showRiotAttribution() {
    const footer = document.querySelector('footer');
    if (!footer) return;
    if (!footer.querySelector('a[href="privacy.html"]')) {
      const privacy = document.createElement('a');
      privacy.href = 'privacy.html';
      privacy.textContent = 'Конфиденциальность';
      footer.append(privacy);
    }
    if (footer.querySelector('.riot-project-notice')) return;
    const notice = document.createElement('p');
    notice.className = 'riot-project-notice';
    notice.style.cssText = 'flex-basis:100%;max-width:95ch;margin:8px 0;font-size:12px;line-height:1.6;text-align:left';
    notice.append(document.createTextNode('Rift Atlas создан в соответствии с политикой Riot Games «'));
    const policy = document.createElement('a');
    policy.href = 'https://www.riotgames.com/en/legal';
    policy.textContent = 'Legal Jibber Jabber';
    policy.rel = 'noopener noreferrer';
    policy.target = '_blank';
    notice.append(policy, document.createTextNode('» с использованием ресурсов, принадлежащих Riot Games. Riot Games не поддерживает и не спонсирует этот проект.'));
    const old = [...footer.querySelectorAll('p, span')].find(node => node.textContent.includes('Неофициальный фан-проект.'));
    if (old) {
      if (old.textContent.includes('товарные знаки Riot Games')) notice.append(document.createTextNode(' League of Legends и Wild Rift — товарные знаки Riot Games.'));
      old.replaceWith(notice);
    } else footer.append(notice);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showRiotAttribution, {once:true});
  else showRiotAttribution();
})();

