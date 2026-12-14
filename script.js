/* The table: objects you can pick up. They settle into place when they
   first appear, lift while held, and spring home when dropped. Touch
   devices get plain taps; dragging is for mouse and pen. */
(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = [];
  let z = 10;
  let raf = 0;
  let last = 0;

  const tiltOf = el => parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
  const scaleTarget = o => (o.held ? 1.04 : o.hover && !reduce ? 1.015 : 1);

  function register(el) {
    const r = tiltOf(el);
    const o = {
      el, r, a: r, x: 0, y: 0, vx: 0, vy: 0, va: 0, s: 1, vs: 0, op: 1,
      start: 0, placed: false, held: false, hover: false, dragged: false, moved: 0,
    };
    all.push(o);

    el.addEventListener('pointerdown', e => {
      o.dragged = false;
      if (e.pointerType === 'touch' || e.button !== 0) return;
      e.preventDefault();
      o.held = true;
      o.moved = 0;
      o.px = e.clientX;
      o.py = e.clientY;
      o.ox = e.clientX - o.x;
      o.oy = e.clientY - o.y;
      o.vx = o.vy = 0;
      o.lt = performance.now();
      try { (e.target.closest("a") || el).setPointerCapture(e.pointerId); } catch (_) { /* older browsers */ }
      el.style.zIndex = String(++z);
      el.classList.add('held');
      wake();
    });

    el.addEventListener('pointermove', e => {
      if (!o.held) return;
      const now = performance.now();
      const dt = Math.max(8, now - o.lt) / 1000;
      const nx = e.clientX - o.ox;
      const ny = e.clientY - o.oy;
      o.vx = (nx - o.x) / dt;
      o.vy = (ny - o.y) / dt;
      o.x = nx;
      o.y = ny;
      o.lt = now;
      o.moved = Math.max(o.moved, Math.hypot(e.clientX - o.px, e.clientY - o.py));
      wake();
    });

    const release = e => {
      if (!o.held) return;
      o.held = false;
      el.classList.remove('held');
      if (performance.now() - o.lt > 60) o.vx = o.vy = 0;
      const lim = v => Math.max(-1600, Math.min(1600, v));
      o.vx = lim(o.vx);
      o.vy = lim(o.vy);
      // Only a drag that ends in pointerup is followed by a click to swallow.
      o.dragged = e.type === 'pointerup' && o.moved >= 4;
      if (o.moved >= 4) o.hover = false;
      wake();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);

    // A drag is not a click: swallow the click that follows a drop.
    el.addEventListener('click', e => {
      if (!o.dragged || e.detail === 0) { o.dragged = false; return; }
      e.preventDefault();
      e.stopPropagation();
      o.dragged = false;
    }, true);

    el.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      o.hover = true;
      wake();
    });
    el.addEventListener('pointerleave', () => {
      o.hover = false;
      wake();
    });
    el.addEventListener('dragstart', e => e.preventDefault());
    return o;
  }

  function write(o) {
    const tf = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.a.toFixed(2)}deg) scale(${o.s.toFixed(4)})`;
    if (tf !== o.tf) { o.el.style.transform = tf; o.tf = tf; }
    const op = o.op.toFixed(3);
    if (op !== o.opS) { o.el.style.opacity = op; o.opS = op; }
    const lift = Math.max(0, Math.min(1.4, (o.s - 1) / 0.04)).toFixed(2);
    if (lift !== o.liftS) { o.el.style.setProperty('--lift', lift); o.liftS = lift; }
  }

  function place(list, lead = 90, rise = 1.06) {
    const now = performance.now();
    const gap = Math.min(70, 640 / Math.max(1, list.length));
    list.forEach((o, i) => {
      if (o.placed) return;
      o.placed = true;
      o.r = tiltOf(o.el);
      if (reduce) {
        o.a = o.r;
        o.op = 1;
        o.start = now;
      } else {
        o.start = now + lead + i * gap;
        o.y = -16;
        o.s = rise;
        o.a = o.r + (o.r < 0 ? -5 : 5);
        o.op = 0;
      }
      write(o);
      o.el.classList.remove('pending');
    });
    wake();
  }

  function step(o, h) {
    if (!o.held) {
      o.vx += (-170 * o.x - 18 * o.vx) * h; o.x += o.vx * h;
      o.vy += (-170 * o.y - 18 * o.vy) * h; o.y += o.vy * h;
    }
    o.vs += (260 * (scaleTarget(o) - o.s) - 22 * o.vs) * h; o.s += o.vs * h;
    const at = o.held ? 0 : o.r;
    o.va += (200 * (at - o.a) - 20 * o.va) * h; o.a += o.va * h;
  }

  function settled(o) {
    return !o.held && o.op >= 1 &&
      Math.abs(o.x) < 0.05 && Math.abs(o.y) < 0.05 &&
      Math.abs(o.vx) < 0.5 && Math.abs(o.vy) < 0.5 &&
      Math.abs(o.a - o.r) < 0.005 && Math.abs(o.va) < 0.05 &&
      Math.abs(o.s - scaleTarget(o)) < 0.0003 && Math.abs(o.vs) < 0.003;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let busy = false;
    for (const o of all) {
      if (!o.placed) continue;
      if (now < o.start) { busy = true; continue; }
      if (reduce) {
        if (!o.held) { o.x = o.y = o.vx = o.vy = 0; }
        o.s = scaleTarget(o);
        o.a = o.held ? 0 : o.r;
        o.op = 1;
      } else {
        const n = Math.ceil(dt / 0.008) || 1;
        for (let i = 0; i < n; i++) step(o, dt / n);
        o.op = Math.min(1, (now - o.start) / 180);
      }
      if (settled(o)) {
        o.x = o.y = o.vx = o.vy = o.va = o.vs = 0;
        o.a = o.r;
        o.s = scaleTarget(o);
      } else {
        busy = true;
      }
      write(o);
    }
    raf = busy ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // Everything further down settles when it comes into view.
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const byScene = new Map();
  for (const scene of scenes) {
    byScene.set(scene, [...scene.querySelectorAll('.obj')].map(el => {
      el.classList.add('pending');
      return register(el);
    }));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        place(byScene.get(en.target));
        io.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    scenes.forEach(scene => io.observe(scene));
  } else {
    scenes.forEach(scene => place(byScene.get(scene)));
  }

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      for (const o of all) o.r = tiltOf(o.el);

      wake();
    }, 120);
  });

  // ParkCast demo loops play only while they are on screen.
  const videos = [...document.querySelectorAll('video[data-autoplay]')];
  if (videos.length && 'IntersectionObserver' in window && !reduce) {
    const vio = new IntersectionObserver(entries => {
      for (const en of entries) {
        const v = en.target;
        if (en.isIntersecting) {
          v.preload = 'auto';
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          v.pause();
        }
      }
    }, { threshold: 0 });
    videos.forEach(v => vio.observe(v));
  }

  // Top bar: a surface once you scroll.
  const bar = document.getElementById('bar');
  if (bar) {
    const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Phone menu.
  const menu = document.getElementById('menu');
  const menuBtn = document.querySelector('.menu-btn');
  if (menu && menuBtn && typeof menu.showModal === 'function') {
    menuBtn.addEventListener('click', () => {
      menu.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
    menu.querySelector('.menu-close').addEventListener('click', () => menu.close());
    menu.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => menu.close()));
    // A click on the dialog element itself lands on the backdrop or on the panel's padding.
    menu.addEventListener('click', e => {
      if (e.target !== menu) return;
      const r = menu.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) menu.close();
    });
  } else if (menuBtn) {
    menuBtn.hidden = true;
    document.documentElement.classList.remove('js');
  }
})();

// Browse featured work in place. Direct project URLs also select the right panel.
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const button = text => {
    const el = document.createElement('button');
    el.textContent = text;
    return el;
  };
  const reveal = new Map();
  for (const section of all('#work, #research')) {
    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.role = 'group';
    choices.setAttribute('aria-label', section.id === 'work' ? 'Featured projects' : 'Research projects');
    section.querySelector('h2').after(choices);
    const projects = [...section.querySelectorAll('.spread')];
    projects.forEach(project => {
      const tab = button(project.querySelector('h3').textContent);
      tab.setAttribute('aria-controls', project.id);
      choices.append(tab);
      const select = () => {
        projects.forEach((item, i) => {
          item.hidden = item !== project;
          choices.children[i].setAttribute('aria-pressed', item === project);
        });
      };
      reveal.set(project,select);
      tab.onclick = () => {
        select();
        history.replaceState(null, '', '#' + project.id);
      };
    });
    reveal.get(projects[0])();
  }

  for (const list of all('.more-list, .prs')) {
    const limit = list.matches('.prs') ? 6 : 4;
    const items = [...list.children];
    const toggle = button('');
    toggle.className = 'expand';
    list.after(toggle);
    function expand(open) {
      items.slice(limit).forEach(item => item.hidden = !open);
      toggle.setAttribute('aria-expanded', open);
      toggle.textContent = open ? 'Show fewer ↑' : 'Show all ' + items.length + ' ' + (limit === 6 ? 'contributions' : 'projects') + ' ↓';
    }
    items.slice(limit).forEach(item => reveal.set(item, () => expand(true)));
    toggle.onclick = () => {
      const closing = toggle.getAttribute('aria-expanded') === 'true';
      expand(!closing);
      if (closing) list.scrollIntoView();
    };
    expand(false);
  }

  all('.role').forEach((role, i) => {
    const title = role.querySelector('h3');
    const details = role.querySelector('ul');
    const toggle = button(title.textContent);
    title.replaceChildren(toggle);
    const expand = open => {
      details.hidden = !open;
      toggle.setAttribute('aria-expanded',open);
    };
    expand(i === 0);
    toggle.onclick = () => expand(details.hidden);
    reveal.set(role, () => expand(true));
  });

  const links = all('.bar-nav a');
  const sections = links.map(link => $(link.hash));
  const markSection = () => {
    const active = sections.findLastIndex(section => section.querySelector('h2').getBoundingClientRect().top <= innerHeight * .35);
    links.forEach((link,i) => {
      if (i === active && $('#contact').getBoundingClientRect().top > innerHeight * .35) {
        link.setAttribute('aria-current','location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  addEventListener('scroll',markSection,{passive:true});
  markSection();

  if (navigator.clipboard) {
    const copy = button('Copy email');
    $('.contact .links').prepend(copy);
    copy.onclick = async () => {
      const email = $('.contact-email');
      try {
        await navigator.clipboard.writeText(email.textContent);
        copy.textContent = 'Copied!';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        copy.textContent = 'Email selected';
      }
      setTimeout(() => copy.textContent = 'Copy email', 2000);
    };
  }

  const search = $('#search');
  const input = search.querySelector('input');
  const results = search.querySelector('nav');
  const entries = all('.section, .spread, .more-list li, .pr, .role').map((item,i) => {
    const section = item.closest('.section');
    const category = section.querySelector('h2').textContent;
    const name = item.querySelector('h2,h3,h4,strong').textContent.trim();
    if (!item.id) item.id = 'entry-' + i;
    const info = item === section ? 'Section' : item.querySelector('.role-title')?.textContent || category;
    const content = item === section && !['about','contact'].includes(item.id) ? name : item.textContent;
    return {name, info, item, text: content.toLowerCase()};
  });
  function render() {
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    const matches = entries.filter(entry => query ? query.split(/\s+/).every(word => entry.text.includes(word)) : entry.info === 'Section');
    for (const {name,info,item} of matches) {
      const link = document.createElement('a');
      link.href = '#' + item.id;
      const label = document.createElement('small');
      label.textContent = info;
      link.append(name,label);
      link.onclick = () => {
        search.close();
        reveal.get(item)?.();
        item.tabIndex = -1;
        item.focus({preventScroll:true});
      };
      results.append(link);
    }
    if (!matches.length) results.textContent = 'No matches. Try “speech” or “Python”.';
    results.scrollTop = 0;
  }
  $('#find').onclick = () => {
    input.value = '';
    render();
    search.showModal();
  };
  input.oninput = render;
  search.querySelector('button').onclick = () => search.close();
  search.onkeydown = e => {
    const links = [...results.children];
    if (e.key === 'Enter' && e.target === input) links[0]?.click();
    if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const next = links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      (links[next] || input).focus();
    }
  };
  document.addEventListener('keydown',e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!$('dialog[open]')) $('#find').click();
    }
  });
  function route() {
    const item = document.getElementById(location.hash.slice(1));
    if (reveal.has(item)) {
      reveal.get(item)();
      item.scrollIntoView();
    }
  }
  route();
  addEventListener('hashchange',route);

  const zoom = document.createElement('dialog');
  zoom.id = 'preview';
  zoom.setAttribute('aria-label','Project preview');
  document.body.append(zoom);
  const close = button('×');
  close.setAttribute('aria-label','Close preview');
  close.onclick = () => zoom.close();
  zoom.onclose = () => zoom.replaceChildren();
  for (const media of all('.scene .obj:not(.skin-icon) img, .scene video, .about-photo img')) {
    const card = media.closest('.obj');
    card.tabIndex = 0;
    card.role = 'button';
    card.setAttribute('aria-label','Enlarge ' + (media.alt || media.getAttribute('aria-label')));
    card.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    };
    card.onclick = () => {
      const copy = media.cloneNode(true);
      copy.loading = 'eager';
      copy.controls = true;
      zoom.replaceChildren(close,copy);
      zoom.showModal();
    };
  }
  for (const modal of [zoom,search]) modal.onclick = e => {
    const bounds = modal.getBoundingClientRect();
    if (e.target === modal && (e.clientX < bounds.left || e.clientX > bounds.right ||
        e.clientY < bounds.top || e.clientY > bounds.bottom)) modal.close();
  };
})();
