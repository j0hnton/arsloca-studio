// Owner shortcuts. They only save with your GitHub key, which stays in your browser.
//   + +  upload a video or add a project      Caps Lock x3 (Careers)  post a job
//   drag a video onto a project               Delete x2  remove the open video, or the job under the mouse
(() => {
const REPO = 'j0hnton/arsloca-studio', KEY = 'arsloca-key';
const $ = (q, r = document) => r.querySelector(q);
const store = { get: () => { try { return localStorage.getItem(KEY) } catch (e) { return null } }, set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch (e) {} } };
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);

const d = document.createElement('dialog'); d.id = 'own'; document.body.append(d);
const note = t => { const m = $('.msg', d); if (m) m.textContent = t };
function show(title, body, label, submit) {
  if (d.open) d.close();
  d.innerHTML = `<h3>${title}</h3>${body}<p class="msg" role="status"></p><button type="button" class="btn fill ok">${label}</button> <button type="button" class="btn no">Close</button>`;
  $('.no', d).onclick = () => d.close();
  const ok = $('.ok', d);
  ok.onclick = async () => { const t = ok.textContent; ok.disabled = true; ok.textContent = 'Saving…'; ok.classList.add('busy'); try { await submit() } catch (e) { note(e.message) } ok.disabled = false; ok.classList.remove('busy'); ok.textContent = t };
  d.showModal();
}

async function gh(path, opts = {}, key = store.get()) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { cache: 'no-store', ...opts, headers: { Authorization: 'Bearer ' + key, Accept: 'application/vnd.github+json' } });
  if (r.status === 401) { store.set(null); throw new Error('That key was not accepted. Close and try the shortcut again.') }
  if (!r.ok) throw Object.assign(new Error(r.status === 403 || r.status === 404 ? `GitHub refused (${r.status}). Check the key has Contents: Read and write.` : 'GitHub error ' + r.status), { status: r.status });
  return r.json();
}
function unlocked(next) {
  if (store.get()) return next();
  show('One-time setup', '<label>Paste your GitHub key<input type="password" id="ok-key" autocomplete="off"></label>', 'Save', async () => {
    const k = $('#ok-key', d).value.trim(), info = await gh('', {}, k);
    if (!info.permissions || !info.permissions.push) throw new Error('This key cannot change the website.');
    store.set(k); d.close(); next();
  });
}

// content.js holds everything added from the website
const enc = s => btoa(Array.from(new TextEncoder().encode(s), b => String.fromCharCode(b)).join(''));
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
async function change(edit, message) {
  const f = await gh('/contents/content.js'), t = dec(f.content);
  const c = JSON.parse(t.slice(t.indexOf('=') + 1, t.lastIndexOf(';')));
  edit(c); c.rev = Date.now();
  await gh('/contents/content.js', { method: 'PUT', body: JSON.stringify({ message, sha: f.sha, content: enc('window.CONTENT=' + JSON.stringify(c, null, 1) + ';\n') }) });
  try { localStorage.setItem('arsloca-content', JSON.stringify(c)) } catch (e) {}
}
const read = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(new Error('Could not read the file.')); r.readAsDataURL(file) });
function check(files) {
  for (const f of files) {
    if (!/\.(mp4|webm)$/i.test(f.name)) throw new Error(f.name + ': please use an MP4.');
    if (f.size > 25e6) throw new Error(f.name + ' is over 25 MB. Please compress it.');
  }
}
async function upload(name, files) {
  check(files);
  const urls = [];
  for (const f of files) {
    const path = `videos/${slug(name)}-u${Date.now()}.${f.name.split('.').pop().toLowerCase()}`;
    note(`Uploading ${f.name} … keep this page open.`);
    await gh('/contents/' + path, { method: 'PUT', body: JSON.stringify({ message: 'Add footage for ' + name, content: await read(f) }) });
    urls.push(path);
  }
  return urls;
}
const DONE = 'Saved. It will appear after a few minutes. Refresh the page then.';

