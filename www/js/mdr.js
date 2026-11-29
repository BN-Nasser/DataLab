// Markdown renderer for notebook Markdown cells (Jupyter-like). Headings, bold, italic, strike, inline code,
// fenced code, lists (nested, ordered, task), blockquote, tables, hr, links, math ($..$ and $$..$$ via bundled KaTeX).
// Every text block gets dir="auto" so Arabic text lays out right-to-left where needed.
const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = u => { u = String(u).trim(); return /^(https?:\/\/|mailto:)/i.test(u) ? u : ''; };

function inline(src, M) {
  const hold = [];
  const keep = h => { hold.push(h); return '\u0001' + (hold.length - 1) + '\u0002'; };
  let s = String(src);
  // inline code first so nothing inside is touched
  s = s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (m, a, b) => keep('<code>' + E(b.trim()) + '</code>'));
  // math: \(..\), $$..$$ inline, $..$ (no space after the opening $ or before the closing $, closing not followed by a digit)
  s = s.replace(/\\\((.+?)\\\)/g, (m, t) => keep(M(t, false)));
  s = s.replace(/\$\$([^$]+?)\$\$/g, (m, t) => keep(M(t, true)));
  s = s.replace(/(^|[^\\$\w])\$(?!\s)([^$\n]*?[^\s$\\])\$(?![\w$])/g, (m, p, t) => p + keep(M(t, false)));
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!$|~>])/g, (m, c) => keep(E(c)));
  s = E(s);
  s = s.replace(/!\[([^\]]*)\]\((data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+)\)/g, (m, a, u) => keep('<img class="mdimg" alt="' + a + '" src="' + u + '">'));
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (m, a, u) => { const x = safeUrl(u.replace(/&amp;/g, '&')); return x ? keep('<a class="mdl" data-href="' + E(x) + '">[image: ' + (a || 'link') + ']</a>') : '[image: ' + a + ']'; });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g, (m, t, u) => { const x = safeUrl(u.replace(/&amp;/g, '&')); return x ? keep('<a class="mdl" data-href="' + E(x) + '">' + t + '</a>') : m; });
  s = s.replace(/&lt;(https?:\/\/[^\s&]+|[^\s@&]+@[^\s@&]+\.[^\s@&]+)&gt;/g, (m, u) => { const x = safeUrl(/@/.test(u) && !/^https?:/.test(u) ? 'mailto:' + u : u); return x ? keep('<a class="mdl" data-href="' + E(x) + '">' + u + '</a>') : m; });
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, p, u) => p + keep('<a class="mdl" data-href="' + u + '">' + u + '</a>'));
  s = s.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '<b>$2</b>');
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<s>$1</s>');
  s = s.replace(/(^|[^\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)/g, '$1<i>$2</i>');
  s = s.replace(/(^|[^\w_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\w_])/g, '$1<i>$2</i>');
  s = s.replace(/ {2,}\n|\\\n/g, '<br>');
  return s.replace(/\u0001(\d+)\u0002/g, (m, i) => hold[+i]);
}

function cells(row) { let r = row.trim(); if (r[0] === '|') r = r.slice(1); if (r.endsWith('|') && !r.endsWith('\\|')) r = r.slice(0, -1); return r.split(/(?<!\\)\|/).map(x => x.trim().replace(/\\\|/g, '|')); }
const isSep = l => /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(l) && l.includes('-') && (l.includes('|') || /^\s*:?-+:?\s*$/.test(l));

