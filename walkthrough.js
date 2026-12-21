// Scripted Graphite walkthrough: a blank canvas, a Pencil sketch of the Roam screen, then the
// screen built layer by layer with the editor's own controls (tools, menus, inspector fields).
// The editor chrome is laid out in iPad Pro 13" landscape points and uses glyphs captured from
// the app, so it matches the native UI.
(() => {
const ASSET = 'walkthrough/';
const editor = document.getElementById('editor');
const screenEl = document.querySelector('.screen');
const caption = document.querySelector('.chapter-copy');
const STEPPED = editor.dataset.flow === 'steps';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 0.68;          // < 1 plays faster
// Every glyph is a 2× capture from the app, so half its pixel size is its size in points.
const SIZES = {};
const img = (name, cls = '') => `<img class="${cls}" src="${ASSET}${name}.png" alt=""${SIZES[name] ? ` style="width:${SIZES[name] / 2}px"` : ''}>`;
const ASSETS = ['flow-down-on', 'flow-right', 'flow-wrap', 'gap-ic', 'padding-ic', 'status-right', 'shape-assist', 'dtb-colors', 'ic-ink', 'kit-plus', 'plus-circle', 'resize-ic', 'fill-image', 'fill-remove', 'chev-right',
  'mi-car', 'mi-planner', 'mi-sketch', 'mi-gear', 'mi-photo', 'mi-import', 'mi-layers', 'mi-insp', 'mi-ruler', 'mi-help', 'mode-design-on', 'mode-design-off', 'mode-draw-on', 'mode-draw-off', 'undo-redo', 'ellipsis',
  'tool-select-off', 'tool-frame-off', 'tool-rect', 'tool-ellipse', 'tool-pen', 'tool-text', 'panel-toggle', 'search-icon', 'ic-frame', 'ic-text', 'ic-rect',
  'ic-ellipse', 'ic-path', 'align-row', 'link', 'component', 'eye', 'contrast', 'plus', 'minus', 'radius-ic', 'smoothing-ic', 'eye-white', 'float-dup',
  'float-comp', 'float-more', 'float-radius', 'text-bar-icons', 'done-check', 'typeset-ic', 'text-align-more'];
const preload = Promise.all(ASSETS.map(name => new Promise(resolve => {
  const i = new Image();
  i.onload = () => { SIZES[name] = i.naturalWidth; resolve(); };
  i.onerror = resolve;
  i.src = `${ASSET}${name}.png`;
})));

// ---------------------------------------------------------------- clock (pauses off-screen)
let clock = 0, lastFrame, visible = false;
const timers = [], tweens = [];
class Abort extends Error {}
const wait = ms => new Promise((resolve, reject) => timers.push({ at: clock + ms * SPEED, resolve, reject }));
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const tween = (ms, fn, curve = ease) => new Promise((resolve, reject) => tweens.push({ start: clock, ms: ms * SPEED, fn, curve, resolve, reject }));
// Cancels every pending wait and tween; the running script unwinds with an Abort.
function abortAll() { const e = new Abort(); timers.splice(0).forEach(t => t.reject(e)); tweens.splice(0).forEach(t => t.reject(e)); }
function frame(now) {
  if (lastFrame !== undefined && visible && !document.hidden) {
    clock += Math.min(now - lastFrame, 50);
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i], p = Math.min(1, (clock - t.start) / t.ms);
      t.fn(t.curve(p), p);
      if (p >= 1) { tweens.splice(i, 1); t.resolve(); }
    }
    for (let i = timers.length - 1; i >= 0; i--) if (clock >= timers[i].at) timers.splice(i, 1)[0].resolve();
  }
  lastFrame = now;
  requestAnimationFrame(frame);
}
new ResizeObserver(() => editor.style.setProperty('--editor-scale', screenEl.clientWidth / 1376)).observe(screenEl);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .1 }).observe(screenEl);

// ---------------------------------------------------------------- chrome
const CAM = { x: 300, y: 140, s: .78 };
const buildChrome = () => { editor.innerHTML = `
  <div class="canvas"><div class="world"></div><svg class="ink" viewBox="0 0 1376 1032"><g></g></svg><div class="overlay"></div></div>
  <div class="status"><div><span>9.41</span><span>Sun 20. Dec</span></div>${img('status-right')}</div>
  <div class="doc-title"><b>Roam</b><div class="page-pill">Page 1 <i class="chev"></i></div></div>
  <div class="modes pill-surface"><span data-ui="design">${img('mode-design-off', 'design')}</span><span data-ui="draw">${img('mode-draw-on', 'draw')}</span></div>
  <div class="viewport pill-surface">${img('undo-redo', 'undo')}<div class="zoom">78% <i class="chev"></i></div><span data-ui="topmore">${img('ellipsis', 'more')}</span></div>
  ${img('shape-assist', 'shape-assist')}
  <div class="dtb">${DRAW_TOOLS.map(([name, x]) => `<img class="tl" data-dt="${name}" src="${ASSET}tool-${name}.png" alt="" style="left:${x}px">`).join('')}${img('dtb-colors', 'colors')}</div>
  <aside class="panel layers"><div class="panel-head"><span class="tab on" data-ui="tab-layers">Layers</span><span class="tab" data-ui="tab-assets">Assets</span>${img('panel-toggle')}</div>
    <div class="assets"></div>
    <div class="search">${img('search-icon')}Search layers</div>
    <div class="page-row">Page<span>Page 1 <i class="chev"></i></span></div>
    <div class="layer-clip"><div class="layer-list"></div></div></aside>
  <aside class="panel inspector"><div class="panel-head"><b>Design</b>${img('panel-toggle')}</div><div class="insp-clip"><div class="insp-body"></div></div></aside>
  <div class="tools pill-surface"></div>
  <div class="text-bar">${img('text-bar-icons')}</div><span data-ui="done">${img('done-check', 'done-check')}</span>
  <div class="touch"></div><div class="pencil"></div>`;
  const $ = s => editor.querySelector(s);
  world = $('.world'); inkLayer = $('.ink g'); overlay = $('.overlay'); layerList = $('.layer-list');
  inspBody = $('.insp-body'); toolsEl = $('.tools'); touch = $('.touch'); pencil = $('.pencil');
  layersPanel = $('.panel.layers'); assetsEl = $('.assets');
  world.style.transform = `translate(${CAM.x}px, ${CAM.y}px) scale(${CAM.s})`;
  inkLayer.setAttribute('transform', `translate(${CAM.x} ${CAM.y}) scale(${CAM.s})`);
};
let world, inkLayer, overlay, layerList, inspBody, toolsEl, touch, pencil, layersPanel, assetsEl;
// Draw toolbar artwork, centred at these x offsets in the pill (from the app's 44 pt tool slots).
const DRAW_TOOLS = [['pencil', 38.5], ['marker', 86], ['eraser', 135], ['lasso', 182.5]];

// ---------------------------------------------------------------- document model
const toScreen = (x, y) => ({ x: CAM.x + x * CAM.s, y: CAM.y + y * CAM.s });
function setCamera(x, y, s) {
  Object.assign(CAM, { x, y, s });
  world.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  inkLayer.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
  editor.querySelector('.zoom').firstChild.textContent = `${Math.round(s * 100)}% `;
}

let roots, sel, multi, focus, editing, menu, tool, toolGroupOpen, counters, floatVisible, lassoBounds, drawTool, panelTab;
class Node {
  constructor(kind, name, x, y, w, h, props = {}) {
    Object.assign(this, { kind, name, x, y, w, h, children: [], parent: null, fill: null, stroke: null, radius: 0, shadow: false }, props);
    this.el = document.createElement('div');
    this.el.className = `node ${kind}`;
    if (kind === 'vector') this.el.innerHTML = '<svg><polygon/></svg>';
  }
  get ax() { return this.x + (this.parent ? this.parent.ax : 0); }
  get ay() { return this.y + (this.parent ? this.parent.ay : 0); }
  apply() {
    const s = this.el.style;
    Object.assign(s, { left: this.x + 'px', top: this.y + 'px' });
    if (this.kind === 'text') {
      Object.assign(s, { fontSize: this.size + 'px', fontWeight: this.weight, color: '#' + this.fill, letterSpacing: this.tracking ? this.tracking * this.size / 100 + 'px' : '' });
      this.el.textContent = this.text || '\u200b';
      this.w = Math.round(this.el.offsetWidth); this.h = Math.round(this.el.offsetHeight);
      return;
    }
    Object.assign(s, { width: this.w + 'px', height: this.h + 'px', background: this.kind === 'vector' ? '' : (this.image ? `url(${ASSET}${this.image}) ${(this.focusX ?? .5) * 100}% ${(this.focusY ?? .5) * 100}% / ${this.zoom > 1 ? this.zoom * 100 + '% auto' : 'cover'} no-repeat, ` : '') + (this.fill ? '#' + this.fill : 'transparent'),
      borderRadius: this.kind === 'ellipse' ? '50%' : this.radius + 'px', border: this.stroke && this.kind !== 'vector' ? `${this.strokeW || 1}px solid #${this.stroke}` : '',
      boxShadow: this.shadow ? '0 8px 20px rgba(26,46,38,.16)' : '' });
    if (this.kind === 'vector') {
      const svg = this.el.firstChild, poly = svg.firstChild;
      svg.setAttribute('width', this.w); svg.setAttribute('height', this.h);
      poly.setAttribute('points', this.points.map(p => p.join(',')).join(' '));
      poly.setAttribute('fill', this.fill ? '#' + this.fill : 'none');
      poly.setAttribute('stroke', this.stroke ? '#' + this.stroke : 'none');
      poly.setAttribute('stroke-width', this.stroke ? 2 : 0);
    }
  }
}
function insert(node, parent) {
  node.parent = parent || null;
  (parent ? parent.children : roots).push(node);
  if (!node.ink) { (parent ? parent.el : world).append(node.el); node.apply(); }
  return node;
}
function remove(node) {
  const list = node.parent ? node.parent.children : roots;
  list.splice(list.indexOf(node), 1);
  node.el.remove();
}
function clone(node, parent = node.parent) {
  const copy = new Node(node.kind, node.name, node.x, node.y, node.w, node.h,
    { fill: node.fill, stroke: node.stroke, strokeW: node.strokeW, radius: node.radius, shadow: node.shadow, text: node.text,
      size: node.size, weight: node.weight, image: node.image, tracking: node.tracking, points: node.points && node.points.map(p => [...p]), named: node.named,
      al: node.al && { ...node.al, pad: [...node.al.pad] } });
  insert(copy, parent);
  node.children.forEach(child => clone(child, copy));
  return copy;
}
const nextName = kind => `${{ frame: 'Frame', rect: 'Rectangle', ellipse: 'Ellipse', vector: 'Vector' }[kind]} ${counters[kind] = (counters[kind] || 0) + 1}`;
const textNode = (str, x, y, parent) => insert(new Node('text', str, x, y, 0, 0, { text: str, size: 24, weight: 400, fill: '1A1A1F', tracking: 0 }), parent);

// ---------------------------------------------------------------- rendering
const ICON = { frame: 'ic-frame', rect: 'ic-rect', ellipse: 'ic-ellipse', vector: 'ic-path', text: 'ic-text' };
const KIND_GLYPH = { frame: '#', rect: '▭', ellipse: '◯', vector: '⌇', text: 'Aa' };
let layerScroll = 0;
function renderLayers() {
  const rows = [];
  const walk = (list, depth) => [...list].reverse().forEach(n => {
    rows.push({ n, depth });
    if (n.kind === 'frame') walk(n.children, depth + 1);
  });
  walk(roots, 0);
  layerList.innerHTML = rows.map(({ n, depth }, i) => {
    const pad = 4 + depth * 16;
    const guides = Array.from({ length: depth }, (_, d) => `<i class="guide" style="left:${4 + d * 16 + 9}px"></i>`).join('');
    const label = n === focus?.rename ? `<span class="name rename">${focus.buf}</span>` : `<span class="name">${n.kind === 'text' ? n.text : n.name}</span>`;
    const isSel = sel.includes(n);
    return `<div class="layer-row${depth === 0 && n.kind === 'frame' ? ' top' : ''}${isSel ? ' sel' : ''}" data-row="${i}" style="padding-left:${pad}px">${guides}
      <span class="tw">${n.kind === 'frame' ? '<i class="chev"></i>' : ''}</span><span class="ic">${img(n.ink ? 'ic-ink' : ICON[n.kind])}</span>${label}${img('eye-white', 'eye')}</div>`;
  }).join('');
  layerList._rows = rows;
  const selIndex = rows.findIndex(r => sel.includes(r.n));
  const maxVisible = 21;
  if (selIndex >= 0) {
    if (selIndex - layerScroll > maxVisible - 3) layerScroll = selIndex - maxVisible + 3;
    if (selIndex < layerScroll) layerScroll = Math.max(0, selIndex - 2);
  } else layerScroll = 0;
  layerList.style.transform = `translateY(${-layerScroll * 35}px)`;
}
const rowFor = n => layerList.querySelector(`[data-row="${layerList._rows.findIndex(r => r.n === n)}"]`);

