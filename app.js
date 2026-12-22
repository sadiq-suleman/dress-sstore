(() => {
  'use strict';
  const catalog = window.CATALOG;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const money = n => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(n);
  const labels = {festive:'Festive', everyday:'Everyday', wedding:'Wedding guest'};
  const sizes = ['XS','S','M','L','XL'];
  let cart = [], selected = null, filter = 'all', toastTimeout;
  try {
    const stored = JSON.parse(localStorage.getItem('dress-bag') || '[]');
    if (Array.isArray(stored)) cart = stored.filter(item => item && catalog.some(p => p.id === item.id) && sizes.includes(item.size));
  } catch { /* The bag also works when local storage is unavailable. */ }
  function saveBag() {
    try { localStorage.setItem('dress-bag',JSON.stringify(cart)); } catch {}
    $$('[data-count]').forEach(el => el.textContent = cart.length);
  }
  function showToast(text) {
    clearTimeout(toastTimeout); $('#toast').textContent = text; $('#toast').classList.add('visible');
    toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 2700);
  }
  function closeMenus(except = null) {
    $$('.nav-slot').forEach(slot => {
      if (slot === except) return;
      slot.classList.remove('is-open'); slot.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded','false');
    });
  }
  $$('.dropdown-toggle').forEach(button => {
    const slot = button.closest('.nav-slot');
    button.addEventListener('click',() => {
      const open = !slot.classList.contains('is-open'); closeMenus();
      slot.classList.toggle('is-open',open); button.setAttribute('aria-expanded',String(open));
    });
    slot.addEventListener('focusout',event => { if (!slot.contains(event.relatedTarget)) closeMenus(); });
    slot.addEventListener('keydown',event => {
      if (event.key === 'Escape') { closeMenus(); button.focus(); }
      if (event.key === 'ArrowDown') {
        event.preventDefault(); closeMenus(slot); slot.classList.add('is-open');
        button.setAttribute('aria-expanded','true'); slot.querySelector('.dropdown a').focus();
      }
    });
  });
  document.addEventListener('click',event => { if (!event.target.closest('.nav-slot')) closeMenus(); });
  $$('.dropdown a[aria-current]').forEach(a => a.closest('.nav-slot').classList.add('current'));
  const section = $('.product-section');
  function renderProducts() {
    if (!section) return;
    const query = $('#search').value.trim().toLowerCase();
    let items = catalog.filter(p => {
      const base = !section.dataset.baseType || (section.dataset.baseType === 'style' ? p.styles.includes(section.dataset.baseValue) : p.occasion === section.dataset.baseValue);
      return base && (filter === 'all' || p.styles.includes(filter)) && (p.name+' '+labels[p.occasion]+' '+p.styles.join(' ')).toLowerCase().includes(query);
    });
    const sort = $('#sort').value;
    if (sort === 'price-low') items.sort((a,b)=>a.price-b.price);
    if (sort === 'price-high') items.sort((a,b)=>b.price-a.price);
    $('#products').innerHTML = items.length ? items.map(p => `<article class="product"><div class="product-image"><button class="product-photo" data-product="${p.id}" aria-label="View ${p.name}"><img src="${p.image}" alt="${p.name}" loading="lazy"></button><span class="product-tag">${labels[p.occasion]}</span><button class="quick-view" data-product="${p.id}">Explore piece</button></div><h3 class="product-title"><button data-product="${p.id}">${p.name}</button></h3><div class="product-meta"><span>Sample ensemble</span><span>${money(p.price)}</span></div><div class="product-colour"><span class="swatch" style="--swatch:${p.color}" aria-hidden="true"></span>Illustrative colour</div></article>`).join('') : '<div class="empty-state"><h3>No pieces found.</h3><p>Try a different search or browse the collection again.</p><button class="button" id="reset-search">Reset search and filters</button></div>';
    if ($('#result-count')) $('#result-count').textContent = `${items.length} ${items.length===1?'piece':'pieces'}`;
    $('#reset-search')?.addEventListener('click', () => { $('#search').value=''; setFilter('all'); });
  }
  function setFilter(value) {
    filter = value;
    $$('[data-filter]').forEach(b => {b.classList.toggle('active',b.dataset.filter===value); b.setAttribute('aria-pressed',String(b.dataset.filter===value));});
    renderProducts();
  }
  $$('[data-filter]').forEach(b => b.addEventListener('click',()=>setFilter(b.dataset.filter)));
  $('#search')?.addEventListener('input',renderProducts); $('#sort')?.addEventListener('change',renderProducts);
  function showProduct(id) {
    selected = catalog.find(p=>p.id===id); if (!selected) return;
    closeMenus(); $('#product-title').textContent = selected.name; $('#detail-description').textContent = selected.description;
    $('#detail-price').textContent = money(selected.price)+' USD · Sample price'; $('#detail-image').src = selected.image;
    $('#detail-image').alt = selected.name; $('#add-form').reset(); $('#product-dialog').showModal();
  }
  document.addEventListener('click',event => { const button=event.target.closest('[data-product]'); if(button) showProduct(Number(button.dataset.product)); });
  $('#add-form').addEventListener('submit',event => {
    event.preventDefault(); if (!selected || !sizes.includes($('#size').value)) return;
    cart.push({id:selected.id,size:$('#size').value}); saveBag(); $('#product-dialog').close(); showToast('Added to your bag');
  });
  function renderBag() {
    $('#bag-items').innerHTML = cart.length ? cart.map((item,i) => {
      const p = catalog.find(p=>p.id===item.id);
      return `<article class="bag-row"><img src="${p.image}" alt="${p.name}"><div><h3>${p.name}</h3><p>Size ${item.size} · ${money(p.price)}</p></div><button data-remove="${i}" aria-label="Remove ${p.name}, size ${item.size}">Remove</button></article>`;
    }).join('') : '<div class="bag-empty"><p>Your bag is waiting for something beautiful.</p></div>';
    $('#bag-total').innerHTML = cart.length ? `<div class="bag-subtotal"><span>Subtotal (USD)</span><strong>${money(cart.reduce((sum,item)=>sum+catalog.find(p=>p.id===item.id).price,0))}</strong></div>` : '';
  }
  $$('[data-open-bag]').forEach(b=>b.addEventListener('click',()=>{closeMenus();renderBag();$('#bag-dialog').showModal();}));
  $('#bag-items').addEventListener('click',event=>{
    const b=event.target.closest('[data-remove]'); if(!b) return;
    const i=Number(b.dataset.remove); cart.splice(i,1);saveBag();renderBag();
    const next=$('#bag-items').querySelectorAll('[data-remove]'); (next[Math.min(i,next.length-1)] || $('#bag-dialog [data-close]')).focus();
  });
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  $$('[data-open-info]').forEach(b=>b.addEventListener('click',()=>$('#info-dialog').showModal()));
  $$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  }));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    document.body.classList.add('motion-ready');
    const observer = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}}),{threshold:.07});
    $$('.reveal').forEach(el=>observer.observe(el));
    window.addEventListener('pageshow',()=>$$('.reveal').forEach(el=>{if(el.getBoundingClientRect().top<innerHeight)el.classList.add('in-view');}));
  }
  $$('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());saveBag();renderProducts();
})();
