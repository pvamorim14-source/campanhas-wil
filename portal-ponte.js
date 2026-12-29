/* Ponte do portal Wil: cada radar carrega este arquivo primeiro.
   - Sem sessão do portal válida: volta para o portal (index.html) para entrar.
   - Com sessão: troca a senha-hash dos pedidos ao servidor pela sessão assinada (que expira).
   Nada de senha ou hash fica guardado no navegador. */
(function () {
  var K = 'wil-portal-sessao';
  var PORTAL = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + 'index.html';
  var S = null;
  try { S = JSON.parse(sessionStorage.getItem(K)); } catch (e) { S = null; }
  function ir(extra) { try { sessionStorage.removeItem(K); } catch (e) {} location.replace(PORTAL + '?voltar=' + encodeURIComponent(location.pathname.split('/').pop()) + (extra || '')); }
  if (!S || !S.s || !(S.exp > Date.now() - 120000)) { ir(S ? '&expirou=1' : ''); return; }
  var ficha = JSON.stringify({ e: S.email, t: 'portal' });
  ['rc_joinville', 'rc_salvador', 'rc_engajamento', 'radar-comgas-acesso'].forEach(function (k) { try { sessionStorage.setItem(k, ficha); } catch (e) {} });
  try { localStorage.removeItem('radar-comgas-acesso'); } catch (e) {}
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
        try { r.clone().json().then(function (j) { if (j && (j.erro === 'senha' || j.erro === 'sessao')) ir('&expirou=1'); }).catch(function () {}); } catch (e) {}
      }
      return r;
    });
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('#sair,#bout') : null;
    if (el) { ev.preventDefault(); ev.stopPropagation(); try { sessionStorage.removeItem(K); } catch (e) {} location.replace(PORTAL + '?saiu=1'); }
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    var a = document.createElement('a');
    a.href = PORTAL; a.textContent = '\u2190 Portal'; a.setAttribute('aria-label', 'Voltar ao portal');
    a.style.cssText = 'position:fixed;left:max(10px,env(safe-area-inset-left,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));z-index:9999;background:#03103E;color:#fff;font:600 12px Montserrat,system-ui,sans-serif;padding:8px 12px;border-radius:999px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)';
    document.body.appendChild(a);
  });
})();
