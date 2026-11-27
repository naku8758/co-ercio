import './style.css';
import {createClient} from '@supabase/supabase-js';
const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY);
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const money=n=>n==null?'Consultar':'$ '+Number(n).toLocaleString('es-CO');
const stock=p=>p.quantity==null?'':p.quantity<=0?'Agotado':`Disponibles: ${p.quantity}`;
const S={user:null,admin:false,cfg:{},prods:[],q:'',cat:''};
const route=()=>['inicio','productos','panel'].find(r=>r===location.hash.slice(1))||'inicio';

async function load(){
 const [c,p]=await Promise.all([sb.from('site_settings').select('*').eq('id',1).single(),sb.from('products').select('*').order('created_at',{ascending:false})]);
 S.cfg=c.data||{};S.prods=p.data||[];
}
async function auth(){
 const {data:{session}}=await sb.auth.getSession();S.user=session?.user||null;S.admin=false;
 if(S.user){const {data}=await sb.rpc('is_admin');S.admin=!!data}
}
const login=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname+'#panel'}});
const logout=async()=>{await sb.auth.signOut();await auth();render()};
function links(){const c=S.cfg,a=[];if(c.whatsapp)a.push(['WhatsApp','https://wa.me/'+c.whatsapp.replace(/\D/g,'')]);
 [['Facebook',c.facebook],['Instagram',c.instagram],['Tienda virtual',c.store]].forEach(([n,u])=>{if(/^https:\/\//.test(u||''))a.push([n,u])});return a}

function render(){
 const r=route();document.title=(S.cfg.name||'Co-Ercio')+' · Catálogo';
 $('#app').innerHTML=`<nav><span class="logo" data-t="inicio">🛒 ${esc(S.cfg.name||'Co-Ercio')}</span>
 ${[['inicio','Inicio'],['productos','Ver productos'],['panel',S.admin?'⚙ Panel':'Acceso']].map(([k,n])=>`<button class="tab ${r===k?'on':''}" data-t="${k}">${n}</button>`).join('')}
 ${S.user?`<button class="sec" id="out">Salir</button>`:''}</nav><main id="v"></main>`;
 ({inicio:home,productos:prods,panel:panel})[r]();
}
function home(){const c=S.cfg;
 $('#v').innerHTML=`<div class="hero"><h1>${esc(c.name)}</h1><div>${esc(c.tagline)}</div><p style="white-space:pre-wrap;max-width:640px">${esc(c.about)}</p><a class="btn" href="#productos">Ver productos →</a></div>
 <h2>¿Cómo funciona?</h2><ol><li>Entra a “Ver productos”.</li><li>Elige el que te guste.</li><li>Pídelo por WhatsApp.</li><li>Coordinamos pago y entrega.</li></ol>
 <div class="row">${links().map(([n,u])=>`<a class="btn sec" target="_blank" rel="noopener" href="${esc(u)}">${n}</a>`).join('')}</div>`;
}
function prods(){
 const cats=[...new Set(S.prods.map(p=>p.category).filter(Boolean))].sort();
 $('#v').innerHTML=`<input id="sq" type="search" placeholder="Buscar producto…" value="${esc(S.q)}"><div class="chips">${['',...cats].map(c=>`<button class="chip ${c===S.cat?'on':''}" data-c="${esc(c)}">${c||'Todo'}</button>`).join('')}</div><div id="gr" class="grid"></div><div id="ms" class="msg"></div>`;
 const list=()=>{const tk=norm(S.q).split(/\s+/).filter(Boolean);
  const L=S.prods.filter(p=>!S.cat||p.category===S.cat).map(p=>{let sc=0;const n=norm(p.name),c=norm(p.category),d=norm(p.description);
   for(const t of tk){const h=n.startsWith(t)?5:n.includes(' '+t)?4:n.includes(t)?3:c.includes(t)?2:d.includes(t)?1:0;if(!h)return null;sc+=h}return{p,sc}}).filter(Boolean);
  if(tk.length)L.sort((a,b)=>b.sc-a.sc);
  $('#gr').innerHTML=L.map(({p})=>`<div class="card" data-id="${p.id}"><div class="img">${p.images?.[0]?`<img src="${esc(p.images[0])}" alt="" loading="lazy">`:'📦'}</div><div class="b"><div class="pr">${money(p.price)}</div><div>${esc(p.name)}</div><div class="sl">${stock(p)}</div></div></div>`).join('');
  $('#ms').textContent=L.length?'':'No hay productos para mostrar.'};
 list();$('#sq').oninput=e=>{S.q=e.target.value;list()};
}
function dlg(html){const d=document.createElement('dialog');d.innerHTML=html;document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();return d}
function detail(id){const p=S.prods.find(x=>x.id===id);if(!p)return;const w=S.cfg.whatsapp;
 const d=dlg(`${p.images?.[0]?`<img class="big" src="${esc(p.images[0])}" alt="">`:''}${(p.images||[]).slice(1).map(u=>`<img class="big" style="margin-top:8px" src="${esc(u)}" alt="">`).join('')}${(p.videos||[]).map(v=>`<video controls preload="metadata" src="${esc(v)}"></video>`).join('')}
 <h2>${esc(p.name)}</h2><div class="pr">${money(p.price)}</div><div class="sl">${esc(p.category||'')} ${stock(p)}</div><p style="white-space:pre-wrap">${esc(p.description)}</p>
 <div class="row">${w?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${w.replace(/\D/g,'')}?text=${encodeURIComponent('Hola, me interesa: '+p.name)}">Pedir por WhatsApp</a>`:''}
 ${/^https:\/\//.test(p.link||'')?`<a class="btn sec" target="_blank" rel="noopener" href="${esc(p.link)}">Ver producto</a>`:''}<button class="sec" id="cl">Cerrar</button></div>`);
 d.querySelector('#cl').onclick=()=>d.close();
}
function panel(){const v=$('#v');
 if(!S.user){v.innerHTML=`<div class="box"><h2>Acceso</h2><p>Inicia sesión con Google.</p><button id="g">Continuar con Google</button></div>`;$('#g').onclick=login;return}
 if(!S.admin){v.innerHTML=`<div class="box"><h2>Hola, ${esc(S.user.user_metadata?.full_name||S.user.email)}</h2><p>Estás registrado. Si eres el administrador, escribe tu PIN:</p><input id="pin" type="password" autocomplete="off"><div class="row"><button id="un">Entrar</button></div><div id="pe" class="sl"></div></div>`;
  $('#un').onclick=async()=>{const {data}=await sb.rpc('admin_unlock',{pin:$('#pin').value});if(data){await auth();render()}else $('#pe').textContent='PIN incorrecto, o esta cuenta no es administradora.'};return}
 const c=S.cfg;
 v.innerHTML=`<div class="box"><h2>Datos del negocio</h2>${[['name','Nombre'],['tagline','Frase'],['whatsapp','WhatsApp (573001234567)'],['facebook','Facebook (https://…)'],['instagram','Instagram'],['store','Tienda virtual']].map(([k,n])=>`<label>${n}</label><input data-k="${k}" value="${esc(c[k])}">`).join('')}<label>Descripción</label><textarea data-k="about" rows="3">${esc(c.about)}</textarea><div class="row"><button id="sc">Guardar</button></div></div>
 <div class="box"><div class="row" style="justify-content:space-between;margin:0"><h2 style="margin:0">Productos (${S.prods.length})</h2><button id="np">＋ Agregar</button></div>
 ${S.prods.map(p=>`<div class="li">${p.images?.[0]?`<img src="${esc(p.images[0])}" alt="">`:'📦'}<div style="flex:1"><b>${esc(p.name)}</b> ${p.active?'':'(oculto)'}<div class="sl">${money(p.price)} · ${p.quantity??'sin cantidad'}</div></div><button class="sec" data-e="${p.id}">Editar</button><button class="dg" data-x="${p.id}">Borrar</button></div>`).join('')}</div>`;
 $('#sc').onclick=async()=>{const o={};v.querySelectorAll('[data-k]').forEach(i=>o[i.dataset.k]=i.value.trim());const {error}=await sb.from('site_settings').update(o).eq('id',1);alert(error?error.message:'Guardado');await load();render()};
 $('#np').onclick=()=>form(null);
 v.onclick=async e=>{const t=e.target;if(t.dataset.e)form(S.prods.find(x=>x.id===t.dataset.e));
  if(t.dataset.x&&confirm('¿Borrar producto?')){const {error}=await sb.from('products').delete().eq('id',t.dataset.x);if(error)alert(error.message);await load();render()}};
}
async function up(f){const path=`${crypto.randomUUID()}.${f.name.split('.').pop()}`;const {error}=await sb.storage.from('media').upload(path,f,{cacheControl:'31536000'});if(error)throw error;return sb.storage.from('media').getPublicUrl(path).data.publicUrl}
function form(p){let im=[...(p?.images||[])],vd=[...(p?.videos||[])];
 const d=dlg(`<h2>${p?'Editar':'Nuevo'} producto</h2><label>Nombre *</label><input id="n" value="${esc(p?.name)}"><div class="row"><div style="flex:1"><label>Precio (COP)</label><input id="p" type="number" min="0" value="${p?.price??''}"></div><div style="flex:1"><label>Cantidad</label><input id="q" type="number" min="0" value="${p?.quantity??''}"></div></div>
 <label>Categoría</label><input id="c" value="${esc(p?.category)}"><label>Descripción</label><textarea id="d" rows="3">${esc(p?.description)}</textarea>
 <label>Fotos</label><input id="fi" type="file" accept="image/*" multiple><div id="ti" class="sl"></div><label>Videos</label><input id="fv" type="file" accept="video/*" multiple><div id="tv" class="sl"></div>
 <label>Link del producto</label><input id="l" value="${esc(p?.link)}"><label><input type="checkbox" id="a" style="width:auto" ${p?.active===false?'':'checked'}> Visible en el catálogo</label>
 <div class="row"><button class="sec" id="x">Cancelar</button><button id="s">Guardar</button></div>`);
 const t=()=>{d.querySelector('#ti').textContent=im.length+' foto(s)';d.querySelector('#tv').textContent=vd.length+' video(s)'};t();
 d.querySelector('#x').onclick=()=>d.close();
 d.querySelector('#s').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='Subiendo…';
  try{for(const f of d.querySelector('#fi').files)im.push(await up(f));for(const f of d.querySelector('#fv').files)vd.push(await up(f));
   const g=i=>d.querySelector(i).value.trim();if(!g('#n'))throw Error('Falta el nombre');
   const o={name:g('#n'),price:g('#p')===''?null:+g('#p'),quantity:g('#q')===''?null:+g('#q'),category:g('#c'),description:g('#d'),link:g('#l'),images:im,videos:vd,active:d.querySelector('#a').checked};
   const {error}=p?await sb.from('products').update(o).eq('id',p.id):await sb.from('products').insert(o);if(error)throw error;
   d.close();await load();render()}catch(er){alert(er.message);b.disabled=false;b.textContent='Guardar'}};
}
document.addEventListener('click',async e=>{const t=e.target;
 if(t.dataset.t)location.hash=t.dataset.t;if(t.id==='out')logout();
 if(t.dataset.c!=null&&t.classList.contains('chip')){S.cat=t.dataset.c;prods()}
 const c=t.closest('.card');if(c)detail(c.dataset.id)});
addEventListener('hashchange',render);
sb.auth.onAuthStateChange(async()=>{await auth();render()});
(async()=>{await Promise.all([load(),auth()]);render()})();
