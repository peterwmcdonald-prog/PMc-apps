/* Turns a newsletter email into plain reading text. Everything is rebuilt from an allowed list of tags,
   so no scripts, styles, tracking pixels or buttons get through. Bump CLEAN_VER after changing it:
   the phone then fetches and re-cleans pieces that have no highlights. */
const CLEAN_VER = 2;
const cleanMail = (() => {
  const INLINE = {A:1,STRONG:1,B:1,EM:1,I:1,U:1,S:1,SPAN:1,CODE:1,SUP:1,SUB:1,SMALL:1,FONT:1,MARK:1,LABEL:1,TIME:1,ABBR:1,CITE:1,Q:1,DEL:1,INS:1,WBR:1};
  const DROP = 'script,style,head,title,meta,link,svg,button,input,form,iframe,object,embed,noscript,template,video,audio,select,textarea';
  const SUBSTACK_DROP = '.subscription-widget-wrap,.subscription-widget,.button-wrapper,.captioned-button-wrap,.cta-box,.post-cta,.paywall,.preamble,.postscript,.footer,.community-chat,.header-anchor-widget,.email-button-outline,.email-ufi-2-top,.email-ufi-2-bottom,.post-header,.referrals-cta-text';
  const JUNK = /^(subscribed?|subscribe (now|here)|share( this post)?|like|comments?|leave a comment|restack|read in app|refer a friend|upgrade to paid|unsubscribe\.?|stop this email\.?|invite friends|give a gift subscription|purchase a gift subscription.*|view (this email )?in (your )?browser|view online|read online|forwarded this email\?.*|·|∙|\||\.)$/i;
  const TAIL = /^(copyright\b|©|\(c\)|we would love to hear from our readers|you(['’]re| are)? (get|getting|receiving|received) this (email|message)?\s*because|want to change how you receive|know someone who should read this|update your preferences)/i;
  const tidy = s => s.replace(/[\u034f\u00ad\u200b-\u200f\u2060\ufeff]/g, '').replace(/[\s\u00a0\u2007]+/g, ' ');
  const text = n => tidy(n.textContent || '').trim();

  function link(h) {
    let u;
    try { u = new URL(h); } catch (e) { return ''; }
    if (u.hostname === 'substack.com' && u.pathname.startsWith('/redirect/2/')) {
      try { u = new URL(JSON.parse(atob(u.pathname.split('/')[3].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).e); } catch (e) {}
    }
    if (!/^(https?|mailto):$/.test(u.protocol)) return '';
    if (/substack\.com$/.test(u.hostname) || [...u.searchParams.keys()].some(k => k.startsWith('utm_'))) {
      [...u.searchParams.keys()].forEach(k => { if (/^utm_|^(r|token|isFreemail|redirect|inbox|action|triedRedirect)$/.test(k)) u.searchParams.delete(k); });
    }
    const m = u.hostname === 'open.substack.com' && /^\/pub\/([\w-]+)\/p\/([\w-]+)/.exec(u.pathname);
    return m ? `https://${m[1]}.substack.com/p/${m[2]}` : u.href;
  }

  const el = (t, kids) => { const e = document.createElement(t); (kids || []).forEach(k => e.appendChild(k)); return e; };
  const blocky = n => [...n.querySelectorAll('*')].some(c => !INLINE[c.tagName] && c.tagName !== 'BR');

  function inline(n) {                       // a safe copy of inline content, as a list of nodes
    if (n.nodeType === 3) { const t = tidy(n.data); return t ? [document.createTextNode(t)] : []; }
    if (n.nodeType !== 1) return [];
    if (n.tagName === 'BR') return [el('br')];
    const kids = [...n.childNodes].flatMap(inline), t = n.tagName, st = n.style || {};
    if (!kids.length) return [];
    if (t === 'A') {
      if (/^(unsubscribe|stop this email|view (this email )?in (your )?browser|update your preferences)\.?$/i.test(text(n))) return [];
      const h = link(n.getAttribute('href') || '');
      if (!h) return kids;
      const a = el('a', kids); a.href = h; a.target = '_blank'; a.rel = 'noopener noreferrer'; return [a];
    }
    if (t === 'STRONG' || t === 'B') return [el('strong', kids)];
    if (t === 'EM' || t === 'I') return [el('em', kids)];
    if (t === 'CODE') return [el('code', kids)];
    if (t === 'SUP' || t === 'SUB') return [el(t.toLowerCase(), kids)];
    if (t === 'SPAN') {
      if (/^(bold|[67]00)$/.test(st.fontWeight)) return [el('strong', kids)];
      if (st.fontStyle === 'italic') return [el('em', kids)];
    }
    return kids;
  }

  function blocks(root) {
    const out = [];
    let cur = null;
    const flush = tag => {
      if (cur) {
        while (cur.lastChild && cur.lastChild.nodeName === 'BR') cur.lastChild.remove();
        while (cur.firstChild && cur.firstChild.nodeName === 'BR') cur.firstChild.remove();
        if (text(cur)) out.push(cur);
      }
      cur = null;
    };
    const add = ns => { if (!cur) cur = el('p'); ns.forEach(x => cur.appendChild(x)); };
    const walk = n => {
      if (n.nodeType === 3) { if (cur || n.data.trim()) add(inline(n)); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName;
      if (t === 'BR') { if (cur) { if (cur.lastChild && cur.lastChild.nodeName === 'BR') flush(); else add([el('br')]); } return; }
      if (t === 'IMG') { const f = image(n); if (f) { flush(); out.push(f); } return; }
      if (INLINE[t] && !blocky(n)) { add(inline(n)); return; }
      if (t === 'HR') { flush(); out.push(el('hr')); return; }
      if (/^H[1-6]$/.test(t)) { flush(); const h = el(t < 'H3' ? 'h2' : 'h3', [...n.childNodes].flatMap(inline)); if (text(h)) out.push(h); return; }
      if (t === 'UL' || t === 'OL') {
        flush();
        const l = el(t.toLowerCase());
        [...n.children].forEach(li => {
          const b = blocks(li), item = el('li');
          b.forEach((x, i) => { if (i === 0 && x.tagName === 'P') [...x.childNodes].forEach(c => item.appendChild(c)); else item.appendChild(x); });
          if (text(item)) l.appendChild(item);
        });
        if (l.children.length) { const s = Number(n.getAttribute('start')); if (t === 'OL' && s > 1) l.setAttribute('start', s); out.push(l); }
        return;
      }
      if (t === 'BLOCKQUOTE') { flush(); const b = blocks(n); if (b.length) out.push(el('blockquote', b)); return; }
      if (t === 'PRE' || n.classList.contains('email-code-block')) {
        flush();
        const p = el('pre');
        p.textContent = t === 'PRE' ? n.textContent : blocks(n.querySelector('.email-code-block-content') || n).map(b => { b.querySelectorAll('br').forEach(x => x.replaceWith('\n')); return b.textContent; }).join('\n');
        if (p.textContent.trim()) out.push(p);
        return;
      }
      if (t === 'TABLE' && n.querySelector('th') && !n.querySelector('table')) {
        flush();
        const tb = el('table');
        n.querySelectorAll('tr').forEach(r => tb.appendChild(el('tr', [...r.children].map(c => el(c.tagName === 'TH' ? 'th' : 'td', inline2(c))))));
        out.push(el('div', [tb])); out[out.length - 1].className = 'tw';
        return;
      }
      flush();
      const from = out.length;
      [...n.childNodes].forEach(walk);
      flush();
      if (n.tagName === 'FIGCAPTION' || n.classList.contains('image-caption')) {
        const made = out.splice(from), f = out[from - 1], cap = el('figcaption', made.flatMap(p => [...p.childNodes]));
        if (f && f.tagName === 'FIGURE' && text(cap)) f.appendChild(cap); else out.push(...made);
      } else if (out.length === from + 1 && out[from].tagName === 'P' && parseFloat((n.style || {}).fontSize) >= 19 && /px$/.test(n.style.fontSize) && text(out[from]).length < 140) {
        out[from] = el('h3', [...out[from].childNodes]);      // headings made with styling only
      }
    };
    [...root.childNodes].forEach(walk);
    flush();
    return out;
  }
  const inline2 = c => blocks(c).flatMap((b, i) => (i ? [el('br')] : []).concat([...b.childNodes]));

  function image(n) {
    const src = n.getAttribute('src') || '', w = parseFloat(n.getAttribute('width') || n.style.width || 0), h = parseFloat(n.getAttribute('height') || 0);
    if (!/^https:\/\//.test(src) || (w && w <= 200) || (h && h <= 20) || /\/p\.gif|\/open\b|pixel|logo|brand-assets/i.test(src)) return null;
    const i = el('img'); i.src = src; i.alt = n.getAttribute('alt') || ''; i.loading = 'lazy'; i.decoding = 'async';
    return el('figure', [i]);
  }

  return m => {
    const d = new DOMParser().parseFromString(m.html || '', 'text/html');
    const pick = s => d.querySelector(s), first = s => { const e = pick(s); return e ? text(e) : ''; };
    const find = re => [...d.querySelectorAll('a[href]')].find(a => re.test(text(a)));
    const preview = !!pick('.paywall'), mailchimp = !!pick('.mceText');
    let sub = first('.subtitle');
    const who = [...d.querySelectorAll('.post-meta a[href*="substack.com/@"], a[href*="substack.com/@"]')].map(text).filter(Boolean);
    const author = [...new Set(who)].slice(0, 3).join(', ');

    const sl = [...d.querySelectorAll('a[href*="open.substack.com/pub/"]')].map(a => link(a.getAttribute('href'))).find(h => /\.substack\.com\/p\//.test(h));
    const title = pick('.post-title a'), online = find(/view (this email )?in (your )?browser|read online|view online/i), more = find(/^(read (now|more|on|the (full )?(article|story|piece)).*|continue reading.*)$/i);
    let href = sl || (title && link(title.getAttribute('href'))) || '';

    let roots = [...d.querySelectorAll('.body.markup')].filter(e => !e.closest('.preamble,.postscript,.footer'));
    const substack = roots.length > 0;
    d.querySelectorAll(DROP + (substack ? ',' + SUBSTACK_DROP : '') + ',.mcnPreviewText,.preview').forEach(e => { if (!roots.includes(e)) e.remove(); });
    d.querySelectorAll('[style]').forEach(e => { const s = e.getAttribute('style').replace(/\s/g, '').toLowerCase(); if (/display:none|visibility:hidden|max-height:0|font-size:[01]px/.test(s) && !roots.includes(e)) e.remove(); });
    if (!substack) roots = mailchimp ? [...d.querySelectorAll('.mceText,.mceImageBlockContainer')] : [d.body];

    let b = roots.flatMap(blocks);
    if (!m.html && m.text) b = m.text.split(/\n\s*\n/).map(t => { const p = el('p'); p.textContent = t.replace(/\s*\n\s*/g, ' ').trim(); return p; }).filter(p => p.textContent);
    if (!substack) { const c = b.findIndex(x => x.tagName !== 'FIGURE' && TAIL.test(text(x))); if (c > 0) b = b.slice(0, c); }
    const subj = text({ textContent: m.subject }).toLowerCase();
    b = b.filter((x, i) => x.tagName === 'FIGURE' || x.tagName === 'HR' || (!JUNK.test(text(x)) && !(i < 4 && text(x).toLowerCase() === subj)));
    // Footnotes arrive as a lone number, then the note: put them on one line. Short all-bold lines are headings.
    b.forEach((x, i) => {
      const y = b[i + 1];
      if (x.tagName === 'P' && /^\d{1,3}$/.test(text(x)) && y && y.tagName === 'P') { y.prepend(text(x) + '. '); x.textContent = ''; }
      else if (x.tagName === 'P' && !x.querySelector('a,br') && text(x).length < 90 && !/[.,:;!…”"]$/.test(text(x)) && x.childNodes.length && [...x.childNodes].every(n => n.nodeName === 'STRONG' || !text(n)) && y && y.tagName !== 'HR') b[i] = el('h3', [...x.childNodes]);
    });
    b = b.filter(x => x.tagName !== 'P' || text(x));
    while (b.length && b[0].tagName === 'HR') b.shift();
    while (b.length && b[b.length - 1].tagName === 'HR') b.pop();
    b = b.filter((x, i) => !(x.tagName === 'HR' && b[i - 1] && b[i - 1].tagName === 'HR'));

    const box = el('div', b), words = (text(box).match(/\S+/g) || []).length;
    const teaser = !substack && words < 300 && !!more;
    if (teaser) href = link(more.getAttribute('href'));
    if (!href && online) href = link(online.getAttribute('href'));
    if (!sub) { const p = b.find(x => x.tagName === 'P' && text(x).length > 50); if (p) { const t = text(p); sub = (/^.{60,170}?[.?!](?=\s|$)/.exec(t) || [])[0] || (t.length > 150 ? t.slice(0, 150).replace(/\s+\S*$/, '') + '…' : t); } }
    return { html: box.innerHTML, words, author, sub, href, teaser, preview };
  };
})();