const hex = h => h ? h.toUpperCase() : '';
function fld(key, content, cls = '') {
  const f = focus && focus.key === key;
  return `<div class="fld ${cls}${f ? ' focus' : ''}" data-key="${key}">${f ? `<span class="typed">${focus.buf}</span>` : content}</div>`;
}
const pair = (a, b) => `<div class="lbls"><div class="lbl">${a}</div><div class="lbl">${b}</div></div>`;
const swatchField = (key, color, cls = 'wide') => fld(key, `<span class="sw" style="background:#${color}"></span>${hex(color)}<span class="pct">100%</span>`, cls);
function geometry(n) {
  const inFrame = !!n.parent;
  return `<div class="sec first" style="border-top:1px solid #ececf0">
    <div class="lbl">Alignment</div><div class="row align-row">${img('align-row')}</div>
    <div class="lbl">Position</div><div class="row">${fld('x', `<span class="pre">X</span>${Math.round(n.x)}`)}${fld('y', `<span class="pre">Y</span>${Math.round(n.y)}`)}</div>
    <div class="lbl">Size</div><div class="row">${fld('w', `<span class="pre">W</span>${Math.round(n.w)}${n.al && !n.al.fixed ? '<span class="hug">Hug<i class="chev"></i></span>' : ''}`)}${fld('h', `<span class="pre">H</span>${Math.round(n.h)}${n.al && !n.al.fixed ? '<span class="hug">Hug<i class="chev"></i></span>' : ''}`)}${img('link', 'side-ic')}</div>
    ${inFrame ? `<div class="lbl">Constraints</div><div class="row">${fld('cx', 'Left<i class="chev"></i>', 'dd')}${fld('cy', 'Top<i class="chev"></i>', 'dd')}</div>` : ''}
  </div>`;
}
function textSection(n) {
  return `<div class="sec"><div class="sec-title">Text</div>
    <div class="lbl">Typeface</div>
    <div class="row">${fld('family', 'SF Pro<i class="chev"></i>', 'dd wide')}<span data-key="presets">${img('typeset-ic', 'typeset')}</span></div>
    <div class="row">${fld('weight', `${{ 400: 'Regular', 600: 'Semibold', 700: 'Bold' }[n.weight]}<i class="chev"></i>`, 'dd')}${fld('size', `${n.size}`, '')}</div>
    ${pair('Line height', 'Letter spacing')}
    <div class="row">${fld('lh', '<span class="ph">Auto</span>')}${fld('ls', `<span class="pre">A</span>${n.tracking}%`)}</div>
    <div class="row"><div class="text-align"><span><i></i></span><span><i></i></span><span><i></i></span><span><i></i></span></div></div>
  </div>`;
}
function autoLayoutSection(n) {
  const h = n.al.dir === 'h';
  const flow = (file, on) => `<span class="flow${on ? ' on' : ''}">${img(file)}</span>`;
  const dots = Array.from({ length: 9 }, (_, i) => `<i class="${i === (h ? 3 : 0) ? 'on' : ''}"></i>`).join('');
  return `<div class="sec al"><div class="sec-title">Auto layout ${img('minus')}</div>
    <div class="lbl">Flow</div><div class="row flows">${flow('flow-down-on', !h)}${flow('flow-right', h)}${flow('flow-wrap', false)}</div>
    <div class="row al-grid"><div><div class="lbl">Alignment</div><div class="pad${h ? ' h' : ''}">${dots}</div></div>
      <div><div class="lbl">Gap</div>${fld('gap', `${img('gap-ic', 'ri' + (h ? ' rot' : ''))}${n.al.gap}`, 'half')}<div class="fld half auto">Auto</div></div></div>
    <div class="lbl pad-title">Padding ${img('padding-ic')}</div>
    <div class="row">${fld('pl', `<span class="pre">L</span>${n.al.pad[0]}`, 'half')}${fld('pt', `<span class="pre">T</span>${n.al.pad[1]}`, 'half')}</div>
    <div class="row">${fld('pr', `<span class="pre">R</span>${n.al.pad[0]}`, 'half')}${fld('pb', `<span class="pre">B</span>${n.al.pad[1]}`, 'half')}</div>
  </div>`;
}
let inspScroll = 0;
function renderInspector() {
  let html;
  if (editing) {
    html = `<div class="sec first"><div class="sec-title">Text color</div><div class="row">${swatchField('textColor', editing.fill, 'full')}</div></div>${textSection(editing)}`;
  } else if (!sel.length) {
    html = `<div class="sec first"><div class="sec-title">Page</div><div class="row">${swatchField('page', 'FFFFFF', 'full')}</div></div>
      <div class="sec"><div class="sec-title">New path stroke</div><div class="row">${swatchField('pathStroke', '1F1F24', 'full')}</div>
      <div class="lbl">Weight</div><div class="row">${fld('weightPt', '2 pt', 'wide')}</div></div>
      <div class="sec collapsed">Export ${img('plus')}</div>`;
  } else {
    const n = sel[0];
    const head = sel.length > 1
      ? `<div class="sel-head"><span class="nm">${sel.length} layers</span></div>`
      : `<div class="sel-head"><span class="k">${KIND_GLYPH[n.kind]}</span><span class="nm">${n.kind === 'text' ? n.text : n.name}</span><i class="chev"></i><span class="r">${n.kind === 'frame' ? img('component') : ''}${img('ellipsis')}</span></div>`;
    const shape = n.kind !== 'text';
    html = head + geometry(n);
    if (n.kind === 'text') html += textSection(n);
    html += `<div class="sec"><div class="sec-title">Appearance<span class="icons">${img('contrast')}${img('eye')}</span></div>
      ${n.kind === 'rect' || n.kind === 'frame' ? `${pair('Radius', 'Smoothing')}<div class="row">${fld('radius', `${img('radius-ic', 'ri')}${n.radius}`)}${fld('smooth', '0%')}${img('smoothing-ic', 'side-ic')}</div>` : `<div class="lbl">Opacity</div><div class="row">${fld('opacity', '100%')}</div>`}</div>`;
    if (n.kind === 'text') html += `<div class="sec"><div class="sec-title">Text color</div><div class="row">${swatchField('fill', n.fill, 'full')}</div></div>`;
    else if (n.image) html += `<div class="sec"><div class="sec-title">Fill <span>${img('plus')}</span></div>
      <div class="img-row">${img('fill-image')}<span>Image</span><span class="r"><span class="lnk">Fill</span>${img('fill-remove')}</span></div>
      <div class="img-row crop"><span class="lnk">Crop Image</span>${img('chev-right')}</div>
      <div class="row">${swatchField('fill', n.fill)}${img('minus', 'side-ic')}</div></div>`;
    else html += n.fill
      ? `<div class="sec"><div class="sec-title">Fill <span data-key="addFill">${img('plus')}</span></div><div class="row">${swatchField('fill', n.fill)}<span data-key="removeFill">${img('minus', 'side-ic')}</span></div></div>`
      : `<div class="sec collapsed">Fill <span data-key="addFill">${img('plus')}</span></div>`;
    if (shape) html += n.stroke
      ? `<div class="sec"><div class="sec-title">Stroke <span>${img('plus')}</span></div><div class="row">${swatchField('stroke', n.stroke)}<span data-key="removeStroke">${img('minus', 'side-ic')}</span></div></div>`
      : `<div class="sec collapsed">Stroke <span data-key="addStroke">${img('plus')}</span></div>`;
    html += n.shadow
      ? `<div class="sec"><div class="sec-title">Effects ${img('plus')}</div><div class="row">${fld('fx', 'Drop shadow', 'wide')}</div></div>`
      : `<div class="sec collapsed">Effects ${img('plus')}</div>`;
    if (n.kind === 'frame') html += (n.al ? autoLayoutSection(n) : `<div class="sec collapsed">Auto layout ${img('plus')}</div>`) + `<div class="sec collapsed">Layout grid ${img('plus')}</div>`;
    html += `<div class="sec collapsed">Export ${img('plus')}</div>`;
  }
  inspBody.innerHTML = html;
  inspBody.style.transform = `translateY(${-inspScroll}px)`;
}
function renderTools() {
  const t = (name, file, on) => `<span class="tool${on ? ' on' : ''}" data-tool="${name}">${img(file)}</span>`;
  const shapes = toolGroupOpen
    ? `<span class="group">${t('rect', 'tool-rect', tool === 'rect')}${t('ellipse', 'tool-ellipse', tool === 'ellipse')}</span>`
    : t('rect', 'tool-rect', tool === 'rect' || tool === 'ellipse');
  toolsEl.innerHTML = t('select', 'tool-select-off', tool === 'select') + t('frame', 'tool-frame-off', tool === 'frame') + shapes
    + t('pen', 'tool-pen', tool === 'pen') + t('text', 'tool-text', tool === 'text');
}
function renderOverlay(extra = '') {
  let html = '';
  roots.filter(n => n.kind === 'frame' && n.el.style.visibility !== 'hidden').forEach(f => {
    const p = toScreen(f.ax, f.ay);
    html += `<div class="frame-label" style="left:${p.x}px;top:${p.y - 18}px">${f.name}</div>`;
  });
  if (!editing) sel.forEach(n => {
    const p = toScreen(n.ax, n.ay), w = n.w * CAM.s, h = n.h * CAM.s;
    html += `<div class="sel-box" style="left:${p.x}px;top:${p.y}px;width:${w}px;height:${h}px"><i></i><i></i><i></i><i></i></div>`;
    if (sel.length === 1) html += `<div class="size-badge" style="left:${p.x + w / 2}px;top:${p.y + h + 8}px">${Math.round(n.w)} × ${Math.round(n.h)}</div>`;
  });
  if (sel.length && floatVisible && !editing) {
    const n = sel[0];
    const x0 = Math.min(...sel.map(k => k.ax)), y0 = Math.min(...sel.map(k => k.ay));
    const x1 = Math.max(...sel.map(k => k.ax + k.w)), y1 = Math.max(...sel.map(k => k.ay + k.h));
    const p = toScreen(x0, y0), w = (x1 - x0) * CAM.s;
    const above = p.y - 56 > 96;
    const top = above ? p.y - 56 : p.y + (y1 - y0) * CAM.s + 34;
    const radius = n.kind === 'rect' || n.kind === 'frame';
    html += `<div class="float-bar pill-surface" style="left:${p.x + w / 2}px;top:${top}px">
      <span class="swatch" style="background:${n.fill ? '#' + n.fill : '#fff'}"></span>
      ${radius && sel.length === 1 ? `<span class="radius" data-ui="radius">${img('float-radius')}${n.radius}</span><span class="sep"></span>` : ''}
      <span class="btn" data-ui="duplicate">${img('float-dup')}</span>${n.kind === 'frame' ? `<span class="btn">${img('float-comp')}</span>` : ''}
      <span class="btn more" data-ui="more">${img('float-more')}</span></div>`;
  }
  if (lassoBounds) {
    const [x0, y0, x1, y1] = lassoBounds, p = toScreen(x0, y0);
    html += `<div class="sel-box" style="left:${p.x}px;top:${p.y}px;width:${(x1 - x0) * CAM.s}px;height:${(y1 - y0) * CAM.s}px"><i></i><i></i><i></i><i></i></div>`;
  }
  if (editing) {
    const p = toScreen(editing.ax, editing.ay);
    const w = Math.max(editing.w, 4) * CAM.s, h = editing.h * CAM.s;
    html += `<div class="edit-box" style="left:${p.x - 3}px;top:${p.y - 2}px;width:${w + 6}px;height:${h + 4}px"></div>
      <div class="caret" style="left:${p.x + w}px;top:${p.y + 2}px;height:${h - 4}px"></div>`;
  }
  overlay.innerHTML = html + extra;
}
function renderAll() { renderLayers(); renderInspector(); renderTools(); renderOverlay(); }

// ---------------------------------------------------------------- input indicators
function center(el) {
  const r = el.getBoundingClientRect(), e = editor.getBoundingClientRect(), k = e.width / 1376;
  return { x: (r.left + r.width / 2 - e.left) / k, y: (r.top + r.height / 2 - e.top) / k };
}
const place = (el, p) => { el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; };
async function tap(p, { long = false, after } = {}) {
  place(touch, p);
  touch.classList.add('down');
  await wait(70);
  touch.classList.add('press');
  await wait(long ? 560 : 90);
  touch.classList.remove('press');
  after && after();
  await wait(60);
  touch.classList.remove('down');
  await wait(100);
}
const tapEl = (el, opts) => tap(center(el), opts);
const ui = key => editor.querySelector(`[data-ui="${key}"]`);
const fieldEl = key => inspBody.querySelector(`[data-key="${key}"]`);
async function doubleTap(p, after) {
  place(touch, p);
  for (let i = 0; i < 2; i++) {
    touch.classList.add('down', 'press'); await wait(80);
    touch.classList.remove('press'); await wait(70);
  }
  after && after();
  touch.classList.remove('down'); await wait(160);
}
async function drag(a, b, ms, onMove) {
  place(touch, a);
  touch.classList.add('down', 'press');
  await wait(110);
  await tween(ms, t => {
    const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    place(touch, p);
    onMove(t, p);
  });
  await wait(90);
  touch.classList.remove('press', 'down');
  await wait(120);
}
async function typeInto(str, onChange, start = '') {
  let buf = start;
  for (const ch of str) {
    buf += ch;
    onChange(buf);
    await wait(34 + (ch === ' ' ? 24 : 0));
  }
  await wait(140);
}

