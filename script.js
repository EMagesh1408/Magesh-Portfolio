(function(){
'use strict';
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
var finePointer = window.matchMedia('(pointer: fine) AND (prefers-reduced-motion: no-preference)');

/* ═══════════ CANVAS BACKGROUND (optimised, pausable) ═══════════ */
(function(){
  var canvas = document.getElementById('bg-canvas');
  if(!canvas) return;
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, particles = [], cubes = [], running = false, rafId = null, t = 0;
  var C1 = 'rgba(0,255,247,', C2 = 'rgba(191,0,255,';
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5);

  function build(){
    var count = Math.round(Math.min(110, Math.max(45, (W * H) / 22000)));
    if(window.innerWidth < 768) count = Math.min(count, 55);
    particles = [];
    for(var i = 0; i < count; i++){
      particles.push({
        x: Math.random() * W, y: Math.random() * H,
        z: Math.random() * 2 + 0.3,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.5 + 0.4,
        hue: Math.random() < 0.6 ? 0 : 1
      });
    }
    var cubeCount = window.innerWidth < 768 ? 3 : 5;
    cubes = [];
    for(var j = 0; j < cubeCount; j++){
      cubes.push({
        x: Math.random() * W, y: Math.random() * H,
        rx: Math.random() * Math.PI * 2, ry: Math.random() * Math.PI * 2,
        drx: (Math.random() - 0.5) * 0.006, dry: (Math.random() - 0.5) * 0.006,
        size: 28 + Math.random() * 40, alpha: 0.04 + Math.random() * 0.06,
        vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
        hue: Math.random() < 0.5 ? 0 : 1
      });
    }
  }

  function resize(){
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
    if(reduced.matches) drawFrame(false);
  }

  function drawCube(c){
    var s = c.size, crx = Math.cos(c.rx), srx = Math.sin(c.rx), cry = Math.cos(c.ry), sry = Math.sin(c.ry);
    var pts = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    var proj = pts.map(function(p){
      var x1 = p[0] * cry + p[2] * sry, z1 = p[2] * cry - p[0] * sry;
      var y1 = p[1] * crx - z1 * srx, z2 = z1 * crx + p[1] * srx;
      var fov = 4 / (4 + z2 * 0.5);
      return [c.x + x1 * s * fov, c.y + y1 * s * fov];
    });
    var edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    ctx.strokeStyle = (c.hue === 0 ? C1 : C2) + c.alpha + ')';
    ctx.lineWidth = 0.8;
    edges.forEach(function(e){
      ctx.beginPath(); ctx.moveTo(proj[e[0]][0], proj[e[0]][1]); ctx.lineTo(proj[e[1]][0], proj[e[1]][1]); ctx.stroke();
    });
  }

  function drawFrame(animate){
    ctx.clearRect(0, 0, W, H);
    var grd = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.7);
    grd.addColorStop(0, 'rgba(0,255,247,0.025)'); grd.addColorStop(0.5, 'rgba(191,0,255,0.018)'); grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);

    cubes.forEach(function(c){
      if(animate){ c.rx += c.drx; c.ry += c.dry; c.x += c.vx; c.y += c.vy;
        if(c.x < -100) c.x = W + 100; if(c.x > W + 100) c.x = -100;
        if(c.y < -100) c.y = H + 100; if(c.y > H + 100) c.y = -100; }
      drawCube(c);
    });

    // connections — squared distance, no sqrt, no shadowBlur
    ctx.lineWidth = 0.5;
    for(var i = 0; i < particles.length; i++){
      for(var j = i + 1; j < particles.length; j++){
        var dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
        var d2 = dx * dx + dy * dy;
        if(d2 < 14400){
          var a = (1 - Math.sqrt(d2) / 120) * 0.15 * particles[i].z * particles[j].z;
          ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = C1 + a + ')'; ctx.stroke();
        }
      }
    }

    particles.forEach(function(p){
      if(animate){ p.x += p.vx * p.z; p.y += p.vy * p.z;
        if(p.x < -10) p.x = W + 10; if(p.x > W + 10) p.x = -10;
        if(p.y < -10) p.y = H + 10; if(p.y > H + 10) p.y = -10; }
      var col = p.hue === 0 ? C1 : C2;
      // soft halo instead of expensive shadowBlur
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.z * 2.6, 0, Math.PI * 2);
      ctx.fillStyle = col + (p.z * 0.08) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.z, 0, Math.PI * 2);
      ctx.fillStyle = col + (p.z * 0.55) + ')'; ctx.fill();
    });

    var lineY = (t * 0.3) % H;
    var lg = ctx.createLinearGradient(0, lineY, W, lineY);
    lg.addColorStop(0, 'transparent'); lg.addColorStop(0.3, 'rgba(0,255,247,0.04)');
    lg.addColorStop(0.5, 'rgba(0,255,247,0.08)'); lg.addColorStop(0.7, 'rgba(0,255,247,0.04)'); lg.addColorStop(1, 'transparent');
    ctx.fillStyle = lg; ctx.fillRect(0, lineY, W, 1.5);
  }

  function frame(){
    if(!running) return;
    drawFrame(true); t++;
    rafId = requestAnimationFrame(frame);
  }
  function start(){ if(!running && !reduced.matches){ running = true; rafId = requestAnimationFrame(frame); } }
  function stop(){ running = false; if(rafId) cancelAnimationFrame(rafId); rafId = null; }

  var resizeTimer;
  window.addEventListener('resize', function(){ clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) stop(); else start(); });
  if(reduced.addEventListener) reduced.addEventListener('change', function(){ if(reduced.matches){ stop(); drawFrame(false); } else start(); });

  resize(); start();
})();

