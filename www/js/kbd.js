// Keeps the focused input visible above the on-screen keyboard, whether Android resizes the web view or only overlays it.
let maxH = 0;
function isField(el) { return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable); }
function fit() {
  const vv = window.visualViewport; const h = vv ? vv.height : window.innerHeight;
  maxH = Math.max(maxH, window.innerHeight, h);
  const open = maxH - h > 120;
  document.documentElement.classList.toggle('kb', open);
  const app = document.getElementById('app'); if (!app) return;
  if (open && vv && window.innerHeight - h > 60) { app.style.bottom = 'auto'; app.style.top = vv.offsetTop + 'px'; app.style.height = h + 'px'; }
  else { app.style.bottom = ''; app.style.top = ''; app.style.height = ''; }
  if (open && isField(document.activeElement)) { try { document.activeElement.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { } }
}
export function initKeyboard() {
  if (window.__kbdInit) return; window.__kbdInit = true; maxH = Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : 0);
  const vv = window.visualViewport;
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  window.addEventListener('resize', fit);
  document.addEventListener('focusin', () => { setTimeout(fit, 80); setTimeout(fit, 350); });
  document.addEventListener('focusout', () => setTimeout(fit, 120));
  window.addEventListener('orientationchange', () => { maxH = 0; setTimeout(fit, 300); });
}
