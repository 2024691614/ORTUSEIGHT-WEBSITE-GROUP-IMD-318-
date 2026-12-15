// Shared controls, persistent music, and page-specific interactions.
const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const read = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { sessionStorage.setItem(key, value); } catch {} };
const nav = $('.nav-links'), menu = $('.menu-toggle'), music = $('#siteMusic'), musicButton = $('#musicToggle');
const closeMenu = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded','false'); };
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(nav.classList.toggle('open'))));
$('#backTop').addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));
window.addEventListener('scroll', () => $('#backTop').hidden = scrollY < 300);
function clock() {
  const now = new Date();
  const el = $('#siteClock');
  el.dateTime = now.toISOString();
  el.textContent = new Intl.DateTimeFormat('en-MY', {timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
}
clock(); setInterval(clock,1000);
function applyAccess() {
  const large = read('ortusLarge') === 'true', contrast = read('ortusContrast') === 'true', only = read('ortusText') === 'true';
  document.documentElement.classList.toggle('large-text', large);
  document.body.classList.toggle('high-contrast', contrast);
  document.body.classList.toggle('text-only', only);
  $('#textSize').textContent = large ? 'A−' : 'A+';
  $('#textSize').setAttribute('aria-pressed',String(large));
  $('#contrastToggle').setAttribute('aria-pressed',String(contrast));
  $('#textOnlyToggle').setAttribute('aria-pressed',String(only));
}
[['textSize','ortusLarge'],['contrastToggle','ortusContrast'],['textOnlyToggle','ortusText']].forEach(([id,key]) => $('#'+id).addEventListener('click',()=>{ save(key,String(read(key)!=='true')); applyAccess(); }));
applyAccess();

// Audio uses a single WAV player. On a local or hosted HTTP server the player stays mounted.
music.volume = .34;
let wantsMusic = read('ortusMusic') !== 'off';
function reflectMusic() {
  musicButton.textContent = music.paused ? '♫ Play' : 'Ⅱ Pause';
  musicButton.setAttribute('aria-pressed',String(!music.paused));
}
function startMusic() { if(wantsMusic && music.paused) music.play().catch(reflectMusic); }
music.addEventListener('loadedmetadata',()=>{
  const position = Number(read('ortusPosition') || 0);
  if(Number.isFinite(position) && position < music.duration) music.currentTime=position;
});
music.addEventListener('play',reflectMusic);
music.addEventListener('pause',reflectMusic);
music.addEventListener('timeupdate',()=>save('ortusPosition',String(music.currentTime)));
window.addEventListener('pagehide',()=>save('ortusPosition',String(music.currentTime)));
if(wantsMusic) startMusic(); else { music.autoplay=false; music.pause(); }
musicButton.addEventListener('click',()=>{
  wantsMusic=music.paused; save('ortusMusic',wantsMusic?'on':'off');
  if(wantsMusic) startMusic(); else music.pause();
});
// If autoplay is blocked, start on the first normal interaction.
document.addEventListener('click',event=>{if(!event.target.closest('#musicToggle') && !event.target.closest('video,audio')) startMusic();},true);
document.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('#musicToggle,video,audio')) startMusic();});
function baseName(url) { return new URL(url,location.href).pathname.split('/').pop() || 'index.html'; }
const pageNames = ['index.html','products.html','gallery.html','promotion.html','about.html','contact.html','login.html'];
function updateNavigation() {
  const current=baseName(location.href);
  $$('.nav-links a, #memberLink').forEach(a=>{if(baseName(a.href)===current)a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');});
}


function initImageMap(){
  const img=$('#collectionMapImage');
  if(!img)return;
  const areas=$$('map[name="ortusCollectionMap"] area');
  const resize=()=>{
    if(!img.naturalWidth||!img.clientWidth)return;
    const sx=img.clientWidth/img.naturalWidth, sy=img.clientHeight/img.naturalHeight;
    areas.forEach(area=>{
      const raw=(area.dataset.coords||'').split(',').map(Number);
      area.coords=raw.map((v,i)=>Math.round(v*(i%2?sy:sx))).join(',');
    });
  };
  if(window.ortusMapResize)window.removeEventListener('resize',window.ortusMapResize);
  window.ortusMapResize=resize;
  img.addEventListener('load',resize,{once:true});
  resize();
  // jQuery is used for a small visual enhancement; core navigation remains usable without it.
  if(window.jQuery){
    const jq = window.jQuery;
    jq('.image-map-panel').hide().fadeIn(550);
    jq('.map-legend-item.mapped').on('mouseenter focusin',function(){jq(this).addClass('is-active');})
      .on('mouseleave focusout',function(){jq(this).removeClass('is-active');});
  }
}
function initReveal(){
  // Only hide sections for the scroll animation after JS has successfully started.
  document.documentElement.classList.add('js-reveal');
  const items=$$('main section, .product-card, .look-tile');
  items.forEach(el=>el.classList.add('reveal'));
  if(!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches){items.forEach(el=>el.classList.add('is-visible'));return;}
  if(window.ortusRevealObserver)window.ortusRevealObserver.disconnect();
  window.ortusRevealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('is-visible');window.ortusRevealObserver.unobserve(entry.target);}
  }),{threshold:.08});
  items.forEach(el=>window.ortusRevealObserver.observe(el));
}

