(function () {
'use strict';

const KEY = 'quranMemorizer.myCollections.v1';
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8);

function normalize(data) {
  const collections = Array.isArray(data && data.collections) ? data.collections : [];
  const clean = collections.filter(c => c && typeof c.id === 'string' && typeof c.name === 'string')
    .map(c => ({ id:c.id, name:c.name.trim().slice(0,60) || 'Untitled collection',
      createdAt:Number(c.createdAt)||Date.now(), updatedAt:Number(c.updatedAt)||Date.now(), repeat:Boolean(c.repeat),
      items:Array.isArray(c.items) ? c.items.filter(validItem).map(item => ({...item})) : [] }));
  if (!clean.some(c => c.id === 'favourites')) clean.unshift({id:'favourites',name:'Favourites',createdAt:Date.now(),updatedAt:Date.now(),items:[]});
  return {version:1,collections:clean};
}
function validItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.type === 'quran-ayah-range') {
    return Number.isInteger(item.surah) && item.surah >= 1 && item.surah <= 114 &&
      Number.isInteger(item.startAyah) && item.startAyah >= 1 &&
      Number.isInteger(item.endAyah) && item.endAyah >= item.startAyah;
  }
  const collection = item.type === 'dua-line-range' ? 'duas' : item.type === 'ziyarat-line-range' ? 'ziyarats' : null;
  return Boolean(collection && item.collection === collection &&
    typeof item.readingId === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(item.readingId) &&
    Number.isInteger(item.startLine) && item.startLine >= 1 &&
    Number.isInteger(item.endLine) && item.endLine >= item.startLine);
}
function load() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); }
  catch (_) { return normalize(null); }
}
let data = load();
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch (_) { notify('Could not save collections on this device. Check available storage.'); return false; }
}
function notify(message) {
  const toast = $('#toast');
  if (toast) { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3000); }
}
function stopPlaylistForCollection(collectionId) {
  const api=window.QuranMemorizerReader, playlist=api?.getPlaylistState?.();
  if(playlist&&(playlist.id===collectionId||playlist.id.startsWith(collectionId+'-item-')))api.closePlaylist?.();
}
function itemKey(item) {
  return item.type === 'quran-ayah-range'
    ? [item.type,item.surah,item.startAyah,item.endAyah].join(':')
    : [item.type,item.collection,item.readingId,item.startLine,item.endLine].join(':');
}
function currentItem(article, start, end) {
  if (article.dataset.collection && article.dataset.readingId) {
    const collection = article.dataset.collection;
    return {
      type: collection === 'ziyarats' ? 'ziyarat-line-range' : 'dua-line-range',
      collection,
      readingId: article.dataset.readingId,
      startLine: Number(start),
      endLine: Number(end),
      title: article.closest('#reader')?.querySelector('.sura-heading h1')?.textContent?.trim() || article.dataset.readingId
    };
  }
  return {type:'quran-ayah-range',surah:Number(article.dataset.surah),startAyah:Number(start),endAyah:Number(end),
    ref:'quran:'+Number(article.dataset.surah)+':'+Number(start)+'-'+Number(end)};
}
function itemBounds(article) {
  const isReadingLine = Boolean(article.dataset.collection && article.dataset.readingId);
  const current = Number(article.dataset.aya);
  const max = isReadingLine
    ? Number(window.QuranMemorizerReader?.getActiveReading?.()?.ayaCount) || current
    : Number(window.QuranMemorizerReader?.getAyahCount?.(article.dataset.surah)) || 286;
  return { isReadingLine, current, max, unit: isReadingLine ? 'Line' : 'Ayah' };
}
function ensureUI() {
  if ($('#collectionDialog')) return;
  const dialog = document.createElement('div');
  dialog.id = 'collectionDialog';
  dialog.className = 'my-collections-dialog-backdrop';
  dialog.hidden = true;
  dialog.innerHTML = '<section class="my-collections-dialog" role="dialog" aria-modal="true" aria-labelledby="collectionDialogTitle">' +
    '<header><div><span class="my-collections-kicker">YOUR PRIVATE READING SPACE</span><h2 id="collectionDialogTitle">Add to collection</h2></div><button type="button" data-collection-close aria-label="Close">×</button></header>' +
    '<p class="my-collections-dialog-help">Choose one or more collections. The same Ayah range can belong to several collections.</p>' +
    '<label class="my-collections-range">From Ayah <input id="collectionStartAyah" type="number" min="1" value="1"></label>' +
    '<label class="my-collections-range">To Ayah <input id="collectionEndAyah" type="number" min="1" value="1"></label>' +
    '<div id="collectionChoices" class="my-collections-choices"></div>' +
    '<form id="newCollectionForm" class="my-collections-create"><input id="newCollectionName" maxlength="60" placeholder="New collection name" aria-label="New collection name"><button type="submit">Create</button></form>' +
    '<footer><button type="button" class="my-collections-cancel" data-collection-close>Cancel</button><button type="button" class="my-collections-save" id="saveCollectionSelection">Save</button></footer></section>';
  document.body.append(dialog);
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-collection-close]')) closeDialog(); });
  $('#newCollectionForm',dialog).addEventListener('submit', e => {
    e.preventDefault(); const input=$('#newCollectionName',dialog), name=input.value.trim();
    if (!name) return;
    if (data.collections.some(c=>c.name.toLowerCase()===name.toLowerCase())) { notify('A collection with that name already exists.'); return; }
    data.collections.push({id:id(),name,createdAt:Date.now(),updatedAt:Date.now(),items:[]}); persist(); input.value=''; renderChoices();
  });
  $('#saveCollectionSelection',dialog).addEventListener('click', saveSelection);
  document.addEventListener('keydown', e => { if(e.key==='Escape' && !dialog.hidden) closeDialog(); });
}
let dialogArticle = null;
function renderChoices() {
  const host=$('#collectionChoices'); if(!host)return;
  const start=Number($('#collectionStartAyah').value),end=Number($('#collectionEndAyah').value);
  const candidate = currentItem(dialogArticle,start,end);
  const key = itemKey(candidate);
  const selected = new Set(data.collections.filter(c=>c.items.some(x=>itemKey(x)===key)).map(c=>c.id));
  if (!selected.size) selected.add('favourites');
  host.innerHTML=data.collections.map(c=>'<label><input type="checkbox" value="'+esc(c.id)+'" '+(selected.has(c.id)?'checked':'')+'><span>'+esc(c.name)+'</span><small>'+c.items.length+' saved</small></label>').join('');
}
function openDialog(article) {
  dialogArticle=article; ensureUI();
  const surah=Number(article.dataset.surah), ayah=Number(article.dataset.aya || article.dataset.ayah);
  $('#collectionStartAyah').value=ayah; $('#collectionEndAyah').value=ayah;
  const max=(window.QuranMemorizerReader && window.QuranMemorizerReader.getAyahCount && Number.isFinite(surah)) ? window.QuranMemorizerReader.getAyahCount(surah) : (Number(window.QuranMemorizerReader?.getActiveReading?.()?.ayaCount) || 286);
  const bounds = itemBounds(article);
  $('#collectionStartAyah').min='1'; $('#collectionEndAyah').min='1';
  $('#collectionStartAyah').max=String(bounds.max); $('#collectionEndAyah').max=String(bounds.max);
  $('#collectionDialog').querySelector('.my-collections-dialog-help').textContent =
    bounds.isReadingLine ? 'Save this Dua or Ziyarat line in one or more collections. Playback uses a personal recording saved for each line.' :
    'Choose one or more collections. The same Ayah range can belong to several collections.';
  $('#collectionDialog').querySelectorAll('.my-collections-range').forEach(label => {
    label.firstChild.textContent = label === $('#collectionStartAyah').parentElement ? 'From ' + bounds.unit + ' ' : 'To ' + bounds.unit + ' ';
  });
  $('#collectionDialog').hidden=false; renderChoices(); $('#collectionStartAyah').focus();
  ['collectionStartAyah','collectionEndAyah'].forEach(key=>$('#'+key).onchange=renderChoices);
}
function closeDialog() { const d=$('#collectionDialog'); if(d)d.hidden=true; dialogArticle=null; }
function saveSelection() {
  if(!dialogArticle)return;
  const bounds=itemBounds(dialogArticle), start=Number($('#collectionStartAyah').value), end=Number($('#collectionEndAyah').value);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>bounds.max){notify('Enter a valid '+bounds.unit.toLowerCase()+' range.');return;}
  const selected=Array.from($('#collectionChoices').querySelectorAll('input:checked')).map(input=>input.value);
  const item=currentItem(dialogArticle,start,end), key=itemKey(item);
  data.collections.forEach(c=>{
    const exists=c.items.some(x=>itemKey(x)===key);
    if(selected.includes(c.id)&&!exists)c.items.push(item);
    if(!selected.includes(c.id)&&exists)c.items=c.items.filter(x=>itemKey(x)!==key);
    c.updatedAt=Date.now();
  });
  if(persist()){closeDialog();decorateReader();notify('Collections updated.');}
}
function decorateReader() {
  const reader=$('#reader'); if(!reader)return;
  const favourites=data.collections.find(c=>c.id==='favourites');
  reader.querySelectorAll('.aya[data-aya]').forEach(article=>{
    const isReadingLine=Boolean(article.dataset.collection&&article.dataset.readingId);
    if(!isReadingLine&&(!article.dataset.surah||!article.dataset.ayah))return;
    const ayah=Number(article.dataset.aya),surah=Number(article.dataset.surah);
    const saved=Boolean(favourites?.items.some(x=>isReadingLine
      ? x.collection===article.dataset.collection&&x.readingId===article.dataset.readingId&&x.startLine<=ayah&&x.endLine>=ayah
      : x.type==='quran-ayah-range'&&x.surah===surah&&ayah>=x.startAyah&&ayah<=x.endAyah));
    let tools=$('.my-collections-actions',article);
    if(!tools){
      tools=document.createElement('div');
      tools.className='my-collections-actions';
      const top=$('.aya-top',article);
      if(!top)return;
      const add=document.createElement('button');
      add.type='button';
      add.className='my-collections-trigger';
      add.dataset.addToCollection='';
      add.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
      add.title='Save this Ayah or a range to your collections';
      tools.append(add);
      top.append(tools);
    }
    const add=tools.querySelector('[data-add-to-collection]');
    if(!add)return;
    const savedInAny=data.collections.some(c=>c.items.some(x=>isReadingLine
      ? x.collection===article.dataset.collection&&x.readingId===article.dataset.readingId&&x.startLine<=ayah&&x.endLine>=ayah
      : x.type==='quran-ayah-range'&&x.surah===surah&&ayah>=x.startAyah&&ayah<=x.endAyah));
    const label=savedInAny?'Manage collections':'Add to collection';
    const unit=isReadingLine?'line':'Ayah';
    add.setAttribute('aria-label',label);
    add.title=savedInAny?'Manage the collections containing this '+unit:'Save this '+unit+' or a range to your collections';
  });
}
function renderCollectionsSidebar() {
  const sidebar=$('#sidebar'),list=$('#suraList'),items=$('#ayaList'),search=$('#suraSearch'),tabs=$('#drawerTabs'),body=$('#sidebarBody');
  if(!sidebar||!list||!items||!body)return;
  sidebar.classList.add('my-collections-sidebar');
  const heading=list.closest('.col')?.querySelector('.col-head');
  if(heading)heading.textContent='Collections';
  const itemHeading=$('#ayaColHead');if(itemHeading)itemHeading.textContent='Saved passages';
  if(search){search.placeholder='Search collections…';search.value='';}
  const first=tabs?.querySelector('[data-tab="sura"]'),second=tabs?.querySelector('[data-tab="aya"]');
  if(first)first.textContent='Collections';if(second)second.textContent='Passages';
  if(body){body.dataset.tab='sura';tabs?.querySelectorAll('[data-tab]').forEach(tab=>tab.classList.toggle('active',tab.dataset.tab==='sura'));}
  const selected=data.collections.find(c=>c.id===selectedCollectionId)||data.collections[0];
  selectedCollectionId=selected?.id||null;
  list.innerHTML=data.collections.map(c=>'<button type="button" class="sura-item collection-sidebar-choice '+(c.id===selectedCollectionId?'current':'')+'" data-sidebar-collection="'+esc(c.id)+'" data-search="'+esc(c.name.toLowerCase())+'" aria-pressed="'+String(c.id===selectedCollectionId)+'"><span class="collection-sidebar-count">'+c.items.length+'</span><span class="collection-sidebar-copy"><strong>'+esc(c.name)+'</strong><small>'+c.items.length+' saved '+(c.items.length===1?'passage':'passages')+'</small></span><span class="collection-sidebar-arrow" aria-hidden="true">›</span></button>').join('');
  if(search)search.oninput=()=>{const q=search.value.trim().toLowerCase();list.querySelectorAll('[data-sidebar-collection]').forEach(el=>{el.hidden=!el.textContent.toLowerCase().includes(q);});};
  items.innerHTML=selected&&selected.items.length?selected.items.map((x,i)=>{
    const isQuran=x.type==='quran-ayah-range';
    const domain=isQuran?'Qur’an':x.collection==='ziyarats'?'Ziyarat':'Dua';
    const label=isQuran?'Surah '+x.surah:(x.title||x.readingId);
    const detail=isQuran?'Surah '+x.surah+':'+x.startAyah+(x.endAyah!==x.startAyah?'–'+x.endAyah:''):'Line '+x.startLine+(x.endLine!==x.startLine?'–'+x.endLine:'');
    const symbol=isQuran?'Q':x.collection==='ziyarats'?'Z':'D';
    return '<button type="button" class="collection-sidebar-item collection-sidebar-item-'+(isQuran?'quran':x.collection==='ziyarats'?'ziyarat':'dua')+'" data-sidebar-item="'+i+'" aria-label="Go to '+esc(domain+' '+label+', '+detail)+'"><span class="collection-sidebar-item-icon" aria-hidden="true">'+symbol+'</span><span class="collection-sidebar-item-copy"><strong>'+esc(label)+'</strong><small>'+esc(detail)+'</small></span><span class="collection-sidebar-arrow" aria-hidden="true">›</span></button>';
  }).join(''):'<div class="aya-empty collection-sidebar-empty">No saved passages in this collection yet.</div>';
  list.onclick=e=>{const choice=e.target.closest('[data-sidebar-collection]');if(!choice)return;selectedCollectionId=choice.dataset.sidebarCollection;renderCollectionsSidebar();const card=$('[data-collection-card="'+selectedCollectionId+'"]');if(card)card.scrollIntoView({block:'nearest',behavior:'smooth'});};
  items.onclick=e=>{const choice=e.target.closest('[data-sidebar-item]');if(!choice||!selected)return;const row=$('[data-collection-card="'+selected.id+'"] [data-sort-index="'+choice.dataset.sidebarItem+'"]');if(row)row.scrollIntoView({block:'center',behavior:'smooth'});};
  if(tabs)tabs.onclick=e=>{const tab=e.target.closest('[data-tab]');if(!tab)return;body.dataset.tab=tab.dataset.tab;tabs.querySelectorAll('[data-tab]').forEach(t=>t.classList.toggle('active',t===tab));};
}
let selectedCollectionId='favourites';
function restoreQuranSidebar() {
  const api = window.QuranMemorizerReader;
  if (api && typeof api.restoreSidebar === 'function') api.restoreSidebar();
  else $('#sidebar')?.classList.remove('my-collections-sidebar');
}
function syncCollectionsNavigation() {
  document.body.dataset.navigationMode='collections';
  document.querySelectorAll('[data-nav-action]').forEach(button=>{
    const active=button.dataset.navAction==='collections';
    button.classList.toggle('active',active);
    if(active)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
}
function renderPage(playbackIndex, playbackCollectionId) {
  const reader=$('#reader'),home=$('#homePage'); if(!reader)return;
  if(playbackCollectionId&&data.collections.some(c=>c.id===playbackCollectionId))selectedCollectionId=playbackCollectionId;
  syncCollectionsNavigation();
  document.body.classList.add('reader-active','my-collections-active');
  document.body.classList.remove('collection-active','collection-reading');
  const mobileTitle=$('#mobHdrSura'),mobileSubtitle=$('#mobHdrSub');
  if(mobileTitle)mobileTitle.textContent='My Collections';
  if(mobileSubtitle){mobileSubtitle.hidden=false;mobileSubtitle.textContent='Your saved reading';}
  const nowPlaying=$('#nowPlaying'),activeCollection=data.collections.find(c=>c.id===playbackCollectionId);
  if(nowPlaying)nowPlaying.textContent=activeCollection?activeCollection.name:'My Collections';
  if(home)home.setAttribute('aria-hidden','true');
  const favourites=data.collections.find(c=>c.id==='favourites');
  reader.innerHTML='<section class="my-collections-page"><header class="my-collections-page-heading"><span class="my-collections-kicker">YOUR PRIVATE READING SPACE</span><h1>My Collections</h1><p>Keep the passages you return to close at hand. Your collections stay on this device.</p><button type="button" id="createCollectionPage">＋ New collection</button></header><div class="my-collections-grid">'+data.collections.map(c=>{
    const items=c.items.map((x,index)=>{
      const label=x.type==='quran-ayah-range'?'Surah '+x.surah+' · Ayah '+x.startAyah+(x.endAyah!==x.startAyah?'–'+x.endAyah:''):
        (x.collection==='ziyarats'?'Ziyarat':'Dua')+' · '+(x.title||x.readingId)+' · Line '+x.startLine+(x.endLine!==x.startLine?'–'+x.endLine:'');
      return '<li draggable="true" data-sort-collection="'+esc(c.id)+'" data-sort-index="'+index+'" data-playlist-index="'+index+'" class="'+(c.id===playbackCollectionId&&index===playbackIndex?'is-playing':'')+'"><span class="my-collection-drag-handle" aria-hidden="true">⠿</span><span>'+esc(label)+'</span><button type="button" data-play-saved-one="'+esc(c.id)+'" data-index="'+index+'" aria-label="Play only this saved passage">▶ Play</button><button type="button" data-move-saved="up" data-collection="'+esc(c.id)+'" data-index="'+index+'" aria-label="Move passage up" '+(index===0?'disabled':'')+'>↑</button><button type="button" data-move-saved="down" data-collection="'+esc(c.id)+'" data-index="'+index+'" aria-label="Move passage down" '+(index===c.items.length-1?'disabled':'')+'>↓</button><button type="button" data-play-saved="'+esc(c.id)+'" data-index="'+index+'">Play from here</button><button type="button" data-remove-saved="'+esc(c.id)+'" data-item="'+esc(itemKey(x))+'" aria-label="Remove saved passage">×</button></li>';
    }).join('');
    return '<article class="my-collection-card" data-collection-card="'+esc(c.id)+'"><div class="my-collection-cover" aria-hidden="true"><img src="static/images/quran-player-artwork.svg" alt="" loading="lazy"><span>✦</span></div><header><div><h2>'+esc(c.name)+'</h2><span>'+c.items.length+' saved '+(c.items.length===1?'passage':'passages')+'</span></div><div><button type="button" data-play-collection="'+esc(c.id)+'" '+(c.items.length?'':'disabled')+' aria-label="Play all passages in '+esc(c.name)+'">▶ Play all</button><button type="button" data-repeat-collection="'+esc(c.id)+'" aria-pressed="'+String(Boolean(c.repeat))+'">Repeat '+(c.repeat?'on':'off')+'</button><button type="button" data-rename-collection="'+esc(c.id)+'">Rename</button>'+(c.id==='favourites'?'':'<button type="button" data-delete-collection="'+esc(c.id)+'">Delete</button>')+'</div></header>'+(items?'<ul>'+items+'</ul>':'<p class="my-collection-empty">Your saved passages will appear here.</p>')+'</article>';
  }).join('')+'</div><button type="button" class="my-collections-back" id="backFromCollections">Back to Home</button></section>';
  $('#createCollectionPage').onclick=()=>createCollection();
  $('#backFromCollections').onclick=()=>{const homeNav=document.querySelector('[data-nav-action="home"]');if(homeNav)homeNav.click();else location.hash='';};
  reader.onclick=handlePageClick;
  let dragged=null;
  reader.querySelectorAll('[data-sort-collection]').forEach(item=>{
    item.addEventListener('dragstart',()=>{dragged=item;item.classList.add('is-dragging');});
    item.addEventListener('dragend',()=>{item.classList.remove('is-dragging');dragged=null;});
    item.addEventListener('dragover',e=>{if(dragged&&dragged.dataset.sortCollection===item.dataset.sortCollection)e.preventDefault();});
    item.addEventListener('drop',e=>{e.preventDefault();if(!dragged||dragged===item||dragged.dataset.sortCollection!==item.dataset.sortCollection)return;const c=data.collections.find(x=>x.id===item.dataset.sortCollection);if(!c)return;stopPlaylistForCollection(c.id);const from=Number(dragged.dataset.sortIndex),to=Number(item.dataset.sortIndex),[entry]=c.items.splice(from,1);c.items.splice(to,0,entry);c.updatedAt=Date.now();persist();renderPage();});
  });
  renderCollectionsSidebar();
  if (Number.isInteger(playbackIndex) && playbackCollectionId) {
    const activeCard = reader.querySelector('[data-collection-card="'+CSS.escape(playbackCollectionId)+'"] [data-playlist-index="'+playbackIndex+'"]');
    if (activeCard) requestAnimationFrame(() => activeCard.scrollIntoView({block:'nearest',behavior:'smooth'}));
  } else reader.scrollTop=0;
}
function createCollection() {
  const name=window.prompt('Name your collection:'); if(!name||!name.trim())return;
  const clean=name.trim().slice(0,60);
  if(data.collections.some(c=>c.name.toLowerCase()===clean.toLowerCase())){notify('A collection with that name already exists.');return;}
  data.collections.push({id:id(),name:clean,createdAt:Date.now(),updatedAt:Date.now(),items:[]});persist();renderPage();
}
async function handlePageClick(e) {
  const repeatCollection=e.target.closest('[data-repeat-collection]');
  if(repeatCollection){const c=data.collections.find(x=>x.id===repeatCollection.dataset.repeatCollection);if(c){stopPlaylistForCollection(c.id);c.repeat=!c.repeat;c.updatedAt=Date.now();persist();renderPage();}return;}
  const playOne=e.target.closest('[data-play-saved-one]');
  if(playOne){const c=data.collections.find(x=>x.id===playOne.dataset.playSavedOne),item=c?.items[Number(playOne.dataset.index)],api=window.QuranMemorizerReader;if(item&&api&&api.openPlaylist){playOne.disabled=true;try{const started=await api.openPlaylist({id:c.id+'-item-'+playOne.dataset.index,name:c.name,items:[item],repeat:false,startIndex:0,presentation:'collections',onPosition:position=>renderPage(position.finished?null:position.index,position.finished?null:c.id)});if(!started)notify('This passage could not be played. Check that its audio is available.');}catch(error){console.error('Saved passage playback failed.',error);notify('Could not play this saved passage.');}finally{if(playOne.isConnected)playOne.disabled=false;}}return;}
  const playCollection=e.target.closest('[data-play-collection]');
  const playSaved=e.target.closest('[data-play-saved]');
  const playTarget=playCollection||playSaved;
  if(playTarget){const c=data.collections.find(x=>x.id===playTarget.dataset.playCollection||x.id===playTarget.dataset.playSaved);if(!c||!c.items.length)return;const api=window.QuranMemorizerReader;if(api&&api.openPlaylist){playTarget.disabled=true;try{const started=await api.openPlaylist({id:c.id,name:c.name,items:c.items,repeat:Boolean(c.repeat),startIndex:playSaved?Number(playSaved.dataset.index):0,presentation:'collections',onPosition:position=>renderPage(position.finished?null:position.index,position.finished?null:c.id)});if(!started)notify('No playable passages were found in this collection.');}catch(error){console.error('Collection playback failed.',error);notify('Could not start this collection.');}finally{if(playTarget.isConnected)playTarget.disabled=false;}}return;}
  const move=e.target.closest('[data-move-saved]');
  if(move){const c=data.collections.find(x=>x.id===move.dataset.collection),index=Number(move.dataset.index),next=index+(move.dataset.moveSaved==='up'?-1:1);if(c&&next>=0&&next<c.items.length){stopPlaylistForCollection(c.id);[c.items[index],c.items[next]]=[c.items[next],c.items[index]];c.updatedAt=Date.now();persist();renderPage();}return;}
  const open=e.target.closest('[data-open-saved]');
  if(open){const api=window.QuranMemorizerReader;if(api&&api.openSurah){api.openSurah(Number(open.dataset.surah),Number(open.dataset.ayah));}return;}
  const remove=e.target.closest('[data-remove-saved]');
  if(remove){const c=data.collections.find(x=>x.id===remove.dataset.removeSaved);if(c){stopPlaylistForCollection(c.id);c.items=c.items.filter(x=>itemKey(x)!==remove.dataset.item);persist();renderPage();}return;}
  const rename=e.target.closest('[data-rename-collection]');
  if(rename){const c=data.collections.find(x=>x.id===rename.dataset.renameCollection);if(!c)return;const name=window.prompt('Rename collection:',c.name);if(name&&name.trim()){c.name=name.trim().slice(0,60);c.updatedAt=Date.now();persist();renderPage();}return;}
  const del=e.target.closest('[data-delete-collection]');
  if(del){const c=data.collections.find(x=>x.id===del.dataset.deleteCollection);if(c&&window.confirm('Delete "'+c.name+'" and its saved references?')){stopPlaylistForCollection(c.id);data.collections=data.collections.filter(x=>x!==c);persist();renderPage();}}
}
async function openPage() {
  const api=window.QuranMemorizerReader;
  try {
    await api?.ready;
    if(api&&api.closePlaylist)api.closePlaylist();
    else if(api&&api.stopPlayback)api.stopPlayback();
    if(api&&api.getState&&api.getState()?.collection)await api.exitCollection();
  } catch(error) {
    console.error('Could not close the previous reading view before opening Collections.',error);
    notify('Could not switch to Collections cleanly. Please try again.');
    return;
  }
  syncCollectionsNavigation();
  document.body.classList.add('reader-active');
  if($('#homePage'))$('#homePage').setAttribute('aria-hidden','true');
  location.hash='#/collections';
  renderPage();
}
function handleRoute() {
  if (location.hash === '#/collections') { renderPage(); return; }
  if (/^#\/(?:dua|duas|ziyarat|ziyarats)(?:\/|$)/i.test(location.hash || '')) return;
  if (!location.hash && document.body.classList.contains('my-collections-active')) {
    const homeNav=document.querySelector('[data-nav-action="home"]');
    if(homeNav){homeNav.click();return;}
  }
  restoreQuranSidebar();
}
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-add-to-collection]');
  if(add){e.preventDefault();e.stopPropagation();const article=add.closest('.aya[data-aya]');if(article)openDialog(article);}
});
const reader=$('#reader');
if(reader&&'MutationObserver'in window)new MutationObserver(decorateReader).observe(reader,{childList:true});
window.addEventListener('hashchange',handleRoute);
window.QuranMemorizerCollections=Object.freeze({...window.QuranMemorizerCollections,open:openPage,refresh:()=>{data=load();decorateReader();}});
ensureUI();
if(location.hash==='#/collections') {
  Promise.resolve(window.QuranMemorizerReader?.ready).then(()=>{
    if(location.hash==='#/collections')renderPage();
  }).catch(error=>{
    console.error('Collections could not initialize after the reader became ready.',error);
    notify('Collections could not be loaded. Please refresh and try again.');
  });
}
decorateReader();
})();
