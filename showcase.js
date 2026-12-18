/* 360° product range (section 01).
   Each product has 8 photos taken around the mannequin (every 45°). It stands still until the visitor
   presses play; then it turns, holding each angle and dissolving to the next. It can also be dragged,
   stepped with the buttons or arrow keys, or set to an angle from the dial. Frames load only for the product on screen. */
(() => {
  'use strict';
  const stage = document.getElementById('scStage');
  if (!stage) return;
  const COPY = () => window.TREND_COPY?.[document.documentElement.lang] || window.TREND_COPY?.tr;
  const t = key => key.split('.').reduce((v,k) => v?.[k], COPY());
  const $ = id => document.getElementById(id);
  const FABRIC_IDS = ['knit','woven','knitwear','denim'];
  const ANG = [0,45,90,135,180,225,270,315];
  // product slugs per fabric group, with the photo background tone so the stage edge disappears
  const GROUPS = [
    [['tisort','#ecdbc7'],['atlet','#f6e6d6']],
    [['klasik-gomlek','#e9dbcd'],['asimetrik-bluz','#efddcf'],['buzgulu-gomlek','#ecded1']],
    [['volanli-ust','#f7e5d6'],['v-yaka-yelek','#f9e7d9'],['midi-elbise','#faeade']],
    [['denim-ceket','#eeddcc'],['barrel-jean','#f5e8da']]
  ];
  const src = (slug,a) => `assets/360/${slug}/${String(a).padStart(3,'0')}.webp`;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const imgs = stage.querySelectorAll('img');
  let gi = 0, pi = 0, idx = 0, front = 0, turns = 0, playing = false, visible = false, lastUser = 0, timer = 0, ready = false;
  const cache = {};
  const frames = slug => cache[slug] ||= ANG.map(a => { const im = new Image(); im.decoding = 'async'; im.src = src(slug,a); return im; });
  const slug = () => GROUPS[gi][pi][0];
  const item = () => t('showcase.items.' + slug()) || {title:'',sub:'',tags:[]};

  // ---- dial ----
  const dial = $('scDial');
  (() => {
    let s = '<circle cx="32" cy="32" r="27" fill="none" stroke="#d7c7b4" stroke-width="1"/>';
    ANG.forEach((a,k) => { const r = a*Math.PI/180; s += `<circle class="pt" data-k="${k}" cx="${(32+Math.sin(r)*27).toFixed(2)}" cy="${(32+Math.cos(r)*27).toFixed(2)}" r="3.6"/>`; });
    s += '<g class="needle" id="scNeedle"><line x1="32" y1="32" x2="32" y2="52" stroke="#7b2d3e" stroke-width="1.5" stroke-linecap="round"/></g><circle cx="32" cy="32" r="3" fill="#7b2d3e"/>';
    dial.innerHTML = s;
    dial.querySelectorAll('.pt').forEach(p => p.addEventListener('click',() => { touch(); show(+p.dataset.k); }));
  })();

  function show(k) {
    const n = ((k % 8) + 8) % 8, step = ((n - idx + 12) % 8) - 4;
    turns += step; idx = n;
    const next = imgs[1 - front];
    next.src = src(slug(),ANG[n]);
    next.classList.add('on'); imgs[front].classList.remove('on'); front = 1 - front;
    $('scNeedle').style.transform = `rotate(${-turns*45}deg)`;
    dial.querySelectorAll('.pt').forEach((p,j) => p.classList.toggle('on',j === n));
    const names = t('showcase.angles') || [];
    $('scAngleName').textContent = names[n] || '';
    $('scAngleDeg').textContent = ANG[n] + '°';
  }

  function renderTabs() {
    document.querySelectorAll('.sc-tab').forEach((b,k) => {
      const on = k === gi; b.classList.toggle('is-on',on); b.setAttribute('aria-selected',String(on)); b.tabIndex = on ? 0 : -1;
    });
    const f = t('fabrics')[gi];
    $('scScopeText').textContent = f.description;
    $('scScopeList').replaceChildren(...f.details.map(d => { const li = document.createElement('li'); li.textContent = d; return li; }));
    $('fabricRequest').dataset.fabricId = FABRIC_IDS[gi];
  }
  function renderPicker() {
    const f = t('fabrics')[gi], group = GROUPS[gi], picker = $('scPicker');
    $('scPickLabel').textContent = (t('showcase.pickLabel') || '').replace('{cat}',f.name).replace('{n}',group.length);
    picker.style.setProperty('--n',group.length + 1);
    picker.replaceChildren(...group.map(([s],k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sc-pick' + (k === pi ? ' is-on' : ''); b.setAttribute('aria-pressed',String(k === pi));
      const im = document.createElement('img'); im.src = `assets/360/${s}/thumb.webp`; im.alt = ''; im.width = 320; im.height = 400; im.loading = 'lazy'; im.decoding = 'async';
      const label = document.createElement('span'); label.textContent = t('showcase.items.' + s + '.title');
      b.append(im,label);
      b.addEventListener('click',() => { if (k !== pi) select(k); });
      return b;
    }));
    const more = document.createElement('a');
    more.className = 'sc-more'; more.href = '#contact';
    more.innerHTML = '<b aria-hidden="true">+</b><em></em><small></small>';
    more.querySelector('em').textContent = t('showcase.moreTitle');
    more.querySelector('small').textContent = t('showcase.moreLink');
    picker.append(more);
  }
  function renderText() {
    const it = item(), f = t('fabrics')[gi];
    $('scNum').textContent = `${f.name} · ${String(pi+1).padStart(2,'0')}`;
    $('scTitle').textContent = it.title;
    $('scSub').textContent = it.sub;
    $('scTags').replaceChildren(...(it.tags || []).map(x => { const s = document.createElement('span'); s.textContent = x; return s; }));
    stage.setAttribute('aria-label',(t('showcase.stageAria') || '').replace('{name}',it.title));
    $('scPlay').setAttribute('aria-label',t(playing ? 'showcase.pause' : 'showcase.play'));
    const names = t('showcase.angles') || [];
    $('scAngleName').textContent = names[idx] || '';
  }
  async function select(k) {
    pi = k; renderPicker(); renderText();
    const s = slug(), set = frames(s);
    try { await set[0].decode(); } catch (_) {}
    if (s !== slug()) return;                   // a newer choice came in while loading
    stage.style.backgroundColor = GROUPS[gi][pi][1];
    idx = 0; turns = Math.round(turns/8)*8; show(0); restart();
  }
  function selectGroup(k) {
    if (k === gi) return;
    gi = k; renderTabs(); select(0);
  }

  // ---- autoplay: hold an angle, then dissolve to the next (only once that frame has loaded) ----
  function restart() {
    clearInterval(timer);
    if (!playing || !ready) return;
    timer = setInterval(() => {
      if (!visible || document.hidden || performance.now() - lastUser < 2500) return;
      const nxt = frames(slug())[(idx + 1) % 8];
      if (nxt.complete) show(idx + 1);
    },1500);
  }
  function touch() { lastUser = performance.now(); stage.classList.add('used'); }
  $('scPrev').addEventListener('click',() => { touch(); show(idx - 1); });
  $('scNext').addEventListener('click',() => { touch(); show(idx + 1); });
  $('scPlay').addEventListener('click',() => {
    playing = !playing; $('scPlay').textContent = playing ? '❚❚' : '▶';
    $('scPlay').classList.toggle('is-playing',playing);
    $('scPlay').setAttribute('aria-label',t(playing ? 'showcase.pause' : 'showcase.play'));
    if (playing) { lastUser = 0; stage.classList.add('used'); if (ready) show(idx + 1); }   // start turning right away
    restart();
  });
  if (!playing) $('scPlay').textContent = '▶';
  stage.addEventListener('keydown',e => {
    if (e.key === 'ArrowLeft') { touch(); show(idx - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { touch(); show(idx + 1); e.preventDefault(); }
  });
  // drag: about a tenth of the stage width per angle
  let drag = null;
  stage.addEventListener('pointerdown',e => { drag = {x:e.clientX}; stage.setPointerCapture(e.pointerId); touch(); });
  stage.addEventListener('pointermove',e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, STEP = Math.max(36,stage.clientWidth/10);
    if (Math.abs(dx) >= STEP) { show(idx + (dx < 0 ? 1 : -1)); drag.x = e.clientX; touch(); }
  });
  ['pointerup','pointercancel'].forEach(type => stage.addEventListener(type,() => { drag = null; touch(); }));

  // ---- tabs (click + arrow keys) ----
  const tabs = [...document.querySelectorAll('.sc-tab')];
  tabs.forEach((b,k) => {
    b.addEventListener('click',() => selectGroup(k));
    b.addEventListener('keydown',e => {
      let n = k;
      if (e.key === 'ArrowRight') n = (k + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (k + tabs.length - 1) % tabs.length;
      else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1; else return;
      e.preventDefault(); tabs[n].focus(); selectGroup(n);
    });
  });

  // ---- language: re-render when <html lang> changes ----
  new MutationObserver(() => { renderTabs(); renderPicker(); renderText(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

  // ---- start loading only when the section is near the viewport ----
  renderTabs(); renderPicker(); renderText();
  const boot = () => { if (ready) return; ready = true; select(0); };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) boot(); },{rootMargin:'800px 0px'}).observe(stage);
    new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); },{threshold:.25}).observe(stage);
  } else { visible = true; boot(); }
  reduce.addEventListener?.('change',() => { if (reduce.matches && playing) $('scPlay').click(); });
})();
