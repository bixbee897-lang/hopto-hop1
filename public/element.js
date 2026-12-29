(() => {
  const $ = selector => document.querySelector(selector);
  const list = selector => [...document.querySelectorAll(selector)];
  const phone = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const minimize = () => reduced.matches || navigator.connection?.saveData;
  const gallery = $('.gallery');
  const checkout = $('#checkout'), film = $('#film');
  const hidden = () => document.hidden || checkout.open || film.open;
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
  function tick(time) {
    elapsed += last ? Math.min(time-last,100) : 0;
    last = time;
    if (elapsed >= lengths[frame]) return selectFrame((frame+1)%shots.length);
    marks[frame].style.setProperty('--played',elapsed / lengths[frame]);
    if (elapsed>1450 && frame<shots.length-1 && !minimize()) load(shots[frame+1]);
    raf = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    const running = inHero && auto && !hidden();
    playState(control,auto,'slideshow');
    shots[0].style.animationPlayState = running?'running':'paused';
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
  // The assembly uses the actual distance its pinned panel can travel.
  const clamp = n => Math.min(1,Math.max(0,n));
  function progress(track,panel) {
    if (minimize() || getComputedStyle(panel).position!=='sticky') return 0;
    const rect=track.getBoundingClientRect(), styles=getComputedStyle(track);
    const distance=rect.height-parseFloat(styles.paddingTop)-parseFloat(styles.paddingBottom)-panel.offsetHeight;
    const offset=parseFloat(getComputedStyle(panel).top)-rect.top-parseFloat(styles.paddingTop);
    return clamp(offset/Math.max(1,distance));
  }
  const model=$('.model'), product=$('.product'), panel=$('.assemblyPanel');
  const modelTrack=$('.assemblyTrack'), phoneTrack=$('.productTrack'), parts=$('#parts');
  const fallbacks=list('.diagram img');
  let stage, spin=0, drag, expanded=false, amount=0, target=0, pinOverride=null;
  let drawTask=0, assemblyVisible=false, modelRequested=false;
  function setPartLabel(open) {
    if (open===expanded) return;
    expanded=open;
    parts.setAttribute('aria-pressed',String(open));
    parts.querySelector('span').textContent=open?'Assembled view':'Exploded view';
    fallbacks.forEach((img,i)=>img.setAttribute('aria-hidden',String(i!==Number(open))));
  }
  function drawModel() {
    drawTask=0;
    if (!assemblyVisible || hidden()) return;
    const value=phone.matches ? progress(phoneTrack,product):progress(modelTrack,panel);
    if (pinOverride && Math.abs(value-pinOverride.from)>.12) pinOverride=null;
    // The last 40% of the sticky travel holds the fully separated pose.
    // No wheel or touch events are intercepted, so reversing is immediate.
    target=pinOverride?.to ?? clamp((value-.05)/.55);
    setPartLabel(target>=.5);
    if (!stage) return;
    const easing=target===1 && !pinOverride ? .32 : .2;
    amount=reduced.matches ? target : amount+(target-amount)*easing;
    if (Math.abs(target-amount)<.001) amount=target;
    stage.mechanism(model,amount*.49,spin,0);
    product.classList.add('live');
    if (amount!==target) scheduleModel();
  }
  function scheduleModel() {
    if (!drawTask && assemblyVisible) drawTask=requestAnimationFrame(drawModel);
  }
  async function setupModel() {
    if (modelRequested || minimize()) return;
    modelRequested=true;
    try {
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=modelTrack.dataset.renderer;
        script.onload=resolve;
        script.onerror=reject;
        document.head.append(script);
      });
      stage=await window.createHopAssembly();
      scheduleModel();
    } catch {
      // The same button remains usable with the two source product renders.
      product.classList.remove('live');
    }
  }
  model.addEventListener('webglcontextlost',()=>{product.classList.remove('live');stage=null},true);
  observe(modelTrack,(visible,observer)=>{
    if (visible && !minimize()){observer.disconnect();setupModel()}
  },'240px 0px');
  observe(product,visible=>{
    assemblyVisible=visible;
    if (!visible) pinOverride=null;
    if (visible) scheduleModel();
  },'60px 0px');
  parts.onclick=()=>{
    const from=phone.matches?progress(phoneTrack,product):progress(modelTrack,panel);
    pinOverride={from,to:expanded?0:1};
    setPartLabel(!expanded);
    scheduleModel();
  };
  model.onpointerdown=e=>{
    if (!stage || !e.isPrimary || e.button!==0) return;
    drag={x:e.clientX,spin,id:e.pointerId};
    model.setPointerCapture(e.pointerId);
  };
  model.onpointermove=e=>{
    if (e.pointerId!==drag?.id) return;
    spin=drag.spin+(e.clientX-drag.x)*Math.PI*2/model.clientWidth;
    scheduleModel();
  };
  model.onlostpointercapture=()=>drag=null;

  window.addEventListener('scroll',scheduleModel,{passive:true});
  window.addEventListener('resize',scheduleModel);

  reduced.addEventListener('change',()=>{if (!minimize() && assemblyVisible) setupModel()});

  // The native range works with touch and keyboard. The photo also accepts a horizontal drag.
  const pack=$('.packDemo'), art=$('.packArt'), lift=$('#lift');
  function revealPack() {
    const value=lift.valueAsNumber;
    pack.style.setProperty('--lift',value/100);
    lift.setAttribute('aria-valuetext',value===0?'Installed':value===100?'Removed':value+'% lifted');
    art.setAttribute('aria-label',value>=50?'Put the battery back':'Lift the battery pack');
  }
  let gesture;
  function slidePack() {
    pack.classList.remove('glide');
    revealPack();
  }
  lift.oninput=slidePack;
  art.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    gesture={id:e.pointerId,x:e.clientX,value:lift.valueAsNumber,moved:false};
    art.setPointerCapture(e.pointerId);
  };
  art.onpointermove=e=>{
    if (!art.hasPointerCapture(e.pointerId) || gesture?.id!==e.pointerId) return;
    const distance=e.clientX-gesture.x;
    if (!gesture.moved && Math.abs(distance)<5) return;
    gesture.moved=true;
    lift.value=gesture.value+distance*100/lift.clientWidth;
    slidePack();
  };
  art.onpointercancel=()=>gesture=null;
  art.onclick=e=>{
    if (e.detail && gesture?.moved) return;
    pack.classList.add('glide');
    lift.value=lift.valueAsNumber>=50?0:100;
    revealPack();
  };
  revealPack();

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
    clips.forEach(clip=>clip.poster=clip.dataset.still);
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
  const viewer=$('#film video');
  // Use poster dimensions before playback and the actual movie ratio once available.
  function sizeFilm(width,height) {
    film.style.setProperty('--film-ratio', width && height ? width/height : 4/3);
  }
  viewer.onloadedmetadata=()=>sizeFilm(viewer.videoWidth,viewer.videoHeight);
  function watch(el,file,still,label) {
    $('#movieTitle').textContent=el.querySelector('strong').textContent;
    $('.filmText p').textContent=el.dataset.info;
    $('.filmText small').textContent=label;
    const cover=el.querySelector('img');
    sizeFilm(cover?.naturalWidth,cover?.naturalHeight);
    viewer.poster=still;
    viewer.src=file;
    film.showModal();
    refresh();
    viewer.play().catch(()=>{});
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

  // The demo never sends, stores or places an email address in a URL.
  const form=$('#checkout form'), email=$('#email'), contact=$('#contact');
  let step=1;
  function go(n) {
    step=n;
    $('#bookTitle').textContent=['Reserve your Hop-1','Review reservation','Preview complete'][n-1];
    list('[data-step]').forEach(el=>el.hidden=Number(el.dataset.step)!==n);
    contact.textContent=n===2 ? email.value.trim() : '';
    if (n===3) form.reset();
    email.disabled=n!==1;
    if(checkout.open) (n===1 ? email : $('[data-step="'+n+'"] .cta')).focus({preventScroll:true});
  }
  list('[data-reserve]').forEach(btn=>btn.onclick=()=>{
    go(1);
    checkout.showModal();
    refresh();
    email.focus({preventScroll:true});
  });
  $('.edit').onclick=()=>go(1);
  form.onsubmit=e=>{
    e.preventDefault();
    if (step===3) checkout.close();
    else go(step+1);
  };
  checkout.addEventListener('close',()=>{form.reset();go(1)});
  for (const dialog of [checkout,film]) {
    dialog.querySelector('.dismiss').onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if (e.target!==dialog) return;
      const b=dialog.getBoundingClientRect();
      if (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();
    };
    dialog.addEventListener('close',refresh);
  }

  // The mobile dock takes over as soon as the hero button starts leaving the viewport.
  const dock=$('.dock'), first=$('.buy .cta');
  function sticky() {
    dock.hidden=!phone.matches || hidden() || first.getBoundingClientRect().top>=0;
  }
  function refresh(){playback();clipsState();sticky();scheduleModel()}
  window.addEventListener('scroll',sticky,{passive:true});
  window.addEventListener('resize',sticky);
  phone.addEventListener('change',()=>{
    pinOverride=null;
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
