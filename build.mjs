import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';

const config = JSON.parse(readFileSync('project.json', 'utf8'));
const { kit, discount, deposit, launch } = config.offer;
const { features, specs, checkoutUrl } = config;
if (features.length !== 6) throw Error('Expected six features.');
if (new URL(checkoutUrl).protocol !== 'https:') throw Error('Expected an HTTPS checkout URL.');
const faq = [
  [`What does the $${deposit} deposit cover?`,`The deposit reserves access to founder pricing. The Standard Kit founder price is $${kit}. We haven’t confirmed whether the $${deposit} will count toward your purchase.`],
  [`Is the $${deposit} deposit refundable?`,`Yes. To receive a full refund of your $${deposit} deposit, you must request it before the Kickstarter campaign ends. We’ll process all refunds together after the campaign closes.`],
  [`Can I get another $${discount} off the $${kit} Standard Kit?`,`No. A $${deposit} deposit saves you $${discount} off the regular Kickstarter price of any kit. For the Standard Kit, that brings the price from $${kit + discount} to $${kit}. You can also apply your survey discount or any other discount you previously received.`],
  ['Who can claim the CES gift?',`Anyone who has paid the $${deposit} deposit can claim the limited-edition carbon fiber pendant at our CES booth. Show your reservation confirmation to pick it up. If we run out at the booth, we’ll ship it with your Hop-1 order.`],
  ['When will Hop-1 launch and ship?',`We plan to launch Hop-1 on Kickstarter in ${launch}. We haven’t confirmed a shipping date yet.`]
];
const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7', down:'M12 4v16m-7-7 7 7 7-7',
  ne:'M5 19 19 5M6 5h13v13', up:'M12 20V4m-7 7 7-7 7 7', close:'m5 5 14 14M5 19 19 5',
  slide:'M3 12h18M8 7l-5 5 5 5m8-10 5 5-5 5',
  play:'M7 4v16l13-8z', pause:'M8 5v14M16 5v14', plus:'M5 12h14M12 5v14',
  expand:'M14 4h6v6M20 4l-6 6M10 20H4v-6m0 6 6-6',
  refund:'M4 10a8.5 8.5 0 1 1 .7 6M4 4v6h6',
  gift:'M2 9h20v4H2zM4 13v8h16v-8M12 9v12m0-12c-11 0-7-13 0 0 7-13 11 0 0 0Z',
  tag:'M3 3h9l10 10-9 9L3 12z M8 7a1 1 0 1 0 .1 0'
};
function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const brand = `<a class="brand" href="#hero" aria-label="HopTo home"><img src="./v17/hopto.png" width="1387" height="340" alt="HopTo"></a>`;
const clipPath = key => (['flip','payload','customize'].includes(key) ? './v17/' : './v15/') + key;
const toggle = icon('play')+icon('pause');
const reserveLink = (className, label) =>
  `<a class="${className}" href="${checkoutUrl}" target="_top">${label} ${icon('ne')}</a>`;