export function mdFull(src) {
  const M = (t, d) => `<span class="mdm${d ? ' mdd' : ''}" data-tex="${E(t)}" data-d="${d ? 1 : 0}">${E(d ? '$$' + t + '$$' : '$' + t + '$')}</span>`;
  return blocks(String(src).replace(/\r\n?/g, '\n').split('\n'), M);
}
function blocks(L, M) {
  let h = '', i = 0;
  const para = [];
  const flush = () => { if (para.length) { h += '<p dir="auto">' + inline(para.join('\n'), M) + '</p>'; para.length = 0; } };
  while (i < L.length) {
    const l = L[i];
    let m;
    if ((m = /^\s{0,3}(`{3,}|~{3,})\s*([\w+-]*)/.exec(l))) { flush(); const f = m[1], body = []; i++; while (i < L.length && !(L[i].trim().startsWith(f) && L[i].trim().replace(new RegExp('^' + f[0] + '+'), '') === '')) { body.push(L[i]); i++; } i++; h += '<pre class="code mono xs" dir="ltr">' + E(body.join('\n')) + '</pre>'; continue; }
    if (/^\s{0,3}\$\$/.test(l)) { // display math block
      flush(); let t = l.trim().slice(2); const one = /\$\$\s*$/.test(t) && t.length > 2;
      if (one) { t = t.replace(/\$\$\s*$/, ''); i++; } else { const b = [t]; i++; while (i < L.length && !/\$\$\s*$/.test(L[i])) { b.push(L[i]); i++; } if (i < L.length) { b.push(L[i].replace(/\$\$\s*$/, '')); i++; } t = b.join('\n'); }
      h += '<div class="mdmb">' + M(t.trim(), true) + '</div>'; continue;
    }
    if (!l.trim()) { flush(); i++; continue; }
    if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) { flush(); h += `<div class="mdh h${m[1].length}" dir="auto">${inline(m[2], M)}</div>`; i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l) && !/^\s*[-*]\s+\S/.test(l)) { flush(); h += '<hr class="mdhr">'; i++; continue; }
    if (/^\s{0,3}>/.test(l)) { flush(); const q = []; while (i < L.length && /^\s{0,3}>/.test(L[i])) { q.push(L[i].replace(/^\s{0,3}>\s?/, '')); i++; } h += '<blockquote dir="auto">' + blocks(q, M) + '</blockquote>'; continue; }
    if (l.includes('|') && i + 1 < L.length && isSep(L[i + 1]) && cells(l).length >= 1) {
      flush(); const hd = cells(l), al = cells(L[i + 1]).map(x => /^:-+:$/.test(x) ? 'center' : /-:$/.test(x) ? 'right' : /^:-/.test(x) ? 'left' : ''); i += 2; const rows = [];
      while (i < L.length && L[i].trim() && L[i].includes('|')) { rows.push(cells(L[i])); i++; }
      const td = (t, x, k) => `<${t} dir="auto"${al[k] ? ` style="text-align:${al[k]}"` : ''}>${inline(x || '', M)}</${t}>`;
      h += '<div class="mdtw"><table class="mdt"><thead><tr>' + hd.map((x, k) => td('th', x, k)).join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + hd.map((_, k) => td('td', r[k], k)).join('') + '</tr>').join('') + '</tbody></table></div>'; continue;
    }
    if (/^\s*([-*+]|\d{1,9}[.)])\s+/.test(l)) {
      flush(); const items = [];
      while (i < L.length) {
        const x = L[i]; const mm = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/.exec(x);
        if (mm && !/^\s*([-*_])(\s*\1){2,}\s*$/.test(x)) { items.push({ ind: mm[1].replace(/\t/g, '    ').length, ord: /\d/.test(mm[2]), start: parseInt(mm[2], 10), t: mm[3] }); i++; }
        else if (x.trim() && /^\s{2,}\S/.test(x) && items.length) { items[items.length - 1].t += '\n' + x.trim(); i++; }
        else if (!x.trim() && i + 1 < L.length && /^\s*([-*+]|\d{1,9}[.)])\s+/.test(L[i + 1])) i++;
        else break;
      }
      let p = 0;
      const build = (base) => {
        const first = items[p]; const tag = first.ord ? 'ol' : 'ul'; let o = `<${tag}${first.ord && first.start !== 1 ? ` start="${first.start}"` : ''}>`;
        while (p < items.length && items[p].ind >= base) {
          const it = items[p]; if (it.ind === base && it.ord !== first.ord) break; p++;
          let t = it.t, cls = ''; const tk = /^\[([ xX])\]\s+(.*)/s.exec(t); if (tk) { cls = ' class="mdtask"'; t = '<span class="mdck">' + (tk[1] === ' ' ? '\u2610' : '\u2611') + '</span> ' + inline(tk[2], M); } else t = inline(t, M);
          let sub = ''; if (p < items.length && items[p].ind > it.ind) sub = build(items[p].ind);
          o += `<li dir="auto"${cls}>${t}${sub}</li>`;
          if (p < items.length && items[p].ind < base) break;
        }
        return o + `</${tag}>`;
      };
      while (p < items.length) h += build(items[p].ind);
      continue;
    }
    para.push(l.replace(/\s+$/, l.endsWith('  ') ? '  ' : '')); i++;
  }
  flush(); return h;
}

let _kt = null;
function loadKatex() {
  if (window.katex) return Promise.resolve(window.katex);
  if (_kt) return _kt;
  _kt = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/katex/katex.min.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'vendor/katex/katex.min.js'; s.onload = () => res(window.katex); s.onerror = () => { _kt = null; rej(new Error('katex')); }; document.head.appendChild(s);
  });
  return _kt;
}
// Call after inserting mdFull() HTML. Renders math spans; if math cannot load, the raw TeX text stays visible.
export function mdAfter(root) {
  const ms = root.querySelectorAll('.mdm'); if (ms.length) loadKatex().then(k => { ms.forEach(el => { try { k.render(el.dataset.tex, el, { displayMode: el.dataset.d === '1', throwOnError: false, strict: 'ignore', trust: false, maxExpand: 200 }); el.classList.add('ok'); } catch (e) { } }); }).catch(() => { });
}