// ---------------------------------------------------------------- menus
function openMenu(items, { left, top, bottom, origin }) {
  const m = document.createElement('div');
  m.className = 'menu';
  m.style.left = left + 'px';
  if (top !== undefined) m.style.top = top + 'px';
  if (bottom !== undefined) m.style.bottom = (1032 - bottom) + 'px';
  m.style.setProperty('--origin', origin || '50% 100%');
  m.innerHTML = items.map(it => it === '-' ? '<div class="div"></div>'
    : `<div class="mi${it.danger ? ' danger' : ''}" data-mi="${it.label}"><span>${it.label}</span>${it.sub ? '<i class="chev"></i>' : ''}</div>`).join('');
  editor.append(m);
  return m;
}
async function pickMenu(m, label, close = true) {
  await wait(300);
  const row = m.querySelector(`[data-mi="${label}"]`);
  await tapEl(row, { after: () => row.classList.add('active') });
  if (close) { await wait(120); m.remove(); }
}
function closeMenus() { editor.querySelectorAll('.menu').forEach(m => m.remove()); }

// ---------------------------------------------------------------- editor actions
function select(nodes, { float = true } = {}) {
  const next = nodes ? [].concat(nodes) : [];
  if (next.length !== sel.length || next.some((n, i) => n !== sel[i])) inspScroll = 0;
  sel = next;
  floatVisible = float;
  focus = null;
  renderAll();
}
async function chooseTool(name) {
  if (name === 'ellipse') {
    if (!toolGroupOpen) await chooseTool('rect');
    await wait(140);
    await tapEl(toolsEl.querySelector('[data-tool="ellipse"]'), { after: () => { tool = 'ellipse'; renderTools(); } });
    return;
  }
  await tapEl(toolsEl.querySelector(`[data-tool="${name}"]`), { after: () => {
    tool = name; toolGroupOpen = name === 'rect'; sel = []; renderAll();
  } });
  await wait(120);
}
function resetTool() { tool = 'select'; toolGroupOpen = false; renderTools(); }
async function field(key, value, applyValue) {
  const el = fieldEl(key);
  await tapEl(el, { after: () => { focus = { key, buf: '' }; renderInspector(); } });
  await typeInto(String(value), buf => { focus.buf = buf; renderInspector(); });
  focus = null;
  applyValue(value);
  renderAll();
  await wait(160);
}
const setFill = (n, h) => field(n.kind === 'text' && !editing ? 'fill' : 'fill', h, () => { n.fill = h; n.apply(); });
async function drawShape(kind, parent, x, y, w, h, props = {}) {
  await chooseTool(kind);
  const a = toScreen(parent.ax + x, parent.ay + y);
  const b = toScreen(parent.ax + x + w, parent.ay + y + h);
  const n = insert(new Node(kind, nextName(kind), x, y, 1, 1, { fill: 'D9D9D9', ...props }), parent);
  sel = [n]; floatVisible = false;
  renderLayers(); renderInspector();
  await drag(a, b, 420 + Math.min(420, (w + h) * .6), t => {
    n.w = Math.max(1, Math.round(w * t)); n.h = Math.max(1, Math.round(h * t)); n.apply();
    renderOverlay(); renderInspector();
  });
  resetTool();
  select(n);
  await wait(200);
  return n;
}
async function addText(parent, x, y, str, { preset, color, weight } = {}) {
  await chooseTool('text');
  const n = textNode('', x, y, parent);
  await tap(toScreen(parent.ax + x + 4, parent.ay + y + 12), { after: () => {
    editing = n; sel = []; editor.classList.add('editing'); renderAll();
  } });
  await typeInto(str, buf => { n.text = buf; n.name = buf; n.apply(); renderOverlay(); renderLayers(); });
  if (preset) await applyPreset(n, preset);
  if (weight) await applyWeight(n, weight);
  if (color) await field('textColor', color, () => { n.fill = color; n.apply(); });
  await tapEl(ui('done'), { after: () => {
    editing = null; editor.classList.remove('editing'); resetTool(); select(n);
  } });
  await wait(220);
  return n;
}
const PRESETS = { Display: [34, 700, -2], Title: [24, 600, -1], Body: [16, 400, 0], Label: [13, 600, 1] };
async function applyPreset(n, name) {
  const icon = fieldEl('presets');
  let m;
  await tapEl(icon, { after: () => {
    const c = center(icon);
    m = openMenu(Object.keys(PRESETS).map(label => ({ label })), { left: c.x - 190, top: c.y + 22, origin: '90% 0' });
  } });
  await pickMenu(m, name);
  [n.size, n.weight, n.tracking] = PRESETS[name];
  n.apply(); renderAll();
  await wait(160);
}
async function applyWeight(n, weight) {
  const el = fieldEl('weight');
  let m;
  await tapEl(el, { after: () => {
    const c = center(el);
    m = openMenu(['Regular', 'Medium', 'Semibold', 'Bold'].map(label => ({ label })), { left: c.x - 50, top: c.y + 22, origin: '30% 0' });
  } });
  await pickMenu(m, weight);
  n.weight = { Regular: 400, Medium: 500, Semibold: 600, Bold: 700 }[weight];
  n.apply(); renderAll();
  await wait(140);
}
async function setRadius(n, value) {
  const el = ui('radius');
  let m;
  await tapEl(el, { after: () => {
    const c = center(el);
    m = openMenu([0, 4, 8, 12, 16, 24, 32, 48].map(v => ({ label: String(v) })), { left: c.x - 30, top: c.y + 26, origin: '20% 0' });
    m.style.minWidth = '110px';
  } });
  await pickMenu(m, String(value));
  n.radius = value; n.apply(); renderAll();
  await wait(160);
}
async function moreAction(label, apply) {
  const el = ui('more');
  let m;
  await tapEl(el, { after: () => {
    const c = center(el);
    m = openMenu([{ label: 'Apply Card Style' }, { label: 'Add auto layout (⇧A)' }, { label: 'Select multiple (or hold ⇧)' }, '-', { label: 'Delete (⌫)', danger: true }],
      { left: c.x - 40, top: c.y + 26, origin: '10% 0' });
  } });
  await pickMenu(m, label);
  apply(); renderAll();
  await wait(220);
}
async function duplicateAndMove(dx, dy) {
  const originals = [...sel];
  let copies;
  await tapEl(ui('duplicate'), { after: () => { copies = originals.map(n => clone(n)); select(copies); } });
  await wait(200);
  const n = copies[0];
  const start = toScreen(n.ax + n.w / 2, n.ay + n.h / 2);
  const ox = copies.map(c => [c.x, c.y]);
  floatVisible = false;
  await drag(start, { x: start.x + dx * CAM.s, y: start.y + dy * CAM.s }, 520, t => {
    copies.forEach((c, i) => { c.x = Math.round(ox[i][0] + dx * t); c.y = Math.round(ox[i][1] + dy * t); c.apply(); });
    renderOverlay(); renderInspector();
  });
  select(copies);
  await wait(200);
  return copies;
}
async function retype(n, str) {
  await doubleTap(toScreen(n.ax + n.w / 2, n.ay + n.h / 2), () => {
    editing = n; sel = []; editor.classList.add('editing'); renderAll();
  });
  await typeInto(str, buf => { n.text = buf; n.name = buf; n.apply(); reflow(n); renderOverlay(); renderLayers(); });
  await tapEl(ui('done'), { after: () => { editing = null; editor.classList.remove('editing'); select(n); } });
  await wait(160);
}
async function deepSelect(n, yFraction = .5) {
  await doubleTap(toScreen(n.ax + n.w / 2, n.ay + n.h * yFraction), () => select(n));
  await wait(160);
}
async function penShape(parent, points, name) {
  await chooseTool('pen');
  const pts = [];
  const draft = () => {
    const sp = pts.map(p => toScreen(parent.ax + p[0], parent.ay + p[1]));
    return `<svg class="pen-line"><polyline points="${sp.map(p => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="#6a58f0" stroke-width="1.5"/></svg>`
      + sp.map(p => `<i class="pen-dot" style="left:${p.x}px;top:${p.y}px"></i>`).join('');
  };
  for (const p of [...points, points[0]]) {
    await tap(toScreen(parent.ax + p[0], parent.ay + p[1]), { after: () => { pts.push(p); renderOverlay(draft()); } });
    await wait(30);
  }
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const n = insert(new Node('vector', name || nextName('vector'), x, y, Math.max(...xs) - x, Math.max(...ys) - y,
    { stroke: '1F1F24', points: points.map(p => [p[0] - x, p[1] - y]) }), parent);
  resetTool();
  select(n);
  await wait(220);
  return n;
}
async function addFillTo(n, color) {
  await tapEl(fieldEl('addFill'), { after: () => { n.fill = 'D9D9D9'; n.apply(); renderAll(); } });
  await wait(120);
  await field('fill', color, () => { n.fill = color; n.apply(); });
}
async function removeStroke(n) {
  await tapEl(fieldEl('removeStroke'), { after: () => { n.stroke = null; n.apply(); renderAll(); } });
  await wait(140);
}
async function tapSelect(n) {
  await tap(toScreen(n.ax + n.w / 2, n.ay + n.h / 2), { after: () => select(n) });
  await wait(140);
}

// ---------------------------------------------------------------- chapter caption
const CHAPTERS = {
  draw: ['Sketch', 'Rough out the search, filters, and listings with Pencil.'],
  design: ['Build', 'Switch to Design and build the screen layer by layer with frames, shapes, and text.']
};
let captionTimer, captionChapter;
function showChapter(mode) {
  editor.dataset.mode = mode;
  if (STEPPED) return;
  const chapter = CHAPTERS[mode];
  if (captionChapter === mode) return;
  const replace = () => {
    caption.querySelector('h2').textContent = chapter[0];
    caption.querySelector('p').textContent = chapter[1];
    caption.classList.remove('is-changing');
  };
  clearTimeout(captionTimer);
  if (!captionChapter || reduced) replace();
  else { caption.classList.add('is-changing'); captionTimer = setTimeout(replace, 220); }
  captionChapter = mode;
}
function setModeImages(mode) {
  ui('design').innerHTML = img(mode === 'design' ? 'mode-design-on' : 'mode-design-off', 'design');
  ui('draw').innerHTML = img(mode === 'draw' ? 'mode-draw-on' : 'mode-draw-off', 'draw');
}

// ---------------------------------------------------------------- the sketch
const SKETCH = [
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
  'M208 595 l173 0 l0 145 l-173 0 Z M208 682 l173 0 M223 701 l101 0 M223 721 l64 0'
];
// Moves a sketch path sideways: absolute commands (M L Q) shift their x values; relative ones stay.
const shiftPath = (d, dx) => d.replace(/([MLQ])([^MLQZmlqz]*)/g, (m, c, args) =>
  c + args.trim().split(/[\s,]+/).map((v, i) => i % 2 ? v : +v + dx).join(' ') + ' ');
const FRAME_INK = SKETCH[0];
// Screen 2, car details: photo box with a cross, title, line, three chips, a button.
const SKETCH_DETAILS = [FRAME_INK,
  'M22 30 l360 0 l0 300 l-360 0 Z M30 40 L372 320 M372 40 L30 320',
  'M23 372 q70 -9 168 -1 M23 404 q60 -5 150 0',
  'M21 436 l90 0 l0 32 l-90 0 Z M121 436 l78 0 l0 32 l-78 0 Z M209 436 l96 0 l0 32 l-96 0 Z',
  'M21 500 l230 0 l0 54 l-230 0 Z M60 527 q60 -6 150 0'].map(d => shiftPath(d, 480));
// Screen 3, booked: a check in a circle, title, lines, a summary box, a button.
const SKETCH_BOOKED = [FRAME_INK,
  'M201 150 Q141 151 141 210 Q142 270 201 270 Q261 269 261 210 Q260 151 201 150 M172 212 L195 236 L234 186',
  'M80 330 q120 -10 242 0 M110 362 q90 -6 182 0',
  'M22 410 l360 0 l0 170 l-360 0 Z M40 452 l90 0 M250 452 l110 0 M40 494 l80 0 M260 494 l100 0 M40 536 l60 0 M290 536 l70 0',
  'M22 780 l360 0 l0 54 l-360 0 Z M140 807 q60 -6 122 0'].map(d => shiftPath(d, 960));
// Arrows: a listing card leads to details, the details button leads to booked.
const SKETCH_ARROWS = ['M196 410 Q330 300 474 250 M474 250 L456 240 M474 250 L462 266',
  'M738 530 Q850 470 954 470 M954 470 L938 458 M954 470 L938 484'];