function initPage() {
  updateNavigation(); applyAccess(); initMember(); initLookbook(); initImageMap(); initReveal(); initTeamProfiles(); refreshMember(); restoreGuestbook();
  // Home carousel
  const hero=$('#heroImage');
  if(hero) {
    const slides=[['classico-black','FOOTBALL','Classico FG'],['liberte-pink','FUTSAL','Catalyst Liberte V6 IN'],['hyperglide','RUNNING','Hyperglide Charizard']];
    let current=0; const dots=$$('.dot');
    function show(i){current=(i+slides.length)%slides.length; const [image,category,name]=slides[current];hero.src='images/'+image+'.webp';hero.alt='Ortuseight '+name;$('#heroCategory').textContent=category;$('#heroName').textContent=name;hero.classList.remove('changed');void hero.offsetWidth;hero.classList.add('changed');dots.forEach((d,j)=>{d.classList.toggle('selected',j===current);d.setAttribute('aria-pressed',String(j===current));});}
    $('#prevSlide').addEventListener('click',()=>show(current-1));$('#nextSlide').addEventListener('click',()=>show(current+1));
    dots.forEach(d=>d.addEventListener('click',()=>show(Number(d.dataset.slide))));
    $('#discover').addEventListener('click',()=>$('#aboutModal').showModal());
  }
  // Both Gallery and Products & Services use searchable category filters.
  const search=$('#search')||$('#productSearch');
  if(search) {
    const buttons=$$('.filter'), products=$$('.product');
    let category=new URLSearchParams(location.search).get('category')||'all';
    const key=b=>b.dataset.category||b.dataset.filter;
    if(!buttons.some(b=>key(b)===category))category='all';
    function filter(){
      let count=0;const term=search.value.trim().toLowerCase();
      products.forEach(p=>{const show=(category==='all'||p.dataset.category===category)&&p.textContent.toLowerCase().includes(term);p.hidden=!show;if(show)count++;});
      $('#resultCount').textContent=count+' '+(count===1?'product':'products');
      const empty=$('#empty')||$('#emptyMessage'); if(empty)empty.hidden=count!==0;
      const clear=$('#clearFilter');if(clear)clear.hidden=category==='all'&&!term;
      buttons.forEach(b=>{const active=key(b)===category;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));if(b.hasAttribute('aria-selected'))b.setAttribute('aria-selected',String(active));});
    }
    buttons.forEach(b=>b.addEventListener('click',()=>{category=key(b);filter();}));
    search.addEventListener('input',filter);$('#clearFilter')?.addEventListener('click',()=>{category='all';search.value='';filter();});filter();
    $$('.product-image').forEach(b=>b.addEventListener('click',()=>{
      const img=$('img',b), modal=$('#lightbox')||$('#lightboxModal'), preview=$('#lightImage')||$('#lightboxImg');
      if(!modal||!preview)return; preview.src=img.currentSrc||img.src;preview.alt=img.alt;
      const title=$('#lightName')||$('#lightboxTitle');title.textContent=b.dataset.name||b.closest('.product').dataset.name||img.alt;
      if($('#lightColor'))$('#lightColor').textContent=b.dataset.color||'';
      if($('#lightLink'))$('#lightLink').href=b.dataset.url||'https://ortuseight.com/my';
      modal.showModal();
    }));
  }
  $$('dialog:not(#globalUI dialog)').forEach(d=>{
    $('.close',d)?.addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
  });
  document.documentElement.classList.toggle('no-bootstrap', !window.bootstrap);
  $$('.accordion-header button[data-bs-toggle="collapse"]').forEach(b=>{
    const selector=b.getAttribute('data-bs-target');
    if(!selector)return;
    b.setAttribute('aria-controls',selector.slice(1));
    if(window.bootstrap)return;
    b.addEventListener('click',()=>{
      const panel=$(selector);if(!panel)return;
      const opening=!panel.classList.contains('show');
      const accordion=b.closest('.accordion');
      $$('.accordion-collapse',accordion).forEach(p=>p.classList.remove('show'));
      $$('.accordion-button',accordion).forEach(btn=>{btn.classList.add('collapsed');btn.setAttribute('aria-expanded','false');});
      if(opening){panel.classList.add('show');b.classList.remove('collapsed');b.setAttribute('aria-expanded','true');}
    });
  });$$('.tab-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
  const video=$('main video');if(video){video.addEventListener('play',()=>music.pause());video.addEventListener('ended',()=>startMusic());}
}
function openTab(event,id) {
  $$('.tab-content').forEach(p=>p.classList.toggle('active',p.id===id));
  $$('.tab-btn').forEach(b=>{const active=b===event.currentTarget;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
}
function toggleAccordion(button) {
  const open=button.closest('.accordion-item').classList.toggle('open');button.setAttribute('aria-expanded',String(open));$('span',button).textContent=open?'−':'+';
}
function submitContactForm(event){
  event.preventDefault();$('#modalTitle').textContent='Inquiry preview';$('#modalBody').textContent='Thank you, '+$('#contactName').value+'. Academic demonstration only; no message has been sent.';$('#ortusModal').showModal(); notify('Inquiry preview created. No message was sent.');
}
function guestEntries(){try{return JSON.parse(read('ortusGuestbook')||'[]');}catch{return [];}}
function renderGuest(entry){
  const card=document.createElement('div');card.className='card';card.dataset.localReview='true';card.style.marginBottom='12px';
  for(const [tag,value] of [['strong',entry.name],['p',entry.rating],['p',entry.message],['small','Local demo review']]){
    const el=document.createElement(tag);el.textContent=value;card.append(el);
  }
  $('#guestbookList').prepend(card);
}
function restoreGuestbook(){if(!$('#guestbookList'))return;$$('[data-local-review]').forEach(e=>e.remove());guestEntries().slice().reverse().forEach(renderGuest);}
function addGuestbookEntry(event){
  event.preventDefault();
  const entry={name:$('#guestName').value.trim().slice(0,80),rating:$('#guestRating').value,message:$('#guestMsg').value.trim().slice(0,500)};
  if(!entry.name||!entry.message){notify('Enter a name and a review.');return;}
  save('ortusGuestbook',JSON.stringify([entry,...guestEntries()].slice(0,20)));restoreGuestbook();event.target.reset();window.alert('Your review has been added to this browser session. Thank you!');notify('Your demo guestbook review has been added.');
}

initGlobal(); initPage();

// Progressive navigation: fetch the next HTML, swap only its content, keep audio alive.
// Direct file opening still works as normal separate HTML pages; playback position is saved.
let navRequest=0;
async function navigate(url, push=true) {
  const request=++navRequest;
  try {
    const response=await fetch(url); if(!response.ok)throw Error('Page unavailable');
    const next=new DOMParser().parseFromString(await response.text(),'text/html');
    if(!next.querySelector('main'))throw Error('Main content unavailable');
    if(request!==navRequest)return;
    if(push)history.pushState({},'',url);
    $('main').replaceWith(document.importNode(next.querySelector('main'),true));
    $$('dialog:not(#globalUI dialog)').forEach(d=>d.remove());
    next.querySelectorAll('dialog:not(#globalUI dialog)').forEach(d=>$('footer').before(document.importNode(d,true)));
    closeGlobalDialogs();
    document.body.className=next.body.className;document.title=next.title;
    closeMenu();initPage();window.scrollTo(0,0);
    $('main').setAttribute('tabindex','-1');$('main').focus({preventScroll:true});
  } catch { if(request===navRequest)location.href=url; }
}
if(location.protocol==='http:'||location.protocol==='https:'){
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
    const u=new URL(a.href);if(u.origin!==location.origin||u.hash||!pageNames.includes(baseName(u.href)))return;
    e.preventDefault();if(u.href!==location.href)navigate(u.href);
  });
  window.addEventListener('popstate',()=>navigate(location.href,false));
}

