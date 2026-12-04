// Offline RU/EN presentation layer. Source data, numeric stats and user submissions stay intact.
(() => {
  'use strict';
  // The site supplies its own languages. Do not let automatic browser translation
  // rewrite labels and game names a second time after the selected language loads.
  document.documentElement.classList.add('notranslate');
  if (!document.querySelector('meta[name="google"][content="notranslate"]')) {
    const meta = document.createElement('meta'); meta.name = 'google'; meta.content = 'notranslate'; document.head.append(meta);
  }
  const base = new URL('.', document.currentScript.src);
  const key = 'rift-language';
  const normalize = value => String(value).replace(/\s+/g, ' ').trim();
  const cyrillic = /[А-Яа-яЁё]/;
  const blocked = 'script,style,code,pre,[contenteditable], [translate="no"], [data-i18n-ignore],.language-switch,.pb-build-description,.pb-build-title,.mx-player-tip>p,.staff-body,.staff-note-body,.staff-note-author,.staff-reason,.staff-author,.mx-tip-author,.pb-author strong,#profile-display-name,#profile-riot-id-display,.profile-identity h2,.profile-riot-id,.player-name,.social-player-name,a[href*="player.html?id="]';
  const textState = new WeakMap(), attributeState = new WeakMap();
  const richState = new WeakMap();
  const richSelector = '.ability-description,.item-detail-effects p,.item-description,.item-effects,.pb-community-detail,.pb-dialog-detail,[data-stat-description]';
  const attributes = ['title', 'aria-label', 'placeholder', 'alt'];
  let dictionary = null, loading = null, language = 'ru', turn = 0, scheduled = false;
  let words = new Map();
  const originalTitle = document.title;
  const meta = document.querySelector('meta[name="description"]');
  const originalDescription = meta?.content;
  function savedLanguage() {
    const query = new URL(location.href).searchParams.get('lang');
    if (query === 'en' || query === 'ru') return query;
    try { return localStorage.getItem(key) === 'en' ? 'en' : 'ru'; } catch { return 'ru'; }
  }
  function translated(value) {
    if (language !== 'en' || !dictionary || !cyrillic.test(value)) return value;
    const normal = normalize(value).replace(/(\d{4})\s*г\./g, '$1');
    if (Object.hasOwn(dictionary, normal)) return (value.match(/^\s*/)?.[0] || '') + dictionary[normal] + (value.match(/\s*$/)?.[0] || '');
    const decorated = normal.match(/^([←→↗▶☆★Ⅱ\s]*)(.*?)([←→↗▶☆★Ⅱ\s]+)$/);
    if (decorated && Object.hasOwn(dictionary, decorated[2])) return decorated[1] + dictionary[decorated[2]] + decorated[3];
    if (normal.includes(' · ') || normal.includes(': ')) return value.split(/(\s+·\s+|:\s+)/).map(part => /[А-Яа-яЁё]/.test(part) ? translated(part) : part).join('');
    let result;
    {
      // Compound labels such as "Автор: nickname · Патч 7.3f" retain variable values.
      result = normal.replace(/[А-Яа-яЁё]+(?:[ \t]+[А-Яа-яЁё]+)*/g, phrase => {
        if (dictionary[phrase]) return dictionary[phrase];
        const tokens = phrase.split(' '), output = [];
        for (let i = 0; i < tokens.length;) {
          const candidates = words.get(tokens[i]) || [];
          const match = candidates.find(parts => parts.every((part, offset) => tokens[i + offset] === part));
          if (match) { output.push(dictionary[match.join(' ')]); i += match.length; }
          else { output.push(tokens[i]); i++; }
        }
        return output.join(' ');
      });
    }
    if (!result) return value;
    return (value.match(/^\s*/)?.[0] || '') + result + (value.match(/\s*$/)?.[0] || '');
  }
  function excluded(element) { return !element || !!element.closest(blocked); }
  function paintText(node) {
    if (excluded(node.parentElement) || node.parentElement.closest('input,textarea,[data-i18n-rich]')) return;
    let state = textState.get(node);
    if (!state || node.nodeValue !== state.output) state = { source: node.nodeValue, output: node.nodeValue };
    const output = translated(state.source);
    if (node.nodeValue !== output) node.nodeValue = output;
    state.output = output;
    textState.set(node, state);
  }
  function paintAttributes(element) {
    if (element.nodeType !== 1 || (excluded(element) && !element.matches('input,textarea'))) return;
    if (element.closest('[translate="no"],[data-i18n-ignore]')) return;
    // Translate placeholders on inputs without ever changing a typed value.
    let state = attributeState.get(element);
    if (!state) { state = {}; attributeState.set(element, state); }
    for (const name of attributes) {
      if (!element.hasAttribute(name)) continue;
      const current = element.getAttribute(name);
      let entry = state[name];
      if (!entry || current !== entry.output) entry = { source: current, output: current };
      const output = translated(entry.source);
      if (output !== current) element.setAttribute(name, output);
      entry.output = output; state[name] = entry;
    }
  }
  function paint(root) {
    const richParent = (root.nodeType === 1 ? root : root.parentElement)?.closest(richSelector);
    if (richParent && !excluded(richParent)) { paintRich(richParent); return; }
    if (root.nodeType === 3) { paintText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1 && excluded(root)) return;
    for (const node of root.querySelectorAll(richSelector)) if (!excluded(node)) paintRich(node);
    paintAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === 1 && excluded(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) {
      if (walker.currentNode.nodeType === 3) paintText(walker.currentNode);
      else paintAttributes(walker.currentNode);
    }
  }
  function plainRich(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1 || node.tagName.toLowerCase() === 'svg') return '';
    if (node.tagName === 'BR') return '\n';
    return [...node.childNodes].map(plainRich).join('') + (/^(P|LI)$/.test(node.tagName) ? '\n' : '');
  }
  function paintRich(node) {
    if (node.querySelector('a,button,input,textarea,video')) return;
    const current = normalize(plainRich(node));
    let state = richState.get(node);
    if (!state || (current !== state.output && current !== normalize(state.source))) state = {source:plainRich(node).trim(),html:node.innerHTML,output:current};
    node.setAttribute('data-i18n-rich', '');
    const output = language === 'en' ? translated(state.source) : state.source;
    if (current !== normalize(output) || (language === 'en' && window.RiftStatFormat && !state.formatted)) {
      if (language === 'ru') node.innerHTML = state.html;
      else if (window.RiftStatFormat) node.innerHTML = window.RiftStatFormat.numericText(output);
      else node.textContent = output;
    }
    state.formatted = language === 'en' && !!window.RiftStatFormat;
    state.output = normalize(output); richState.set(node, state);
  }
  async function load() {
    if (dictionary) return dictionary;
    if (!loading) loading = fetch(new URL('locales/en.json?v=2', base)).then(response => {
      if (!response.ok) throw Error('Language file unavailable');
      return response.json();
    }).then(data => {
      dictionary = data;
      for (const phrase of Object.keys(data)) {
        if (!/^[А-Яа-яЁё]+(?: [А-Яа-яЁё]+)*$/.test(phrase)) continue;
        const parts = phrase.split(' ');
        if (parts.length > 8) continue;
        const list = words.get(parts[0]) || []; list.push(parts); words.set(parts[0], list);
      }
      for (const list of words.values()) list.sort((a,b) => b.length-a.length);
      return data;
    }).catch(error => { loading = null; throw error; });
    return loading;
  }
  const switcher = document.createElement('div');
  switcher.className = 'language-switch'; switcher.setAttribute('translate', 'no');
  switcher.setAttribute('role', 'group');
  for (const lang of ['ru', 'en']) {
    const button = document.createElement('button'); button.type = 'button';
    button.dataset.language = lang; button.textContent = lang.toUpperCase();
    button.title = lang === 'ru' ? 'Русский' : 'English';
    button.addEventListener('click', () => setLanguage(lang, true)); switcher.append(button);
  }
  const message = document.createElement('span'); message.className = 'language-status';
  message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite');
  switcher.append(message);
  function mount() {
    const host = document.querySelector('.topbar>div') || document.querySelector('.topbar') || document.querySelector('.sidebar');
    if (host && !switcher.isConnected) host.prepend(switcher);
  }
  function syncButtons() {
    switcher.setAttribute('aria-label', language === 'en' ? 'Site language' : 'Язык сайта');
    for (const button of switcher.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
  async function setLanguage(next, updateUrl = false) {
    if (!['ru', 'en'].includes(next)) return;
    const ticket = ++turn;
    switcher.setAttribute('aria-busy', 'true'); message.textContent = '';
    try {
      if (next === 'en') await load();
      if (ticket !== turn) return;
      language = next;
      try { localStorage.setItem(key, next); } catch { /* Private browsing */ }
      document.documentElement.lang = next;
      // Explicit, crawlable language URLs with their own canonical address.
      if (!document.querySelector('meta[name="robots"][content*="noindex"]')) {
        const page = location.pathname.endsWith('/index.html') ? location.pathname.slice(0,-10) : location.pathname;
        const clean = 'https://fuyugakuru.github.io' + page;
        let canonical=document.querySelector('link[rel="canonical"]');
        if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}
        canonical.href=clean+(next==='en'?'?lang=en':'');
        for(const [code,href] of [['ru',clean],['en',clean+'?lang=en'],['x-default',clean]]){
          let link=document.querySelector('link[rel="alternate"][hreflang="'+code+'"]');
          if(!link){link=document.createElement('link');link.rel='alternate';link.hreflang=code;document.head.append(link)}link.href=href;
        }
      }

      syncButtons();
      observer.disconnect(); paint(document.body);
      document.title = translated(originalTitle);
      if (meta && originalDescription) meta.content = translated(originalDescription);
      observe();
      if (updateUrl) {
        const url = new URL(location.href); url.searchParams.set('lang', next);
        history.replaceState(history.state, '', url);
      }
      window.dispatchEvent(new CustomEvent('rift-language-change', {detail:{language:next}}));
    } catch {
      message.textContent = 'English unavailable. Try again.';
    } finally { if (ticket === turn) { switcher.removeAttribute('aria-busy'); document.documentElement.classList.remove('i18n-loading'); } }
  }
  const pending = new Set();
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') for (const node of record.addedNodes) pending.add(node);
      else pending.add(record.target);
    }
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false; observer.disconnect();
      for (const root of pending) if (root.isConnected) paint(root);
      pending.clear(); mount(); observe();
    });
  });
  function observe() { observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes}); }
  function sourceText(node) {
    if (!node) return '';
    if (node.nodeType === 3) { const state = textState.get(node); return state && node.nodeValue === state.output ? state.source : node.nodeValue; }
    return [...node.childNodes].map(sourceText).join('');
  }
  window.RiftI18n = { get language() { return language; }, t: translated, sourceText, setLanguage, refresh: () => paint(document.body) };
  mount(); observe();
  if (savedLanguage() === 'en') document.documentElement.classList.add('i18n-loading');
  // A failed request must never leave a page hidden.
  setTimeout(() => document.documentElement.classList.remove('i18n-loading'), 1800);
  setLanguage(savedLanguage());
  window.addEventListener('storage', event => { if (event.key === key) setLanguage(event.newValue === 'en' ? 'en' : 'ru'); });
  window.addEventListener('popstate', () => { if (savedLanguage() !== language) setLanguage(savedLanguage()); });
  window.addEventListener('rift-stat-format-ready', () => { observer.disconnect(); paint(document.body); observe(); });
})();