const FLOW_SKETCH = [...SKETCH, SKETCH_ARROWS[0], ...SKETCH_DETAILS, SKETCH_ARROWS[1], ...SKETCH_BOOKED];
// Each subpath is one Pencil stroke. Strokes are resampled, given a slight hand wobble and an
// overshoot, then drawn as a ribbon whose width follows a pressure curve (the app stores a width
// per ink point too). Speed varies along the stroke: it accelerates, slows into corners and
// eases out, and the Pencil hovers between strokes.
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function sampleStroke(d) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  inkLayer.append(path);
  const length = path.getTotalLength(), count = Math.max(3, Math.ceil(length / 2.5)), pts = [];
  for (let i = 0; i <= count; i++) { const q = path.getPointAtLength(length * i / count); pts.push([q.x, q.y]); }
  path.remove();
  return { pts, closed: /z\s*$/i.test(d) };
}
function humanStroke(d, seed, rough = 1) {
  const rand = random(seed * 7919 + 13);
  let { pts, closed } = sampleStroke(d);
  if (closed) pts = pts.concat(pts.slice(1, 3 + Math.floor(rand() * 2)));          // run past the start
  else {
    const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const over = 2 + rand() * 4;
    pts.push([b[0] + (b[0] - a[0]) / len * over, b[1] + (b[1] - a[1]) / len * over]);
  }
  const [a1, a2, l1, l2, p1, p2] = [(.7 + rand() * .7) * rough, (.3 + rand() * .4) * rough, 34 + rand() * 30, 9 + rand() * 6, rand() * 6.3, rand() * 6.3];
  const out = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
    const tl = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const nx = -(next[1] - prev[1]) / tl, ny = (next[0] - prev[0]) / tl;
    const off = a1 * Math.sin(s / l1 + p1) + a2 * Math.sin(s / l2 + p2);
    out.push({ x: pts[i][0] + nx * off, y: pts[i][1] + ny * off, s, nx, ny });
  }
  const total = s, vmax = (2.7 + rand() * .6) * .75 * (.85 + rand() * .3);   // world units per ms at full speed
  let time = 0;
  out.forEach((q, i) => {
    let turn = 0;
    if (i > 0 && i < out.length - 1) {
      const a = Math.atan2(q.y - out[i - 1].y, q.x - out[i - 1].x), b = Math.atan2(out[i + 1].y - q.y, out[i + 1].x - q.x);
      turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    }
    const rhythm = 1 + .16 * Math.sin(q.s / 23 + p2) + .08 * Math.sin(q.s / 7.5 + p1);   // the hand never moves at one speed
    const v = vmax * rhythm * Math.min(1, .3 + q.s / 22) * Math.min(1, .35 + (total - q.s) / 30) / (1 + 4 * turn);
    if (i) time += (q.s - out[i - 1].s) / v;
    q.t = time;
    const taper = Math.min(1, .35 + q.s / 14) * Math.min(1, .25 + (total - q.s) / 18);
    q.w = 3.7 * taper * (.86 + .14 * Math.sin(q.s / 41 + p1)) * (1.08 - .22 * v / vmax);
  });
  return { pts: out, duration: time };
}
// Graphite look: each stroke is a soft outer ribbon plus a darker core that is wider where the
// Pencil presses harder; a grain filter (#graphite) breaks up the edges like pencil on paper.
const SVGNS = 'http://www.w3.org/2000/svg';
function inkStroke(parent) {
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'stroke');
  g.innerHTML = '<path class="lead"/><path class="core"/>';
  parent.append(g);
  return g;
}
function setInk(g, pts, upto) {
  g.firstChild.setAttribute('d', ribbon(pts, upto));
  g.lastChild.setAttribute('d', ribbon(pts, upto, .5));
}
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="graphite" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="1.35" numOctaves="2" seed="7" result="noise"/>
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="rough"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -.5" result="grain"/>
    <feComposite in="rough" in2="grain" operator="in"/>
  </filter></defs></svg>`);
function ribbon(pts, upto, k = 1) {
  const left = [], right = [];
  for (let i = 0; i <= upto; i++) {
    const q = pts[i], h = q.w * k / 2;
    left.push(`${(q.x + q.nx * h).toFixed(1)} ${(q.y + q.ny * h).toFixed(1)}`);
    right.push(`${(q.x - q.nx * h).toFixed(1)} ${(q.y - q.ny * h).toFixed(1)}`);
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}
async function sketch() {
  await wait(650);
  let seed = 1, tip = null;
  for (const group of SKETCH) {
    for (const d of group.match(/M[^M]*/g)) {
      const stroke = humanStroke(d.trim(), seed++);
      const start = toScreen(stroke.pts[0].x, stroke.pts[0].y);
      if (tip) {
        const from = tip, gap = Math.hypot(start.x - from.x, start.y - from.y);
        pencil.classList.add('hover');
        await tween(Math.min(380, 90 + gap * .45), t => place(pencil, { x: from.x + (start.x - from.x) * t, y: from.y + (start.y - from.y) * t - Math.sin(t * Math.PI) * Math.min(18, gap * .08) }));
      } else place(pencil, start);
      pencil.classList.remove('hover');
      pencil.classList.add('down');
      const path = inkStroke(inkLayer);
      const { pts, duration } = stroke;
      let i = 0;
      await tween(duration, (_, p) => {
        const now = p * duration;
        while (i < pts.length - 1 && pts[i + 1].t <= now) i++;
        setInk(path, pts, Math.max(1, i));
        place(pencil, toScreen(pts[i].x, pts[i].y));
      }, t => t);
      tip = toScreen(pts[pts.length - 1].x, pts[pts.length - 1].y);
      insert(new Node('vector', `Pencil ${roots.length + 1}`, 0, 0, 0, 0, { ink: true }), null);
      await wait(70 + (seed * 37 % 11) * 18);
    }
    await wait(160 + (seed * 53 % 7) * 40);   // a beat before the next part of the layout
  }
  pencil.classList.remove('down', 'hover');
  await wait(900);
}

// ---------------------------------------------------------------- the build
const C = { teal: '0D6150', mint: 'DCEFE0', ink: '172E28', muted: '4F6359', cream: 'FCFBF6', white: 'FFFFFF' };
async function build() {
  // Design mode
  await tapEl(ui('design'), { after: () => { setModeImages('design'); showChapter('design'); renderAll(); } });
  await wait(650);

  // Phone frame from the device presets
  let m1, m2;
  await tapEl(toolsEl.querySelector('[data-tool="frame"]'), { long: true, after: () => {
    m1 = openMenu(['Phone', 'Tablet', 'Desktop', 'Watch', 'Social & print', 'Presentation'].map(label => ({ label, sub: true })), { left: 504, bottom: 1000 });
  } });
  await pickMenu(m1, 'Phone', false);
  m2 = openMenu(['iPhone 16 (393×852)', 'iPhone 16 Pro (402×874)', 'iPhone 16 Pro Max (440×956)', 'iPhone 16 Plus (430×932)', 'iPhone SE (375×667)']
    .map(label => ({ label })), { left: 729, bottom: 940, origin: '0 80%' });
  await pickMenu(m2, 'iPhone 16 Pro (402×874)', false);
  closeMenus();
  const phone = insert(new Node('frame', 'iPhone 16 Pro', 520, 0, 402, 874, { fill: C.white }), null);
  select(phone);
  await wait(450);

  // Rename it Roam and give it the warm background
  await doubleTap(center(rowFor(phone)), () => { focus = { rename: phone, buf: '' }; renderLayers(); });
  await typeInto('Roam', buf => { focus.buf = buf; renderLayers(); });
  phone.name = 'Roam'; focus = null; renderAll();
  await wait(150);
  await setFill(phone, C.cream);

  // Header
  await addText(phone, 20, 30, 'roam.', { preset: 'Title', color: C.teal });
  await addText(phone, 20, 76, 'Find your next ride', { preset: 'Display' });
  await addText(phone, 20, 124, 'Local cars for whatever’s next.', { preset: 'Body', color: C.muted });

  // Search field
  const search = await drawShape('rect', phone, 20, 162, 362, 54);
  await setRadius(search, 16);
  await setFill(search, C.white);
  await tapEl(fieldEl('addStroke'), { after: () => { search.stroke = 'DDE5DD'; search.apply(); renderAll(); } });
  await wait(140);
  await addText(phone, 36, 179, 'Where are you headed?', { preset: 'Body', color: C.muted });
  const go = await drawShape('rect', phone, 290, 169, 84, 40);
  await setRadius(go, 12);
  await setFill(go, C.teal);
  await addText(phone, 305, 180, 'Search', { preset: 'Label', color: C.white });

  // Filter chips: style two, then duplicate the second along the row
  const all = await drawShape('rect', phone, 20, 232, 84, 36);
  await setRadius(all, 16);
  await setFill(all, C.teal);
  await addText(phone, 33, 242, 'All cars', { preset: 'Label', color: C.white });
  const airport = await drawShape('rect', phone, 112, 232, 88, 36);
  await setRadius(airport, 16);
  await setFill(airport, C.mint);
  const airportLabel = await addText(phone, 126, 242, 'Airport', { preset: 'Label', color: C.teal });
  await selectBoth(airport, airportLabel);
  const [chip3, label3] = await duplicateAndMove(96, 0);
  await retype(label3, 'Monthly');
  await selectBoth(chip3, label3);
  const [, label4] = await duplicateAndMove(96, 0);
  await retype(label4, 'Electric');

  // First listing card, from scratch
  await addText(phone, 20, 296, 'Popular near you', { preset: 'Title' });
  const card = await drawShape('frame', phone, 20, 340, 174, 176, { fill: C.white });
  await moreAction('Apply Card Style', () => { card.radius = 24; card.shadow = true; card.apply(); });
  const sky = await drawShape('rect', card, 0, 0, 174, 96);
  await setFill(sky, 'BEDCCC');
  const car = await penShape(card, [[24, 70], [34, 58], [54, 44], [108, 44], [126, 58], [148, 62], [151, 78], [24, 78]], 'Car');
  await addFillTo(car, C.teal);
  await removeStroke(car);
  const glass = await drawShape('rect', card, 60, 49, 50, 11);
  await setFill(glass, 'CFEEEE');
  const wheel = await drawShape('ellipse', card, 40, 69, 20, 20);
  await setFill(wheel, C.ink);
  await duplicateAndMove(74, 0);
  await addText(card, 12, 106, 'Bay Cruiser', { preset: 'Body', weight: 'Bold' });
  await addText(card, 12, 130, 'Hybrid · 5 seats', { preset: 'Label', color: C.muted });
  await addText(card, 12, 150, '$58 / day', { preset: 'Body', color: C.teal });

  await finishRoam(phone, card);
  await tap({ x: 1040, y: 880 }, { after: () => select([]) });
  window.__walkthrough.built = clock;
  await wait(4500);
}
async function adaptListing(card, [title, price, body, backdrop, details = 'Hybrid · 5 seats']) {
  const [titleLayer, detailLayer, priceLayer] = card.children.filter(c => c.kind === 'text');
  const car = card.children.find(c => c.kind === 'vector');
  const sky = card.children[0];
  await retype(titleLayer, title);
  if (detailLayer.text !== details) await retype(detailLayer, details);
  await retype(priceLayer, price);
  await deepSelect(car);
  await setFill(car, body);
  await deepSelect(sky, .2);
  await setFill(sky, backdrop);
}
async function finishRoam(phone, firstCard) {
  await tapSelect(firstCard);
  const [card2] = await duplicateAndMove(188, 0);
  await adaptListing(card2, CARS.coast);

  await addText(phone, 20, 552, 'Weekend escapes', { preset: 'Title' });
  await selectBoth(firstCard, card2);
  const [card3, card4] = await duplicateAndMove(0, 256);
  await adaptListing(card3, CARS.vista);
  await adaptListing(card4, CARS.trail);

  const bar = await drawShape('rect', phone, 12, 796, 378, 60, { fill: C.white });
  await moreAction('Apply Card Style', () => { bar.radius = 24; bar.shadow = true; bar.apply(); });
  const tab = await drawShape('rect', phone, 22, 807, 84, 38);
  await setRadius(tab, 16);
  await setFill(tab, C.mint);
  await addText(phone, 37, 818, 'Explore', { preset: 'Label', color: C.teal });
  const saved = await addText(phone, 132, 818, 'Saved', { preset: 'Label', color: C.muted });
  let last = saved;
  for (const label of ['Trips', 'Profile']) {
    await tapSelect(last);
    [last] = await duplicateAndMove(label === 'Trips' ? 92 : 88, 0);
    await retype(last, label);
  }
}
async function selectBoth(a, b) {
  await tapSelect(a);
  await moreAction('Select multiple (or hold ⇧)', () => {});
  await tap(toScreen(b.ax + b.w / 2, b.ay + b.h / 2), { after: () => select([a, b]) });
  await wait(160);
}

// ---------------------------------------------------------------- auto layout model
// Frames with `al` lay their children out in a row or column and hug them, as the app does.
function relayout(n) {
  n.children.forEach(relayout);
  if (!n.al) return;
  const { dir, gap, pad: [px, py] } = n.al;
  // Pinned layers (a tab bar) and hidden ones stay out of the flow.
  const flow = n.children.filter(c => !c.pinned && !c.hidden);
  flow.forEach(c => c.apply());
  const cross = Math.max(0, ...flow.map(c => dir === 'h' ? c.h : c.w));
  let at = dir === 'h' ? px : py;
  flow.forEach(c => {
    if (dir === 'h') { c.x = at; c.y = py + Math.round((cross - c.h) / 2); at += c.w + gap; }
    else { c.y = at; c.x = px; at += c.h + gap; }
    c.apply();
  });
  if (n.al.fixed) { n.apply(); return; }
  if (dir === 'h') { n.w = Math.round(at - gap + px); n.h = Math.round(cross + 2 * py); }
  else { n.h = Math.round(at - gap + py); n.w = Math.round(cross + 2 * px); }
  n.apply();
}
const outermostLayout = n => { let top = null; for (let a = n.parent; a && a.al; a = a.parent) top = a; return top; };
function reflow(n) { const top = outermostLayout(n) || (n.al ? n : null); if (top) relayout(top); }
async function reflowAnimated(root, ms = 380) {
  const all = []; const walk = n => { all.push(n); n.children.forEach(walk); }; walk(root);
  const from = all.map(n => [n.x, n.y, n.w, n.h]);
  relayout(root);
  const to = all.map(n => [n.x, n.y, n.w, n.h]);
  await tween(ms, t => {
    all.forEach((n, i) => {
      [n.x, n.y] = [from[i][0] + (to[i][0] - from[i][0]) * t, from[i][1] + (to[i][1] - from[i][1]) * t];
      if (n.kind !== 'text') [n.w, n.h] = [from[i][2] + (to[i][2] - from[i][2]) * t, from[i][3] + (to[i][3] - from[i][3]) * t];
      n.apply();
    });
    renderOverlay();
  });
  relayout(root); renderAll();
}

// ---------------------------------------------------------------- long-press object menu
const OBJECT_MENU = [['Copy', '⌘C'], ['Cut', '⌘X'], ['Paste here', '⌘V', true], ['Duplicate', '⌘D'], '-', ['Bring to front'], ['Send to back'], '-',
  ['Group selection', '⌘G'], ['Frame selection', '⌥⌘G'], ['Add auto layout', '⇧A'], '-', ['Rename'], ['Hide'], ['Delete', '⌫']];
async function objectMenu(p, label) {
  let m;
  await tap(p, { long: true, after: () => {
    m = document.createElement('div');
    m.className = 'menu ctx';
    m.style.left = Math.min(p.x + 10, 1376 - 300) + 'px';
    m.style.top = Math.max(96, Math.min(p.y - 230, 1032 - 600)) + 'px';
    m.innerHTML = OBJECT_MENU.map(it => it === '-' ? '<div class="div"></div>'
      : `<div class="mi${it[2] ? ' off' : ''}" data-mi="${it[0]}"><span>${it[0]}</span><kbd>${it[1] || ''}</kbd></div>`).join('');
    editor.append(m);
  } });
  await pickMenu(m, label);
}
async function swipeInspector(by) {
  const start = { x: 1230, y: 820 }, from = inspScroll;
  await drag(start, { x: start.x, y: start.y - by }, 520, t => { inspScroll = from + by * t; inspBody.style.transform = `translateY(${-inspScroll}px)`; });
}

// ---------------------------------------------------------------- prepared scenes for the stepped showcase
function T(parent, x, y, str, preset = 'Body', color = '1A1A1F', weight) {
  const n = textNode(str, x, y, parent);
  const [size, w, tracking] = PRESETS[preset];
  Object.assign(n, { size, weight: weight || w, tracking, fill: color });
  n.apply();
  return n;
}
const R = (kind, parent, x, y, w, h, props = {}) => insert(new Node(kind, props.name || nextName(kind), x, y, w, h, { fill: 'D9D9D9', ...props }), parent);
function chip(parent, x, y, label, active) {
  const f = R('frame', parent, x, y, 10, 10, { name: label, fill: active ? C.teal : C.mint, radius: 16, al: { dir: 'h', gap: 0, pad: [14, 9] } });
  T(f, 0, 0, label, 'Label', active ? C.white : C.teal);
  relayout(f);
  return f;
}
const CARS = {
  bay: ['Bay Cruiser', '$58 / day', C.teal, 'BEDCCC'], coast: ['Coastline SUV', '$74 / day', 'CE6C4E', 'F5D6BE'],
  vista: ['Vista Electric', '$66 / day', '525F98', 'C5D8F1', 'Electric · 5 seats'], trail: ['Trail Wagon', '$85 / day', '8E6E44', 'EAE0BA'] };
function card(parent, x, y, [title, price, body, backdrop, details = 'Hybrid · 5 seats']) {
  const c = R('frame', parent, x, y, 174, 176, { fill: C.white, radius: 24, shadow: true });
  R('rect', c, 0, 0, 174, 96, { fill: backdrop });
  insert(new Node('vector', 'Car', 24, 44, 127, 34, { fill: body, points: [[0, 26], [10, 14], [30, 0], [84, 0], [102, 14], [124, 18], [127, 34], [0, 34]] }), c);
  R('rect', c, 60, 49, 50, 11, { fill: 'CFEEEE' });
  R('ellipse', c, 40, 69, 20, 20, { fill: C.ink }); R('ellipse', c, 114, 69, 20, 20, { fill: C.ink, name: 'Ellipse 1' });
  T(c, 12, 106, title, 'Body', C.ink, 700); T(c, 12, 130, details, 'Label', C.muted); T(c, 12, 150, price, 'Body', C.teal);
  return c;
}
function roam({ header = 'full', search, chips, popular, cards = 0 } = {}) {
  const phone = insert(new Node('frame', 'Roam', 0, 0, 402, 874, { fill: C.cream }), null);
  T(phone, 20, 30, 'roam.', 'Title', C.teal);
  if (header === 'full') { T(phone, 20, 76, 'Find your next ride', 'Display'); T(phone, 20, 124, 'Local cars for whatever’s next.', 'Body', C.muted); }
  if (search) {
    R('rect', phone, 20, 162, 362, 54, { fill: C.white, radius: 16, stroke: 'DDE5DD' });
    T(phone, 36, 179, 'Where are you headed?', 'Body', C.muted);
    R('rect', phone, 290, 169, 84, 40, { fill: C.teal, radius: 12 });
    T(phone, 305, 180, 'Search', 'Label', C.white);
  }
  if (chips === 'loose') [[20, 231, 'All cars'], [111, 236, 'Airport'], [207, 228, 'Monthly'], [298, 233, 'Electric']].forEach(([x, y, l], i) => chip(phone, x, y, l, !i));
  if (chips === 'done') {
    const row = R('frame', phone, 20, 232, 10, 10, { fill: null, name: 'Filters', al: { dir: 'h', gap: 8, pad: [0, 0] } });
    ['All cars', 'Airport', 'Monthly', 'Electric'].forEach((l, i) => chip(row, 0, 0, l, !i));
    relayout(row);
  }
  if (popular) T(phone, 20, 290, 'Popular near you', 'Title');
  if (cards) card(phone, 20, 340, CARS.bay);
  return phone;
}
function drawInk(d, seed, rough) {
  const stroke = humanStroke(d, seed, rough);
  const path = inkStroke(inkLayer);
  return { stroke, path };
}
let penTip = null;
async function penStroke(d, seed, { rough = 1, hold = 0 } = {}) {
  const { stroke: { pts, duration }, path } = drawInk(d, seed, rough);
  const start = toScreen(pts[0].x, pts[0].y);
  if (penTip && pencil.classList.contains('hover')) {
    // Lift, drift to the next start along a small arc, settle, then touch down.
    const from = penTip, gap = Math.hypot(start.x - from.x, start.y - from.y);
    await tween(Math.min(520, 140 + gap * .6), t => place(pencil, { x: from.x + (start.x - from.x) * t, y: from.y + (start.y - from.y) * t - Math.sin(t * Math.PI) * Math.min(22, gap * .1) }));
    await wait(40 + (seed * 53 % 7) * 15);
  } else place(pencil, start);
  pencil.classList.remove('hover'); pencil.classList.add('down');
  let i = 0;
  await tween(duration, (_, p) => {
    const now = p * duration;
    while (i < pts.length - 1 && pts[i + 1].t <= now) i++;
    setInk(path, pts, Math.max(1, i));
    place(pencil, toScreen(pts[i].x, pts[i].y));
  }, t => t);
  if (hold) await wait(hold);
  pencil.classList.add('hover');
  penTip = toScreen(pts[pts.length - 1].x, pts[pts.length - 1].y);
  insert(new Node('vector', `Pencil ${roots.length + 1}`, 0, 0, 0, 0, { ink: true }), null);
  return path;
}

// The finished Pencil sketch, kept beside the screen as its own frame in the later steps.
function sketchFrame(x = -440) {
  const f = insert(new Node('frame', 'Sketch', x, 0, 402, 874, { fill: 'FFFFFF' }), null);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'sketch-ink'); svg.setAttribute('width', 402); svg.setAttribute('height', 874);
  let seed = 1;
  SKETCH.forEach(group => group.match(/M[^M]*/g).forEach(d => {
    const { pts } = humanStroke(d.trim(), seed++);
    setInk(inkStroke(svg), pts, pts.length - 1);
  }));
  f.el.append(svg);
  return f;
}
// ---------------------------------------------------------------- v2: features from the current native app
function setDrawTool(name) {
  drawTool = name;
  editor.querySelectorAll('.dtb .tl').forEach(el => el.classList.toggle('on', el.dataset.dt === name));
  const colors = editor.querySelector('.dtb .colors');
  if (colors) colors.classList.toggle('off', name === 'lasso' || name === 'eraser');
}
async function pickDrawTool(name) {
  await tapEl(editor.querySelector(`.dtb [data-dt="${name}"]`), { after: () => setDrawTool(name) });
  await wait(220);
}
function setMode(mode) { editor.dataset.mode = mode; setModeImages(mode); }

// The finished sketch as loose Pencil strokes on the canvas, one ink layer per stroke.
function inkSketch() {
  let seed = 1;
  return FLOW_SKETCH.map(group => group.match(/M[^M]*/g).map(d => {
    const { pts } = humanStroke(d.trim(), seed++);
    const g = inkStroke(inkLayer);
    setInk(g, pts, pts.length - 1);
    insert(new Node('vector', `Pencil ${roots.length + 1}`, 0, 0, 0, 0, { ink: true }), null);
    return g;
  }));
}

// Graphite UI Kit (StarterUIKit.swift): light appearance, editable frames and text.
const KIT = ['Button', 'Text Field', 'Search Bar', 'List Row', 'Card', 'Toggle', 'Segmented Control', 'Tab Bar', 'Navigation Bar', 'Listing Card', 'Filter Chip'];
const KIT_INK = '171F30', KIT_SURFACE = 'F2F5FA';
function kitLabel(parent, str, x, y = 14, size = 16, color = KIT_INK) {
  const n = textNode(str, x, y, parent);
  Object.assign(n, { size, weight: 600, fill: color, tracking: 0 });
  n.apply();
  return n;
}
function makeKit(name, parent, x, y, label) {
  if (name === 'Search Bar') {
    const f = insert(new Node('frame', name, x, y, 260, 48, { fill: KIT_SURFACE, radius: 12 }), parent);
    kitLabel(f, '⌕', 14); kitLabel(f, 'Search', 41);
    return f;
  }
  if (name === 'Tab Bar') {
    const f = insert(new Node('frame', name, x, y, 260, 48, { fill: KIT_SURFACE, radius: 12, pinned: true }), parent);
    ['Home', 'Saved', 'Profile'].forEach((l, i) => {
      const t = kitLabel(f, l, 0, 14, 14, i ? KIT_INK : '3D5CE0');
      t.x = Math.round(i * 86 + (86 - t.w) / 2); t.apply();
    });
    return f;
  }
  if (name === 'Filter Chip') return chip(parent, x, y, label || 'Chip', false);
  if (name === 'List Row') {
    const [title, line, price] = label || ['Title', 'Supporting text', ''];
    const f = insert(new Node('frame', name, x, y, 362, 84, { fill: C.white, radius: 16 }), parent);
    R('rect', f, 10, 10, 64, 64, { fill: 'DBE3F2', radius: 12, name: 'Thumbnail' });
    T(f, 88, 20, title, 'Body', C.ink, 600); T(f, 88, 46, line, 'Label', C.muted, 500);
    if (price) { const t = T(f, 0, 32, price, 'Body', C.teal, 600); t.x = 344 - t.w; t.apply(); }
    return f;
  }
  if (name === 'Button') {
    const f = insert(new Node('frame', name, x, y, 10, 10, { fill: C.teal, radius: 14, al: { dir: 'h', gap: 0, pad: [24, 15] } }), parent);
    T(f, 0, 0, label || 'Button', 'Body', C.white, 600);
    relayout(f);
    return f;
  }
  const f = insert(new Node('frame', name, x, y, 174, 166, { fill: 'FFFFFF', radius: 12 }), parent);
  R('rect', f, 8, 8, 158, 86, { fill: 'DBE3F2', radius: 8, name: 'Listing photo' });
  kitLabel(f, 'Listing title', 10, 102); kitLabel(f, 'Availability · details', 10, 122, 12, '616E80'); kitLabel(f, '$58 / day', 10, 141, 13);
  return f;
}
const kitSize = name => ({ 'Listing Card': [174, 166], 'Filter Chip': [90, 34], 'Button': [110, 52], 'List Row': [362, 84] })[name] || [260, 48];

// ---- Draw toolbar ▸ Write to Find Component (PencilPrompt mode .find)
const HANDWRITING = ['M80 108 L78 166 Q80 173 92 168', 'M63 129 L99 126',
  'M134 141 Q114 131 109 152 Q108 171 124 167 Q135 161 137 142 L137 161 Q139 171 148 166',
  'M162 98 L161 167 Q173 173 185 161 Q192 145 178 138 Q167 135 161 147',
  'M229 98 L228 167 Q240 173 252 161 Q259 145 245 138 Q234 135 228 147',
  'M299 141 Q279 131 274 152 Q273 171 289 167 Q300 161 302 142 L302 161 Q304 171 313 166',
  'M326 143 L326 169 M326 156 Q332 141 349 143'];
function findPanel() {
  const el = document.createElement('div');
  el.className = 's2ui';
  el.innerHTML = `<div class="grab"><i></i></div>
    <div class="hdr find"><span class="close">Close</span>Write to Find Component</div>
    <div class="body"><div class="scroll">
      <div class="sketchpad" style="height:280px"><svg viewBox="0 0 396 280"></svg></div>
      <div class="split"><span class="dis" data-ui="recognize">Recognize Handwriting</span><span class="lnk">Clear Sketch</span></div>
      <div class="tf">Component name</div>
      <div class="acts"><span class="lnk">Find Component</span></div>
    </div></div>${img('resize-ic', 'resize')}`;
  editor.append(el);
  return el;
}
// A small single-stroke handwriting alphabet (em box: x-height .5–1, baseline 1) for written notes.
const SCRIPT = {
  a: ['M.45 .6 Q.3 .48 .12 .62 Q.02 .82 .15 .97 Q.32 1.02 .45 .8 L.45 .55 L.47 1', .55],
  c: ['M.45 .58 Q.3 .48 .12 .6 Q.02 .78 .12 .95 Q.3 1.04 .45 .92', .5],
  d: ['M.45 .62 Q.3 .48 .12 .62 Q.02 .82 .15 .97 Q.32 1.02 .45 .8 M.45 .1 L.45 1', .55],
  e: ['M.08 .78 L.45 .76 Q.42 .5 .25 .52 Q.05 .56 .07 .8 Q.12 1.02 .42 .95', .52],
  h: ['M.08 .1 L.08 1 M.08 .68 Q.25 .48 .38 .58 Q.44 .66 .44 .8 L.44 1', .55],
  l: ['M.15 .1 L.15 .92 Q.17 1.02 .28 .97', .33],
  n: ['M.08 .52 L.08 1 M.08 .68 Q.25 .48 .38 .58 Q.44 .66 .44 .8 L.44 1', .55],
  o: ['M.26 .52 Q.06 .55 .07 .78 Q.1 1 .28 .99 Q.46 .97 .45 .74 Q.43 .52 .26 .52', .53],
  p: ['M.08 .52 L.08 1.3 M.08 .66 Q.2 .48 .36 .56 Q.48 .7 .4 .88 Q.25 1.04 .08 .9', .52],
  r: ['M.08 .52 L.08 1 M.08 .7 Q.18 .5 .38 .55', .42],
  s: ['M.4 .56 Q.25 .46 .12 .56 Q.06 .68 .25 .75 Q.44 .82 .38 .94 Q.25 1.04 .08 .94', .48],
  t: ['M.2 .25 L.2 .92 Q.22 1.02 .36 .96 M.05 .52 L.38 .5', .4]
};
function script(lines, x, y, size, leading = 1.5) {
  return lines.map((line, row) => {
    let cx = x;
    return [...line].map(ch => {
      if (!SCRIPT[ch]) { cx += size * .3; return ''; }
      const [d, adv] = SCRIPT[ch], ox = cx, oy = y + row * size * leading;
      cx += size * adv;
      let i = 0;
      return d.replace(/-?\d*\.?\d+/g, n => (i++ % 2 ? oy + n * size : ox + n * size).toFixed(1));
    }).filter(Boolean).join(' ');
  });
}
const NOTES = script(['car rental app'], 24, 40, 56);
async function handwrite(pad, paths = HANDWRITING) {
  const svg = pad.querySelector('svg'), o = center(pad), r = pad.getBoundingClientRect(), k = editor.getBoundingClientRect().width / 1376;
  const at = q => ({ x: o.x - r.width / k / 2 + q.x, y: o.y - r.height / k / 2 + q.y });
  let seed = 300, tip = null;
  for (const word of paths) for (const d of word.match(/M[^M]*/g)) {
    const { pts, duration } = humanStroke(d.trim(), seed++, .35);
    pts.forEach(q => { q.w *= .8; });
    const start = at(pts[0]);
    if (tip) { const from = tip; pencil.classList.add('hover'); await tween(140, t => place(pencil, { x: from.x + (start.x - from.x) * t, y: from.y + (start.y - from.y) * t - Math.sin(t * Math.PI) * 8 })); }
    pencil.classList.remove('hover'); pencil.classList.add('down');
    const g = inkStroke(svg);
    let i = 0;
    await tween(duration * .55, (_, p) => {
      const now = p * duration;
      while (i < pts.length - 1 && pts[i + 1].t <= now) i++;
      setInk(g, pts, Math.max(1, i));
      place(pencil, at(pts[i]));
    }, t => t);
    tip = at(pts[pts.length - 1]);
    await wait(50);
  }
  pencil.classList.remove('down', 'hover');
}

// ---- Lasso ▸ Sketch to UI
async function lasso(cx, cy, rx, ry) {
  const pts = [], n = 64, rand = random(41);
  for (let i = 0; i <= n + 6; i++) {
    const a = Math.PI * 1.08 + i / n * Math.PI * 2, wob = 1 + (rand() - .5) * .05 + .03 * Math.sin(i / 5);
    pts.push(toScreen(cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob));
  }
  place(pencil, pts[0]);
  pencil.classList.remove('hover'); pencil.classList.add('down');
  await tween(1500, (_, p) => {
    const upto = Math.max(1, Math.round(p * (pts.length - 1)));
    const line = pts.slice(0, upto + 1).map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
    renderOverlay(`<svg class="lasso-line"><polyline points="${line}" fill="none" stroke="#6a58f0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
    place(pencil, pts[upto]);
  }, t => t);
  pencil.classList.remove('down');
}
function promptPanel(bounds, strokes) {
  const el = document.createElement('div');
  el.className = 's2ui';
  const [x0, y0, x1, y1] = bounds;
  el.innerHTML = `<div class="grab"><i></i></div>
    <div class="hdr"><span class="close">Close</span>Sketch to UI</div>
    <div class="body"><div class="scroll">
      <div class="ref"><svg class="thumb" viewBox="${x0 - 6} ${y0 - 6} ${x1 - x0 + 12} ${y1 - y0 + 12}"></svg><span>Using your canvas selection</span></div>
      <div class="sketchpad"></div>
      <div class="split"><span class="dis">Recognize Handwriting</span><span class="lnk">Clear Sketch</span></div>
      <div class="tf">Describe the layout or change</div>
      <div class="acts"><span class="lnk" data-ui="find">Find Library Match</span><span class="prim">Generate with AI</span></div>
      <p class="note">AI requests send your sketch, instructions and applicable selected-layer context to Claude.</p>
      <div class="split"><span class="lnk">AI Settings</span></div>
    </div></div>${img('resize-ic', 'resize')}`;
  const thumb = el.querySelector('.thumb');
  strokes.forEach(g => { const c = g.cloneNode(true); c.classList.remove('picked'); thumb.append(c); });
  editor.append(el);
  return el;
}
function showLibrary(panel) {
  const scroll = panel.querySelector('.scroll');
  scroll.insertAdjacentHTML('beforeend', `<div class="lib"><div class="sug">Sketch suggestion: Search Bar</div>
    ${['Search Bar', ...KIT.filter(k => k !== 'Search Bar')].map(k => `<div class="ins" data-ins="${k}">${img('plus-circle')}Insert ${k}</div>`).join('')}</div>`);
  return scroll;
}

