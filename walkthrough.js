const editor = document.querySelector('.editor');
const screen = document.querySelector('.screen');
const drawing = document.querySelector('.drawing');
const artboard = document.querySelector('.artboard');
const layers = document.querySelector('.layer-list');
const caption = document.querySelector('.chapter-copy');
const playback = document.querySelector('.playback');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const sketchLines = [
  'M27 8 Q9 12 10 39 L11 839 Q11 863 33 864 L374 862 Q392 861 393 839 L391 33 Q390 10 371 9 Z',
  'M24 50 q18 -10 32 0 q17 -10 35 0 M260 48 q55 -9 114 -1',
  'M23 92 q62 -7 166 -1 M23 114 q74 -5 134 0',
  'M34 157 Q21 158 20 174 L20 194 Q20 207 35 208 L365 206 Q382 205 381 190 L381 172 Q378 157 365 157 Z M39 181 l129 -1 M303 164 l70 0 l0 35 l-70 0 Z',
  'M21 229 l77 0 l0 31 l-77 0 Z M106 229 l85 1 l0 30 l-85 0 Z M201 229 l84 0 l0 31 l-84 0 Z M293 229 l88 0 l0 31 l-88 0 Z',
  'M21 295 q72 -8 181 0 M21 315 l152 0',
  'M21 345 l172 0 l0 143 l-172 0 Z M21 433 l172 0 M41 448 l106 0 M41 467 l56 0',
  'M208 346 l173 -1 l0 143 l-173 0 Z M208 432 l173 -1 M223 449 l107 0 M223 468 l54 0',
  'M21 548 q83 -7 179 0 M21 568 l155 0',
  'M21 595 l172 0 l0 145 l-172 0 Z M21 682 l172 0 M41 700 l93 0 M41 719 l60 0',
  'M208 595 l173 0 l0 145 l-173 0 Z M208 682 l173 0 M223 701 l101 0 M223 721 l64 0',
  'M32 790 Q17 793 17 813 L17 827 Q18 846 41 847 L360 847 Q385 845 386 827 L384 811 Q382 790 361 791 Z M66 821 l17 0 M147 821 l18 0 M237 821 l18 0 M326 821 l18 0'
];

const svgNS = 'http://www.w3.org/2000/svg';
const strokes = sketchLines.map((shape, index) => {
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', shape);
  drawing.append(path);
  const length = path.getTotalLength();
  path.style.strokeDasharray = length;
  return { path, length, start: 300 + index * 480 };
});
const pencil = document.createElementNS(svgNS, 'circle');
pencil.setAttribute('r', '5');
pencil.setAttribute('fill', '#5a3fe0');
pencil.setAttribute('stroke', 'none');
drawing.append(pencil);

function carArt(tint, sky, tall) {
  const roof = tall ? 36 : 45;
  return `<svg viewBox="0 0 174 94" aria-hidden="true">
    <rect width="174" height="94" fill="${sky}"/>
    <circle cx="135" cy="23" r="13" fill="#ffffff91"/>
    <path d="M0 60 51 27 96 59 139 42 174 60V94H0Z" fill="#597d6e4d"/>
    <path d="M0 72h174v22H0Z" fill="#203d3530"/>
    <path d="M25 66 37 60 55 ${roof}H107L126 57 145 62 150 75H26Z" fill="${tint}"/>
    <path d="M48 59 59 ${roof + 4}H103L118 59Z" fill="#cfeeee"/>
    <circle cx="52" cy="76" r="8.5" fill="#172e28"/><circle cx="124" cy="76" r="8.5" fill="#172e28"/>
    <circle cx="52" cy="76" r="3.5" fill="white"/><circle cx="124" cy="76" r="3.5" fill="white"/>
  </svg>`;
}

function listing(name, detail, price, rating, tint, sky, tall) {
  return `${carArt(tint, sky, tall)}<div class="listing-copy"><h4>${name}</h4>
    <p>${detail}<span>★ ${rating}</span></p><strong>${price} / day</strong></div>`;
}