// Student demonstration: no backend, no real credentials, no stored password.
function signedIn(){return read('ortusDemoMember')==='student';}
function savedItems(){try{return JSON.parse(read('ortusSaved')||'[]').filter(v=>typeof v==='string');}catch{return [];}}
function notify(message){
  const t=$('#toast');$('#toastMessage').textContent=message;t.hidden=false;
  clearTimeout(window.ortusToastTimer);window.ortusToastTimer=setTimeout(()=>t.hidden=true,6500);
}
function refreshMember(){
  $('#memberLink').textContent=signedIn()?'My account':'Log in';
  $$('.save-product').forEach(b=>{
    const active=signedIn()&&savedItems().includes(b.dataset.save);
    b.textContent=active?'♥ Saved':'♡ Save';b.setAttribute('aria-pressed',String(active));
  });
  const login=$('#loginPane'), member=$('#memberPane');
  if(!login||!member)return;
  login.hidden=signedIn();member.hidden=!signedIn();
  const list=$('#savedList');list.replaceChildren();
  const items=savedItems();
  if(!items.length){const li=document.createElement('li');li.textContent='No products saved yet.';list.append(li);}
  items.forEach(name=>{
    const li=document.createElement('li'), label=document.createElement('span'), remove=document.createElement('button');
    label.textContent=name;remove.type='button';remove.className='link';remove.textContent='Remove';
    remove.setAttribute('aria-label','Remove '+name);
    remove.addEventListener('click',()=>{save('ortusSaved',JSON.stringify(savedItems().filter(x=>x!==name)));refreshMember();notify('Product removed from shortlist.');});
    li.append(label,remove);list.append(li);
  });
}
function initMember(){
  $('#demoLogin')?.addEventListener('submit',e=>{
    e.preventDefault()
    const u=$('#loginUser').value.trim(),p=$('#loginPass').value,err=$('#loginError');
    if(u!=='IMD318'||p!=='ORTUS318'){err.textContent='Incorrect username or password. Please try again.';err.hidden=false;return;}
    err.hidden=true;save('ortusDemoMember','student');e.target.reset();$('#loginPass').type='password';const toggle=$('#showPass');toggle.textContent='SHOW';toggle.setAttribute('aria-pressed','false');toggle.setAttribute('aria-label','Show password');
    refreshMember();notify('Successfully logged in to the member area.');
  });
  $('#showPass')?.addEventListener('click',e=>{
    const button=e.currentTarget, field=$('#loginPass');
    const visible=field.type==='password';
    field.type=visible?'text':'password';
    button.textContent=visible?'HIDE':'SHOW';
    button.setAttribute('aria-pressed',String(visible));
    button.setAttribute('aria-label',visible?'Hide password':'Show password');
  });
  $('#logoutBtn')?.addEventListener('click',()=>{if(!confirm('Log out of your session?'))return;save('ortusDemoMember','');refreshMember();notify('You have logged out.');});
  $$('.save-product').forEach(b=>b.addEventListener('click',()=>{
    if(!signedIn()){notify('Log in to save products.');return;}
    const items=savedItems(),name=b.dataset.save,exists=items.includes(name);
    save('ortusSaved',JSON.stringify(exists?items.filter(x=>x!==name):[...items,name]));
    refreshMember();notify(exists?'Removed from your shortlist.':'Added to your shortlist.');
  }));
}
function initLookbook(){
  const modal=$('#lookModal'),photos=$$('.look-image');
  if(!modal||!photos.length)return;
  let current=0;
  function show(i){
    current=(i+photos.length)%photos.length;const b=photos[current],img=$('img',b);
    $('#lookPreview').src=img.src;$('#lookPreview').alt=img.alt;
    $('#lookCaption').textContent=b.dataset.caption;$('#lookCount').textContent=(current+1)+' / '+photos.length;
    $('#lookOriginal').href=img.currentSrc||img.src;
  }
  photos.forEach((b,i)=>b.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(i);modal.showModal();}));
  $('#lookPrev').addEventListener('click',()=>show(current-1));
  $('#lookNext').addEventListener('click',()=>show(current+1));
  modal.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(current-1);}if(e.key==='ArrowRight'){e.preventDefault();show(current+1);}});
}