// ---- Layers ▸ Assets
function setPanelTab(tab) {
  panelTab = tab;
  if (!layersPanel) return;
  if (!assetsEl.innerHTML) assetsEl.innerHTML = `<div class="kit-h">Graphite UI Kit</div><div class="kit-find">Find a component</div>`
    + KIT.map(k => `<div class="kit-row" data-kit="${k}">${img('kit-plus')}<span>${k}</span></div>`).join('')
    + `<div class="kit-h comp">Components</div><p class="kit-note">Select a frame and turn on “Main component”.</p><div class="kit-add"><b>+</b>Add collection</div>`;
  layersPanel.classList.toggle('show-assets', tab === 'assets');
  ui('tab-layers').classList.toggle('on', tab === 'layers');
  ui('tab-assets').classList.toggle('on', tab === 'assets');
}
// Inserting from the kit drops the component at the centre of the selected frame (placeEditableDesign).
async function insertFromKit(name, label) {
  const row = assetsEl.querySelector(`[data-kit="${name}"]`);
  const frame = sel[0] && sel[0].kind === 'frame' ? sel[0] : null;
  const [w, h] = kitSize(name);
  let node;
  await tapEl(row, { after: () => {
    row.classList.add('active');
    node = makeKit(name, frame, frame ? Math.round((frame.w - w) / 2) : 0, frame ? Math.round((frame.h - h) / 2) : 0, label);
    node.el.style.opacity = 0;
    select(node);
  } });
  await tween(260, t => { node.el.style.opacity = t; });
  node.el.style.opacity = '';
  row.classList.remove('active');
  await wait(300);
  return node;
}
async function dragNode(n, x, y) {
  const a = toScreen(n.ax + n.w / 2, n.ay + n.h / 2), ox = n.x, oy = n.y;
  floatVisible = false;
  await drag(a, { x: a.x + (x - ox) * CAM.s, y: a.y + (y - oy) * CAM.s }, 620, t => {
    n.x = Math.round(ox + (x - ox) * t); n.y = Math.round(oy + (y - oy) * t); n.apply();
    renderOverlay(); renderInspector();
  });
  select(n);
  await wait(200);
}

