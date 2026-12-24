if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.setAttribute('data-dark', '');
document.querySelectorAll('[data-copy]').forEach(async b => {
  const label = b.textContent, text = await fetch(b.dataset.copy, {cache: 'no-cache'}).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(() => null);
  b.onclick = async () => {
    if (!text) { b.textContent = 'Could not load. Refresh the page'; return; }
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Copying was blocked'; }
    setTimeout(() => { b.textContent = label; }, 2500);
  };
});
