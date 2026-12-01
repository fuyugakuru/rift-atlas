// Единое оформление характеристик; исходный текст всегда экранируется.
(()=>{
// Общие обозначения для навыков, предметов и рун. Цвет дополняет текст.
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={magic:'m8 1 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z',haste:'M8 1a7 7 0 1 0 7 7A7 7 0 0 0 8 1Zm0 3v4l3 2',speed:'m2 3 5 5-5 5m6-10 5 5-5 5',mana:'M8 1C6 4 2 8 2 11a6 6 0 0 0 12 0C14 8 10 4 8 1Z',energy:'m9 1-7 8h5l-1 6 8-9H9Z',health:'M8 14 2 8C-2 3 4-1 8 4c4-5 10-1 6 4Z',fury:'M8 1c1 5 6 5 5 10a5 5 0 0 1-10 0c0-2 1-4 3-6-1 4 2 5 2-4Z',ad:'m11 1 4 0 0 4-8 8-4-4Zm-7 9-3 4m0-4 4 4',ap:'m8 1 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z',armor:'M8 1 14 3v5c0 3-3 5-6 7-3-2-6-4-6-7V3Zm0 2v9',mr:'M8 1 14 3v5c0 3-3 5-6 7-3-2-6-4-6-7V3Zm0 4 2 3-2 3-2-3Z',armorpen:'M2 2 11 4v6l-5 4-4-4Zm1 11L14 2m-4 0h4v4',magicpen:'M8 1 14 4v5l-6 6-6-6V4Zm-5 12L13 3m-4 0h4v4',crit:'m9 1-1 5 6-3-4 6 5 1-6 2-2 4-1-5-5 2 3-5-3-2 5 0Z',true:'m8 1 6 7-6 7-6-7Z'};
function icon(type,label){return '<svg class="stat-icon stat-'+type+'" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[type]+'"/></svg>';}
const terms=[
 ['armorpen',/пробивани[ея]\s+брони|снижени[ея]\s+брони|armor penetration|lethality/gi],
 ['magicpen',/магическ(?:ое|ого)\s+пробивани[ея]|пробивани[ея]\s+сопротивления\s+магии|magic pen(?:etration)?/gi],
 ['mr',/сопротивлени[еяю]\s+магии|магическ(?:ая|ой|ую)\s+защит[аыу]|magic resist(?:ance)?/gi],
 ['ap',/сил[аыуе]\s+умений|ability power|\bAP\b/gi],
 ['magic',/магическ(?:ий|ого|ому|им)\s+урон[ауом]*|magic(?:al)? damage/gi],
 ['ad',/сил[аыуе]\s+атаки|физическ(?:ий|ого|ому|им)\s+урон[ауом]*|attack damage|physical damage|\bAD\b/gi],
 ['crit',/шанс[а]?\s+критическ(?:ого|их)\s+(?:удара|ударов)|критическ(?:ий|ого)\s+урон[ау]?|critical (?:strike (?:chance|damage)|damage|chance)/gi],
 ['armor',/брон[яию]|брони|\barmo[u]?r\b/gi],
 ['true',/чист(?:ый|ого|ым)\s+урон[ауом]*|true damage/gi],
 ['health',/здоровь[еяю]|здоровьем|\bhealth\b|\bHP\b/gi],
 ['mana',/ман[аыуе]|маной|\bmana\b/gi],
 ['energy',/энерги[яию]|энергии|\benergy\b/gi],
 ['haste',/ускорени[ея]\s+(?:умений|навыков)|скорост[ьи]\s+перезарядки|способность\s+ускорение|ability haste/gi],
 ['speed',/скорост[ьи]\s+(?:атаки|передвижения)|attack speed|move(?:ment)? speed/gi]
];
function kind(text){for(const[t,re]of terms){re.lastIndex=0;if(re.test(text))return t;}return '';}
const phrase=new RegExp(terms.map(([,re])=>'(?:'+re.source+')').join('|'),'gi');
function words(text){phrase.lastIndex=0;let html='',cursor=0;for(const m of text.matchAll(phrase)){const type=kind(m[0]);html+=esc(text.slice(cursor,m.index))+'<span class="stat-term stat-'+type+'">'+icon(type)+esc(m[0])+'</span>';cursor=m.index+m[0].length;}return html+esc(text.slice(cursor));}
function numericText(value){
 const number=/\d+(?:[.,]\d+)?(?:\s*%|\s*\/\s*\d+(?:[.,]\d+)?)*%?(?:\s+(?:от\s+)?(?:(?:дополнительной|бонусной|бонуса?|общей|базовой)\s+)?сил[аыу]\s+(?:атаки|умений))?/gi;
 let html='',cursor=0;for(const m of value.matchAll(number)){const text=m[0],tail=value.slice(m.index+text.length);let type=kind(text);if(!type){const suffix=tail.replace(/^\s*\([^)]*\)/,'').match(/^\s*(?:(?:дополнительного|дополнительной|бонусного|бонусной|от|вашего|вашей|своего|потерянного|недостающего|максимального|максимальной|базового|базовой|max(?:imum)?|bonus|base)\s+){0,3}([^.;,\n]{0,65})/);const lead=suffix?.[1]||'';if(/^(?:магическ|физическ|чист|брони|броню|сопротивлен|пробиван|шанс|критическ|здоров|ман[аыуе]|энерги|сил[аыу]|скорост|ускорен|способность|health|mana|energy|ability|attack|physical|magic|armor|critical|movement|true|HP|AP|AD)/i.test(lead)){phrase.lastIndex=0;const immediate=phrase.exec(lead);if(immediate?.index===0)type=kind(immediate[0]);}}
 html+=words(value.slice(cursor,m.index))+'<strong class="ability-value'+(type?' stat-'+type:'')+'">'+words(text)+'</strong>';cursor=m.index+text.length;}
 return (html+words(value.slice(cursor))).replace(/\n/g,'<br>');
}
function resource(id){if(['akali','kennen','zed','lee-sin','shen','ambessa'].includes(id))return['energy','Энергия'];if(id==='dr-mundo')return['health','Здоровье'];if(id==='shyvana')return['fury','Ярость'];return['mana','Мана'];}
function parameters(value,id){const[type,label]=resource(id);return '<div class="ability-parameters">'+(value.cooldown?'<span><small>Перезарядка</small><b>'+esc(value.cooldown.replace(/\s+/g,' '))+' с</b></span>':'')+(value.cost?'<span><small>Стоимость '+icon(type)+'<span class="resource-label stat-'+type+'">'+label+'</span></small><b>'+esc(value.cost.replace(/\s+/g,' '))+'</b></span>':'')+'</div>';}


window.RiftStatFormat={numericText,plain};
const selector='.ability-description,.pb-community-detail,.pb-dialog-detail,.item-description,.item-stats,.item-effects,[data-stat-description]';
const previous=new WeakMap();
function plain(node){if(node.nodeType===3)return node.nodeValue;if(node.nodeType!==1)return '';if(node.tagName==='SVG')return '';if(node.tagName==='BR')return '\n';let value=Array.from(node.childNodes,plain).join('');return /^(P|DIV|LI)$/.test(node.tagName)?value+'\n':value;}
function format(node){if(!node.matches(selector)||node.querySelector('a,button,video,input'))return;const text=plain(node).trimEnd();if(previous.get(node)===text)return;previous.set(node,text);node.innerHTML=numericText(text);}
function scan(root){if(root.nodeType!==1)return;if(root.matches(selector))format(root);else {const parent=root.closest(selector);if(parent)format(parent);}root.querySelectorAll(selector).forEach(format);}
scan(document.body);
const pending=new Set();let scheduled=false;
new MutationObserver(records=>{for(const record of records){const parent=record.target.nodeType===1?record.target:record.target.parentElement;if(parent)pending.add(parent);}if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;const nodes=[...pending];pending.clear();nodes.forEach(scan);});}}).observe(document.body,{subtree:true,childList:true,characterData:true});
window.dispatchEvent(new Event('rift-stat-format-ready'));
})();