// ---- More ▸ Import Image ▸ Set Fill from Photos
const TOP_MENU = [['mi-car', 'Insert Rental Explorer'], ['mi-planner', 'Insert Weekly Planner'], ['mi-sketch', 'Sketch to UI'], ['mi-gear', 'AI Settings'],
  ['mi-photo', 'Import Image', true], ['mi-import', 'Import .parity.json', true], '-', ['mi-layers', 'Hide layers panel'], ['mi-insp', 'Hide inspector'],
  ['mi-ruler', 'Show rulers (⇧R)'], '-', ['mi-help', 'Help & shortcuts']];
const IMPORT_MENU = ['Place from Photos', 'Place from Files', 'Paste Image', 'Set Fill from Photos', 'Set Fill from Files'];
async function fillFromPhotos(n, photo, tile) {
  const more = ui('topmore');
  let top, sub;
  await tapEl(more, { after: () => {
    top = document.createElement('div');
    top.className = 'menu top';
    Object.assign(top.style, { left: '1126px', top: '32px' });
    top.style.setProperty('--origin', '90% 0');
    top.innerHTML = TOP_MENU.map(it => it === '-' ? '<div class="div"></div>'
      : `<div class="mi" data-mi="${it[1]}">${img(it[0])}<span>${it[1]}</span>${it[2] ? '<i class="chev"></i>' : ''}</div>`).join('');
    editor.append(top);
  } });
  await pickMenu(top, 'Import Image', false);
  sub = document.createElement('div');
  sub.className = 'menu sub';
  Object.assign(sub.style, { left: '916px', top: '183px' });
  sub.style.setProperty('--origin', '100% 10%');
  sub.innerHTML = IMPORT_MENU.map(l => `<div class="mi${l === 'Paste Image' ? ' off' : ''}" data-mi="${l}"><span>${l}</span></div>`).join('');
  editor.append(sub);
  await pickMenu(sub, 'Set Fill from Photos', false);
  await wait(120);
  closeMenus();
  // The system Photos picker.
  const dim = document.createElement('div'), sheet = document.createElement('div');
  dim.className = 'sheet-dim'; sheet.className = 'photos';
  sheet.innerHTML = `<img src="${ASSET}photos-sheet.jpg" alt=""><i class="pick" style="left:${tile[0]}px;top:${tile[1]}px"></i>`;
  editor.append(dim, sheet);
  await wait(1100);
  await tap({ x: 332 + tile[0] + 44, y: 196 + tile[1] + 44 }, { after: () => sheet.querySelector('.pick').classList.add('on') });
  await wait(160);
  sheet.classList.add('out'); dim.classList.add('out');
  await wait(320);
  sheet.remove(); dim.remove();
  n.image = photo; n.apply(); renderAll();
  await wait(500);
}

