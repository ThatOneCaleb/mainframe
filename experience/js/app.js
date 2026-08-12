/* ============================================
   MAINFRAME — 3D Experience
   Pure scroll-driven frame playback (no text)
   ============================================ */
(function(){
  gsap.registerPlugin(ScrollTrigger);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var lenis = new Lenis({ duration:1.25, easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t));}, smoothWheel:true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function(t){ lenis.raf(t*1000); });
  gsap.ticker.lagSmoothing(0);

  var FRAME_COUNT = 97, FRAME_SPEED = 1.0;
  var frames = new Array(FRAME_COUNT), loaded = 0, currentFrame = -1;
  function path(i){ return 'frames/frame_' + String(i+1).padStart(4,'0') + '.jpg'; }

  var canvas = document.getElementById('canvas'), ctx = canvas.getContext('2d');
  var stage = document.getElementById('stage');
  var bgColor = '#0c0d12';

  function resize(){
    var dpr = Math.min(window.devicePixelRatio||1, 2);
    canvas.width = innerWidth*dpr; canvas.height = innerHeight*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(currentFrame>=0) drawFrame(currentFrame);
  }
  function sampleBg(img){
    try{ var s=document.createElement('canvas'); s.width=s.height=2; var sc=s.getContext('2d');
      sc.drawImage(img,0,0,2,2); var d=sc.getImageData(0,0,1,1).data; bgColor='rgb('+d[0]+','+d[1]+','+d[2]+')'; }catch(e){}
  }
  function drawFrame(index){
    var img = frames[index]; if(!img||!img.complete) return;
    var cw = innerWidth, ch = innerHeight, iw = img.naturalWidth, ih = img.naturalHeight;
    var scale = Math.min(cw/iw, ch/ih);                   // contain — whole frame, original, no crop
    var dw = iw*scale, dh = ih*scale, dx=(cw-dw)/2, dy=(ch-dh)/2;
    ctx.fillStyle = bgColor; ctx.fillRect(0,0,cw,ch);     // letterbox = video's own bg colour
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /* loader / preload */
  var loaderEl=document.getElementById('loader'), barEl=document.getElementById('loader-bar'), pctEl=document.getElementById('loader-percent');
  function bump(){ loaded++; var p=Math.round(loaded/FRAME_COUNT*100); barEl.style.width=p+'%'; pctEl.textContent=String(p).padStart(3,'0'); if(loaded===FRAME_COUNT) ready(); }
  function load(i){ var img=new Image(); img.onload=function(){ if(i===0) sampleBg(img); bump(); }; img.onerror=bump; img.src=path(i); frames[i]=img; }
  var first=Math.min(12,FRAME_COUNT);
  for(var i=0;i<first;i++) load(i);
  setTimeout(function(){ for(var j=first;j<FRAME_COUNT;j++) load(j); }, 60);

  var started=false;
  function ready(){
    if(started) return; started=true;
    resize(); drawFrame(0); currentFrame=0;
    setTimeout(function(){ loaderEl.classList.add('done'); }, 250);
    init();
  }
  window.addEventListener('resize', resize);

  function init(){
    var container = document.getElementById('scroll-container');
    var cue = document.getElementById('cue');

    ScrollTrigger.create({
      trigger: container, start:'top top', end:'bottom bottom', scrub:true,
      onUpdate:function(self){
        var acc = Math.min(self.progress*FRAME_SPEED, 1);
        var idx = Math.min(Math.floor(acc*FRAME_COUNT), FRAME_COUNT-1);
        if(idx!==currentFrame){ currentFrame=idx; requestAnimationFrame(function(){ drawFrame(currentFrame); }); }
        if(cue) cue.classList.toggle('hide', self.progress>0.02);
      }
    });

  }
})();
