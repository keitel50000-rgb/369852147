import { navigate } from '../router.js'; import { store, debounce } from '../utils.js'
const API='https://rickandmortyapi.com/api', FAVORITES_KEY='rm-favorites-v1'
let page=1, loading=false, hasMore=true, useOnlyFavs=false, currentQuery='', currentEpisode=''
function getFavs(){ return new Set(store.get(FAVORITES_KEY, [])) } function setFavs(s){ store.set(FAVORITES_KEY, Array.from(s)) }
async function fetchJSON(url){ const r=await fetch(url); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json() }
async function fetchCharacters({query='',episode=''}={}){
  if(useOnlyFavs){ const favIds=[...getFavs()]; if(!favIds.length) return []; const chunks=[]; for(let i=0;i<favIds.length;i+=20){ const sub=favIds.slice(i,i+20).join(','); const data=await fetchJSON(`${API}/character/${sub}`); chunks.push(...(Array.isArray(data)?data:[data])) } return chunks.filter(c=>c.name.toLowerCase().includes(query.toLowerCase())) }
  if(episode){ const ep=await fetchJSON(`${API}/episode/${episode}`); const ids=ep.characters.map(u=>u.split('/').pop()); const batch=ids.slice((page-1)*20, page*20); if(!batch.length){ hasMore=false; return [] } const data=await fetchJSON(`${API}/character/${batch.join(',')}`); return Array.isArray(data)?data:[data] }
  const params=new URLSearchParams(); if(query) params.set('name',query); params.set('page',String(page)); const data=await fetchJSON(`${API}/character/?${params.toString()}`); hasMore=Boolean(data.info?.next); return data.results
}
function characterCard(c){ const favs=getFavs(), isFav=favs.has(String(c.id))
return `<article class="card flex gap-4"><img src="${'${c.image}'}" alt="${'${c.name}'}" class="w-28 h-28 object-cover rounded-xl border border-slate-800" loading="lazy"/>
<div class="flex-1"><h3 class="text-lg font-bold">${'${c.name}'}</h3><p class="text-sm text-slate-400">${'${c.species}'} · ${'${c.status}'}</p>
<div class="flex flex-wrap gap-2 mt-3"><button class="btn" data-detail="${'${c.id}'}">Ver detalle</button>
<button class="btn-outline" data-fav="${'${c.id}'}">${'${isFav ? "Quitar favorito" : "Agregar favorito"}'}</button></div></div></article>` }
function attachEvents(){ const container=document.getElementById('cards')
  container?.addEventListener('click',e=>{ const d=e.target.dataset; if(d.detail) navigate(`/detalle?id=${'${d.detail}'}`); if(d.fav){ const favs=getFavs(); const id=String(d.fav); if(favs.has(id)) favs.delete(id); else favs.add(id); setFavs(favs); e.target.textContent=favs.has(id)?'Quitar favorito':'Agregar favorito' } })
  const qi=document.getElementById('q'); qi?.addEventListener('input',debounce(e=>{ currentQuery=e.target.value; resetAndLoad() },400))
  const favT=document.getElementById('toggleFavs'); favT?.addEventListener('change',e=>{ useOnlyFavs=e.target.checked; resetAndLoad() })
  const eps=document.getElementById('episode'); eps?.addEventListener('change',e=>{ currentEpisode=e.target.value; resetAndLoad() })
  window.addEventListener('scroll', async ()=>{ if(loading||!hasMore||useOnlyFavs) return; const near=window.innerHeight+window.scrollY>=document.body.offsetHeight-200; if(near){ page++; await loadMore() } }, {passive:true})
}
async function loadEpisodeOptions(){ const s=document.getElementById('episode'); try{ const data=await fetchJSON(`${API}/episode`); const pages=data.info?.pages??1; const all=[...data.results]; for(let p=2;p<=pages;p++){ const d=await fetchJSON(`${API}/episode?page=${p}`); all.push(...d.results) } s.innerHTML='<option value="">Todos los episodios</option>'+all.map(ep=>`<option value="${'${ep.id}'}">${'${ep.episode}'} - ${'${ep.name}'}</option>`).join('') }catch{ s.innerHTML='<option value="">(No se pudieron cargar episodios)</option>' } }
async function resetAndLoad(){ page=1; hasMore=true; const c=document.getElementById('cards'); c.innerHTML=''; await loadMore(true) }
async function loadMore(){ loading=true; const loader=document.getElementById('loader'); loader.classList.remove('hidden'); try{ const chars=await fetchCharacters({query:currentQuery, episode:currentEpisode}); const c=document.getElementById('cards'); c.insertAdjacentHTML('beforeend', chars.map(characterCard).join('')); if(useOnlyFavs||!chars.length) hasMore=false } catch(e){ const c=document.getElementById('cards'); c.innerHTML=`<div class="text-sm text-red-300">Error cargando personajes. ${'${e?.message||""}'}</div>`; hasMore=false } finally { loader.classList.add('hidden'); loading=false } }
export default function Catalog(){ requestAnimationFrame(async()=>{ attachEvents(); await loadEpisodeOptions(); await resetAndLoad() })
return `<section class="py-8 container-padded"><div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6"><div>
<h1 class="text-2xl font-bold">Catálogo de Personajes</h1><p class="text-slate-400 text-sm">Búsqueda, favoritos, filtro por episodio y scroll infinito (20 en 20).</p></div>
<div class="flex items-center gap-3"><label class="flex items-center gap-2 text-sm"><input id="toggleFavs" type="checkbox" class="accent-brand-600"/>Solo favoritos</label></div></div>
<div class="grid md:grid-cols-3 gap-4 mb-6"><input id="q" class="input" placeholder="Buscar por nombre..."/><select id="episode" class="input"></select><button class="btn" onclick="location.reload()">Reiniciar</button></div>
<div id="cards" class="grid-cards"></div><div id="loader" class="hidden text-center py-8 text-slate-400">Cargando...</div></section>` }