// ---------------------------------------------------------------- v3: the whole-screen story
// The screen Sketch to UI generates from the sketch: same sections, kit listing cards with photo slots.
// Sketch to UI generates it in auto layout: a vertical stack of sections, card rows as nested rows,
// and the tab bar pinned to the bottom.
function roamUI() { return roamSections(); }
const listingCards = phone => { const out = []; const walk = n => n.children.forEach(c => c.name === 'Listing Card' ? out.push(c) : walk(c)); walk(phone); return out; };
function roamSections({ badge = false, tabBar = false, x = 0, y = 0 } = {}) {
  const phone = insert(new Node('frame', 'Roam', x, y, 402, 874, { fill: C.cream }), null);
  const header = R('frame', phone, 20, 30, 10, 10, { name: 'Header', fill: null, al: { dir: 'v', gap: 6, pad: [0, 0] } });
  T(header, 0, 0, 'roam.', 'Title', C.teal); T(header, 0, 0, 'Find your next ride', 'Display'); T(header, 0, 0, 'Local cars for whatever’s next.', 'Body', C.muted);
  relayout(header);
  const search = R('frame', phone, 20, 162, 362, 54, { name: 'Search', fill: C.white, radius: 16, stroke: 'DDE5DD' });
  T(search, 16, 17, 'Where are you headed?', 'Body', C.muted);
  R('rect', search, 270, 7, 84, 40, { fill: C.teal, radius: 12, name: 'Button' });
  T(search, 285, 18, 'Search', 'Label', C.white);
  const filters = R('frame', phone, 20, 234, 10, 10, { fill: null, name: 'Filters', al: { dir: 'h', gap: 8, pad: [0, 0] } });
  ['All cars', 'Airport', 'Monthly', 'Electric'].forEach((l, i) => chip(filters, 0, 0, l, !i));
  relayout(filters);
  T(phone, 20, 294, 'Popular near you', 'Title');
  const row = (name, y) => R('frame', phone, 20, y, 10, 10, { name, fill: null, al: { dir: 'h', gap: 14, pad: [0, 0] } });
  const popular = row('Popular', 344), weekend = row('This weekend', 588);
  const cards = [popular, popular, weekend, weekend].map(r => makeKit('Listing Card', r, 0, 0));
  [['Bay Cruiser', 'Tomorrow · 5 seats', '$64 / day'], ['Coastline SUV', 'Today · 7 seats', '$82 / day'],
   ['Trail Wagon', 'Sat · 5 seats', '$71 / day'], ['Vista Electric', 'Sun · 4 seats', '$59 / day']]
    .forEach((texts, i) => texts.forEach((str, j) => rename(cards[i].children[j + 1], str)));
  if (badge) ratingBadge(cards[0]);
  relayout(popular); relayout(weekend);
  phone.children.splice(phone.children.indexOf(weekend), 0, T(phone, 20, 546, 'Available this weekend', 'Title'));
  phone.children.pop();
  if (tabBar) makeKit('Tab Bar', phone, 71, 806);
  phone.al = { dir: 'v', gap: 20, pad: [20, 28], fixed: true };
  relayout(phone);
  return { phone, cards };
}
// The Car Details screen as the Auto layout step leaves it.
function carDetails(x = 480, y = 0) {
  const f = insert(new Node('frame', 'Car Details', x, y, 402, 874, { fill: C.cream, al: { dir: 'v', gap: 24, pad: [20, 28], fixed: true } }), null);
  const photo = R('rect', f, 0, 0, 362, 300, { fill: 'DBE3F2', radius: 20, name: 'Photo' });
  T(f, 0, 0, 'Bay Cruiser', 'Display'); T(f, 0, 0, 'Tomorrow · 5 seats · ★ 4.9', 'Body');
  const row = R('frame', f, 0, 0, 10, 10, { name: 'Features', fill: null, al: { dir: 'h', gap: 8, pad: [0, 0] } });
  ['Automatic', 'Hybrid', 'Bluetooth'].forEach(l => chip(row, 0, 0, l, false));
  makeKit('Button', f, 0, 0, 'Book for $64 / day');
  relayout(f);
  return { frame: f, photo };
}
// Screen 3: the booking confirmation.
function bookedScreen(x = 960, y = 0) {
  const f = insert(new Node('frame', 'Booked', x, y, 402, 874, { fill: C.cream, al: { dir: 'v', gap: 20, pad: [20, 28], fixed: true } }), null);
  const hero = R('frame', f, 0, 0, 362, 240, { name: 'Hero', fill: C.mint, radius: 24 });
  R('ellipse', hero, 131, 70, 100, 100, { fill: C.teal, name: 'Check circle' });
  const check = textNode('✓', 0, 0, hero);
  Object.assign(check, { name: 'Check', size: 52, weight: 700, fill: 'FFFFFF' }); check.apply();
  check.x = Math.round(181 - check.w / 2); check.y = Math.round(120 - check.h / 2); check.apply();
  T(f, 0, 0, 'You’re booked!', 'Display'); T(f, 0, 0, 'Bay Cruiser · Tomorrow, 9:00', 'Body', C.muted);
  const sum = R('frame', f, 0, 0, 362, 168, { name: 'Summary', fill: C.white, radius: 16 });
  [['Pickup', 'Harbor St 12'], ['Return', 'Sun, 18:00'], ['Total', '$128']].forEach(([k, v], i) => {
    T(sum, 18, 22 + i * 46, k, 'Body', C.muted); const t = T(sum, 0, 22 + i * 46, v, 'Body', C.ink, 600); t.x = 344 - t.w; t.apply();
  });
  makeKit('Button', f, 0, 0, 'View trip');
  relayout(f);
  return f;
}
// The whole generated flow: home, details and booked, side by side.
function flowScreens({ y = 0, badge = false, tabBar = false } = {}) {
  const { phone, cards } = roamSections({ y, badge, tabBar });
  const { frame: details, photo } = carDetails(480, y);
  const booked = bookedScreen(960, y);
  return { phone, cards, details, photo, booked };
}
function rename(textNode, str) { textNode.text = str; textNode.name = str; textNode.apply(); }
function thumbSVG(bounds, strokes) {
  const [x0, y0, x1, y1] = bounds;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'thumb');
  svg.setAttribute('viewBox', `${x0 - 6} ${y0 - 6} ${x1 - x0 + 12} ${y1 - y0 + 12}`);
  strokes.forEach(g => { const c = g.cloneNode(true); c.classList.remove('picked'); svg.append(c); });
  return svg;
}
// A scaled copy of a layer, the way the panel previews selections and results.
function miniature(node, w, h, cls = '') {
  const box = document.createElement('div');
  box.className = cls;
  const k = Math.min(w / node.w, h / node.h), c = node.el.cloneNode(true);
  Object.assign(c.style, { left: (w - node.w * k) / 2 + 'px', top: (h - node.h * k) / 2 + 'px', transform: `scale(${k})`, transformOrigin: '0 0', opacity: 1, visibility: 'visible' });
  box.style.position = 'relative'; box.style.overflow = 'hidden';
  box.append(c);
  return box;
}
// The floating AI panel in Sketch to UI (generate) and Draw a Change (change) modes (PencilPrompt.swift).
function aiPanel({ title, top, pad = 200, actions }) {
  const el = document.createElement('div');
  el.className = 's2ui';
  el.innerHTML = `<div class="grab"><i></i></div><div class="hdr"><span class="close">Close</span>${title}</div>
    <div class="body"><div class="scroll">
      <div class="top"></div>
      <div class="sketchpad" style="height:${pad}px"><svg viewBox="0 0 396 ${pad}"></svg></div>
      <div class="split"><span class="dis" data-ui="recognize">Recognize Handwriting</span><span class="lnk">Clear Sketch</span></div>
      <div class="tf">Describe the layout or change</div>
      <div class="acts">${actions}</div>
      <p class="note">Sketch the screen and write what you want, on the canvas or here. Claude builds the finished design.</p>
      <p class="note">AI requests send your sketch, instructions and applicable selected-layer context to Claude.</p>
      <div class="split"><span class="lnk">AI Settings</span></div>
    </div></div>${img('resize-ic', 'resize')}`;
  const slot = el.querySelector('.top');
  top.forEach(part => slot.before(part));
  slot.remove();
  editor.append(el);
  return el;
}
function refRow(thumb, label, line) {
  const row = document.createElement('div');
  row.className = 'ref';
  row.append(thumb);
  row.insertAdjacentHTML('beforeend', `<span>${label}</span>`);
  if (!line) return [row];
  const sel = document.createElement('div');
  sel.className = 'sel-line'; sel.textContent = line;
  return [sel, row];
}
function setBusy(panel, on) {
  const scroll = panel.querySelector('.scroll');
  scroll.classList.toggle('busy', on);
  if (on) scroll.insertAdjacentHTML('afterbegin', '<div class="busy-row"><i class="spin"></i></div>');
  else scroll.querySelector('.busy-row')?.remove();
}
function showResult(panel, name, node, actions) {
  const scroll = panel.querySelector('.scroll');
  scroll.innerHTML = `<div class="res-title">${name}</div><div class="acts">${actions}</div>`;
  const prev = miniature(node, 396, 260, 'prev');
  scroll.firstChild.after(prev);
  scroll.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
}
async function closePanel(panel) {
  panel.classList.add('out');
  await wait(220);
  panel.remove();
}
const CHANGE_INK = ['M62 150 L74 112 L86 150 L54 126 L94 126 Z', 'M136 110 L116 144 L142 144', 'M131 120 L131 160', 'M152 157 L153 160',
  'M180 128 Q181 111 168 113 Q157 117 159 130 Q163 141 180 134 L178 160'];
function ratingBadge(card) {
  const f = insert(new Node('frame', 'Rating', 14, 14, 56, 22, { fill: 'FFFFFF', radius: 11 }), card);
  kitLabel(f, '★ 4.9', 9, 3, 12);
  return f;
}
function cropHUD() {
  const el = document.createElement('div');
  el.className = 'crop-hud';
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#6a58f0" stroke-width="2" stroke-linecap="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg>Drag to move · Pinch to zoom<span class="done" data-ui="crop-done">Done</span>`;
  editor.append(el);
  return el;
}
async function pinchOut(p, from, to, ms, onT) {
  const second = touch.cloneNode();
  second.classList.add('second');
  editor.append(second);
  [touch, second].forEach(t => t.classList.add('down', 'press'));
  await tween(ms, t => {
    const d = from + (to - from) * t;
    place(touch, { x: p.x - d, y: p.y - d * .35 }); place(second, { x: p.x + d, y: p.y + d * .35 });
    onT(t);
  });
  await wait(90);
  touch.classList.remove('down', 'press');
  second.remove();
  await wait(120);
}