const cta = reserveLink('cta', `Reserve for $${deposit}`);
const close = `<button class="circle dismiss" aria-label="Close" type="button">${icon('close')}</button>`;
const offers = `<dl class="offers">
  <div><dt>Founder price<small>Standard Kit</small></dt><dd>$${kit}</dd></div>
  <div><dt>Any kit</dt><dd>$${discount} off</dd></div>
  <div><dt>Refundable deposit</dt><dd>$${deposit}</dd></div>
</dl>`;
const slides = [['concept','Hop-1 concept'],['ascent','Gravel trail'],['skyline','City flight']];
const portraitSky = '(max-width:760px) and (max-aspect-ratio:4/5)';
const reels = [
  ['wild', 'South Africa', 'Grassland encounters', 'Hop-1 bounds across grassland and forest trails.'],
  ['demo', 'Live demo', 'Keep it in the air', 'Watch a pilot keep Hop-1 bouncing at a trade show.'],
  ['boxes', 'Obstacle course', 'Over the boxes', 'A pilot steers Hop-1 between platforms of different heights.'],
  ['streets', 'New York City', 'Times Square in 360°', 'A camera on board captures a crossing in Times Square.'],
  ['cliffs', 'Rock pools', 'Across the ledge', 'Watch the foot land and rebound along a rocky shore.'],
  ['meadow', 'Mountain meadow', 'A pilot’s touch', 'A pilot guides Hop-1 over wildflowers in the mountains.']
];
// Keep measurements readable in narrow specification columns and video captions.
const units = text => text.replace(/(\d) (mAh|mm|m\/s|m|min|g|inches)\b/g,'$1\u00a0$2');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#191310">
<title>Meet Hop-1 | HopTo — Founder Reservations</title>
<meta name="description" content="Meet Hop-1, the hopping robot that flies. Explore six features and see how the fully refundable $${deposit} deposit works.">
<link rel="icon" type="image/png" href="./v17/favicon.png">
<link rel="preload" as="image" href="./ground/ares-phone.webp" media="${portraitSky}" fetchpriority="high">
<link rel="preload" as="image" href="./ground/ares.webp" media="not all and ${portraitSky}" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" href="./fonts/InterTight-600-normal.woff2" crossorigin>
<link rel="stylesheet" href="./theme.css?v=17.5"><script src="./element.js?v=17.5" defer></script>
</head>
<body>
<main>
<section id="hero" aria-label="Meet Hop-1">
  <div class="cinema" aria-hidden="true">
    <div class="shot concept current">
      <picture>
        <source media="${portraitSky}" srcset="./ground/ares-phone.webp">
        <img class="landscape" src="./ground/ares.webp" fetchpriority="high" alt="">
      </picture>
      <div class="lander">
        <canvas width="1080" height="440"></canvas>
        <picture>
          <source media="(max-width:760px)" srcset="./ground/hop-mars-phone.webp">
          <img src="./ground/hop-mars.webp" width="1728" height="2304" fetchpriority="high" alt="">
        </picture>
      </div>
    </div>
    <div class="footage">
      ${slides.slice(1).map(([key])=>`<video class="shot" muted playsinline preload="none" data-file="./v15/${key}.mp4" data-still="./v15/${key}.webp" data-mobile-file="./v16/${key}-mobile.mp4" data-mobile-still="./v16/${key}-mobile.webp"></video>`).join('')}
    </div>
  </div>
  <header>
    ${brand}
    ${reserveLink('topCta', 'Reserve now')}
  </header>
  <div class="lead">
    <div class="heading">
      <div class="launch">Launching Soon on <img src="./ground/kickstarter.png" alt="Kickstarter" width="127" height="14"></div>
      <h1>Meet Hop-1<span>.</span></h1>
      <p>The World’s Leading Hopping Robot</p>
    </div>
    <div class="buy">
      <div class="transport">
        <button class="circle playback playing" aria-label="Pause slideshow">${toggle}</button>
        <div class="track">${slides.map(([,title],i)=>`<button aria-label="Show ${title}" aria-pressed="${!i}"><span></span></button>`).join('')}</div>
        <span class="frameLabel">01 / 03</span>
      </div>
      ${offers}
      <div class="actions">${cta}</div>
    </div>
  </div>
</section>
<section id="overview" aria-labelledby="overviewTitle">
  <div class="wrap">
    <div class="diagram">
      <img loading="lazy" decoding="async" src="./v17/overview.webp" width="1536" height="2048" alt="Hop-1 with a silver body, four guarded rotors and a telescopic leg">
    </div>
    <div class="story">
      <div class="kicker">What is <span>Hop-1?</span></div>
      <h2 id="overviewTitle">A New Way for <br>Robots to Move<span>.</span></h2>
      <p>Hop-1 is an all-terrain hopping robot that switches seamlessly between hopping and flying. It recovers up to 90% of the energy from each landing to keep hopping efficiently. Mount up to 500&nbsp;g of gear in hopping mode and experiment with your own DIY setups.</p>
      <p class="research">Built on Hopcopter research published in <em>Science Robotics</em> in 2024.</p>
      <dl class="stats">
        <div><dt>Energy recovery</dt><dd>90<small>%</small></dd></div>
        <div><dt>Hop height</dt><dd>2<small>m</small></dd></div>
        <div><dt>Hopping time</dt><dd>60<small>min</small></dd></div>
        <div><dt>Payload</dt><dd>500<small>g</small></dd></div>
      </dl>
      <p class="caption">Maximum values shown. Hopping time is based on the 1200&nbsp;mAh battery. Payload applies to hopping mode only.</p>
    </div>
  </div>