/* ═══════════ CUSTOM CURSOR (fine, motion-safe pointers only) ═══════════ */
if(finePointer.matches){
  var cur = document.getElementById('cur'), ring = document.getElementById('cur-ring');
  if(cur && ring){
    var mx = -100, my = -100, rx = -100, ry = -100, curScale = 1, ringScale = 1;
    document.addEventListener('mousemove', function(e){
      mx = e.clientX; my = e.clientY;
      cur.style.transform = 'translate(' + (mx - 5) + 'px,' + (my - 5) + 'px) scale(' + curScale + ')';
    });
    (function animRing(){
      rx += (mx - rx - 20) * 0.16; ry += (my - ry - 20) * 0.16;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) scale(' + ringScale + ')';
      requestAnimationFrame(animRing);
    })();
    var hoverSel = 'a,button,.project-card,.skill-group,.stat-card,.cert-card,.skill-tag,.stack-tag';
    document.addEventListener('mouseover', function(e){
      if(e.target.closest(hoverSel)){ curScale = 2.2; ringScale = 1.4; ring.style.borderColor = 'rgba(191,0,255,0.8)'; }
    });
    document.addEventListener('mouseout', function(e){
      if(e.target.closest(hoverSel) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(hoverSel))){ curScale = 1; ringScale = 1; ring.style.borderColor = 'rgba(0,255,247,0.5)'; }
    });
  }
}

/* ═══════════ 3D CARD TILT (fine pointers, motion-safe) ═══════════ */
if(finePointer.matches){
  document.querySelectorAll('.stat-card,.skill-group,.project-card,.cert-card').forEach(function(card){
    var ticking = false, lastX = 0, lastY = 0;
    card.addEventListener('mousemove', function(e){
      lastX = (e.clientX - card.getBoundingClientRect().left); lastY = (e.clientY - card.getBoundingClientRect().top);
      if(!ticking){
        ticking = true;
        requestAnimationFrame(function(){
          var r = card.getBoundingClientRect();
          var x = (lastX / r.width) - 0.5, y = (lastY / r.height) - 0.5;
          card.style.transform = 'translateY(-8px) rotateX(' + (-y * 10) + 'deg) rotateY(' + (x * 10) + 'deg)';
          ticking = false;
        });
      }
    });
    card.addEventListener('mouseleave', function(){ card.style.transform = ''; });
  });
}