const screenFrame = () => roots.find(n => n.name === 'Roam');
const STEPS = [
  { name: 'Sketch', title: 'Sketch', text: 'Sketch a whole user flow with Apple Pencil: the screens, and arrows for how you move between them. Hold at the end of a stroke and Shape Assist snaps it clean.',
    setup() { editor.dataset.mode = 'draw'; setModeImages('draw'); setCamera(88, 74, .88); },
    async play() {
      let seed = 1;
      const beat = random(seed * 31 + 7);
      const strokes = async groups => { for (const group of groups) { for (const d of group.match(/M[^M]*/g)) { await penStroke(d.trim(), seed++); await wait(60 + beat() * 180); } await wait(180 + beat() * 420); } };
      await strokes(SKETCH.slice(0, 6));
      // The first card outline is drawn rough and held, so Shape Assist snaps it clean.
      const [rough, ...cardRest] = SKETCH[6].match(/M[^M]*/g).map(d => d.trim());
      const path = await penStroke(rough, 99, { rough: 3.2, hold: 520 });
      const clean = humanStroke(rough, 99, 0);
      clean.pts.forEach(q => { q.w = 3.4; });
      setInk(path, clean.pts, clean.pts.length - 1);
      path.classList.add('snap');
      await wait(700);
      path.classList.remove('snap');
      await wait(150);
      await strokes([cardRest.join(' ')]);
      await strokes(SKETCH.slice(7));
      await strokes([SKETCH_ARROWS[0], ...SKETCH_DETAILS, SKETCH_ARROWS[1], ...SKETCH_BOOKED]);
      pencil.classList.remove('down', 'hover');
      await wait(900);
    } },
  { name: 'Sketch to UI', title: 'Sketch to UI', text: 'Lasso the whole flow, write what you want, and Claude builds every screen as clean, editable auto layout, right below your sketch.',
    setup() { setMode('draw'); setCamera(40, 200, .6); this.groups = inkSketch(); },
    async play() {
      const strokes = this.groups.flat(), bounds = [8, 4, 1356, 866];
      await wait(500);
      await pickDrawTool('lasso');
      await lasso(682, 435, 720, 470);
      strokes.forEach(g => g.classList.add('picked'));
      lassoBounds = bounds; renderOverlay();
      await wait(380);
      const at = toScreen(bounds[2] - 420, bounds[1] + 60);
      const m = openMenu([{ label: 'Draw a Change' }, { label: 'Sketch to UI' }], { left: at.x + 18, top: at.y, origin: '0 0' });
      m.classList.add('lasso');
      await pickMenu(m, 'Sketch to UI');
      const panel = aiPanel({ title: 'Sketch to UI', top: refRow(thumbSVG(bounds, strokes), 'Using your canvas selection', '3 screens · 2 arrows'),
        actions: '<span class="lnk">Build Without AI</span><span class="prim" data-ui="primary">Generate with AI</span>' });
      await wait(700);
      // Write what you want: the notes go to Claude with the sketch.
      await handwrite(panel.querySelector('.sketchpad'), NOTES);
      await wait(400);
      await tapEl(panel.querySelector('[data-ui="primary"]'));
      setBusy(panel, true);
      // The generated flow, built hidden below the sketch so it can be previewed first.
      const { phone, details, booked } = flowScreens({ y: 1000 });
      const screens = [phone, details, booked];
      screens.forEach(f => { f.el.style.visibility = 'hidden'; });
      const flow = document.createElement('div');
      Object.assign(flow.style, { position: 'absolute', width: '1362px', height: '874px' });
      screens.forEach(f => { const c = f.el.cloneNode(true); Object.assign(c.style, { top: '0px', visibility: 'visible' }); flow.append(c); });
      await wait(2600);
      setBusy(panel, false);
      showResult(panel, 'Roam – 3 screens', { el: flow, w: 1362, h: 874 }, '<span class="lnk pad0">Edit Request</span><span class="prim" data-ui="insert">Insert Design</span>');
      await wait(2000);
      await tapEl(panel.querySelector('[data-ui="insert"]'));
      await closePanel(panel);
      strokes.forEach(g => g.classList.remove('picked'));
      lassoBounds = null;
      setMode('design'); setDrawTool('pencil');
      const { x, y, s } = CAM;
      await tween(800, t => { setCamera(x + (386 - x) * t, y + (122 - y) * t, s + (.42 - s) * t); renderOverlay(); });
      for (const f of screens) {
        const parts = [...f.children].sort((a, b) => a.y - b.y);
        parts.forEach(c => { c.el.style.opacity = 0; });
        f.el.style.visibility = '';
        select(f);
        for (const c of parts) { tween(260, t => { c.el.style.opacity = t; }).then(() => { c.el.style.opacity = ''; }); await wait(60); }
        await wait(250);
      }
      select(phone);
      await wait(2600);
    } },
  { name: 'Write to find', title: 'Write to find', text: 'Missing something? Write it with Apple Pencil. Graphite reads your handwriting and drops the component into the selected frame.',
    setup() { flowScreens(); setCamera(470, 84, .92); },
    async play() {
      const phone = screenFrame();
      await tap(toScreen(phone.ax + 300, phone.ay + 640), { after: () => select(phone) });
      await wait(350);
      await tapEl(ui('draw'), { after: () => { setMode('draw'); floatVisible = false; renderOverlay(); } });
      await wait(450);
      await tap({ x: 888, y: 962 });
      const panel = findPanel();
      await wait(900);
      await handwrite(panel.querySelector('.sketchpad'));
      const rec = ui('recognize');
      rec.classList.add('ready');
      await wait(400);
      await tapEl(rec);
      const tf = panel.querySelector('.tf');
      tf.classList.add('filled'); tf.textContent = 'tab bar';
      await wait(350);
      panel.querySelector('.scroll').insertAdjacentHTML('beforeend', `<div class="lib"><div class="ins" data-ins="Tab Bar">${img('plus-circle')}Insert Tab Bar</div></div>`);
      await wait(1300);
      const row = panel.querySelector('[data-ins="Tab Bar"]');
      await tapEl(row, { after: () => row.classList.add('active') });
      panel.classList.add('out');
      await wait(220);
      panel.remove();
      setMode('design');
      const bar = makeKit('Tab Bar', phone, 71, 413);
      bar.el.style.opacity = 0;
      select(bar);
      await tween(300, t => { bar.el.style.opacity = t; });
      bar.el.style.opacity = '';
      await wait(500);
      await dragNode(bar, 71, 806);
      await wait(1600);
    } },
  { name: 'Draw a Change', title: 'Draw a Change', text: 'Circle part of your design and sketch the change. Preview it, then apply it as one undoable edit.',
    setup() { flowScreens({ tabBar: true }); setCamera(470, 84, .92); },
    async play() {
      const phone = screenFrame(), card = listingCards(phone)[0];
      await tapEl(ui('draw'), { after: () => setMode('draw') });
      await wait(400);
      await pickDrawTool('lasso');
      await lasso(card.ax + card.w / 2, card.ay + card.h / 2, card.w * .66, card.h * .64);
      select(card, { float: false });
      await wait(380);
      const at = toScreen(card.ax + card.w, card.ay + card.h * .3);
      const m = openMenu([{ label: 'Draw a Change' }, { label: 'Sketch to UI' }], { left: at.x + 18, top: at.y, origin: '0 0' });
      m.classList.add('lasso');
      await pickMenu(m, 'Draw a Change');
      const panel = aiPanel({ title: 'Draw a Change', top: refRow(miniature(card, 84, 56, 'thumb'), 'Selected layers', 'Selected layer: Listing Card'),
        actions: '<span class="prim" data-ui="primary">Preview Change</span>' });
      await wait(900);
      await handwrite(panel.querySelector('.sketchpad'), CHANGE_INK);
      await wait(300);
      await tapEl(panel.querySelector('[data-ui="primary"]'));
      setBusy(panel, true);
      const badge = ratingBadge(card);
      const preview = card.el.cloneNode(true);
      remove(badge);
      await wait(2000);
      setBusy(panel, false);
      showResult(panel, 'Listing Card', { el: preview, w: card.w, h: card.h },
        '<span class="lnk pad0">Edit Request</span><span class="lnk" data-ui="apply">Apply to Frame</span><span class="prim">Insert Variation</span>');
      await wait(1800);
      const apply = panel.querySelector('[data-ui="apply"]');
      await tapEl(apply, { after: () => apply.classList.add('active') });
      await closePanel(panel);
      setMode('design'); setDrawTool('pencil');
      const applied = ratingBadge(card);
      applied.el.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      select(card);
      await wait(2400);
    } },
  { name: 'Auto layout', title: 'Auto layout', text: 'Build a new screen in auto layout from the first layer. Everything you add lands in the stack, rows nest inside it, and one gap change respaces it all.',
    setup() { flowScreens({ badge: true, tabBar: true }); setCamera(-561, 92, .88); },
    async play() {
      // 1. A new frame for the Saved tab, beside the booked screen.
      const X = 1440;
      await chooseTool('frame');
      const f = insert(new Node('frame', 'Saved', X, 0, 1, 1, { fill: C.cream }), null);
      sel = [f]; floatVisible = false; renderAll();
      await drag(toScreen(X, 0), toScreen(X + 402, 874), 700, t => { f.w = Math.max(1, Math.round(402 * t)); f.h = Math.max(1, Math.round(874 * t)); f.apply(); renderOverlay(); renderInspector(); });
      resetTool(); select(f);
      await wait(400);
      // 2. Auto layout on the empty frame.
      await objectMenu(toScreen(f.ax + 200, f.ay + 400), 'Add auto layout');
      f.al = { dir: 'v', gap: 16, pad: [20, 28], fixed: true };
      select(f);
      await wait(600);
      const next = () => { const kids = f.children.filter(c => !c.pinned); return kids.length ? Math.max(...kids.map(c => c.y + c.h)) + f.al.gap : f.al.pad[1]; };
      const settle = async () => { await reflowAnimated(f, 420); await wait(200); };
      // 3. Layers drop into the stack as they are made.
      await addText(f, 20, next(), 'Saved', { preset: 'Display' });
      await settle();
      // 4. Chips from the kit stack up, then become a row nested in the stack.
      await tapEl(ui('tab-assets'), { after: () => setPanelTab('assets') });
      await wait(300);
      const chips = [];
      for (const label of ['All', 'This weekend', 'Electric']) {
        select(f, { float: false });
        chips.push(await insertFromKit('Filter Chip', label));
        await reflowAnimated(f, 360);
      }
      await tapSelect(chips[0]);
      await moreAction('Select multiple (or hold ⇧)', () => {});
      for (const c of chips.slice(1)) { await tap(toScreen(c.ax + c.w / 2, c.ay + c.h / 2), { after: () => select([...sel, c]) }); await wait(80); }
      await objectMenu(toScreen(chips[1].ax + chips[1].w / 2, chips[1].ay + chips[1].h / 2), 'Add auto layout');
      const row = new Node('frame', 'Filters', chips[0].x, chips[0].y, 10, 10, { fill: null, al: { dir: 'h', gap: 8, pad: [0, 0] } });
      f.children.splice(f.children.indexOf(chips[0]), 0, row); row.parent = f; f.el.append(row.el); row.apply();
      chips.forEach(c => { f.children.splice(f.children.indexOf(c), 1); c.x -= row.x; c.y -= row.y; c.parent = row; row.children.push(c); row.el.append(c.el); c.apply(); });
      select(row);
      await reflowAnimated(f, 520);
      await wait(300);
      // 5. Saved cars as list rows, then a button; edit its label and it hugs the new text.
      for (const item of [['Trail Wagon', 'Sat · 5 seats', '$71'], ['Vista Electric', 'Sun · 4 seats', '$59'], ['Coastline SUV', 'Today · 7 seats', '$82']]) {
        select(f, { float: false });
        await insertFromKit('List Row', item);
        await reflowAnimated(f, 380);
      }
      select(f, { float: false });
      const button = await insertFromKit('Button');
      await reflowAnimated(f, 400);
      await retype(button.children[0], 'Compare prices');
      await reflowAnimated(f, 300);
      await tapEl(ui('tab-layers'), { after: () => setPanelTab('layers') });
      // 6. One gap change respaces the whole screen.
      await tap(toScreen(f.ax + 300, f.ay + 820), { after: () => select(f) });
      await wait(300);
      await swipeInspector(330);
      await field('gap', 24, () => { f.al.gap = 24; });
      await reflowAnimated(f, 600);
      await wait(700);
      await tap({ x: 1068, y: 900 }, { after: () => select([]) });
      await wait(2400);
    } },
  { name: 'Photos', title: 'Photos', text: 'Fill the listings and the details screen with photos from your library, then double-tap a photo to crop it right on the canvas.',
    setup() {
      const { cards, photo } = flowScreens({ badge: true, tabBar: true });
      ['photo-trail.jpg', 'photo-vista.jpg'].forEach((photo, i) => { cards[i + 2].children[0].image = photo; cards[i + 2].children[0].apply(); });
      this.photo = photo;
      setCamera(284, 92, .88);
    },
    async play() {
      const [a, b] = listingCards(screenFrame()), photo = this.photo;
      await wait(300);
      await deepSelect(a.children[0]);
      await fillFromPhotos(a.children[0], 'photo-bay.jpg', [533, 215]);
      await deepSelect(b.children[0]);
      await fillFromPhotos(b.children[0], 'photo-coast.jpg', [442, 215]);
      // The same car on its details screen.
      await deepSelect(photo, .4);
      await fillFromPhotos(photo, 'photo-bay.jpg', [533, 215]);
      // Double-tap the image fill to crop it on the canvas.
      const mid = () => toScreen(photo.ax + photo.w / 2, photo.ay + photo.h / 2);
      let hud;
      await doubleTap(mid(), () => { hud = cropHUD(); });
      await wait(500);
      await pinchOut(mid(), 14, 54, 700, t => { photo.zoom = 1 + .45 * t; photo.apply(); });
      await wait(200);
      const start = mid();
      await drag(start, { x: start.x - 30, y: start.y }, 520, t => { photo.focusX = .5 + .25 * t; photo.apply(); });
      await wait(300);
      await tapEl(ui('crop-done'), { after: () => hud.remove() });
      await tap({ x: 1040, y: 900 }, { after: () => select([]) });
      // The whole flow, finished.
      const { x, y, s } = CAM;
      await tween(1000, t => { setCamera(x + (672 - 681 * .6 - x) * t, y + (254 - y) * t, s + (.6 - s) * t); renderOverlay(); });
      window.__walkthrough.built = clock;
      await wait(2800);
    } }
];

let jumpTo = null;
// Every step's copy sits in the same grid cell, so the block is as tall as the longest
// one and nothing below it moves; switching is a crossfade.
function buildStepUI() {
  if (caption) caption.classList.add('stack');
  if (caption) caption.innerHTML = STEPS.map(st => `<div class="copy"><p>${st.text}</p></div>`).join('');
  const nav = document.querySelector('.steps');
  if (!nav) return;
  nav.innerHTML = STEPS.map(st => `<button type="button">${st.name}</button>`).join('');
  nav.querySelectorAll('button').forEach((b, k) => b.addEventListener('click', () => {
    if (k === captionChapter && jumpTo === null) return;
    showStep(k); jumpTo = k; abortAll();
  }));
}
function showStep(i) {
  captionChapter = i;
  if (caption) caption.querySelectorAll('.copy').forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
  const nav = document.querySelector('.steps');
  if (nav) nav.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
}
const fadeTargets = () => [world, inkLayer.parentNode, overlay, layerList, inspBody];
async function enterStep(i) {
  if (captionChapter !== i) showStep(i);
  // Calm hand-off between flows: a slow fade out, a moment of empty canvas, a slow
  // fade in, then a short pause on the new scene before anything moves.
  await tween(650, t => fadeTargets().forEach(el => { el.style.opacity = 1 - t; }));
  reset();
  editor.dataset.mode = 'design'; setModeImages('design');
  STEPS[i].setup();
  renderAll();
  fadeTargets().forEach(el => { el.style.opacity = 0; });
  await wait(250);
  await tween(750, t => fadeTargets().forEach(el => { el.style.opacity = t; }));
  await wait(1000);
}
async function runSteps() {
  buildStepUI();
  showStep(0);
  let i = 0;
  for (;;) {
    try {
      await enterStep(i);
      await STEPS[i].play();
      await wait(1400);
      i = (i + 1) % STEPS.length;
    } catch (e) {
      if (!(e instanceof Abort)) throw e;
      i = jumpTo ?? i; jumpTo = null;
      touch.classList.remove('down', 'press'); pencil.classList.remove('down', 'hover');
      editor.classList.remove('editing'); closeMenus();
      editor.querySelectorAll('.s2ui, .photos, .sheet-dim').forEach(el => el.remove());
      fadeTargets().forEach(el => { el.style.opacity = 1; });
    }
  }
}

// ---------------------------------------------------------------- loop
function reset() {
  roots = []; sel = []; multi = false; focus = null; editing = null; tool = 'select'; toolGroupOpen = false;
  counters = {}; floatVisible = false; layerScroll = 0; lassoBounds = null;
  editor.querySelectorAll('.s2ui, .photos, .sheet-dim').forEach(el => el.remove());
  setDrawTool('pencil'); setPanelTab('layers');
  world.innerHTML = ''; inkLayer.innerHTML = ''; closeMenus(); inspScroll = 0;
  editor.classList.remove('editing');
  setModeImages('draw');
  showChapter('draw');
  renderAll();
}
async function run() {
  for (;;) {
    reset();
    await sketch();
    window.__walkthrough.sketched = clock;
    await build();
    await tween(500, t => { editor.style.opacity = 1 - t; });
    reset();
    await tween(400, t => { editor.style.opacity = t; });
  }
}
preload.then(() => {
  buildChrome();
  reset();
  requestAnimationFrame(frame);
  (STEPPED ? runSteps : run)();
});
window.__walkthrough = { get clock() { return clock; }, get roots() { return roots; }, built: 0, sketched: 0 };
})();
