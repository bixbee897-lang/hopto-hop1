(() => {
  const $ = selector => document.querySelector(selector);
  const list = selector => [...document.querySelectorAll(selector)];
  const phone = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const minimize = () => reduced.matches || navigator.connection?.saveData;
  const gallery = $('.gallery');
  const film = $('#film'), perks = $('#perks');
  const dialogs = [film, perks];
  const hidden = () => document.hidden || dialogs.some(dialog=>dialog.open);
  function openLinkedDetails() {
    const target = document.getElementById(location.hash.slice(1));
    if (target instanceof HTMLDetailsElement) target.open = true;
  }
  openLinkedDetails();
  window.addEventListener('hashchange', openLinkedDetails);
  function observe(element, callback, rootMargin='0px') {
    const observer = new IntersectionObserver(([entry])=>callback(entry.isIntersecting,observer), {rootMargin});
    observer.observe(element);
  }
  function load(v) {
    if (v.src) return;
    const mobile = phone.matches && v.dataset.mobileFile;
    v.poster = mobile ? v.dataset.mobileStill : v.dataset.still;
    v.preload = 'auto';
    v.src = mobile || v.dataset.file;
  }
  function playState(btn,running,label) {
    btn.classList.toggle('playing',running);
    btn.setAttribute('aria-label',(running?'Pause ':'Play ')+label);
  }
  // A single clock keeps the opening sequence and the scrub indicators in sync.
  const shots = list('.shot'), marks = list('.track button'), control = $('.playback');
  const lengths = [4350,3500,3500];
  let frame = 0, elapsed = 0, last = 0, raf = 0, inHero = false, auto = !minimize();
  // Fit the full robot between the actual text and controls, including long labels and safe areas.
  const hero = $('#hero'), heading = $('.heading'), transport = $('.transport');
  function fitConcept() {
    if (!phone.matches) return;
    const origin = hero.getBoundingClientRect().top;
    const top = heading.getBoundingClientRect().bottom - origin;
    const bottom = transport.getBoundingClientRect().top - origin + 12;
    shots[0].style.setProperty('--subject-height', Math.max(0, bottom - top) + 'px');
    shots[0].style.setProperty('--subject-center', (top + bottom)/2 + 'px');
  }
  const fitObserver = new ResizeObserver(fitConcept);
  [hero,heading,$('.buy')].forEach(el=>fitObserver.observe(el));
  fitConcept();

  // Slowed impact: coarse grains follow ballistic arcs, fine sand decelerates and drifts.
  // The canvas moves with the foot. No second timer runs behind videos or dialogs.
  const ctx = $('.lander canvas').getContext('2d');
  const sand = new Image();
  let seed = 389;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const clouds = Array.from({length:94},(_,i)=>{
    const side = random()<.66 ? -1 : 1;
    const low = i<22, dark = i>=69;
    const height = (.16+random()*.84)*(side<0 ? 1 : .68);
    return {
      side, start:random()*.46, layer:dark ? 2 : (low || i%3===0 ? 1 : 0),
      reach:low ? random()*340 : (dark?105:290)*height*(.65+random()*.72),
      rise:height*(low?34:dark?112:220),
      width:(dark?86:low?196:164)*(.56+random()*.60),
      squash:low ? .32 : .84, spin:random()-.5, alpha:dark ? .92 : low ? .54 : .83
    };
  });
  const grains = Array.from({length:450},()=>({
    start:random()*.53, speed:(random()-.56)*430, lift:70+random()*320,
    radius:.35+random()**4*2.35, color:random()<.82?'#381506':'#ffc070'
  }));
  function paintSand(ms) {
    if (!ctx || !sand.naturalWidth) return;
    const time=.61+ms*.000254;
    ctx.setTransform(1,0,0,1,594,339);
    ctx.clearRect(-594,-339,1080,440);
    ctx.save();
    ctx.rotate(.13);
    ctx.scale(1,.16);
    const shade=ctx.createRadialGradient(0,0,0,0,0,145);
    shade.addColorStop(0,'#210b04cb');
    shade.addColorStop(1,'#240b0200');
    ctx.fillStyle=shade;
    ctx.fillRect(-145,-145,290,290);
    ctx.restore();
    for (const p of clouds) {
      const t=time-p.start, spread=1-Math.exp(-2.8*t);
      const width=p.width*(.62+1.08*t);
      ctx.save();
      ctx.translate(p.side*p.reach*spread-60*t, -p.rise*spread-17*t);
      ctx.rotate(p.spin*t*.88-p.side*.23);
      ctx.scale(1,p.squash);
      ctx.globalAlpha=p.alpha*Math.exp(-.65*t);
      ctx.drawImage(sand,256*p.layer,0,256,256,-width/2,-width/2,width,width);
      ctx.restore();
    }
    for (const p of grains) {
      const t=time-p.start, y=t*(205*t-p.lift);
      if (y>0) continue;
      const x=p.speed*t;
      ctx.fillStyle=p.color;
      ctx.globalAlpha=Math.min(.9,-y/25);
      ctx.beginPath();
      ctx.ellipse(x,y,p.radius,p.radius*.66,x*.1,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  sand.onload=()=>paintSand(elapsed);
  sand.src='./ground/sand.webp';
  let painted=-1;
  function showConcept() {
    const ms = minimize() ? 0 : elapsed;
    if (ms===painted || (ms>painted && ms-painted<32)) return;
    painted=ms;
    shots[0].style.transform='scale('+(1+.036*(1-(1-ms/lengths[0])**2))+')';
    paintSand(ms);
  }
  function tick(time) {
    elapsed += last ? Math.min(time-last,100) : 0;
    last = time;
    if (elapsed >= lengths[frame]) return selectFrame((frame+1)%shots.length);
    if (!frame) showConcept();
    marks[frame].style.setProperty('--played',elapsed / lengths[frame]);
    if (elapsed>1450 && frame<shots.length-1 && !minimize()) load(shots[frame+1]);
    raf = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    const running = inHero && auto && !hidden();
    playState(control,auto,'slideshow');
    if (!frame) showConcept();
    shots.slice(1).forEach((video,i) => {
      if (frame!==i+1 || !running) video.pause();
      else video.play().catch(()=>{}); // The still remains available with autoplay disabled.
    });
    if (running) raf = requestAnimationFrame(tick);
    else marks[frame].style.setProperty('--played',1);
  }
  function selectFrame(i) {
    frame = i;
    elapsed = 0;
    shots.forEach((shot,n) => {
      shot.classList.toggle('current',n===i);
      marks[n].setAttribute('aria-pressed',String(n===i));
      marks[n].style.setProperty('--played',0);
    });
    if (i) {
      const video = shots[i];
      load(video);
      video.currentTime = 0;
    }
    $('.frameLabel').textContent = '0'+(i+1)+' / 03';
    playback();
  }
  marks.forEach((mark,i)=>mark.onclick=()=>selectFrame(i));
  control.onclick=()=>{auto=!auto;playback()};
  observe($('#hero'),visible=>{inHero=visible;playback()});

  // Frames 0–5 squeeze the tabs. The pack then lifts vertically through frame 50.
  const battery=$('#battery'), pack=$('.packDemo'), art=$('.packArt'), lift=$('#lift');
  const packMovie=art.querySelector('video'), note=$('#packNote');
  let gesture, glide, fallback, targetTime=0;
  function seekPack() {
    // Coalesce quick swipes, including those made while the file is still loading.
    if (packMovie.readyState && !packMovie.seeking && Math.abs(packMovie.currentTime-targetTime)>.005)
      packMovie.currentTime=targetTime;
  }
  function revealPack() {
    const value=lift.valueAsNumber;
    pack.style.setProperty('--lift',value/100);
    const reverse=value>=50;
    lift.setAttribute('aria-valuetext',value===0?'Installed':value===100?'Removed':value<=10?'Releasing the side tabs':value+'% removed');
    art.setAttribute('aria-label',reverse?'Reinsert the battery':'Remove the battery');
    const hint=value===100?'Slide back to insert the battery':value===0?'Slide to remove the battery':'Slide to move the battery';
    if(note.textContent!==hint) note.textContent=hint;
    targetTime=value/50; // 0–2 seconds, excluding the end of the last frame.
    if (fallback) fallback.src=reverse?packMovie.dataset.removed:packMovie.dataset.still;
    else seekPack();
  }
  packMovie.onloadedmetadata=packMovie.onseeked=seekPack;
  packMovie.onerror=()=>{
    fallback=new Image();
    fallback.alt='';
    art.replaceChildren(fallback);
    revealPack();
  };
  function preparePack() {
    if (battery.open) load(packMovie);
    else cancelAnimationFrame(glide);
    revealPack();
  }
  battery.addEventListener('toggle',preparePack);
  preparePack();
  lift.onpointerdown=()=>cancelAnimationFrame(glide);
  lift.oninput=()=>{cancelAnimationFrame(glide);revealPack()};
  art.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    cancelAnimationFrame(glide);
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,value:lift.valueAsNumber,axis:null};
    art.setPointerCapture(e.pointerId);
  };
  art.onpointermove=e=>{
    if (!art.hasPointerCapture(e.pointerId) || gesture?.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x, dy=gesture.y-e.clientY;
    // Mouse users can also pull straight up. Keep vertical touch drags for page scrolling.
    if (!gesture.axis) {
      if (e.pointerType==='mouse' && Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>=5) gesture.axis='y';
      else if (Math.abs(dx)>=5) gesture.axis='x';
      else return;
    }
    const progress=gesture.axis==='y'?dy/(.45*art.clientHeight):dx/(lift.clientWidth-pack.querySelector('.grip').offsetWidth);
    lift.value=gesture.value+progress*100;
    revealPack();
  };
  art.onpointercancel=()=>gesture=null;
  art.onclick=e=>{
    if (e.detail && gesture?.axis) return;
    cancelAnimationFrame(glide);
    const from=lift.valueAsNumber, to=from>=50?0:100;
    const start=performance.now(), duration=Math.abs(to-from)*13;
    function advance(now) {
      const t=(reduced.matches || fallback)?1:Math.min(1,Math.max(0,(now-start)/duration));
      lift.value=from+(to-from)*t;
      revealPack();
      if(t<1) glide=requestAnimationFrame(advance);
    }
    advance(start);
  };

  const strip=$('.reels'), prev=$('.prevReel'), next=$('.nextReel');
  function edges() {
    prev.disabled=strip.scrollLeft<2;
    next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
  }
  for (const button of [prev,next]) button.onclick=()=>{
    const width=$('.reel').offsetWidth+parseFloat(getComputedStyle(strip).columnGap);
    strip.scrollBy({left:width*(button===prev?-1:1),behavior:reduced.matches?'instant':'smooth'});
  };
  strip.addEventListener('scroll',edges,{passive:true});
  window.addEventListener('resize',edges);
  edges();

  const tiles = list('.tile'), choices = list('.options button'), clips = list('.tile video');
  let active=0, hover=-1, inGallery=false, clipAuto=!minimize(), swiped=false;
  function clipsState() {
    clips.forEach((clip,i)=>{
      const visible = phone.matches ? active===i : true;
      if (visible && inGallery && !clip.poster) clip.poster=clip.dataset.still;
      const run = inGallery && !hidden() && (phone.matches ? active===i && clipAuto : i===hover && !minimize());
      if (!run) return clip.pause();
      load(clip);
      clip.play().catch(()=>{if (phone.matches && i===active && !hidden() && clip.paused) playState($('.tilePlay'),false,'clip')});
    });
    playState($('.tilePlay'),clipAuto,'clip');
  }
  function choose(i) {
    active=(i+tiles.length)%tiles.length;
    tiles.forEach((tile,n)=>{
      tile.classList.toggle('chosen',n===active);
      choices[n].setAttribute('aria-pressed',String(n===active));
    });
    clipsState();
  }
  choices.forEach((choice,i)=>choice.onclick=()=>choose(i));
  $('.tilePlay').onclick=()=>{clipAuto=clips[active].paused;clipsState()};
  observe(gallery,visible=>{inGallery=visible;clipsState()});
  observe(gallery,(visible,observer)=>{
    if (!visible) return;
    clips.forEach((clip,i)=>{
      clip.poster=clip.dataset.still;
      if(tiles[i].dataset.feature==='customize') tiles[i].style.setProperty('--cover','url("'+clip.dataset.still+'")');
    });
    observer.disconnect();
  },'450px 0px');
  let origin;
  gallery.addEventListener('touchstart',e=>{
    origin=e.touches.length===1?e.touches[0]:null;
    swiped=false;
  },{passive:true});
  gallery.addEventListener('touchend',e=>{
    if (!origin || !phone.matches) return;
    const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY;
    if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.2) {
      swiped=true;
      choose(active+(dx<0?1:-1));
    }
  },{passive:true});
  gallery.addEventListener('pointerdown',()=>swiped=false);
  const viewer=$('#film video'), angles=$('.angles'), views=list('.angles button');
  function sizeFilm(width,height) {
    film.style.setProperty('--film-ratio', width && height ? width/height : 4/3);
  }
  viewer.onloadedmetadata=()=>sizeFilm(viewer.videoWidth,viewer.videoHeight);
  function playFilm(file,still) {
    viewer.poster=still;
    viewer.src=file;
    viewer.play().catch(()=>{});
  }
  function chooseView(button) {
    for(const view of views) view.setAttribute('aria-pressed',String(view===button));
    const external=button===views[0];
    sizeFilm(external?16:3,external?9:4);
    playFilm(button.dataset.file,button.dataset.still);
  }
  for (const button of views) button.onclick=()=>{
    if(button.getAttribute('aria-pressed')!=='true') chooseView(button);
  };
  function watch(el,file,still,label) {
    $('#movieTitle').textContent=el.querySelector('strong').textContent;
    $('.filmText p').textContent=el.dataset.info;
    $('.filmText small').textContent=label;
    angles.hidden=el.dataset.feature!=='payload';
    film.showModal();
    film.scrollTop=0;
    $('.filmText').scrollTop=0;
    refresh();
    if (!angles.hidden) return chooseView(views[0]);
    const cover=el.querySelector('img'), clip=el.querySelector('video');
    sizeFilm(cover?.naturalWidth||clip?.videoWidth,cover?.naturalHeight||clip?.videoHeight);
    playFilm(file,still);
  }
  for (const reel of list('.reel')) reel.onclick=()=>{
    watch(reel,reel.dataset.file,reel.querySelector('img').src,reel.querySelector('small').textContent);
  };
  tiles.forEach((tile,i)=>{
    tile.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=i;clipsState()}};
    tile.onpointerleave=()=>{hover=-1;clipsState()};
    tile.querySelector('button').onclick=e=>{
      if (swiped && e.detail) return;
      watch(tile,clips[i].dataset.file,clips[i].dataset.still,tile.dataset.detail);
    };
  });
  film.addEventListener('close',()=>{viewer.pause();viewer.removeAttribute('src');viewer.load()});

  $('.perksLink').onclick=()=>{
    perks.showModal();
    perks.querySelector('dl').scrollTop=0;
    refresh();
  };

  for (const dialog of dialogs) {
    dialog.querySelector('.dismiss').onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if (e.target!==dialog) return;
      const b=dialog.getBoundingClientRect();
      if (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();
    };
    dialog.addEventListener('close',refresh);
  }

  // Keep a mobile reservation action available without duplicating a fully visible button.
  const dock=$('.dock'), pageButtons=list('.buy .cta, #reserve .cta');
  function sticky() {
    dock.hidden=!phone.matches || hidden() || pageButtons.some(button=>{
      const {top,bottom}=button.getBoundingClientRect();
      return top>=0 && bottom<=window.innerHeight;
    });
  }
  function refresh(){playback();clipsState();sticky()}
  window.addEventListener('scroll',sticky,{passive:true});
  window.addEventListener('resize',sticky);
  new ResizeObserver(sticky).observe($('main'));
  phone.addEventListener('change',()=>{
    hover=-1;
    for (const video of shots.slice(1)) {
      if (!video.src) continue;
      video.removeAttribute('src');
      load(video);
      if (video===shots[frame]) video.currentTime=elapsed/1000;
    }
    refresh();
  });
  reduced.addEventListener('change',()=>{auto=clipAuto=!minimize();refresh()});
  document.addEventListener('visibilitychange',refresh);
  refresh();
})();