function jobForm() {
  show('New opening', '<label>Job title<input id="jt" maxlength="80"></label><label>Description<textarea id="jd" rows="6"></textarea></label><label>Google Form link for applications<input id="jf" type="url" placeholder="https://forms.gle/..."></label>', 'Post job', async () => {
    const title = $('#jt', d).value.trim(), description = $('#jd', d).value.trim();
    const form = $('#jf', d).value.trim();
    if (form && !/^https:\/\/(forms\.gle|docs\.google\.com\/forms)\//i.test(form)) throw new Error('Paste a Google Forms link.');
    if (!title || !description) throw new Error('Add a title and a description.');
    await change(c => { c.jobs.push({ title, description }); c.applyForm = form }, 'Post job: ' + title);
    window.APPLY_FORM = form;
    d.close(); toast('Job posted'); flash(liveJob(title, description));
  });
  $('#jf', d).value = window.APPLY_FORM || '';
}
function confirmRemove(what, run) {
  show('Remove this ' + what + '?', '', 'Remove', async () => { await run(); d.close(); toast('Removed') });
}

const css = document.createElement('style');
css.textContent = `#own #vids{display:grid;gap:6px}#own .row video{width:44px;height:70px;object-fit:cover;background:#000;border-radius:4px;margin-right:10px}#own .row.off video,#own .row.off .name{opacity:.3;text-decoration:line-through}
#own .row .grip{touch-action:none;cursor:grab;border:0!important;font-size:1.3rem!important;min-width:44px}#own .row.lift{background:var(--card);outline:2px solid #5000ff}#own .row span.name{user-select:none}
#own .row .ed{border:0!important;font-size:1.1rem!important;min-width:44px}#own .row span.name{flex:1}
#own .row span.name{padding:8px 12px}#own #list[hidden]{display:none}
.saved{position:fixed;z-index:80;left:50%;bottom:28px;transform:translateX(-50%);background:#000;color:#fff;border-left:6px solid #ff5c00;border-radius:6px;padding:14px 22px;font-weight:700;white-space:nowrap;box-shadow:0 8px 24px #0006;animation:savedin .4s cubic-bezier(.2,1.6,.4,1)}
@keyframes savedin{from{opacity:0;margin-bottom:-30px}}.card.new{outline:4px solid #ff5c00;animation:savedin .6s}
#own .ok.busy::before{content:"";display:inline-block;width:12px;height:12px;margin-right:8px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite;vertical-align:-1px}@keyframes spin{to{transform:rotate(360deg)}}
#own .pk{display:grid;gap:6px;margin-bottom:12px;font-weight:700}#own #list{border:2px solid var(--line);border-radius:6px;max-height:min(320px,42vh);overflow:auto}
#own .row{display:flex;align-items:center}#own #cur,#own .row button{box-shadow:none!important;background:none!important;color:var(--fg);border-radius:4px!important}
#own #cur{border:2px solid var(--line)!important;text-align:left}#own .row .name{flex:1;text-align:left;border:0!important}#own .row .name:hover{background:var(--card)!important}
#own .row .ox{border:0!important;color:#d40000;font-size:1.3rem!important;min-width:44px}#own .row .ox[data-sure]{background:#d40000!important;color:#fff;font-size:.8rem!important;margin-right:4px}
#own #cur::after,#own .row button::after{display:none}`;
document.head.append(css);
function toast(text) {
  const t = document.createElement('div'); t.className = 'saved'; t.setAttribute('role', 'status'); t.textContent = '✓ ' + text; document.body.append(t); setTimeout(() => t.remove(), 4000);
}
const flash = el => { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('new'); setTimeout(() => el.classList.remove('new'), 3000) };
function thumb(i) {
  const box = document.querySelectorAll('#work .card .phone')[i], u = VIDEOS[i][0];
  if (!u) return void (box.textContent = 'Footage coming soon');
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = u; box.replaceChildren(v);
}
function liveJob(title, description) {
  const c = document.createElement('article'); c.className = 'card post';
  c.innerHTML = '<h3></h3><p></p><a class="btn fill" target="_blank" rel="noopener">Send CV / portfolio</a>'; $('h3', c).textContent = title; $('p', c).textContent = description;
  $('a', c).href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Application: ' + title);
  $('#jobs').append(c); $('#nojobs').hidden = true; return c;
}
const names = () => sorted().map(x => x.p.name);
const reload = text => { toast(text); setTimeout(() => location.reload(), 1200) };
function portfolioForm() {
  show('Portfolio', `<div class="pk">Drag ≡ to reorder. The top four show in Selected Work.<div id="list"></div></div><label>New project name<input id="pn" maxlength="60"></label><label>Description<textarea id="px" rows="3"></textarea></label><label>Video link (optional)<input id="pl" type="url" placeholder="https://"></label><label>Video file (optional)<input type="file" id="pf" accept="video/mp4,video/webm" multiple></label>`, 'Add project', async () => {
    const name = $('#pn', d).value.trim(), text = $('#px', d).value.trim(), link = $('#pl', d).value.trim(), files = [...$('#pf', d).files];
    if (!slug(name)) throw new Error('Add a project name.');
    if (link && !/^https?:\/\//i.test(link)) throw new Error('The link should start with https://');
    if (SITE.projects.some(p => !p.gone && p.name.toLowerCase() === name.toLowerCase())) throw new Error('A project with that name already exists.');
    const videos = files.length ? await upload(name, files) : [];
    await change(c => { c.portfolio = [...(c.portfolio || []), { name, text, link, videos }]; delete (c.videos || {})[name]; delete (c.texts || {})[name]; delete (c.links || {})[name]; c.deleted = (c.deleted || []).filter(n => n !== name || !SITE.projects.some(q => q.name === name && !q.port)) }, 'Add to portfolio: ' + name);
    d.close(); reload(name + ' added');
  });
  const list = $('#list', d);
  const save = () => {
    const order = [...list.children].map(r => r.dataset.name), before = names();
    if (order.join('|') === before.join('|')) return;
    applyOrder(order);
    background('New order', () => change(c => { c.order = order }, 'Reorder projects'), () => applyOrder(before));
  };
  sorted().forEach(({ p }) => {
    const row = document.createElement('div'), grip = document.createElement('button'), label = document.createElement('span');
    row.className = 'row'; row.dataset.name = p.name; label.className = 'name'; label.textContent = p.name;
    grip.type = 'button'; grip.className = 'grip'; grip.textContent = '≡'; grip.setAttribute('aria-label', 'Move ' + p.name + ' with the arrow keys or by dragging');
    let drag = false;
    grip.onpointerdown = e => { drag = true; grip.setPointerCapture(e.pointerId); row.classList.add('lift') };
    grip.onpointermove = e => {
      if (!drag) return;
      const next = [...list.children].find(r => r !== row && e.clientY < r.getBoundingClientRect().top + r.offsetHeight / 2);
      if ((next || null) !== row.nextElementSibling) { list.insertBefore(row, next || null); grip.setPointerCapture(e.pointerId) }
      const box = list.getBoundingClientRect(); if (e.clientY < box.top + 30) list.scrollTop -= 12; if (e.clientY > box.bottom - 30) list.scrollTop += 12;
    };
    const end = () => { if (!drag) return; drag = false; row.classList.remove('lift'); save() };
    grip.onpointerup = grip.onpointercancel = end;
    grip.onkeydown = e => {
      const other = e.key === 'ArrowUp' ? row.previousElementSibling : e.key === 'ArrowDown' ? row.nextElementSibling : null; if (!other) return;
      e.preventDefault(); list.insertBefore(row, e.key === 'ArrowUp' ? other : other.nextElementSibling); grip.focus(); save();
    };
    row.append(grip, label, pencil(p));
    {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'ox'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete ' + p.name);
      x.onclick = async () => {
        if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Delete?'; return }
        x.disabled = true;
        try { await change(c => { c.portfolio = (c.portfolio || []).filter(q => q.name !== p.name); c.projects = c.projects.filter(q => q.name !== p.name); delete c.videos[p.name]; c.deleted = [...new Set([...(c.deleted || []), p.name])] }, 'Delete project: ' + p.name); d.close(); reload(p.name + ' deleted') }
        catch (e) { x.disabled = false; note(e.message) }
      };
      row.append(x);
    }
    list.append(row);
  });
}
function editForm(p) {
  const i = SITE.projects.indexOf(p), gone = new Set();
  show('Edit project', `<label><span class="who"></span></label><label>Description<textarea id="et" rows="6"></textarea></label><label>Video link (optional)<input id="el" type="url" placeholder="https://"></label><div class="pk">Videos<div id="vids"></div></div><label>Add videos<input type="file" id="ef" accept="video/mp4,video/webm" multiple></label>`, 'Save changes', async () => {
    const text = $('#et', d).value.trim(), link = $('#el', d).value.trim(), files = [...$('#ef', d).files];
    if (link && !/^https?:\/\//i.test(link)) throw new Error('The link should start with https://');
    const added = files.length ? await upload(p.name, files) : [];
    await change(c => {
      c.texts = { ...(c.texts || {}), [p.name]: text };
      c.links = { ...(c.links || {}), [p.name]: link };
      c.videos[p.name] = [...(c.videos[p.name] || []).filter(u => !gone.has(u)), ...added];
      c.hidden = [...new Set([...(c.hidden || []), ...gone])];
    }, 'Edit project: ' + p.name);
    for (const u of gone) { // remove the file itself too
      if (!u.startsWith('videos/')) continue;
      try { const f = await gh('/contents/' + u); await gh('/contents/' + u, { method: 'DELETE', body: JSON.stringify({ message: 'Delete ' + u, sha: f.sha }) }) } catch (e) {}
    }
    d.close(); reload('Project saved');
  });
  $('.who', d).textContent = p.name; $('#et', d).value = p.text || ''; $('#el', d).value = p.link || '';
  const box = $('#vids', d);
  if (!VIDEOS[i].length) box.textContent = 'No videos yet.';
  VIDEOS[i].forEach((u, n) => {
    const row = document.createElement('div'), v = document.createElement('video'), label = document.createElement('span'), x = document.createElement('button');
    row.className = 'row'; v.src = u + '#t=1'; v.muted = true; v.preload = 'metadata'; label.className = 'name'; label.textContent = 'Video ' + (n + 1);
    x.type = 'button'; x.className = 'ox'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete video ' + (n + 1));
    x.onclick = () => {
      if (gone.delete(u)) { row.classList.remove('off'); x.textContent = '×' }
      else { gone.add(u); row.classList.add('off'); x.textContent = 'Undo' }
      note(gone.size ? 'Press Save changes to delete.' : '');
    };
    row.append(v, label, x); box.append(row);
  });
}
function pencil(p) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ed'; b.textContent = '✎'; b.setAttribute('aria-label', 'Edit ' + p.name);
  b.onclick = () => editForm(p); return b;
}
// one save at a time; keep the tab open until it finishes
let queue = Promise.resolve(), pending = 0;
function background(name, job, undo) {
  pending++;
  queue = queue.then(job).then(() => toast(name + ' saved'), e => { undo(); toast(name + ' was not saved: ' + e.message) }).finally(() => pending--);
}
addEventListener('beforeunload', e => { if (pending) { e.preventDefault(); e.returnValue = '' } });
async function shrink(file) {
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 160 / img.height, 600 / img.width), c = document.createElement('canvas');
    if (k === 1) return file;
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(b => ok(b || file), 'image/png'));
  } catch (e) { return file }
}
function brandForm() {
  show('Brand logos', '<label>Brand name<input id="bn" maxlength="60"></label><label>Logo (PNG)<input type="file" id="bf" accept="image/png"></label><div class="pk"><div id="list"></div></div>', 'Add logo', async () => {
    const name = $('#bn', d).value.trim(), file = $('#bf', d).files[0];
    if (!slug(name)) throw new Error('Add the brand name.');
    if (!file || file.type !== 'image/png') throw new Error('Choose a PNG logo.');
    if (file.size > 2e6) throw new Error('Please use a logo under 2 MB.');
    if (BRANDS.some(b => b.name.toLowerCase() === name.toLowerCase())) throw new Error('That brand already has a logo. Delete it first.');
    const small = await shrink(file), item = { name, src: URL.createObjectURL(small) };
    BRANDS.push(item); renderBrands(); d.close(); toast(name + ' logo added. Saving…');
    background(name, async () => {
      const src = `brands/${slug(name)}-${Date.now()}.png`;
      await gh('/contents/' + src, { method: 'PUT', body: JSON.stringify({ message: 'Add logo: ' + name, content: await read(small) }) });
      await change(c => { c.brands = [...(c.brands || []), { name, src }] }, 'Add brand: ' + name);
    }, () => { BRANDS.splice(BRANDS.indexOf(item), 1); renderBrands() });
  });
  brandList().forEach(b => {
    const row = document.createElement('div'), label = document.createElement('span'), x = document.createElement('button');
    row.className = 'row'; label.className = 'name'; label.textContent = b.name + (b.src ? '' : ' (placeholder)'); x.type = 'button'; x.className = 'ox'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete ' + b.name);
    x.onclick = async () => {
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Delete?'; return }
      const i = BRANDS.findIndex(q => q.name === b.name), old = i >= 0 ? BRANDS.splice(i, 1)[0] : null;
      BRANDS_HIDDEN.push(b.name); row.remove(); renderBrands(); toast(b.name + ' removed. Saving…');
      background(b.name, () => change(c => { c.brands = (c.brands || []).filter(q => q.name !== b.name); c.hiddenBrands = [...new Set([...(c.hiddenBrands || []), b.name])] }, 'Delete brand: ' + b.name),
        () => { if (old) BRANDS.push(old); BRANDS_HIDDEN.splice(BRANDS_HIDDEN.indexOf(b.name), 1); renderBrands() });
    };
    row.append(label, x); $('#list', d).append(row);
  });
}
let wait, plus = 0, taps = 0, caps = 0, count = 0, del = 0;
const mac = /Mac|iPad/.test(navigator.platform);
function capsPress() {
  if (document.body.dataset.page !== 'careers' || d.open) return;
  count = Date.now() - caps < 800 ? count + 1 : 1; caps = Date.now();
  if (count === 3) { count = 0; unlocked(jobForm) }
}
addEventListener('keydown', e => {
  if (e.repeat || d.open) return;
  if (e.key === 'CapsLock') return capsPress();
  if (typing(e)) return;
  const pop = $('#pop');
  if (e.key === '+' || e.key === '=') {
    taps = Date.now() - plus < 800 ? taps + 1 : 1; plus = Date.now(); clearTimeout(wait);
    // wait a moment so two, three and four presses can be told apart
    wait = setTimeout(() => {
      const n = taps; taps = 0; plus = 0;
      if (d.open || n < 3) return;
      if (pop.open) pop.close();
      unlocked(n >= 4 ? brandForm : portfolioForm);
    }, 600);
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    let what, run;
    if (pop.open) {
      if (!SITE.projects[work]) return; const url = VIDEOS[work][clip], name = SITE.projects[work].name; if (!url) return;
      const i = work, n = clip; what = 'video'; run = async () => { await change(c => { c.videos[name] = (c.videos[name] || []).filter(u => u !== url); c.hidden.push(url) }, 'Remove footage from ' + name); VIDEOS[i].splice(n, 1); thumb(i) };
    } else {
      const card = document.body.dataset.page === 'careers' && $('#jobs .card:hover'); if (!card) return;
      const title = $('h3', card).textContent;
      what = 'job'; run = async () => { await change(c => { c.jobs = c.jobs.filter(j => j.title !== title) }, 'Remove job: ' + title); card.remove(); $('#nojobs').hidden = !!$('#jobs .card') };
    }
    e.preventDefault();
    if (Date.now() - del > 800) { del = Date.now(); return }
    del = 0; if (pop.open) pop.close();
    unlocked(() => confirmRemove(what, run));
  }
});
addEventListener('keyup', e => { if (mac && e.key === 'CapsLock') capsPress() });

// drag a video onto a project card, or into an open project
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => e.preventDefault());
})();
