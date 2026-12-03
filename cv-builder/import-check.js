/* Skilleaze — import completeness check.
   Compares the text of the uploaded CV with the data the importer produced and lists anything
   that did not make it across (lines, dates, emails, phones, links), so nothing is lost silently.
   window.SKCHK.check(rawText, cvData) -> { missing:[{line,kind}], facts:[{type,value}], flags:[string], pct, stats:[string] }
   window.SKCHK.fillDates(rawText, cvData) -> number of job/education dates recovered from the original text */
(function () {
  const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
  const DT = '(?:' + MON + "\\s*[,']?\\s*\\d{2,4}|\\d{1,2}[\\/.\\-]\\d{2,4}|(?:19|20)\\d{2})";
  const RANGE = new RegExp('(' + DT + ')\\s*(?:–|—|-|to|till|until)\\s*(' + DT + '|present|current|now|till date|to date|ongoing|date)', 'i');
  const HEAD = /^(professional\s+)?(summary|profile|objective|about me|career (objective|summary)|work experience|professional experience|experience|employment( history)?|career history|work history|education( and training)?|educational (background|qualifications?)|academic (background|qualifications?)|qualifications?|skills|key skills|core skills|core competenc(ies|y)|areas of expertise|technical skills|it skills|tools|certifications?|licen[cs]es?( and certifications)?|projects?|key projects|achievements|awards|languages?|interests|hobbies|references?|personal (details|information|data)|additional information|contact( details| information)?|declaration|internships?|training|courses|publications|volunteer(ing)?( experience)?)\s*:?$/i;
  const STOP = new Set('a an and or the of in on at to for with by from as is are was were be been being this that these those it its into over under per via & i my me we our you your he she they their his her them'.split(' '));

  const plain = s => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
  const norm = s => plain(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[‘’`´]/g, "'").replace(/[–—]/g, '-');
  const toks = s => norm(s).split(/[^a-z0-9+#@.]+/).map(t => t.replace(/^[.]+|[.]+$/g, '')).filter(t => t && (t.length > 1 || /\d/.test(t)));
  const strings = (o, out) => { if (o == null) return out; if (typeof o === 'string' || typeof o === 'number') { out.push(String(o)); return out; } if (Array.isArray(o)) { o.forEach(x => strings(x, out)); return out; } if (typeof o === 'object') Object.keys(o).forEach(k => { if (!/^(photo|photoOrig|photoCrop|_ord)$/.test(k)) strings(o[k], out); }); return out; };

  function blobOf(d) {
    const txt = strings(d, []).join('\n');
    const set = new Set(toks(txt));
    // also index joined forms so "Dodd-Frank" == "dodd frank", "e-mail" == "email"
    const flat = ' ' + norm(txt).replace(/[^a-z0-9+#@]+/g, ' ') + ' ';
    const squash = norm(txt).replace(/[^a-z0-9]+/g, '');
    return { set, flat, squash };
  }
  const has = (B, t) => B.set.has(t) || B.set.has(t.replace(/[.]/g, '')) || (t.length >= 4 && B.squash.includes(t.replace(/[^a-z0-9]/g, '')));

  function factsOf(line) {
    const out = [];
    const L = plain(line);
    (L.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).forEach(v => out.push({ type: 'Email', value: v }));
    (L.match(/(?:https?:\/\/|www\.)[^\s|,;]+|linkedin\.com\/[^\s|,;]+/gi) || []).forEach(v => out.push({ type: 'Link', value: v.replace(/[.)]+$/, '') }));
    (L.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || []).forEach(v => { if (v.replace(/\D/g, '').length >= 8 && !RANGE.test(v)) out.push({ type: 'Phone', value: v.trim() }); });
    const rx = new RegExp(DT + '(?:\\s*(?:–|—|-|to|till|until)\\s*(?:' + DT + '|present|current|now|till date|to date|ongoing))?', 'gi');
    (L.match(rx) || []).forEach(v => { if (/^\d{1,2}[\/.\-]\d{2}$/.test(v)) return; out.push({ type: 'Date', value: v.trim() }); });
    return out;
  }
  function factOk(B, f) {
    if (f.type === 'Phone') { const dg = f.value.replace(/\D/g, ''); return B.flat.replace(/\D/g, '').includes(dg.slice(-8)); }
    if (f.type === 'Link') { const v = norm(f.value).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, ''); return B.squash.includes(v.replace(/[^a-z0-9]/g, '')); }
    if (f.type === 'Date') {
      // every year and month in the date must exist somewhere in the imported CV
      const ys = f.value.match(/(?:19|20)\d{2}|\b\d{2}\b/g) || [];
      const ms = (norm(f.value).match(new RegExp(MON, 'g')) || []).map(m => m.slice(0, 3));
      return ys.every(y => B.set.has(y) || B.squash.includes(y)) && ms.every(m => B.flat.includes(' ' + m) || B.squash.includes(m));
    }
    return B.squash.includes(norm(f.value).replace(/[^a-z0-9]/g, ''));
  }

  function check(raw, d) {
    const B = blobOf(d);
    const missing = [], facts = [], seen = new Set();
    let tot = 0, got = 0;
    String(raw || '').split(/\n/).forEach(l0 => {
      const line = plain(l0).replace(/^[\s•▪●◦‣\-–*·|]+/, '').replace(/\s+/g, ' ').trim();
      if (!line || line.length < 3) return;
      if (HEAD.test(line.replace(/[:\-–|]+$/, '').trim())) return;
      if (/^(page\s*\d+(\s*of\s*\d+)?|curriculum vitae|resume|cv)$/i.test(line)) return;
      { const sg = line.split(/\s*[|\t]\s*/).filter(Boolean); if (sg.length >= 2 && sg.every(x => /^(company|employer|organi[sz]ation|role|position|designation|title|job title|location|city|country|place|dates?|duration|period|from|to|years?|degree|qualification|institution|university|school|grade|score|percentage|skill|level|proficiency|category)$/i.test(x.trim()))) return; }
      const T = toks(line).filter(t => !STOP.has(t));
      if (!T.length) return;
      const hit = T.filter(t => has(B, t)).length;
      tot += T.length; got += hit;
      const frac = hit / T.length;
      if ((T.length >= 2 && frac < 0.6) || (T.length === 1 && !hit && T[0].length >= 3)) {
        const k = norm(line);
        if (!seen.has(k)) { seen.add(k); missing.push({ line, kind: frac === 0 ? 'missing' : 'partly missing' }); }
      }
      factsOf(line).forEach(f => { const k = f.type + '|' + norm(f.value); if (!seen.has(k) && !factOk(B, f)) { seen.add(k); facts.push(f); } });
    });
    const flags = [], stats = [];
    const ex = (d && d.exp) || [];
    ex.forEach((e, i) => {
      const nm = [plain(e.t), plain(e.c).split('·')[0]].filter(Boolean).join(' – ') || 'Job ' + (i + 1);
      const miss = [];
      if (!plain(e.t).trim()) miss.push('job title');
      if (!plain(e.c).trim()) miss.push('company');
      if (!plain(e.d).trim()) miss.push('dates');
      if (!plain(e.b).trim()) miss.push('responsibilities');
      if (miss.length) flags.push(nm + ': no ' + miss.join(', '));
    });
    ((d && d.edu) || []).forEach((e, i) => { const nm = plain(e.deg) || plain(e.school) || 'Education ' + (i + 1); if (!plain(e.yrs).trim()) flags.push(nm + ': no dates'); });
    const cnt = (a, w) => a + ' ' + w + (a === 1 ? '' : 's');
    stats.push(cnt(ex.length, 'job'));
    stats.push(cnt(((d && d.edu) || []).length, 'education record'));
    const nsk = ((d && d.skills) || []).reduce((a, s) => a + String(plain(s.list)).split(/\s*(?:,|\n|•|\|)\s*/).filter(Boolean).length, 0);
    stats.push(cnt(nsk, 'skill'));
    const nx = ((d && d.extra) || []).filter(x => plain(x.items).trim()).length;
    if (nx) stats.push(cnt(nx, 'other section'));
    return { missing, facts, flags, stats, pct: tot ? Math.round(got / tot * 100) : 100 };
  }

  // Recover job / education dates that the extractor left empty, from the lines around the
  // job title or employer in the original text. Never invents: only copies a date range that is there.
  function fillDates(raw, d) {
    const L = String(raw || '').split(/\n/).map(x => plain(x).trim());
    const NL = L.map(norm);
    const used = new Set();
    ((d && d.exp) || []).forEach(e => { if (e.d) used.add(norm(e.d)); });
    let n = 0;
    const find = keys => {
      const ks = keys.map(k => norm(k).replace(/\s*·.*$/, '').trim()).filter(k => k.length >= 3);
      for (const k of ks) {
        for (let i = 0; i < NL.length; i++) {
          if (!NL[i].includes(k)) continue;
          for (const j of [i, i + 1, i - 1, i + 2, i - 2, i + 3]) {
            if (j < 0 || j >= L.length) continue;
            const m = L[j].match(RANGE);
            if (m && !used.has(norm(m[0]))) { used.add(norm(m[0])); return m[0]; }
          }
        }
      }
      return '';
    };
    ((d && d.exp) || []).forEach(e => { if (String(e.d || '').trim()) return; const v = find([e.t, e.c].filter(Boolean).map(String)); if (v) { e.d = v; n++; } });
    ((d && d.edu) || []).forEach(e => {
      if (String(e.yrs || '').trim()) return;
      const ks = [e.deg, e.school].filter(Boolean).map(x => norm(x).trim()).filter(k => k.length >= 3);
      for (const k of ks) { const i = NL.findIndex(x => x.includes(k)); if (i < 0) continue; for (const j of [i, i + 1, i - 1, i + 2]) { if (j < 0 || j >= L.length) continue; const m = L[j].match(RANGE) || L[j].match(/\b(?:19|20)\d{2}\b/); if (m) { e.yrs = m[0]; n++; return; } } }
    });
    return n;
  }

  // Recover a job's location written on the employer's line in the original ("ABC Technologies, Dubai, UAE"
  // or "Manager | ABC | Abu Dhabi, UAE | 2018 – 2021") when the extractor kept the company but dropped the place.
  function fillLocations(raw, d) {
    const L = String(raw || '').split(/\n/).map(x => plain(x).trim());
    let n = 0;
    ((d && d.exp) || []).forEach(e => {
      const c = plain(e.c).trim(); if (!c || /·/.test(c)) return;
      const co = c.replace(/[,.\s]+$/, ''); if (co.length < 3) return;
      const rx = new RegExp(co.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const i = L.findIndex(x => rx.test(x)); if (i < 0) return;
      let rest = L[i].slice(L[i].search(rx) + co.length).replace(RANGE, ' ').replace(new RegExp(DT, 'gi'), ' ');
      const t = plain(e.t).trim(); if (t) rest = rest.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
      const segs = rest.split(/\s*(?:\||·|•|–|—|\s-\s|\(|\))\s*/).map(x => x.replace(/^[\s,;:]+|[\s,;:]+$/g, '')).filter(Boolean);
      const cand = segs[0] || '';
      const ok = cand.length >= 2 && cand.length <= 45 && !/\d/.test(cand) && cand.split(/\s+/).length <= 6 && cand.split(/[\s,]+/).filter(Boolean).every(w => /^[A-Z]/.test(w) || /^(and|of|the|de|al|el)$/i.test(w)) && !/\b(ltd|llc|inc|pvt|limited|group|company|corp)\b/i.test(cand);
      if (ok && !norm(c + ' ' + t).includes(norm(cand))) { e.c = c + ' · ' + cand; n++; }
    });
    return n;
  }
  // Fill a job's EMPLOYER when the extractor left it empty but the original shows it next to the job title:
  // same line ("Project Manager | ABC Ltd | Dubai", "Project Manager at ABC Ltd", "Project Manager – ABC Ltd")
  // or the line just below/above the title that is not a date, a bullet or a section heading. Copy only, never invent.
  function fillCompanies(raw, d, loc) {
    const L = String(raw || '').split(/\n/).map(x => plain(x).trim());
    const NL = L.map(norm);
    const used = new Set(((d && d.exp) || []).map(e => norm(plain(e.c).split('·')[0])).filter(Boolean));
    const isDate = x => RANGE.test(x) || /^\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?(?:19|20)\d{2}\s*$/i.test(x);
    const okCo = x => { const t = x.replace(RANGE, '').replace(/^[\s|,·–—-]+|[\s|,·–—-]+$/g, '').trim(); return t.length >= 2 && t.length <= 90 && !/^[•▪●◦‣\-–*]/.test(x) && !HEAD.test(t) && !/[.!]$/.test(t) && t.split(/\s+/).length <= 12 ? t : ''; };
    let n = 0;
    ((d && d.exp) || []).forEach((e, ei) => {
      if (String(plain(e.c) || '').trim()) return;
      // 1) the local reader found the same job (same title, or same dates) with an employer
      const lx = ((loc && loc.exp) || []).filter(x => x && String(x.c || '').trim());
      const tN = norm(plain(e.t)), dN = norm(plain(e.d));
      let m = lx.find(x => tN && norm(x.t) === tN && (!dN || !norm(x.d) || norm(x.d) === dN)) || lx.find(x => dN && norm(x.d) === dN && (!tN || norm(x.t).includes(tN) || tN.includes(norm(x.t))));
      if (m && !used.has(norm(String(m.c).split('·')[0]))) { e.c = String(m.c).trim(); used.add(norm(e.c.split('·')[0])); n++; return; }
      // 2) the original lines around the job title
      if (!tN || tN.length < 3) return;
      const idxs = []; NL.forEach((x, i) => { if (x.includes(tN)) idxs.push(i); });
      for (const i of idxs) {
        const line = L[i]; const pos = norm(line).indexOf(tN);
        const after = line.slice(pos + plain(e.t).trim().length);
        const seg = after.replace(/^\s*(?:at|@|\||–|—|-|,|·)\s*/i, '').split(/\s*(?:\||·|—|\s–\s|\s-\s)\s*/)[0];
        let cand = /^\s*(?:at|@|\||–|—|-|,|·)\s*/i.test(after) ? okCo(seg) : '';
        if (!cand) for (const j of [i + 1, i - 1, i + 2]) { if (j < 0 || j >= L.length) continue; const x = L[j]; if (!x || isDate(x) || /^[•▪●◦‣\-–*]/.test(x)) continue; if (NL[j].includes(tN)) continue; const c = okCo(x.split(/\s*(?:\||·)\s*/)[0].replace(RANGE, '')); if (c && !((d.exp || []).some((o, oi) => oi !== ei && norm(plain(o.t)) === norm(c)))) { cand = x.replace(RANGE, '').replace(/^[\s|,·–—-]+|[\s|,·–—-]+$/g, '').replace(/\s*\|\s*/g, ' · ').trim(); break; } }
        if (cand) { e.c = cand; n++; break; }
      }
    });
    return n;
  }
  window.SKCHK = { check, fillDates, fillLocations, fillCompanies, RANGE, text: d => strings(d, []).join('\n') };
})();