</section>
<section id="explore">
 <div class="wrap">
  <div class="sectionHead"><h2>Explore Hop-1<span>.</span></h2><p>Six ways to play.</p></div>
  <div class="gallery">
    ${features.map(([key,name,desc,info,detail],i)=>`<article data-feature="${key}" data-info="${units(info)}" data-detail="${units(detail)}" class="tile${i===0?' chosen':''}">
      <button class="enlarge" aria-label="Watch ${name}">
        <span class="tileMedia">
          <video playsinline muted loop preload="none" data-still="${clipPath(key)}.webp" data-file="${clipPath(key)}.mp4" aria-hidden="true"></video>
          <span class="type">${key==='recovery'?'3D animation':'0'+(i+1)}</span>
          <span class="circle">${icon('expand')}</span>
        </span>
        <span class="tileText"><strong>${name}</strong>${units(desc)}</span>
      </button>
     </article>`).join('')}
     <button class="circle tilePlay" aria-label="Play clip">${toggle}</button>
  </div>
  <div class="options" role="group" aria-label="Choose a feature">
    ${features.map(([,name],i)=>`<button aria-pressed="${!i}">${name}</button>`).join('')}
  </div>
  <div class="liveHead">
    <h3>Hop-1 in action<span>.</span></h3>
    <div class="paging"><button class="circle prevReel" aria-label="Previous videos">${icon('arrow')}</button><button class="circle nextReel" aria-label="Next videos">${icon('arrow')}</button></div>
  </div>
  <div class="reels" role="region" aria-label="Field videos">
    ${reels.map(([file,place,title,info])=>`<button class="reel" data-file="./v16/${file}.mp4" data-info="${info}" aria-label="Play ${title}">
      <img src="./v16/${file}.webp" loading="lazy" alt="">
      <span class="circle">${icon('play')}</span>
      <small>${place}</small><strong>${title}</strong>
    </button>`).join('')}
  </div>
  <details class="gear">
    <summary>Four-button remote ${icon('plus')}</summary>
    <div class="handset">
      <img loading="lazy" width="2160" height="1216" src="./field/pilot.webp" alt="A pilot using the remote in a meadow">
      <dl>
        <div><dt>Fly / Hop</dt><dd>Switch between bouncing and flying.</dd></div>
        <div><dt>Flip</dt><dd>Press to flip in midair.</dd></div>
        <div><dt>Start / Land / Recover</dt><dd>Start the rotors, land or get back upright after a fall.</dd></div>
        <div><dt>Emergency Stop</dt><dd>Stop the rotors in an emergency.</dd></div>
      </dl>
    </div>
  </details>
  <details class="gear" id="battery">
    <summary>Batteries &amp; runtime ${icon('plus')}</summary>
    <div class="battery">
      <div class="packDemo">
        <button class="packArt" type="button" aria-label="Remove the battery" aria-describedby="packNote">
          <video muted playsinline preload="none" width="1200" height="960" data-file="./v17/battery.mp4" data-still="./v17/battery.webp" data-removed="./v17/battery-out.webp" aria-hidden="true"></video>
        </button>
        <div class="packControl">
          <input id="lift" type="range" min="0" max="100" step="2" value="0" aria-label="Battery removal" aria-describedby="packNote">
          <span class="grip">${icon('slide')}</span>
        </div>
        <label id="packNote" for="lift">Slide to remove the battery</label>
      </div>
      <div><h3>Swap batteries. Keep going.</h3>
      <p>Squeeze both side tabs and lift the battery straight up. Slide a fresh pack down into the slot until it locks in place.</p>
      <p>Both the 600&nbsp;mAh and 1200&nbsp;mAh batteries recharge via USB-C.</p>
      <p>With the 1200&nbsp;mAh pack, hop for up to <strong>60 minutes</strong> or fly for up to <strong>10 minutes</strong>.</p></div>
    </div>
  </details>
  <details id="specs">
    <summary>Full specifications ${icon('plus')}</summary>
    <dl>${specs.map(([term,def])=>`<div><dt>${term}</dt><dd>${units(def)}${term==='In the box'?'.<small>Camera not included. Final kit contents may change.</small>':''}</dd></div>`).join('')}</dl>
  </details>
 </div>
