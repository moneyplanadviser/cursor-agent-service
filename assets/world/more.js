/* 「ほかの事業」のサンプル動画：画面に入ってから読み込み、音なしでくり返す。
   「動きを減らす」設定と JavaScript なしでは自動で再生しない（再生ボタンで見られる）。 */
(function () {
  'use strict';
  var v = document.querySelector('.more-video');
  if (!v || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  v.removeAttribute('controls');
  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        var p = v.play();
        if (p && p.catch) p.catch(function () { v.setAttribute('controls', ''); });
      } else if (!v.paused) {
        v.pause();
      }
    });
  }, { rootMargin: '120px 0px' }).observe(v);
})();
