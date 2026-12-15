import { loadImagery, orbitalViews } from './imagery';
import { curveLinear, curveCatmullRom, line } from 'd3-shape';
import { neighborhoods, type MapId, type Label, type Place } from './places';
import icons from './icons.json';
import styles from './map.css?inline';
import template from './controls.html?raw';

// Keep styles, controls and pointer listeners local to one listing. Only the
// chosen image and its label data are fetched as the map nears view.
export async function mountMap(
  container: HTMLElement,
  key: MapId,
  signal: AbortSignal,
  cover: string
) {
  const world = neighborhoods.find(w => w.id === key)!;
  const plan = await loadImagery(key, signal);
  if (!plan || signal.aborted) return;
  const { image, streetLabels } = plan;
  const shadow = container.shadowRoot ?? container.attachShadow({ mode: 'open' });
  // All template, copy, icons and URLs are bundled with the app, never supplied by guests.
  shadow.innerHTML = '<style>' + styles + '</style>' + template;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => shadow.getElementById(id) as T;
  const mapEl = $('map'),
    view = $('viewport'),
    marks = $('marks'),
    home = $('home'),
    dialog = $<HTMLDialogElement>('large');
  const field = $<HTMLInputElement>('search'),
    results = $('results');
  const ctx = $<HTMLCanvasElement>('terrain').getContext('2d', { alpha: false })!,
    ink = $<HTMLCanvasElement>('lines').getContext('2d')!;
  const SIZE = 760,
    H = SIZE / 1.5,
    reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v: number, l: number, h: number) => Math.max(l, Math.min(h, v));
  const symbol = (n: string) => '<i aria-hidden="true" data-icon="' + n + '"></i>';
  function paintIcons(root: ParentNode = shadow) {
    for (const i of root.querySelectorAll<HTMLElement>('i[data-icon]')) {
      const icon = icons[i.dataset.icon as keyof typeof icons];
      i.style.setProperty(
        '--icon',
        'url("' + 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(icon) + '")'
      );
      i.setAttribute('aria-hidden', 'true');
    }
  }
  function content(el: Element, html: string) {
    el.innerHTML = html;
    paintIcons(el);
  }
  const pins: { el: HTMLButtonElement; name: HTMLElement; w: number }[] = [];
  const labels: { node: HTMLSpanElement; spec: Label; w: number }[] = [];
  let width = 1,
    height = 1,
    dpr = 1,
    lower = 1,
    upper = 4,
    cam = { x: 380, y: H / 2, s: 1 };
  let selected: number | null = null,
    allRoutes = false,
    popupIndex = -1,
    searchMatches: { p: Place; j: number }[] = [],
    anim = 0,
    routeAnim = 0,
    routeProgress = 1;
  let hideLabels = false,
    lastTier = 0,
    savedCamera: (typeof cam & { relative: number }) | null = null;
  const scaleStops = [1, 1.6, 2.4];
  const levelButtons = [...shadow.querySelectorAll<HTMLButtonElement>('#levels button')];
  const menuModes = [...shadow.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  function jumpTo(tier: number) {
    closeOrbit();
    if (selected !== null) clearDetail();
    dismiss();
    const start = initial();
    const centered = Math.hypot(cam.x - start.x, cam.y - start.y, cam.s - start.s) < 0.001;
    const [x, y] = centered ? world.home : [cam.x, cam.y];
    moveTo(tier === 0 ? initial() : { x, y, s: initialZoom() * scaleStops[tier] }, 430);
  }
  levelButtons.forEach((button, i) => (button.onclick = () => jumpTo(i)));
  function setTier(z: number) {
    const active = z < 1.32 ? 0 : z < 2.14 ? 1 : 2;
    if (lastTier !== active) {
      levelButtons.forEach((button, i) =>
        button.setAttribute('aria-pressed', String(i === active))
      );
      lastTier = active;
    }
  }
  function pixel(x: number, y: number): [number, number] {
    return [width / 2 + (x - cam.x) * cam.s, height / 2 + (y - cam.y) * cam.s];
  }
  function within(c: typeof cam) {
    const s = clamp(c.s, lower, upper),
      dx = width / (s * 2),
      dy = height / (s * 2);
    return { x: clamp(c.x, dx, SIZE - dx), y: clamp(c.y, dy, H - dy), s };
  }
  function initial() {
    // Frame each neighborhood as a whole. In wide maps the stay may
    // sit north or south of the features people are looking for.
    const centerY: Partial<Record<MapId, number>> = {
      mars: 257,
      nile: 245,
      atlantis: 236,
      berlin: 203,
      bay: 224,
      tokyo: 248,
      lascaux: 284,
      bermuda: 245,
      pandora: 251,
    };
    const portrait = width < height * 1.2;
    // Allow for the zoom controls to the right of the launch pad on phones.
    const x =
      portrait && key === 'mars'
        ? clamp(604 - (width / 2 - 86) / initialZoom(), world.home[0], 505)
        : world.home[0];
    const y = portrait ? world.home[1] : (centerY[key] ?? world.home[1]);
    return within({ x, y, s: initialZoom() });
  }
  function moveTo(target: typeof cam, ms = 440) {
    cancelAnimationFrame(anim);
    const end = within(target),
      start = cam,
      t0 = performance.now();
    if (!ms || reduce.matches) {
      cam = end;
      render();
      return;
    }
    function step(t: number) {
      const p = clamp((t - t0) / ms, 0, 1),
        f = 1 - Math.pow(1 - p, 3.4);
      // Interpolate inverse scale for the centre so the point beneath the cursor stays fixed.
      const scale = start.s * Math.pow(end.s / start.s, f);
      const offset =
        Math.abs(end.s - start.s) < 0.001
          ? f
          : (1 / start.s - 1 / scale) / (1 / start.s - 1 / end.s);
      cam = within({
        x: start.x + (end.x - start.x) * offset,
        y: start.y + (end.y - start.y) * offset,
        s: scale,
      });
      render();
      if (p < 1) anim = requestAnimationFrame(step);
    }
    anim = requestAnimationFrame(step);
  }
  function anchorZoom(from: typeof cam, s: number, x: number, y: number) {
    s = clamp(s, lower, upper);
    return within({
      x: from.x + (x - width / 2) * (1 / from.s - 1 / s),
      y: from.y + (y - height / 2) * (1 / from.s - 1 / s),
      s,
    });
  }
  function zoom(by: number, x = width / 2, y = height / 2, ms = 290) {
    dismiss();
    moveTo(anchorZoom(cam, cam.s * by, x, y), ms);
  }
  function measure(reset = false) {
    const w = view.clientWidth,
      h = view.clientHeight;
    if (!w || !h) return;
    const old = initialZoom();
    width = w;
    height = h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    mapEl.style.setProperty('--available', height + 'px');
    for (const c of [ctx, ink]) {
      c.canvas.width = Math.round(width * dpr);
      c.canvas.height = Math.round(height * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    lower = Math.max(width / SIZE, height / H);
    upper = Math.max(3.45, initialZoom() * 2.85);
    if (reset) cam = initial();
    else cam = within({ ...cam, s: (cam.s * initialZoom()) / old });
    if (selected !== null) cam = targetFor(selected);
    cancelAnimationFrame(anim);
    render();
  }
  function initialZoom() {
    return Math.max(width / (key === 'mars' ? SIZE : 734), height / 488);
  }
  function track(p: Place) {
    const curve = ['titanic', 'nyc', 'tokyo', 'berlin'].includes(world.id)
      ? curveLinear
      : curveCatmullRom.alpha(0.45);
    const points = [world.home, ...p.via, [p.x, p.y]].map(([x, y]) => pixel(x, y));
    return new Path2D(line().curve(curve)(points) || '');
  }
  function drawRoutes() {
    ink.clearRect(0, 0, width, height);
    if (!allRoutes && (selected === null || selected < 0)) return;
    ink.save();
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    world.points.forEach((p, j) => {
      if (p.minZoom || (!allRoutes && selected !== j)) return;
      const active = selected === j,
        line = track(p);
      const length =
        [world.home, ...p.via, [p.x, p.y]].reduce(
          (n, v, k, a) => (k ? n + Math.hypot(v[0] - a[k - 1][0], v[1] - a[k - 1][1]) : 0),
          0
        ) * cam.s;
      const amt = length * 1.1 * routeProgress;
      ink.globalAlpha = active ? 1 : 0.85;
      ink.setLineDash(routeProgress === 1 ? [] : [amt, 50000]);
      ink.lineWidth = active ? 6 : 4.4;
      ink.strokeStyle = '#ffffffe6';
      ink.stroke(line);
      ink.strokeStyle = world.trail;
      ink.lineWidth = active ? 3.45 : 2.5;
      if (
        routeProgress === 1 &&
        [
          'pandora',
          'nyc',
          'nile',
          'persia',
          'titanic',
          'lascaux',
          'atlantis',
          'agra',
          'berlin',
        ].includes(world.id)
      )
        ink.setLineDash(world.id === 'nyc' ? [1, 5] : [6, 5]);
      ink.stroke(line);
    });
    ink.restore();
  }
  function animateRoutes() {
    cancelAnimationFrame(routeAnim);
    if (reduce.matches) {
      routeProgress = 1;
      drawRoutes();
      return;
    }
    const now = performance.now();
    function f(t: number) {
      routeProgress = 1 - (1 - clamp((t - now) / 545, 0, 1)) ** 2.3;
      drawRoutes();
      if (routeProgress < 1) routeAnim = requestAnimationFrame(f);
    }
    routeProgress = 0;
    routeAnim = requestAnimationFrame(f);
  }
  // Keep selectable markers away from the actual control and card bounds.
  function obstacles() {
    const nodes = [$('field'), $('tools'), $('key'), $('modes'), $('detail')];
    return nodes
      .filter(n => n.offsetHeight > 0 && n.offsetTop < height)
      .map(n => {
        const top = n === $('field') ? $('find').offsetTop : n.offsetTop;
        const left = n === $('field') ? $('find').offsetLeft : n.offsetLeft;
        return [left - 5, top - 5, left + n.offsetWidth + 5, top + n.offsetHeight + 5];
      });
  }
  function layout() {
    const ratio = cam.s / initialZoom();
    setTier(ratio);
    const [hx, hy] = pixel(...world.home);
    // Keep the end of the pin on the roof, with the icon floating above it.
    const m = 21;
    const lift = 32;
    home.hidden = hideLabels;
    const shift = (el: HTMLElement, x: number, y: number) =>
      (el.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px');
    shift(home, hx - m, hy - m - lift);
    const taken: number[][] = [];
    const box = (x: number, y: number, w: number, h: number, p = 3) => [
      x - w / 2 - p,
      y - h / 2 - p,
      x + w / 2 + p,
      y + h / 2 + p,
    ];
    const available = (b: number[]) =>
      b[0] >= 3 &&
      b[2] < width - 3 &&
      b[1] >= 3 &&
      b[3] < height - 3 &&
      !taken.some(a => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    taken.push(...obstacles());
    if (!hideLabels) taken.push(box(hx, hy - lift + 6, m * 2, m * 2 + 12, 5));
    const order = pins.map((pin, j) => j);
    if (selected !== null && selected >= 0) order.unshift(...order.splice(selected, 1));
    const draw: {
      j: number;
      el: HTMLElement;
      name: HTMLElement;
      x: number;
      y: number;
      pt: Place;
    }[] = [];
    for (const j of order) {
      const pt = world.points[j],
        { el, name } = pins[j],
        [x, anchor] = pixel(pt.x, pt.y),
        y = anchor - 21;
      const minScale =
        pt.minZoom === 1.28 &&
        width < 510 &&
        ['titanic', 'atlantis', 'berlin', 'agra', 'moon'].includes(world.id)
          ? 0.95
          : pt.minZoom || 0;
      if ((hideLabels || ratio < minScale) && selected !== j) {
        if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
        continue;
      }
      const b = box(x, y, pt.minZoom ? 24 : 29, pt.minZoom ? 24 : 29, 3);
      if (!available(b)) {
        el.style.visibility = 'hidden';
        continue;
      }
      if (el.style.visibility !== 'visible') {
        el.style.visibility = 'visible';
        if (pt.minZoom && !reduce.matches)
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 190 });
      }
      shift(el, x - 20, y - 20);
      taken.push(b);
      draw.push({ j, el, name, x, y, pt });
    }
    for (const { j, el, name, x, y, pt } of draw) {
      const l = pins[j].w;
      const options: Record<string, [number, number]> = {
        bottom: [x, y + 29],
        top: [x, y - 26],
        left: [x - 19 - l / 2, y],
        right: [x + 19 + l / 2, y],
      };
      const side = [pt.side, 'top', 'left', 'right', 'bottom'].find(d =>
        available(box(options[d][0], options[d][1], l, 15, 1))
      );
      if (side) {
        el.dataset.side = side;
        name.style.visibility = 'inherit';
        taken.push(box(options[side][0], options[side][1], l, 16, 4));
      } else name.style.visibility = 'hidden';
    }
    for (const { node, spec, w } of labels) {
      const [, px, py, , angle = 0, limit = 0] = spec,
        [x, y] = pixel(px, py),
        a = Math.abs((angle * Math.PI) / 180);
      const b = box(x, y, w * Math.cos(a) + 15 * Math.sin(a), w * Math.sin(a) + 15 * Math.cos(a));
      const show =
        !hideLabels &&
        !(world.id === 'nyc' && spec[3] === 'road' && ratio > 1.23) &&
        ratio >= limit &&
        !(ratio > 2.1 && spec[3] === 'area') &&
        available(b);
      node.style.visibility = show ? 'visible' : 'hidden';
      if (show) {
        node.style.transform =
          'translate(' +
          Math.round(x - w / 2) +
          'px,' +
          Math.round(y - 8) +
          'px) rotate(' +
          angle +
          'deg)';
        taken.push(b);
      }
    }
    // Label the actual street segments in the viewport, in screen pixels.
    if (streetLabels && ratio > 1.23 && !hideLabels) {
      ctx.save();
      ctx.font = (ratio > 2 ? '540 12px' : '520 11px') + ' Figtree, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = 'rgba(12,18,22,.74)';
      ctx.fillStyle = '#fcfcfc';
      for (const [name, segments] of Object.entries(streetLabels)) {
        let placed: { x: number; y: number; a: number; b: number[] } | undefined,
          score = -Infinity;
        for (const [u, v, degrees, len] of segments) {
          const [x, y] = pixel(u, v);
          if (x < 19 || x > width - 19 || y < 16 || y > height - 16) continue;
          const rank = len * 0.31 - Math.hypot(x - width / 2, y - height / 2) * 0.04;
          if (rank < score) continue;
          const a = (degrees * Math.PI) / 180,
            w = ctx.measureText(name).width,
            c = Math.abs(Math.cos(a)),
            s = Math.abs(Math.sin(a));
          const b = box(x, y, w * c + 12 * s, w * s + 12 * c, 4);
          if (!available(b)) continue;
          score = rank;
          placed = { b, x, y, a };
        }
        if (placed) {
          const { x, y, a, b } = placed;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a);
          ctx.strokeText(name, 0, 0);
          ctx.fillText(name, 0, 0);
          ctx.restore();
          taken.push(b);
        }
      }
      ctx.restore();
    }
  }
  function render() {
    const [left, top] = pixel(0, 0);
    ctx.drawImage(image, left, top, SIZE * cam.s, H * cam.s);
    drawRoutes();
    $<HTMLButtonElement>('minus').disabled = cam.s <= lower + 0.0001;
    $<HTMLButtonElement>('plus').disabled = cam.s >= upper - 0.0001;
    const unit = world.meters / cam.s;
    const length = [0.5, 1, 2, 3, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].reduce(
      (a, b) => (Math.abs(b / unit - 62) < Math.abs(a / unit - 62) ? b : a)
    );
    $('scale').textContent = length >= 1000 ? length / 1000 + ' km' : length + ' m';
    $('scale').style.width = Math.max(36, length / unit) + 'px';
    layout();
  }
  function indexLabels() {
    pins.forEach(obj => (obj.w = obj.name.offsetWidth));
    labels.forEach(obj => (obj.w = obj.node.offsetWidth));
  }
  function markers() {
    marks.replaceChildren();
    home.setAttribute('aria-label', world.title + ' · Your stay');
    home.title = world.title;
    pins.push(
      ...world.points.map((pt, j) => {
        const el = document.createElement('button');
        el.className = pt.minZoom ? 'pin local' : 'pin';
        el.setAttribute('aria-label', pt.name + ', ' + pt.ride);
        el.setAttribute('aria-pressed', 'false');
        el.dataset.side = pt.side;
        content(
          el,
          '<span class="spot">' +
            symbol(pt.icon) +
            '</span><span class="name">' +
            pt.name +
            '</span>'
        );
        el.addEventListener('click', () => select(j));
        marks.append(el);
        return { el, name: el.querySelector<HTMLElement>('.name')!, w: 0 };
      })
    );
    labels.push(
      ...world.labels.map(spec => {
        const node = document.createElement('span');
        node.textContent = spec[0];
        node.className = 'word ' + spec[3];
        node.setAttribute('aria-hidden', 'true');
        marks.append(node);
        return { node, spec, w: 0 };
      })
    );
    indexLabels();
  }
  // Pin heads sit above their anchors. Leave room for the full height of
  // the home pin when the destination is directly north of the stay.
  function pinSeparation(x: number, y: number) {
    const dx = Math.abs(x - world.home[0]);
    const dy = Math.abs(y - world.home[1]);
    return Math.min(52 / dx, (y < world.home[1] ? 58 : 52) / dy);
  }
  function targetFor(j: number) {
    const p = world.points[j];
    if (p?.minZoom) {
      const s = Math.max(
        cam.s,
        initialZoom() * Math.max(p.minZoom + 0.13, 2.14),
        pinSeparation(p.x, p.y)
      );
      let xx = width < 600 ? 17 : 0;
      const panel = $('detail');
      if (panel.offsetTop < height && (H - p.y) * s < height - panel.offsetTop + 42) {
        xx = Math.min(xx, width / 2 - panel.offsetLeft - panel.offsetWidth - 42);
      }
      return within({ s, x: p.x + xx / s, y: p.y - 20 / s });
    }
    const [x, y] = world.home;
    const [tx, ty] = j < 0 ? world.home : [world.points[j].x, world.points[j].y];
    const obstaclesHere = obstacles();
    const body = $('detail'),
      mini = innerWidth <= 650;
    const right = $('tools').offsetWidth + 20;
    const minimum = j < 0 ? lower : Math.max(lower, pinSeparation(tx, ty));
    const desired = clamp(initialZoom() * (j < 0 ? 1.12 : 1.52), minimum, upper);
    const bottom = mini ? 0 : Math.max(0, height - body.offsetTop);
    const fx = (width - right) / 2,
      fy = (height - bottom + 44 + ($('find').offsetHeight ? 56 : 0)) / 2;
    // Test placements nearest the visual center. A full route is preferable
    // to a closer crop. Keep the destination visible on tall portrait maps.
    let best = Infinity,
      result = initial();
    function penalty(x: number, y: number, r: number) {
      let edge = Math.min(x, y, width - x, height - y);
      for (const a of obstaclesHere)
        edge = Math.min(edge, Math.max(a[0] - x, x - a[2], a[1] - y, y - a[3]));
      return (edge < r ? 10000 + 300 * (r - edge) : 0) + Math.max(0, r + 13 - edge) ** 2;
    }
    const steps = [0, -5, 5, -12, 12, -26, 26, -46, 46, -68, 68, -96, 96, -132, 132, -172, 172];
    const scales = Array.from({ length: 19 }, (_, i) => desired - ((desired - minimum) * i) / 18);
    for (const s of scales) {
      const shrink = (desired - s) / desired;
      const cost = shrink * shrink * 15600;
      if (cost > best) break;
      const dx = (tx - x) * s,
        dy = (ty - y) * s;
      for (const u of steps) {
        for (const v of steps) {
          const c = within({
            x: (x + tx) / 2 + (width / 2 - fx - u) / s,
            y: (y + ty) / 2 + (height / 2 - fy - v) / s,
            s,
          });
          const xx = width / 2 + (x - c.x) * s,
            yy = height / 2 + (y - c.y) * s;
          const score =
            cost +
            ((xx + dx / 2 - fx) ** 2 + (yy + dy / 2 - fy) ** 2) * 0.12 +
            penalty(xx, yy - 32, 27) +
            penalty(xx + dx, yy + dy - 21, 23) * 4;
          if (score < best) {
            best = score;
            result = c;
          }
        }
      }
    }
    return result;
  }
  function syncSelection() {
    const nearby = $('nearby');
    nearby.replaceChildren();
    if (selected !== null) {
      for (const [i, entry] of world.points.entries()) {
        if (entry.minZoom || i === selected) continue;
        const button = document.createElement('button');
        button.className = 'row';
        content(button, summary(entry) + symbol('caret-right'));
        button.lastElementChild!.className = 'more';
        button.onclick = () => {
          select(i);
          $('close').focus({ preventScroll: true });
        };
        nearby.append(button);
      }
      $('detail').scrollTop = 0;
    }
    pins.forEach(({ el }, j) => {
      el.dataset.active = String(selected === j);
      el.setAttribute('aria-pressed', el.dataset.active);
    });
    home.setAttribute('aria-expanded', String(selected === -1));
    $('highlights')
      .querySelectorAll('button')
      .forEach((b, j) => b.setAttribute('aria-pressed', String(selected === j)));
    $('modes').hidden = selected !== null;
    redrawLayer();
    $('detail').hidden = selected === null;
  }
  function select(j: number, fromBelow = false) {
    closeOrbit();
    dismiss();
    field.blur();
    if (selected === null) savedCamera = { ...cam, relative: cam.s / initialZoom() };
    allRoutes = false;
    hideLabels = false;
    if (j === selected && !fromBelow) {
      clearDetail(true);
      return;
    }
    selected = j;
    const point = world.points[j];
    if (j < 0) {
      content(
        $('fact'),
        '<div class="stay"><img alt=""><div><strong>' +
          world.title +
          '</strong><p>' +
          world.location +
          ' · ' +
          world.year +
          '</p></div></div>'
      );
      const photo = $('fact').querySelector('img')!;
      photo.onerror = () => {
        photo.hidden = true;
      };
      photo.src = world.cover || cover;
    } else {
      const mode = point.minZoom
        ? point.icon
        : point.ride.includes('by boat')
          ? 'boat'
          : point.ride.includes('foot') || point.ride.includes('walk')
            ? 'person-simple-walk'
            : world.transport;
      content(
        $('fact'),
        '<strong>' +
          point.name +
          '</strong><div class="travel">' +
          symbol(mode) +
          point.ride +
          (point.minZoom ? '' : ' from your stay') +
          '</div><p>' +
          point.note +
          '</p>' +
          (point.minZoom
            ? ''
            : '<button id="explore">' +
              symbol('magnifying-glass-plus') +
              'Explore this area</button>')
      );
      if (!point.minZoom)
        $('explore').onclick = () => {
          clearDetail();
          moveTo({ x: point.x, y: point.y, s: initialZoom() * scaleStops[2] }, 530);
        };
    }
    syncSelection();
    if (height !== view.clientHeight) measure();
    else moveTo(targetFor(j), 520);
    animateRoutes();
    if (fromBelow) {
      mapEl.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'center' });
      $('close').focus({ preventScroll: true });
    }
  }
  function clearDetail(reset = false) {
    selected = null;
    syncSelection();
    if (height !== view.clientHeight) measure();
    if (reset)
      moveTo(savedCamera ? { ...savedCamera, s: savedCamera.relative * initialZoom() } : initial());
    else render();
    savedCamera = null;
  }
  function resetView() {
    dismiss();
    allRoutes = false;
    hideLabels = false;
    savedCamera = null;
    clearDetail(true);
    $('feedback').textContent = 'Centered on ' + world.title;
  }
  const imageryTitle = 'Imagery only';
  function redrawLayer() {
    const mode = hideLabels ? 'terrain' : allRoutes ? 'routes' : 'places';
    const title = hideLabels ? imageryTitle : allRoutes ? world.layer : 'Map layers';
    if ($('layer').textContent !== title)
      content($('layer'), symbol(allRoutes ? 'path' : 'stack') + title);
    for (const button of menuModes)
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    $('choices').querySelector('[data-mode="routes"] strong')!.textContent = world.layer;
    $('choices').querySelector('[data-mode="terrain"] strong')!.textContent = imageryTitle;
  }
  function modeChoice(m: string | undefined) {
    dismiss();
    allRoutes = m === 'routes';
    hideLabels = m === 'terrain';
    if (allRoutes) animateRoutes();
    redrawLayer();
    render();
    $('feedback').textContent =
      (allRoutes ? world.layer : hideLabels ? imageryTitle : 'Places') + ' shown';
  }

  menuModes.forEach(btn => {
    btn.insertAdjacentHTML('beforeend', symbol('check'));
    btn.lastElementChild!.className = 'selectedmark';
    btn.onclick = () => {
      modeChoice(btn.dataset.mode);
      $('layer').focus({ preventScroll: true });
    };
  });
  function dismiss() {
    $('choices').hidden = true;
    $('layer').setAttribute('aria-expanded', 'false');
    results.hidden = true;
    field.value = '';
    $('clear').hidden = true;
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
    $('source').hidden = true;
    $('credit').setAttribute('aria-expanded', 'false');
    popupIndex = -1;
  }
  const summary = (point: Place) =>
    '<span class="round">' +
    symbol(point.icon) +
    '</span><span><strong>' +
    point.name +
    '</strong><small>' +
    point.ride +
    '</small></span>';
  function suggest() {
    const q = field.value.toLocaleLowerCase().trim();
    searchMatches = world.points
      .map((p, j) => ({ p, j }))
      .filter(({ p }) => (p.name + ' ' + p.ride + ' ' + p.note).toLocaleLowerCase().includes(q));
    const markup = searchMatches
      .map(
        ({ p, j }, i) =>
          '<div class="item" role="option" id="opt-' +
          i +
          '" data-place="' +
          j +
          '" aria-selected="false">' +
          summary(p) +
          '</div>'
      )
      .join('');
    content(results, markup || '<p>No matches. Try a different place.</p>');
    $('clear').hidden = false;
    results.hidden = false;
    popupIndex = -1;
    field.setAttribute('aria-expanded', 'true');
    field.removeAttribute('aria-activedescendant');
  }
  field.addEventListener('input', suggest);
  field.addEventListener('focus', suggest);
  field.addEventListener('click', () => {
    if (results.hidden) suggest();
  });
  field.addEventListener('keydown', ev => {
    const n = searchMatches.length;
    if (n && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
      ev.preventDefault();
      if (results.hidden) suggest();
      popupIndex =
        popupIndex < 0
          ? ev.key === 'ArrowUp'
            ? n - 1
            : 0
          : (popupIndex + (ev.key === 'ArrowUp' ? -1 : 1) + n) % n;
      Array.from(results.children).forEach((o, j) =>
        o.setAttribute('aria-selected', String(j === popupIndex))
      );
      const el = $('opt-' + popupIndex);
      field.setAttribute('aria-activedescendant', el.id);
      el.scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter' && n && !results.hidden) {
      ev.preventDefault();
      select(searchMatches[Math.max(0, popupIndex)].j);
      $('close').focus({ preventScroll: true });
    } else if (ev.key === 'Tab') dismiss();
  });
  $('clear').onclick = () => {
    dismiss();
    field.blur();
  };
  results.addEventListener('click', ev => {
    const item = (ev.target as Element).closest<HTMLElement>('[data-place]');
    if (item) select(Number(item.dataset.place));
  });
  $('credit').onclick = () => {
    const open = $('source').hidden;
    dismiss();
    $('source').hidden = !open;
    $('credit').setAttribute('aria-expanded', String(open));
  };
  $('layer').onclick = () => {
    const open = $('choices').hidden;
    dismiss();
    $('choices').hidden = !open;
    $('layer').setAttribute('aria-expanded', String(open));
  };
  // The regional photograph is a different scale from the local map. Keep
  // the local camera intact when the guest travels to orbit and back.
  const region = $('region');
  const orbit = $('orbit');
  const localPanels = [view, $('find'), $('tools'), $('modes'), $('key')];
  function closeOrbit() {
    if (region.hidden) return;
    region.hidden = true;
    orbit.setAttribute('aria-expanded', 'false');
    for (const panel of localPanels) panel.inert = false;
    orbit.focus({ preventScroll: true });
  }
  if (key === 'mars' || key === 'moon') {
    const info = orbitalViews[key];
    const photo = $<HTMLImageElement>('orbitalPhoto');
    const site = $('returnToSite');
    const credit = $<HTMLAnchorElement>('attribution');
    const globe = $('globe');
    orbit.hidden = false;
    orbit.title = 'View ' + info.title + ' from orbit';
    $('regionTitle').textContent = info.title;
    $('planet').textContent = info.location;
    $('description').textContent = info.description;
    credit.textContent = info.credit;
    credit.href = info.href;
    region.dataset.body = key;
    photo.alt = info.title + ' as seen from orbit';
    photo.onerror = () => {
      globe.hidden = true;
    };
    site.style.left = info.x + '%';
    site.style.top = info.y + '%';
    site.textContent = info.site;
    site.setAttribute('aria-label', 'Return to ' + info.site);
    site.onclick = $('exitOrbit').onclick = closeOrbit;
    orbit.onclick = () => {
      dismiss();
      if (!photo.src) photo.src = '/images/neighborhoods/satellite/' + key + '-orbit.jpg';
      region.hidden = false;
      orbit.setAttribute('aria-expanded', 'true');
      for (const panel of localPanels) panel.inert = true;
      $('exitOrbit').focus({ preventScroll: true });
    };
  }
  home.onclick = () => select(-1);
  $('close').onclick = () => {
    clearDetail(true);
    view.focus({ preventScroll: true });
  };
  $('plus').onclick = () => zoom(1.43);
  $('minus').onclick = () => zoom(1 / 1.43);
  $('reset').onclick = resetView;
  let previousOverflow: string | null = null;
  function lockPage() {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
  }
  function unlockPage() {
    if (previousOverflow === null) return;
    document.documentElement.style.overflow = previousOverflow;
    previousOverflow = null;
  }
  function expand() {
    dismiss();
    if (dialog.open) {
      dialog.close();
      unlockPage();
      $('anchor').append(mapEl);
    } else {
      dialog.append(mapEl);
      dialog.showModal();
      lockPage();
    }
    const label = dialog.open ? 'Close expanded map' : 'Expand map';
    $('expand').setAttribute('aria-label', label);
    $('expand').title = label;
    content($('expand'), symbol(dialog.open ? 'arrows-in-simple' : 'arrows-out-simple'));
    indexLabels();
    measure();
    $('expand').focus({ preventScroll: true });
  }
  $('expand').onclick = expand;
  dialog.oncancel = ev => {
    ev.preventDefault();
    if (dialog.open) expand();
  };
  mapEl.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    if (!region.hidden) closeOrbit();
    else if (!results.hidden || !$('source').hidden || !$('choices').hidden) {
      const layers = !$('choices').hidden;
      dismiss();
      field.blur();
      if (layers) $('layer').focus({ preventScroll: true });
    } else if (selected !== null) {
      clearDetail(true);
      view.focus({ preventScroll: true });
    } else if (dialog.open) expand();
    else if (allRoutes || hideLabels) modeChoice('places');
  });
  document.addEventListener(
    'pointerdown',
    e => {
      if (!(e.composedPath()[0] as Element).closest('#find,#source,#credit,#choices,#layer'))
        dismiss();
    },
    { signal }
  );
  view.addEventListener('keydown', ev => {
    if (ev.target !== view) return;
    const delta = 62 / cam.s;
    const step = (
      { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] } as Record<
        string,
        number[]
      >
    )[ev.key];
    if (step) moveTo({ ...cam, x: cam.x + delta * step[0], y: cam.y + delta * step[1] }, 140);
    else if (ev.key === '+' || ev.key === '=') zoom(1.4);
    else if (ev.key === '-') zoom(1 / 1.4);
    else if (ev.key === 'Home') resetView();
    else return;
    ev.preventDefault();
  });
  // Use an anchor under the fingers so pinch and wheel zoom don't jump to the middle.
  const pointers = new Map<number, [number, number]>();
  let gesture: ReturnType<typeof touchState>,
    moved = false,
    lastMove = 0,
    speedX = 0,
    speedY = 0;
  function local(e: MouseEvent): [number, number] {
    const r = view.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function touchState() {
    const [a, b = a] = Array.from(pointers.values());
    return {
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      d: Math.hypot(a[0] - b[0], a[1] - b[1]),
      start: cam,
    };
  }
  view.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || (ev.target as Element).closest('button') || pointers.size >= 2) return;
    cancelAnimationFrame(anim);
    pointers.set(ev.pointerId, local(ev));
    view.setPointerCapture(ev.pointerId);
    moved = pointers.size === 2;
    gesture = touchState();
    view.classList.add('drag');
    speedX = 0;
    speedY = 0;
    lastMove = performance.now();
  });
  view.addEventListener('pointermove', ev => {
    if (!pointers.has(ev.pointerId)) return;
    pointers.set(ev.pointerId, local(ev));
    const p = touchState(),
      g = gesture;
    if (Math.hypot(p.x - g.x, p.y - g.y) > 3) moved = true;
    if (!moved) return;
    const anchor = anchorZoom(g.start, g.d ? (g.start.s * p.d) / g.d : g.start.s, g.x, g.y);
    const now = performance.now(),
      dt = Math.max(8, now - lastMove),
      prev = cam;
    cam = within({
      x: anchor.x - (p.x - g.x) / anchor.s,
      y: anchor.y - (p.y - g.y) / anchor.s,
      s: anchor.s,
    });
    if (pointers.size === 1) {
      speedX = 0.54 * speedX + (0.46 * (cam.x - prev.x)) / dt;
      speedY = 0.54 * speedY + (0.46 * (cam.y - prev.y)) / dt;
    }
    lastMove = now;
    render();
  });
  function endTouch(ev: PointerEvent) {
    if (!pointers.delete(ev.pointerId)) return;
    if (pointers.size) {
      gesture = touchState();
      moved = true;
      speedX = speedY = 0;
    } else {
      view.classList.remove('drag');
      if (moved && performance.now() - lastMove < 63 && !reduce.matches && ev.type === 'pointerup')
        moveTo(
          {
            ...cam,
            x: cam.x + clamp(speedX * 110, -120 / cam.s, 120 / cam.s),
            y: cam.y + clamp(speedY * 110, -120 / cam.s, 120 / cam.s),
          },
          310
        );
      if (!moved && ev.type === 'pointerup' && selected !== null) clearDetail(true);
    }
  }
  for (const key of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    view.addEventListener(key, endTouch);
  view.addEventListener('dblclick', ev => {
    if (!(ev.target as Element).closest('button')) zoom(1.65, ...local(ev));
  });
  view.addEventListener(
    'wheel',
    ev => {
      if (!results.hidden || !$('choices').hidden || !$('source').hidden) return;
      if (!dialog.open && !ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const delta = clamp(ev.deltaY * (ev.deltaMode === 1 ? 16 : 1), -120, 120);
      zoom(Math.exp(-delta * (ev.ctrlKey ? 0.009 : 0.0031)), ...local(ev), 0);
    },
    { passive: false }
  );

  mapEl.style.setProperty('--ink', world.color);
  mapEl.setAttribute('aria-label', 'Map of ' + world.location);
  $('place').innerHTML =
    world.location + '<span class="year"><span class="dot">·</span>' + world.year + '</span>';
  $('intro').textContent = world.intro;
  $('credit').textContent = key === 'nyc' ? 'Map data' : 'Map info';
  $('source').innerHTML =
    key === 'nyc'
      ? '<strong>Greenwich Village, 1995</strong>Generated overhead view based on <a href="https://github.com/fillerwriter/nyc-streets" target="_blank" rel="noopener">US Census TIGER/Line</a> and <a href="https://github.com/dwillis/nyc-maps" target="_blank" rel="noopener">NYC borough boundaries</a>. Streets, parks, 1995 places and walks are approximate. Central Perk is fictional.'
      : '<strong>About this map</strong>' +
        {
          nile: 'An artistic reconstruction of Giza in the Old Kingdom.',
          bay: 'An imagined future of San Francisco’s Presidio.',
          moon: 'An imagined neighborhood around the Lunar Hilton.',
          mars: 'An imagined settlement on the slopes of Olympus Mons.',
          pandora: 'An imagined route through Pandora’s floating mountains.',
          area: 'An imaginary desert village for guests, with fictional roads and buildings.',
          berlin: 'A fictional neighborhood in wartime Berlin.',
          lascaux: 'An interpretation of the Vézère valley in the Paleolithic.',
          tokyo: 'A parallel Tokyo where the Shōwa era continued.',
          agra: 'A garden plan inspired by Mughal Agra.',
          persia: 'An imagined encampment in the Persian hills.',
          bermuda: 'An imagined reef around the research platform. Unsuitable for navigation.',
          titanic: 'An imagined arrangement of first-class spaces across several decks.',
          atlantis: 'An imagined city of canals before the island disappeared.',
        }[key] +
        ' Local imagery is AI-generated. Distances and travel times are approximate.';
  redrawLayer();
  content(
    $('highlights'),
    world.points
      .slice(0, 3)
      .map(
        (pt, j) =>
          '<button class="row" data-pick="' +
          j +
          '">' +
          summary(pt) +
          symbol('caret-right') +
          '</button>'
      )
      .join('')
  );
  for (const b of $('highlights').querySelectorAll('button')) {
    b.lastElementChild!.className = 'more';
    b.onclick = () => select(Number(b.dataset.pick), true);
  }

  paintIcons();
  markers();
  syncSelection();
  measure(true);
  const observer = new ResizeObserver(() => {
    if (width !== view.clientWidth || height !== view.clientHeight) {
      indexLabels();
      measure();
    }
  });
  observer.observe(view);
  document.fonts.ready.then(() => {
    if (!signal.aborted) {
      indexLabels();
      render();
    }
  });
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      cancelAnimationFrame(anim);
      cancelAnimationFrame(routeAnim);
      if (dialog.open) dialog.close();
      unlockPage();
      shadow.replaceChildren();
    },
    { once: true }
  );
}