</section>
<section id="reserve">
  <img class="backdrop" src="./flight/03.webp" loading="lazy" alt="Hop-1 hovering over a sunset coastline">
  <div class="wrap">
    <h2>Reserve your <br>Hop-1<span>.</span></h2>
    <p>Lock in the <b>$${kit}</b> Standard Kit price with a refundable <b>$${deposit}&nbsp;deposit</b>.</p>
    <div class="reserveActions">
      ${cta}
      <button class="perksLink" type="button" aria-haspopup="dialog" aria-controls="perks">
        ${icon('gift')} Savings &amp; CES gift
      </button>
    </div>
  </div>
</section>
<section id="faq" class="wrap">
  <div><div class="kicker">Before you reserve</div><h2>FAQ<span>.</span></h2></div>
  <div>${faq.map(([q,a])=>`<details name="faq"><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}</div>
</section>
</main>
<footer>${brand}<span>Outdoor use · Ages 14+ · Follow local RC and drone regulations.</span><a href="#hero" aria-label="Back to top" class="circle">${icon('up')}</a></footer>
<aside hidden class="dock"><div><b>$${kit}</b>Founder price</div>${cta}</aside>
<dialog id="perks" aria-labelledby="perksTitle">${close}
  <h3 id="perksTitle">Founder benefits<span>.</span></h3>
  <dl>
    <div>
      <dt>${icon('tag')}$${discount} off any kit</dt>
      <dd>This discount brings the Standard Kit’s Kickstarter price down from $${kit + discount} to $${kit}.</dd>
    </div>
    <div>
      <dt>${icon('gift')}CES-exclusive gift</dt>
      <dd>Show your reservation confirmation at our CES booth to collect your carbon fiber pendant.</dd>
    </div>
    <div>
      <dt>${icon('refund')}Refundable $${deposit} deposit</dt>
      <dd>Request a full refund before the Kickstarter campaign ends. We’ll process it afterward.</dd>
    </div>
  </dl>
  ${cta}
</dialog>
<dialog id="film" aria-labelledby="movieTitle">${close}<video controls muted playsinline loop></video>
 <div class="filmText">
   <h3 id="movieTitle"></h3>
   <div class="angles" hidden role="group" aria-label="Camera view">
     <button type="button" aria-pressed="true" data-file="./v17/payload.mp4" data-still="./v17/payload.webp">External view</button>
     <button type="button" aria-pressed="false" data-file="./v17/pov.mp4" data-still="./v17/pov.webp">X6 view</button>
   </div>
   <p></p><small></small>
 </div>
</dialog>
</body></html>
`;
if (JSON.stringify([...html.matchAll(/<section id="([^"]+)"/g)].map(m=>m[1])) !== JSON.stringify(config.scenes)) throw Error('Section order');
for (const f of ['theme.css','element.js']) copyFileSync(f,'public/'+f);
const source = html+readFileSync('theme.css','utf8');
for (const [,file] of source.matchAll(/(?:="|url\()\.\/([^"\s)]+)/g)) {
  if (!existsSync('public/'+file.split('?')[0])) throw Error('Missing file '+file);
}
if (/50% off|US\$600|world.s first hopping/i.test(source)) throw Error('Stale promotion');
writeFileSync('public/index.html',html);