const pieces = [
  [9200, 'brand', 'Brand & location', 'roam. <span class="location">SAN FRANCISCO</span>'],
  [9650, 'headline', 'Headline', '<h4>Find your next ride</h4>'],
  [10150, 'intro-line', 'Subtitle', 'Local cars for whatever’s next.'],
  [10800, 'search', 'Search', 'Where are you headed? <strong>Search</strong>'],
  [11650, 'filters', 'Filter chips', '<span>All cars</span><span>Airport</span><span>Monthly</span><span>Electric</span>'],
  [12600, 'listing-heading', 'Popular near you', '<h4>Popular near you</h4><p>Available this week</p>'],
  [13550, 'listing', 'Bay Cruiser', listing('Bay Cruiser', 'Hybrid · 5 seats', '$58', '4.9', '#0d6150', '#bedccc', false)],
  [15450, 'listing right', 'Coastline SUV', listing('Coastline SUV', 'AWD · 5 seats', '$74', '4.8', '#ce6c4e', '#f5d6be', true)],
  [16500, 'listing-heading weekend', 'Weekend escapes', '<h4>Weekend escapes</h4><p>Room for the long way home</p>'],
  [17400, 'listing weekend', 'Vista Electric', listing('Vista Electric', 'Electric · 5 seats', '$66', '5.0', '#525f98', '#c5d8f1', false)],
  [18600, 'listing weekend right', 'Trail Wagon', listing('Trail Wagon', 'AWD · 7 seats', '$85', '4.9', '#8e6e44', '#eae0ba', true)],
  [19700, 'tabs', 'Bottom navigation', '<span>Explore</span><span>Saved</span><span>Trips</span><span>Profile</span>']
].map(([time, style, name, content]) => {
  const item = document.createElement('div');
  item.className = `piece ${style}`;
  item.innerHTML = content;
  artboard.append(item);
  const details = style === 'listing' ? [...item.querySelectorAll('.listing-copy > *')] : [];
  return { time, style, name, item, details };
});

const chapters = {
  sketch: ['Sketch', 'Rough out the search, filters, and listings with Pencil.'],
  build: ['Build', 'Turn the sketch into editable layers, from the first search field to the finished listings.']
};
const buildStart = 7600;
const buildEnd = 24700;
let elapsed = reducedMotion.matches ? buildEnd - 1 : 0;
let lastFrame;
let lastChapter;
let lastLayerCount = -1;
let captionTimer;
let paused = reducedMotion.matches;
let visible = false;

new ResizeObserver(() => {
  editor.style.setProperty('--editor-scale', screen.clientWidth / 1024);
}).observe(screen);

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
}, { threshold: .12 }).observe(screen);

function showChapter(chapter) {
  if (chapter === lastChapter) return;
  editor.dataset.chapter = chapter;
  const [title, description] = chapters[chapter];
  const replace = () => {
    caption.querySelector('h2').textContent = title;
    caption.querySelector('p').textContent = description;
    caption.classList.remove('is-changing');
  };
  clearTimeout(captionTimer);
  if (!lastChapter || reducedMotion.matches) replace();
  else {
    caption.classList.add('is-changing');
    captionTimer = setTimeout(replace, 220);
  }
  lastChapter = chapter;
}

function render(time) {
  const build = time >= buildStart;
  showChapter(build ? 'build' : 'sketch');
  editor.classList.toggle('is-finished', time >= 20500);
  let pencilPosition;
  for (const { path, length, start } of strokes) {
    const progress = Math.max(0, Math.min(1, (time - start) / 420));
    path.style.strokeDashoffset = length * (1 - progress);
    if (progress > 0 && progress < 1) pencilPosition = path.getPointAtLength(length * progress);
  }
  pencil.style.visibility = pencilPosition ? 'visible' : 'hidden';
  if (pencilPosition) {
    pencil.setAttribute('cx', pencilPosition.x);
    pencil.setAttribute('cy', pencilPosition.y);
  }
  artboard.classList.toggle('is-live', time >= 8550);

  const shown = [];
  for (const { time: start, item, name, style, details } of pieces) {
    const progress = Math.max(0, Math.min(1, (time - start) / 375));
    item.style.opacity = progress;
    const distance = style.includes('right') ? -(1 - progress) * 55 : 0;
    item.style.transform = `translate(${distance}px, ${(1 - progress) * 9}px)`;
    details.forEach((detail, index) => {
      detail.style.opacity = Math.max(0, Math.min(1, (time - start - 300 - index * 200) / 200));
    });
    if (progress > 0) shown.push(name);
  }
  if (shown.length !== lastLayerCount) {
    layers.replaceChildren(...['#  Roam screen', ...shown.reverse()].map(name => {
      const row = document.createElement('div');
      row.textContent = name;
      return row;
    }));
    lastLayerCount = shown.length;
  }
}

function tick(now) {
  if (lastFrame !== undefined && visible && !paused && !document.hidden) {
    elapsed = (elapsed + Math.min(now - lastFrame, 50)) % buildEnd;
    render(elapsed);
  }
  lastFrame = now;
  requestAnimationFrame(tick);
}

function updateButton() {
  playback.textContent = paused ? 'Play walkthrough' : 'Pause walkthrough';
}

playback.addEventListener('click', () => {
  if (paused && elapsed >= buildEnd - 1) elapsed = 0;
  paused = !paused;
  updateButton();
});

render(elapsed);
updateButton();
requestAnimationFrame(tick);
