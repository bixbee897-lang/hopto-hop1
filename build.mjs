import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';

const config = JSON.parse(readFileSync('project.json', 'utf8'));
const { kit, discount, deposit, launch } = config.offer;
const { features, specs } = config;
if (config.mode !== 'preview' || features.length !== 6) throw Error('Expected six features and preview mode.');
const faq = [
  [`What does the $${deposit} deposit cover?`,`The deposit reserves access to founder pricing. The Standard Kit founder price is $${kit}. We haven’t confirmed whether the $${deposit} will count toward your purchase.`],
  [`Is the $${deposit} deposit refundable?`,'Yes, the deposit is fully refundable. We’re finalizing the refund period and request process.'],
  [`Can I get $${discount} off the $${kit} Standard Kit?`,`The $${discount} discount applies to any bundle. We haven’t confirmed whether you can combine it with the Standard Kit founder price.`],
  ['Who can claim the CES gift?','The commemorative gift is exclusive to CES. Eligibility and pickup details haven’t been announced yet.'],
  ['When will Hop-1 launch and ship?',`We plan to launch on Kickstarter in ${launch}. Shipping dates haven’t been announced yet.`]
];
const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7', down:'M12 4v16m-7-7 7 7 7-7',
  ne:'M5 19 19 5M6 5h13v13', up:'M12 20V4m-7 7 7-7 7 7', close:'m5 5 14 14M5 19 19 5',
  slide:'M3 12h18M8 7l-5 5 5 5m8-10 5 5-5 5',
  play:'M7 4v16l13-8z', pause:'M8 5v14M16 5v14', plus:'M5 12h14M12 5v14',
  expand:'M14 4h6v6M20 4l-6 6M10 20H4v-6m0 6 6-6',
  cube:'M12 2 2.5 7v10l9.5 5 9.5-5V7zM2.5 7l9.5 5 9.5-5M12 12v10',
  gift:'M2 9h20v4H2zM4 13v8h16v-8M12 9v12m0-12c-11 0-7-13 0 0 7-13 11 0 0 0Z',
  tag:'M3 3h9l10 10-9 9L3 12z M8 7a1 1 0 1 0 .1 0',
  check:'m4 12 5 5L20 6'
};
function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const brand = `<a class="brand" href="#hero" aria-label="HopTo home"><img src="./media/symbol.png" width="36" height="35" alt="">HopTo</a>`;
const toggle = icon('play')+icon('pause');
const cta = `<button class="cta" data-reserve>Reserve for $${deposit} ${icon('ne')}</button>`;
const close = `<button class="circle dismiss" aria-label="Close" type="button">${icon('close')}</button>`;
const offers = `<dl class="offers">
  <div><dt>Founder price<small>Standard Kit</small></dt><dd>$${kit}</dd></div>
  <div><dt>Any bundle</dt><dd>$${discount} off</dd></div>
  <div><dt>Refundable deposit</dt><dd>$${deposit}</dd></div>
</dl>`;
const slides = [['concept','Hop-1 concept'],['ascent','Gravel trail'],['skyline','City flight']];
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
<title>Meet Hop-1 | HopTo — Founder Preview</title>
<meta name="description" content="Meet Hop-1, the hopping robot that flies. Explore six features and see how the fully refundable $${deposit} deposit works.">
<link rel="icon" href="./media/symbol.png">
<link rel="preload" as="image" href="./ground/mars.webp" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" href="./fonts/InterTight-600-normal.woff2" crossorigin>
<link rel="stylesheet" href="./theme.css"><script src="./element.js" defer></script>
</head>
<body>
<main>
<section id="hero" aria-label="Meet Hop-1">
  <div class="cinema" aria-hidden="true">
    <img class="shot concept current" src="./ground/mars.webp" fetchpriority="high" alt="">
    <div class="footage">
      ${slides.slice(1).map(([key])=>`<video class="shot" muted playsinline preload="none" data-file="./v15/${key}.mp4" data-still="./v15/${key}.webp" data-mobile-file="./v16/${key}-mobile.mp4" data-mobile-still="./v16/${key}-mobile.webp"></video>`).join('')}
    </div>
  </div>
  <header>
    ${brand}
    <button class="topCta" data-reserve>Reserve now ${icon('ne')}</button>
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
<section id="overview">
 <div class="assemblyTrack" data-renderer="./v16/assembly.js">
 <div class="assemblyPanel wrap">
  <div class="productTrack">
  <div class="product">
    <div class="diagram" role="img" aria-label="Hop-1 with a removable battery, four rotors and a telescopic leg">
      <div class="model"><span class="key rotor">Rotor assembly</span><span class="key leg">Telescopic leg</span></div>
      <img loading="lazy" src="./media/hop-1.webp" alt="Hop-1 with four rotors and a telescopic leg">
      <img loading="lazy" src="./media/inside.webp" alt="Separated view of the leg, battery and body" aria-hidden="true">
    </div>
    <div class="modelControls"><button id="parts" aria-pressed="false">${icon('cube')} <span>Exploded view</span></button>
    </div>
  </div>
  </div>
  <div class="story">
    <div class="kicker">What is <span>Hop-1?</span></div>
    <h2>One leg. <br>Four rotors<span>.</span></h2>
    <p>Hop-1’s telescopic leg recovers energy on landing to keep it hopping. Steer over uneven ground with the remote or press a button to fly.</p>
    <p class="research">Built on Hopcopter research published in <em>Science Robotics</em> in 2024.</p>
    <dl class="stats">
    <div><dt>Energy recovery</dt><dd>90<small>%</small></dd></div>
    <div><dt>Hop height</dt><dd>2<small>m</small></dd></div>
    <div><dt>Hopping time</dt><dd>60<small>min</small></dd></div>
    </dl>
    <p class="caption">Maximum values shown. Hopping time is based on the 1200&nbsp;mAh battery.</p>
  </div>
 </div>
 </div>