/* ═══════════ SCROLL REVEAL ═══════════ */
if(!reduced.matches && 'IntersectionObserver' in window){
  var observer = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        var el = entry.target;
        el.classList.add('revealed');
        observer.unobserve(el);
        setTimeout(function(){ el.classList.remove('reveal-init', 'revealed'); }, 750);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.skill-group,.project-card,.stat-card,.cert-card,.edu-item').forEach(function(el){
    el.classList.add('reveal-init');
    observer.observe(el);
  });
}

/* ═══════════ MOBILE NAV ═══════════ */
var toggle = document.getElementById('navToggle');
var navPanel = document.getElementById('primaryNav');
function closeNav(){
  if(!toggle || !navPanel) return;
  toggle.setAttribute('aria-expanded', 'false');
  navPanel.classList.remove('open');
}
if(toggle && navPanel){
  toggle.addEventListener('click', function(){
    var open = navPanel.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  navPanel.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', closeNav); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ closeNav(); toggle.focus(); } });
  window.addEventListener('resize', function(){ if(window.innerWidth > 768) closeNav(); });
}

/* ═══════════ ACTIVE NAV LINK + SCROLL PROGRESS + BACK TO TOP ═══════════ */
var sectionObs = new IntersectionObserver(function(entries){
  entries.forEach(function(entry){
    if(entry.isIntersecting){
      document.querySelectorAll('.nav-links a[data-nav]').forEach(function(a){
        a.classList.toggle('active', a.getAttribute('data-nav') === entry.target.id);
      });
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('main section[id]').forEach(function(s){ sectionObs.observe(s); });

var progress = document.getElementById('scroll-progress');
var toTop = document.getElementById('toTop');
var scrollTicking = false;
function onScroll(){
  var max = document.documentElement.scrollHeight - window.innerHeight;
  var p = max > 0 ? (window.scrollY / max) : 0;
  if(progress) progress.style.transform = 'scaleX(' + p + ')';
  if(toTop) toTop.classList.toggle('show', window.scrollY > 600);
}
window.addEventListener('scroll', function(){
  if(!scrollTicking){ scrollTicking = true; requestAnimationFrame(function(){ onScroll(); scrollTicking = false; }); }
}, { passive: true });
onScroll();
if(toTop) toTop.addEventListener('click', function(){
  window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
});

/* ═══════════ CONTACT FORM → MAILTO (validated, no alert) ═══════════ */
var form = document.getElementById('mailForm');
if(form){
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var name = document.getElementById('visitorName').value.trim();
    var email = document.getElementById('visitorEmail').value.trim();
    var msg = document.getElementById('visitorMsg').value.trim();
    var err = document.getElementById('formError');
    var toast = document.getElementById('toast');
    function fail(text){
      err.textContent = text; err.hidden = false;
      toast.classList.remove('show');
    }
    if(!name){ fail('Please enter your name.'); document.getElementById('visitorName').focus(); return; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ fail('Please enter a valid email address.'); document.getElementById('visitorEmail').focus(); return; }
    err.hidden = true; err.textContent = '';
    var subject = encodeURIComponent('Portfolio Inquiry from ' + name);
    var body = encodeURIComponent('Hi Magesh,\n\nMy name is ' + name + '.\nYou can reach me at: ' + email + '\n\n' + (msg || '(No message provided)') + '\n\nBest regards,\n' + name);
    window.location.href = 'mailto:mageshelango1408@gmail.com?subject=' + subject + '&body=' + body;
    toast.classList.add('show');
    setTimeout(function(){ toast.classList.remove('show'); }, 4000);
  });
}

/* ═══════════ FOOTER YEAR ═══════════ */
var yearEl = document.getElementById('year');
if(yearEl) yearEl.textContent = new Date().getFullYear();
})();
