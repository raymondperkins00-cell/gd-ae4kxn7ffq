/* mobile performance shim: loaded first. Lighter on phones, idle when the tab is hidden. */
(function(){
  try{
    var mob = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || Math.min(screen.width||9999, innerWidth||9999) < 820;
    window.__mobile = mob;
    var hiddenNow = function(){ return document.hidden; };
    // 1) setInterval: skip work while the tab is hidden; poll ~1.5x slower on phones (not for fast clocks/countdowns)
    var si = window.setInterval.bind(window);
    window.setInterval = function(fn, ms){
      var a = Array.prototype.slice.call(arguments, 2);
      var d = (mob && ms >= 1500) ? Math.round(ms * 1.5) : ms;
      if (typeof fn !== 'function') return si.apply(window, arguments);
      return si(function(){ if (hiddenNow()) return; try { return fn.apply(null, a); } catch(e){ if(window.console) console.error(e); } }, d);
    };
    if (mob) {
      // 2) cap canvas pixel ratio at 2 (iPhone is 3x: 2.25x fewer pixels, avoids iOS tab memory kills)
      var real = window.devicePixelRatio || 1;
      try { Object.defineProperty(window, 'devicePixelRatio', { get: function(){ return Math.min(real, 2); }, configurable: true }); } catch(e){}
      // 3) animation loops at ~30fps
      var raf = window.requestAnimationFrame.bind(window), last = new WeakMap();
      window.requestAnimationFrame = function(cb){
        return raf(function w(ts){
          var l = last.get(cb) || 0;
          if (ts - l < 30) { raf(w); return; }
          last.set(cb, ts); cb(ts);
        });
      };
      document.documentElement.classList.add('is-mobile');
    }
  } catch(e) { if (window.console) console.error('mobile shim', e); }
})();