function initTeamProfiles(){
  const dialog=$('#teamDialog');
  if(!dialog)return;
  const profiles={
    muiz:{name:'Muhammad Ilham Muiz Bin Supian Hadi',photo:'images/team-muiz.webp',alt:'Photo of Muhammad Ilham Muiz Bin Supian Hadi'},
    andik:{name:'Andik Aiman Hakimi Bin Mohd Afis',photo:'images/team-andik.webp',alt:'Photo of Andik Aiman Hakimi Bin Mohd Afis'},
    qeela:{name:'Raja Nur Aqeelah Bt Raja Zulkifli',photo:'images/team-qeela.webp',alt:'Photo of Raja Nur Aqeelah Bt Raja Zulkifli'},
    dani:{name:'Dania Athirah Bt Dahlan Bahrin',photo:'images/team-dani.webp',alt:'Photo of Dania Athirah Bt Dahlan Bahrin'}
  };
  $$('[data-team-profile]').forEach(card=>card.addEventListener('click',()=>{
    const profile=profiles[card.dataset.teamProfile];
    if(!profile)return;
    $('#teamDialogName').textContent=profile.name;
    $('#teamDialogPhoto').src=profile.photo;
    $('#teamDialogPhoto').alt=profile.alt;
    dialog.showModal();
  }));
  $('.team-dialog-close',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
}

function closeGlobalDialogs(){ $$('#globalUI dialog[open]').forEach(d=>d.close()); }
function initGlobal(){
  // Cross-page site search. Static index works offline without an external service.
  const entries=[
    ['Home','Welcome, featured footwear, video, Instagram, TikTok','index.html'],
    ['Products & Services','Catalogue, fit guide, sizing, team orders','products.html'],
    ['Shopping guide','Purchase order, product picks, lists, custom marker','products.html#shopping-guide'],
    ['Football boots','Classico FG black silver football natural grass','products.html?category=football'],
    ['Futsal shoes','Catalyst Liberte Imperium indoor court','products.html?category=futsal'],
    ['Running shoes','Hyperglide Hyperblast road running','products.html?category=running'],
    ['Accessories','Oracle shin guards performance grip socks','products.html?category=accessories'],
    ['Gallery','Lookbook, photos, colours, close-ups, image preview','gallery.html'],
    ['Promotion','Retailer deals, discount, sale, price, offers','promotion.html'],
    ['About Us','Brand, history, mission, vision, authors and project team','about.html'],
    ['Contact Us','Inquiry, guestbook, map, FAQ, sizing, email, social media','contact.html'],
    ['Member Login','Member account, login, logout, shortlist, saved products','login.html']
  ];
  function searchSite(){
    const q=$('#globalSearch').value.trim().toLowerCase(),list=$('#siteSearchResults');list.replaceChildren();
    const matches=entries.filter(([name,keywords])=>q.split(/\s+/).every(word=>(name+' '+keywords).toLowerCase().includes(word)));
    matches.forEach(([name,desc,url])=>{const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('small');a.href=url;a.textContent=name;p.textContent=desc;li.append(a,p);list.append(li);});
    if(!matches.length){const li=document.createElement('li');li.textContent='No results. Try another keyword.';list.append(li);}
  }
  $('#siteSearchBtn').addEventListener('click',()=>{closeGlobalDialogs();searchSite();$('#siteSearchModal').showModal();$('#globalSearch').focus();});
  $('#globalSearch').addEventListener('input',searchSite);
  $('#siteSearchResults').addEventListener('click',e=>{if(e.target.closest('a'))closeGlobalDialogs();});
  $('#noticeBtn').addEventListener('click',()=>{closeGlobalDialogs();$('#notificationModal').showModal();});
  $('#notificationModal').addEventListener('click',e=>{if(e.target.closest('a'))closeGlobalDialogs();});
  const updateNotice=()=>{$('#noticeCount').textContent=read('ortusNoticesRead')==='yes'?'0':'2';};
  updateNotice();$('#markRead').addEventListener('click',()=>{save('ortusNoticesRead','yes');updateNotice();$('#notificationModal').close();notify('Notifications marked as read.');});
  $$('#globalUI dialog').forEach(d=>$('.close',d).addEventListener('click',()=>d.close()));
  $('#dismissToast').addEventListener('click',()=>$('#toast').hidden=true);
  if(!read('ortusWelcome')){save('ortusWelcome','yes');setTimeout(()=>notify('Welcome! Check Notifications for the collection and member area.'),900);}
}