</section>
<section id="explore">
 <div class="wrap">
  <div class="sectionHead"><h2>Explore Hop-1<span>.</span></h2><p>Six ways to play.</p></div>
  <div class="gallery">
    ${features.map(([key,name,desc],i)=>`<article data-info="${features[i][3]}" data-detail="${units(features[i][4])}" class="tile${i===0?' chosen':''}">
      <video playsinline muted loop preload="none" data-still="./v15/${key}.webp" data-file="./v15/${key}.mp4" aria-hidden="true"></video>
      <button class="enlarge" aria-label="Watch ${name}">
        <span class="type">${[2,3].includes(i)?'3D animation':'0'+(i+1)}</span>
        <span class="circle">${icon('expand')}</span>
        <span class="tileText"><strong>${name}</strong>${desc}</span>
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
        <button class="packArt" type="button" aria-label="Lift the battery pack" aria-describedby="packNote">
          <span class="packScene" aria-hidden="true">
            <img loading="lazy" width="2160" height="1216" src="./field/widepack.webp" draggable="false" alt="">
            <span class="socket"></span>
            <span class="cartridge">
              <span class="packBody"></span>
              <img class="packTop" loading="lazy" width="2160" height="1216" src="./field/widepack.webp" draggable="false" alt="">
              <span class="packTag">Battery pack</span>
            </span>
          </span>
        </button>
        <div class="packControl">
          <input id="lift" type="range" min="0" max="100" value="0" aria-label="Battery lift illustration" aria-describedby="packNote">
          <span class="grip">${icon('slide')}</span>
        </div>
        <label id="packNote" for="lift">Slide to reveal the battery</label>
      </div>
      <div><h3>Swap batteries. Keep going.</h3>
      <p>Swap the battery on top of Hop-1 for a fresh pack. Both the 600&nbsp;mAh and 1200&nbsp;mAh batteries recharge via USB-C.</p>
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
    <p>A fully refundable <b>$${deposit} deposit</b> reserves founder access ahead of our Kickstarter launch.</p>
    <ul>
      <li>${icon('cube')}<b>$${kit}</b> Standard Kit founder price</li>
      <li>${icon('tag')}<b>$${discount} off</b> any bundle</li>
      <li>${icon('gift')}<span><b>CES-exclusive gift</b><small>Eligibility and pickup details pending.</small></span></li>
    </ul>
    ${cta}
  </div>
</section>
<section id="faq" class="wrap">
  <div><div class="kicker">Before you reserve</div><h2>FAQ<span>.</span></h2></div>
  <div>${faq.map(([q,a])=>`<details name="faq"><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}</div>
</section>
</main>
<footer>${brand}<span>Outdoor use · Ages 14+ · Follow local RC and drone regulations.</span><a href="#hero" aria-label="Back to top" class="circle">${icon('up')}</a></footer>
<aside hidden class="dock"><div><b>$${kit}</b>Founder price</div>${cta}</aside>
<dialog id="film" aria-labelledby="movieTitle">${close}<video controls muted playsinline loop></video>
 <div class="filmText"><h3 id="movieTitle"></h3><p></p><small></small></div>
</dialog>
<dialog id="checkout" aria-labelledby="bookTitle">${close}
  <div class="kicker">Reservation preview</div>
  <h3 id="bookTitle">Reserve your Hop-1</h3>
  <p class="warning">Demo only. No email is saved or sent. No payment will be taken.</p>
  <form method="dialog" autocomplete="off">
    <div data-step="1">
      <label for="email">Email address</label>
      <input id="email" type="email" required autocomplete="off" placeholder="you@example.com" maxlength="254">
      <button class="cta" type="submit">Review reservation ${icon('arrow')}</button>
    </div>
    <div data-step="2" hidden>
      <div class="line"><span>Contact</span><b id="contact"></b></div>
      <div class="line"><span>Standard Kit founder price</span><b>$${kit}</b></div>
      <div class="line"><span>Refundable deposit</span><b>$${deposit}</b></div>
      <button class="cta" type="submit">Simulate $${deposit} deposit ${icon('arrow')}</button>
      <button type="button" class="edit">Edit email</button>
    </div>
    <div data-step="3" hidden>
      <p>You’ve finished the preview. No reservation was made.</p>
      <button class="cta" type="submit">Done ${icon('check')}</button>
    </div>
  </form>
</dialog>
</body></html>
`;
if (JSON.stringify([...html.matchAll(/<section id="([^"]+)"/g)].map(m=>m[1])) !== JSON.stringify(config.scenes)) throw Error('Section order');
for (const f of ['theme.css','element.js']) copyFileSync(f,'public/'+f);
const source = html+readFileSync('theme.css','utf8');
for (const [,file] of source.matchAll(/(?:="|url\()\.\/([^"\s)]+)/g)) {
  if (!existsSync('public/'+file)) throw Error('Missing file '+file);
}
if (/50% off|US\$600|world.s first hopping/i.test(source)) throw Error('Stale promotion');
writeFileSync('public/index.html',html);
