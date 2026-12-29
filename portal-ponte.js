/* Ponte do portal Wil: cada radar (e a página do formulário) carrega este arquivo primeiro.
   - Sem sessão do portal válida: volta para o portal (index.html) para entrar.
   - Com sessão: troca a senha-hash dos pedidos ao servidor pela sessão assinada (que expira).
   - Esconde o login antigo do radar (não é mais usado) e mostra "Abrindo o painel…" enquanto carrega.
   Nada de senha ou hash fica guardado no navegador. */
(function () {
  var K = 'wil-portal-sessao';
  var eu = document.currentScript;
  var paginaPortal = !!(eu && eu.hasAttribute('data-pagina-portal'));
  var PORTAL = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + 'index.html';
  var S = null;
  try { S = JSON.parse(sessionStorage.getItem(K)); } catch (e) { S = null; }
  function ir(extra) { try { sessionStorage.removeItem(K); } catch (e) {} location.replace(PORTAL + '?voltar=' + encodeURIComponent(location.pathname.split('/').pop()) + (extra || '')); }
  if (!S || !S.s || !(S.exp > Date.now() - 120000)) { ir(S ? '&expirou=1' : ''); return; }
  var ficha = JSON.stringify({ e: S.email, t: 'portal' });
  ['rc_joinville', 'rc_salvador', 'rc_engajamento', 'radar-comgas-acesso'].forEach(function (k) { try { sessionStorage.setItem(k, ficha); } catch (e) {} });
  try { localStorage.removeItem('radar-comgas-acesso'); } catch (e) {}

  var splash = null, pronto = false;
  function tirarSplash() { pronto = true; if (splash) { var s = splash; splash = null; s.style.opacity = '0'; setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 350); } }
  if (!paginaPortal) {
    var st = document.createElement('style');
    st.textContent = '#login,.login{display:none!important}' +
      '#wil-splash{position:fixed;inset:0;z-index:99999;background:#03103E;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 14px Montserrat,system-ui,sans-serif;transition:opacity .3s}' +
      '#wil-splash i{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:#EE9838;animation:wsp .8s linear infinite}' +
      '@keyframes wsp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#wil-splash i{animation:none}}';
    document.head.appendChild(st);
    document.addEventListener('DOMContentLoaded', function () {
      if (pronto) return;
      splash = document.createElement('div'); splash.id = 'wil-splash'; splash.setAttribute('role', 'status');
      splash.innerHTML = '<i></i><div>Abrindo o painel\u2026</div>';
      document.body.appendChild(splash);
      setTimeout(tirarSplash, 25000);
    });
  }

  var f = window.fetch;
  window.fetch = function (u, o) {
    var trocou = false;
    try {
      var us = typeof u === 'string' ? u : (u && u.url);
      if (us && us.indexOf('/webhook/') > 0 && /[?&]t=/.test(us)) {
        u = us.replace(/([?&])t=[^&]*/, '$1s=' + encodeURIComponent(S.s));
        trocou = true;
      }
    } catch (e) {}
    return f.call(this, u, o).then(function (r) {
      if (trocou) {
        try {
          r.clone().json().then(function (j) {
            if (j && (j.erro === 'senha' || j.erro === 'sessao')) { ir('&expirou=1'); return; }
            if (j && j.erro === 'sem permissão') { location.replace(PORTAL + '?semacesso=1'); return; }
            setTimeout(tirarSplash, 700);
          }).catch(function () {});
        } catch (e) {}
      }
      return r;
    });
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('#sair,#bout') : null;
    if (el) { ev.preventDefault(); ev.stopPropagation(); try { sessionStorage.removeItem(K); } catch (e) {} location.replace(PORTAL + '?saiu=1'); }
  }, true);
  if (!paginaPortal) {
    document.addEventListener('DOMContentLoaded', function () {
      var a = document.createElement('a');
      a.href = PORTAL; a.textContent = '\u2190 Portal'; a.setAttribute('aria-label', 'Voltar ao portal');
      a.style.cssText = 'position:fixed;left:max(10px,env(safe-area-inset-left,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));z-index:9999;background:#03103E;color:#fff;font:600 12px Montserrat,system-ui,sans-serif;padding:8px 12px;border-radius:999px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)';
      document.body.appendChild(a);
    });
  }
})();
