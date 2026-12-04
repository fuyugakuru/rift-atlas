// Profile badges are display-only; all staff operations are authorized by Supabase.
(()=>{const a=window.RiftAccount,c=a?.client;if(!c)return;let current=0,role=null;const style=document.createElement('style');style.textContent='.mx-admin-badge{display:inline-flex;align-items:center;gap:10px;margin:8px 0;flex-wrap:wrap;color:#d9baf5;background:#382547;border:1px solid #a68acb;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;letter-spacing:.04em}.mx-admin-badge a{font-size:12px;color:#ead9fa;text-decoration:underline}';document.head.append(style);
function draw(){const name=document.querySelector('#profile-display-name,.profile-identity h2');if(!name)return;let badge=name.parentElement.querySelector('.mx-admin-badge');if(!role){badge?.remove();return;}const own=!new URLSearchParams(location.search).has('id'),label=role==='head_admin'?'Главный администратор':role==='admin'?'Администратор':'Модератор',key=label+own;if(badge?.dataset.badge===key)return;if(!badge){badge=document.createElement('span');badge.className='mx-admin-badge';name.insertAdjacentElement('afterend',badge);}badge.dataset.badge=key;badge.replaceChildren(document.createTextNode(label));if(own){const link=document.createElement('a');link.href='admin.html';link.textContent='Панель модерации';badge.append(link);}}
let checkedIdentity=null,pendingIdentity=null;
async function check(){
 const id=new URLSearchParams(location.search).get('id'),identity=id?'public:'+id:a.user?'own:'+a.user.id:null;
 if(!identity){current++;role=null;checkedIdentity=null;pendingIdentity=null;draw();return}
 if(identity===checkedIdentity||identity===pendingIdentity){draw();return}
 const n=++current;pendingIdentity=identity;if(checkedIdentity!==identity){role=null;draw();}
 try{const r=id?await c.rpc('public_staff_badge',{p_profile:id}):await c.rpc('site_staff_title',{});if(n!==current)return;if(r.error)throw r.error;role=['head_admin','admin','moderator'].includes(r.data)?r.data:null;checkedIdentity=identity;draw();}
 catch{if(n===current){role=null;draw()}}finally{if(n===current)pendingIdentity=null}
}
new MutationObserver(draw).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});window.addEventListener('rift-account-session',check);window.addEventListener('rift-account-ready',check);check();})();
