/* HXA · keep (α0.5.1)
 * Contents:
 *   1. the record: the bench as it stands, written down (the layers, the list, what is waiting, where he was)
 *   2. writing: a moment after every change, and at once when the app is put away; full or refused is said out loud
 *   3. coming back: the bench this tab had, else the newest one no other tab has open
 * Everything stays in this browser, on this device: the photos as the files they came as, the steps as numbers.
 * Each tab has a bench of its own, so two tabs never write over each other.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';
  const P = HXA.Plates;
  const TAB = 'hxa.bench'; // which bench this tab had (the browser forgets it with the tab)
  const LAST = 'hxa.last.'; // + the bench: its record as the page was put away
  const TRIES = 'hxa.waking'; // the bench being opened, and how many times in a row it never got to the end
  const PATIENCE = 4000; // ms the store may take to answer before HXA starts without it
  const WAIT = 200; // ms after the last change
  const RETRY = 5000;
  const SPARE = 3; // benches of closed tabs kept beside the one in use
  const AGE = 30 * 24 * 3600 * 1000; // and for how long
  let db = null,
    id = null,
    written = new Set(), // the photos already in the store, by their key
    lastKey = '',
    timer = 0,
    writing = null,
    waking = false,
    told = '';

  const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ── the store: one shelf for the records, one for the photos ────

  function open() {
    return new Promise((yes, no) => {
      const r = indexedDB.open('hxa', 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('bench', { keyPath: 'id' });
        r.result.createObjectStore('photo');
      };
      r.onsuccess = () => {
        // the phone may drop the store while HXA is away: the next write opens it again
        r.result.onclose = () => (db = null);
        r.result.onversionchange = () => {
          r.result.close();
          db = null;
        };
        yes(r.result);
      };
      r.onerror = () => no(r.error);
      r.onblocked = () => no(new Error('blocked'));
    });
  }

  // one piece of work on both shelves: all of it lands or none of it does (a full disk ends it with "abort")
  function work(mode, fn) {
    return new Promise((yes, no) => {
      const t = db.transaction(['bench', 'photo'], mode),
        out = fn(t.objectStore('bench'), t.objectStore('photo'));
      t.oncomplete = () => yes(out && out.result);
      // the piece that failed knows why before the whole does (a full store can say so in either place)
      t.onerror = e => no((e.target && e.target.error) || t.error || new Error('refused'));
      t.onabort = () => no(t.error || new Error('refused'));
    });
  }

  // ── 1. the record ───────────────────────────────────────────────

  // what is being tried, so it comes back being tried; a mask not applied yet goes back to what it was before
  function trying() {
    const st = P.state,
      t = st.trial,
      effect = t && (t.kind === 'effect' ? t.e : t.under && t.under.e);
    if (!effect) return null;
    const e = HXA.History.copy(effect);
    if (t.kind === 'mask') e.mask = t.before;
    delete e.trial;
    return e;
  }

  function lookNow() {
    const L = P.state.look;
    if (!L) return null;
    return L.none ? { none: true } : { ref: HXA.App.lookList()[L.at].ref, strength: L.strength };
  }

  function record() {
    const st = P.state,
      t = st.trial;
    return {
      id,
      v: 1,
      time: Date.now(),
      plates: st.plates.map(p => ({
        key: p.key,
        name: p.name,
        blend: p.blend,
        opacity: p.opacity,
        scale: p.scale,
        move: { ...p.move },
        mask: t && t.kind === 'mask' && t.owner === p ? t.before : p.mask,
        hidden: p.hidden
      })),
      sel: st.sel,
      lines: st.lines,
      at: st.at,
      adj: st.adj,
      strokes: HXA.Adjust.painted() ? HXA.Adjust.strokesNow() : [],
      frame: st.frame,
      crop: st.crop,
      ratio: st.ratio,
      dest: st.dest,
      mode: st.mode,
      adjGroup: st.adjGroup,
      adjParam: st.adjParam,
      brush: st.brush,
      retouch: { ...st.retouch, picking: false },
      tone: st.tone,
      trying: trying(),
      look: lookNow()
    };
  }

  // what the record is made of, as one text: nothing is written while it stays the same
  function nowKey() {
    const st = P.state,
      names = st.plates.map(p => p.name);
    return (
      HXA.History.pictureKey() +
      JSON.stringify([
        names,
        st.sel,
        st.crop,
        st.ratio,
        st.dest,
        st.mode,
        st.adjGroup,
        st.adjParam,
        st.brush,
        st.tone,
        st.retouch.set,
        st.retouch.src,
        st.retouch.how
      ])
    );
  }

  // ── 2. writing ──────────────────────────────────────────────────

  function soon() {
    if (waking || !id) return;
    clearTimeout(timer);
    timer = setTimeout(write, told ? RETRY : WAIT); // while the store refuses, not at every touch
  }

  // one write at a time; a change that lands while one runs is written right after it
  async function write() {
    clearTimeout(timer);
    if (waking || !id) return;
    if (writing) return void writing.then(soon);
    if (!P.state.plates.length && !lastKey) return; // an empty bench that never held anything
    const key = nowKey();
    if (key === lastKey) return;
    writing = put(key);
    await writing;
    writing = null;
  }

  async function put(key) {
    try {
      await landed(key);
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') return say('full');
      // perhaps only the way to the store was lost: opened again, tried once more
      try {
        db = await within(open());
        await landed(key);
      } catch (again) {
        say(again && again.name === 'QuotaExceededError' ? 'full' : 'blocked');
      }
    }
  }

  async function landed(key) {
    if (!db) throw new Error('no store');
    const rec = record(),
      here = new Set(rec.plates.map(p => p.key)),
      fresh = [];
    for (const p of P.state.plates)
      if (!written.has(p.key)) fresh.push([p.key, { buf: await p.file.arrayBuffer(), type: p.file.type, name: p.file.name }]);
    const gone = [...written].filter(k => !here.has(k));
    await work('readwrite', (bench, photo) => {
      fresh.forEach(([k, f]) => photo.put(f, k));
      gone.forEach(k => photo.delete(k));
      bench.put(rec);
    });
    written = here;
    lastKey = key;
    told = '';
    forgetNote(LAST + id); // the store holds this moment now
  }

  // the small notes beside the store: each may be refused, and none is worth stopping for
  function setNote(key, text) {
    try {
      localStorage.setItem(key, text);
    } catch {
      /* no room: the store's own copy is at most a moment old */
    }
  }
  function readNote(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function forgetNote(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* it was never there */
    }
  }

  // put away: the store may not finish before the page is gone, so the record (not the photos) is also set down in one
  // go; the next opening takes it when it is the newer one
  function away() {
    forgetNote(TRIES); // leaving on purpose is no crash
    if (waking || !id || (!P.state.plates.length && !lastKey) || nowKey() === lastKey) return;
    setNote(LAST + id, JSON.stringify(record()));
    write();
  }

  // the record set down on the way out, when it is newer than the store's and all its photos are in the store; it stays
  // where it is until the store holds the same moment
  async function newer(rec) {
    try {
      const last = JSON.parse(readNote(LAST + rec.id));
      if (!last || last.time <= rec.time) return rec;
      const have = await work('readonly', (bench, photo) => photo.getAllKeys());
      return last.plates.every(p => have.includes(p.key)) ? Object.assign(last, { ahead: true }) : rec;
    } catch {
      return rec;
    }
  }

  // said once, until a write lands again: the work is on the screen, but it would not survive a reload
  function say(why) {
    if (told === why || !P.state.plates.length) return;
    told = why;
    const what = why === 'full' ? 'no room left on this device' : 'this browser keeps nothing';
    HXA.App.note(what + ': a reload would lose this photo. save it before you close HXA', 9000);
  }

  // ── 3. coming back ──────────────────────────────────────────────

  // an answer that never comes must not keep the bench shut
  const within = promise => Promise.race([promise, new Promise((yes, no) => setTimeout(() => no(new Error('no answer')), PATIENCE))]);

  // a bench belongs to one tab at a time: the tab holds its name until it closes (a reload lets go a moment later). A
  // browser that cannot hold a name opens only the bench this same tab had
  async function claim(name, tries) {
    if (!navigator.locks) return name === tabHad();
    for (let i = 0; i < tries; i++) {
      if (i) await new Promise(r => setTimeout(r, 120));
      if (await hold('hxa-' + name)) return true;
    }
    return false;
  }

  const hold = name =>
    new Promise(res => {
      const got = lock => {
        res(!!lock);
        return lock ? new Promise(() => {}) : null; // held for as long as this page lives
      };
      navigator.locks.request(name, { ifAvailable: true }, got).catch(() => res(true)); // names refused: nobody holds one
    });

  function tabHad() {
    try {
      return sessionStorage.getItem(TAB);
    } catch {
      return null;
    }
  }

  // the bench to open: this tab's own, else the newest that no other tab has open
  async function choose(all) {
    const mine = tabHad(),
      order = all.filter(b => b.id === mine).concat(all.filter(b => b.id !== mine));
    for (const b of order) if (await claim(b.id, b.id === mine ? 8 : 1)) return b;
    return null;
  }

  async function start() {
    waking = true;
    let rec = null;
    try {
      rec = await within(find());
    } catch {
      /* the store is refused or silent: said when there is something to lose */
    }
    if (rec && rec.plates.length) await wake(rec);
    if (!id) {
      id = rec && !rec.plates.length ? rec.id : newKey();
      if (!rec || id !== rec.id) claim(id, 1);
    }
    try {
      sessionStorage.setItem(TAB, id);
    } catch {
      /* the newest bench is opened instead */
    }
    waking = false;
    if (P.state.plates.length && !(rec && rec.ahead)) lastKey = nowKey();
    else if (P.state.plates.length) soon(); // brought back from the note: the store gets it now
  }

  // the bench this tab opens, as it was last written down; null for a new one
  async function find() {
    db = await open();
    const all = (await work('readonly', bench => bench.getAll())).sort((a, b) => b.time - a.time),
      rec = await choose(all);
    tidy(all, rec);
    return rec && newer(rec);
  }

  // the bench comes back; one that cannot be read is left where it is, and this tab starts a new one beside it. A bench
  // that closed HXA twice in a row while opening (too heavy for the phone) is left there too, or HXA never opens again
  async function wake(rec) {
    const [who, n] = (readNote(TRIES) || '').split(':'),
      before = who === rec.id ? Number(n) : 0;
    if (before >= 2) {
      forgetNote(TRIES);
      return HXA.App.note('your last photo was too heavy to bring back. it is set aside', 9000);
    }
    setNote(TRIES, rec.id + ':' + (before + 1));
    HXA.App.note('bringing your photo back');
    try {
      const plates = [];
      for (const p of rec.plates) {
        const f = await work('readonly', (bench, photo) => photo.get(p.key));
        plates.push(Object.assign(await P.load(new File([f.buf], f.name, { type: f.type })), { name: p.name, kept: p }));
      }
      HXA.App.takeBench(rec, plates);
      id = rec.id;
      written = new Set(rec.plates.map(p => p.key));
      HXA.App.note('');
      setTimeout(() => forgetNote(TRIES), 1500); // drawn, and still standing
    } catch {
      forgetNote(TRIES);
      HXA.App.note('your last photo could not be brought back', 7000);
    }
  }

  // benches of tabs long closed make room: empty ones at once (but the newest, or an older photo would come up after
  // "start over"), then all past SPARE, and those past AGE
  async function tidy(all, mine) {
    const rest = all.filter(b => !mine || b.id !== mine.id),
      full = rest.filter(b => b.plates.length),
      old = rest.filter(b => (b.plates.length ? full.indexOf(b) >= SPARE || Date.now() - b.time > AGE : b !== all[0]));
    for (const b of old)
      if (await claim(b.id, 1)) {
        forgetNote(LAST + b.id);
        await work('readwrite', (bench, photo) => {
          b.plates.forEach(p => photo.delete(p.key));
          bench.delete(b.id);
        }).catch(() => {});
      }
  }

  // put away (another app, the lock button, a reload): written at once
  document.addEventListener('visibilitychange', () => document.hidden && away());
  window.addEventListener('pagehide', away);
  // a slider or a finger moves things without a redraw of the deck: lifting it is the moment
  ['pointerup', 'pointercancel', 'keyup'].forEach(t => document.addEventListener(t, soon));

  HXA.Keep = { start, soon, write, newKey, waking: () => waking };
})();
