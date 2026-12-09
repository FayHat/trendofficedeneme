/* Manufacturer network (section 02).
   Light travels from "Your brand" into TrendOffice, then out to the 15 manufacturers one by one,
   and finally the ring closes. Plays once when the section comes into view. */
(() => {
  'use strict';
  const svg = document.getElementById('networkSvg');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const CATS = [['#7b2d3e',7],['#b8915f',3],['#687d9a',3],['#607e6d',2]];   // jersey, woven, knitwear, denim
  const LOGO = 'assets/trendoffice-logo-stacked.png';
  const LOGO_RATIO = 327/637;
  // Two layouts: brand on the left (wide screens) or on top (phones).
  const LAYOUTS = {
    wide: {vb:[800,560], cx:500, cy:280, R:205, HUB:72, DOT:13, BR:54, brand:[108,280], entry:180, font:15},
    tall: {vb:[460,610], cx:230, cy:385, R:186, HUB:78, DOT:15, BR:60, brand:[230,100], entry:270, font:19}
  };
  let L, timers = [], ambient = 0, played = false, inView = false, layoutKey = '';

  const el = (tag,attrs,parent=svg) => { const e = document.createElementNS(NS,tag); for (const k in attrs) e.setAttribute(k,attrs[k]); parent.append(e); return e; };
  const later = (ms,fn) => timers.push(setTimeout(fn,ms));
  const copy = key => key.split('.').reduce((v,k) => v?.[k], window.TREND_COPY?.[document.documentElement.lang] || window.TREND_COPY?.tr);
  const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;

  // A light that runs along a path: blurred halo, bright core and an optional glowing head.
  function beam(path,color,dur,{width=2.4,glow=7,len=70,spark=true,core=true,haloOpacity=.75,easing='cubic-bezier(.45,.05,.35,1)'}={}) {
    const total = path.getTotalLength(), d = path.getAttribute('d'), g = el('g',{'aria-hidden':'true'},svg._fx);
    const halo = el('path',{d,fill:'none',stroke:color,'stroke-width':glow,'stroke-linecap':'round',filter:'url(#nwBlur)',opacity:haloOpacity,'stroke-dasharray':`${len} ${total+len}`,'stroke-dashoffset':len},g);
    const opts = {duration:dur,easing,fill:'forwards'};
    halo.animate([{strokeDashoffset:len},{strokeDashoffset:-total}],opts).onfinish = () => g.remove();
    if (core) {
      const c = el('path',{d,fill:'none',stroke:'url(#nwBeam)','stroke-width':width,'stroke-linecap':'round','stroke-dasharray':`${len*.55} ${total+len}`,'stroke-dashoffset':len*.55},g);
      c.animate([{strokeDashoffset:len*.55},{strokeDashoffset:-total}],opts);
    }
    if (!spark) return;
    const aura = el('circle',{r:width*4.2,fill:color,opacity:.55,filter:'url(#nwBlur)'},g);
    const head = el('circle',{r:width*1.35,fill:'#fffdf7'},g);
    const t0 = performance.now();
    (function step(now) {
      const t = Math.min(1,(now-t0)/dur), pt = path.getPointAtLength(ease(t)*total), fade = t > .92 ? (1-t)/.08 : 1;
      for (const c of [aura,head]) { c.setAttribute('cx',pt.x); c.setAttribute('cy',pt.y); }
      aura.setAttribute('opacity',.55*fade); head.setAttribute('opacity',fade);
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function hideStroke(p) { const n = p.getTotalLength(); p.style.strokeDasharray = n; p.style.strokeDashoffset = n; }
  function unroll(p,dur,easing='cubic-bezier(.45,.05,.35,1)') { const n = p.getTotalLength(); p.animate([{strokeDashoffset:n},{strokeDashoffset:0}],{duration:dur,easing,fill:'forwards'}); }

  function build(animate) {
    timers.forEach(clearTimeout); timers = []; clearInterval(ambient); ambient = 0;
    svg.getAnimations?.({subtree:true}).forEach(a => a.cancel());
    svg.replaceChildren();
    const {vb,cx,cy,R,HUB,DOT,BR,brand,entry,font} = L;
    const [bx,by] = brand, rad = a => a*Math.PI/180, ex = Math.cos(rad(entry)), ey = Math.sin(rad(entry));
    svg.setAttribute('viewBox',`0 0 ${vb[0]} ${vb[1]}`);
    const defs = el('defs',{});
    defs.innerHTML = `<filter id="nwBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
      <filter id="nwSoft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="nwShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#7b2d3e" flood-opacity=".16"/></filter>
      <linearGradient id="nwBeam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${vb[0]}" y2="0"><stop offset="0" stop-color="#f3d2a0"/><stop offset="1" stop-color="#fff6e6"/></linearGradient>
      <radialGradient id="nwGlow"><stop offset="0" stop-color="#d9b07a" stop-opacity=".55"/><stop offset="1" stop-color="#d9b07a" stop-opacity="0"/></radialGradient>`;
    const ringLayer = el('g',{}), spokeLayer = el('g',{}), linkLayer = el('g',{}), fx = el('g',{}), nodes = el('g',{});
    svg._fx = fx;
    // Ring: two halves that start where the brand link enters, so it can close without a gap.
    const sx = cx+R*ex, sy = cy+R*ey, ox = cx-R*ex, oy = cy-R*ey;
    const halves = [1,0].map(sw => el('path',{d:`M${sx},${sy} A${R},${R} 0 0,${sw} ${ox},${oy}`,fill:'none',stroke:'#d3c2ac','stroke-width':1.2},ringLayer));
    // Link: an invisible guide for the light plus a stream of flowing dots.
    const TW = BR*.92, TH = BR*1.1;   // hang tag half-width / half-height
    const lx0 = bx-ex*TW, ly0 = by-ey*TH, lx1 = cx+ex*HUB, ly1 = cy+ey*HUB;
    const guide = el('path',{d:`M${lx0},${ly0} L${lx1},${ly1}`,fill:'none',stroke:'none'},linkLayer);
    const dotsGroup = el('g',{class:'nw-flow'},linkLayer);
    const len = Math.hypot(lx1-lx0,ly1-ly0), n = Math.floor(len/11);
    for (let k=0; k<=n; k++) {
      const t = k/n, c = el('circle',{cx:lx0+(lx1-lx0)*t,cy:ly0+(ly1-ly0)*t,r:layoutKey==='tall'?2.4:1.9,fill:t<.6?'#7b2d3e':'#b8915f'},dotsGroup);
      c.style.animationDelay = (-(n-k)*0.09)+'s';
    }
    // Manufacturers, evenly spaced; the brand link enters between two of them.
    const pts = []; let i = 0;
    CATS.forEach(([col,count],cat) => { for (let k=0; k<count; k++, i++) { const a = rad(entry+12+24*i); pts.push({x:cx+R*Math.cos(a),y:cy+R*Math.sin(a),a,col,cat}); } });
    pts.forEach(p => {
      p.spoke = el('path',{class:'nw-spoke','data-cat':p.cat,d:`M${cx+HUB*Math.cos(p.a)},${cy+HUB*Math.sin(p.a)} L${cx+(R-DOT)*Math.cos(p.a)},${cy+(R-DOT)*Math.sin(p.a)}`,fill:'none',stroke:p.col,'stroke-width':1.1,opacity:.55},spokeLayer);
      p.g = el('g',{class:'nw-dot','data-cat':p.cat},nodes);
      el('circle',{cx:p.x,cy:p.y,r:DOT,fill:'#fbf7f0',stroke:p.col,'stroke-width':1.4},p.g);
      el('circle',{cx:p.x,cy:p.y,r:DOT*.42,fill:p.col},p.g);
    });
    // Brand node: a garment hang tag with a punched hole, a cord and a stitched inner edge
    const brandNode = el('g',{class:'nw-tag'},nodes);
    brandNode.style.transformOrigin = `${bx}px ${by-TH+TW*.5}px`;
    const c = TW*.46, tag = (w,h) => `M${bx-w+c},${by-h} L${bx+w-c},${by-h} L${bx+w},${by-h+c} L${bx+w},${by+h} L${bx-w},${by+h} L${bx-w},${by-h+c} Z`;
    const holeY = by-TH+c*.95, hole = BR*.085;
    el('path',{d:`M${bx},${holeY} C${bx-BR*.42},${holeY-BR*.38} ${bx-BR*.2},${holeY-BR*.78} ${bx+BR*.12},${holeY-BR*.66} C${bx+BR*.36},${holeY-BR*.56} ${bx+BR*.22},${holeY-BR*.28} ${bx},${holeY}`,fill:'none',stroke:'#b8915f','stroke-width':1.2,'stroke-linecap':'round'},brandNode);
    el('path',{d:tag(TW,TH),fill:'#f5ede0',stroke:'#7b2d3e','stroke-width':1.3,'stroke-linejoin':'round',filter:'url(#nwShadow)'},brandNode);
    el('path',{d:tag(TW-5,TH-5),fill:'none',stroke:'#c9a06a','stroke-width':.8,'stroke-dasharray':'3 2.6',opacity:.8},brandNode);
    el('circle',{cx:bx,cy:holeY,r:hole+2.2,fill:'none',stroke:'#c9a06a','stroke-width':1.4},brandNode);
    el('circle',{cx:bx,cy:holeY,r:hole,fill:'#fbf7f0',stroke:'#7b2d3e','stroke-width':.8},brandNode);
    // tiny barcode under the label
    const bw = TW*.95, bxs = bx-bw/2, bary = by+TH*.46;
    [2,1,1,3,1,2,1,1,2,3,1,1,2,1,3,1,2,1].reduce((x,w,k) => { if (k%2===0) el('rect',{x:x,y:bary,width:w*.9,height:TH*.22,fill:'#292225',opacity:.55},brandNode); return x+w*1.35; },bxs);
    const label = el('text',{x:bx,y:by+font*.2,'text-anchor':'middle','font-size':font,fill:'#292225','font-family':'Outfit, Arial, sans-serif','data-i18n':'networkBrand'},brandNode);
    label.textContent = copy('networkBrand') || 'Markanız';
    el('line',{x1:bx-TW*.42,x2:bx+TW*.42,y1:by+font*.2+9,y2:by+font*.2+9,stroke:'#b8915f','stroke-width':.8},brandNode);
    svg._label = label; svg._labelMax = 2*TW-18; svg._font = font; fitLabel();
    // TrendOffice hub: beige disc with the stacked logo
    const glow = el('circle',{cx,cy,r:HUB*1.9,fill:'url(#nwGlow)',opacity:animate?0:.35},fx);
    const hub = el('g',{class:'nw-hub'},nodes);
    el('circle',{cx,cy,r:HUB,fill:'#f5ede0',stroke:'#7b2d3e','stroke-width':1.6,filter:'url(#nwShadow)'},hub);
    el('circle',{cx,cy,r:HUB-6,fill:'none',stroke:'#c9a06a','stroke-width':.8,opacity:.55},hub);
    const lw = HUB*1.42, lh = lw*LOGO_RATIO;
    el('image',{href:LOGO,x:cx-lw/2,y:cy-lh/2,width:lw,height:lh},hub);
    svg._pts = pts; svg._guide = guide; svg._glow = glow;
    svg.classList.add('is-built');
    if (!animate) return;

    // ---- Intro sequence ----
    [...halves,...pts.map(p => p.spoke)].forEach(hideStroke);
    pts.forEach(p => p.g.style.opacity = 0);
    dotsGroup.style.opacity = 0;
    hub.style.opacity = .35;
    // 1. light leaves the brand; the dot stream appears behind it
    later(250,() => {
      beam(guide,'#c58a45',1300,{width:3,glow:12,len:100});
      dotsGroup.animate([{opacity:0},{opacity:1}],{duration:1300,easing:'ease-in',fill:'forwards'});
    });
    // 2. TrendOffice lights up
    later(1450,() => {
      hub.animate([{opacity:.35,transform:'scale(.94)'},{opacity:1,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:700,easing:'ease-out',fill:'forwards'});
      glow.animate([{opacity:0},{opacity:1},{opacity:.35}],{duration:1100,easing:'ease-out',fill:'forwards'});
    });
    // 3. strips open one by one, starting next to the brand link
    pts.forEach((p,k) => later(1800+k*130,() => {
      beam(p.spoke,p.col,700,{width:2,glow:7,len:46}); unroll(p.spoke,700);
      later(620,() => {
        p.g.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1.25)'},{opacity:1,transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'forwards'});
        const burst = el('circle',{cx:p.x,cy:p.y,r:DOT,fill:'none',stroke:p.col,'stroke-width':1.5},fx);
        burst.animate([{r:DOT,opacity:.7},{r:DOT*2.6,opacity:0}],{duration:800,easing:'ease-out'}).onfinish = () => burst.remove();
      });
    }));
    // 4. the ring closes from both sides with a soft glow, then a gentle glint
    const ringStart = 1800+15*130+500, E = 'cubic-bezier(.22,.61,.36,1)', D = 1700;
    later(ringStart,() => {
      halves.forEach(h => { unroll(h,D,E); beam(h,'#d6a965',D,{glow:10,len:150,spark:false,core:false,haloOpacity:.42,easing:E}); });
      later(D-150,() => {
        const bloom = el('circle',{cx:ox,cy:oy,r:10,fill:'#d6a965',filter:'url(#nwSoft)',opacity:0},fx);
        bloom.animate([{opacity:0,r:6},{opacity:.7,r:18},{opacity:0,r:30}],{duration:1100,easing:'ease-out'}).onfinish = () => bloom.remove();
        const glint = el('circle',{cx,cy,r:R,fill:'none',stroke:'#d6a965','stroke-width':2.2,filter:'url(#nwBlur)',opacity:0},fx);
        glint.animate([{opacity:0},{opacity:.35},{opacity:0}],{duration:1600,easing:'ease-in-out'}).onfinish = () => glint.remove();
      });
    });
    // 5. afterwards, now and then a soft light runs brand → TrendOffice → one manufacturer
    later(ringStart+2200,startAmbient);
  }
  // Shrink the brand label if a language's wording is wider than the circle.
  function fitLabel() {
    const t = svg._label; if (!t) return;
    t.setAttribute('font-size',svg._font);
    const w = t.getComputedTextLength();
    if (w > svg._labelMax) t.setAttribute('font-size',(svg._font*svg._labelMax/w).toFixed(2));
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click',() => requestAnimationFrame(fitLabel)));
  function pulse() {
    if (document.hidden || !inView || reduce.matches || !svg._pts) return;
    const p = svg._pts[Math.floor(Math.random()*svg._pts.length)];
    beam(svg._guide,'#c58a45',1000,{width:2.2,glow:9,len:70});
    later(950,() => {
      svg._glow.animate([{opacity:.35},{opacity:.8},{opacity:.35}],{duration:700});
      beam(p.spoke,p.col,650,{width:1.8,glow:6,len:40});
      later(600,() => p.g.animate([{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:500,easing:'ease-out'}));
    });
  }
  function startAmbient() { clearInterval(ambient); ambient = setInterval(pulse,3600); pulse(); }

  function pickLayout() { return svg.parentElement.getBoundingClientRect().width < 520 ? 'tall' : 'wide'; }
  function render(animate) {
    layoutKey = pickLayout(); L = {...LAYOUTS[layoutKey]};
    // keep the brand label readable when the wide layout is drawn small (tablets)
    if (layoutKey === 'wide') { const w = svg.parentElement.getBoundingClientRect().width || 800; L.font = Math.max(15,Math.min(16.5,11*800/w)); } build(animate && !reduce.matches); if (!animate && played && !reduce.matches) startAmbient(); }

  render(false);
  if ('IntersectionObserver' in window && !reduce.matches) {
    svg.classList.add('is-waiting');
    new IntersectionObserver(entries => {
      inView = entries.some(e => e.isIntersecting);
      if (inView && !played) { played = true; svg.classList.remove('is-waiting'); render(true); }
    },{threshold:.35}).observe(svg);
  } else { played = true; inView = true; }
  // Re-layout on resize (final state, no replay)
  let resizeTimer = 0;
  window.addEventListener('resize',() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (pickLayout() !== layoutKey) render(false); },200); },{passive:true});
  reduce.addEventListener?.('change',() => render(false));

  // Legend: highlight one product group
  const legend = document.getElementById('networkLegend');
  if (legend) legend.querySelectorAll('button').forEach(button => {
    const on = () => { legend.classList.add('has-focus'); legend.querySelectorAll('button').forEach(b => { b.classList.toggle('is-on',b===button); b.setAttribute('aria-pressed',String(b===button)); });
      svg.classList.add('is-focus'); svg.querySelectorAll('.nw-dot,.nw-spoke').forEach(e => e.classList.toggle('is-on',e.dataset.cat===button.dataset.cat)); };
    const off = () => { legend.classList.remove('has-focus'); button.classList.remove('is-on'); button.setAttribute('aria-pressed','false'); svg.classList.remove('is-focus'); };
    button.addEventListener('pointerenter',e => { if (e.pointerType==='mouse') on(); });
    button.addEventListener('pointerleave',e => { if (e.pointerType==='mouse') off(); });
    button.addEventListener('focus',on); button.addEventListener('blur',off);
    button.addEventListener('click',() => { button.classList.contains('is-on') ? off() : on(); });
  });
})();
