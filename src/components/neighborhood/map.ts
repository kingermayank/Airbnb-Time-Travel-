import { curveLinear, curveCatmullRom, line } from 'd3-shape';
import { neighborhoods, type MapId, type Label, type Place } from './places';
import icons from './icons.json';
import styles from './map.css?inline';
import template from './controls.html?raw';

async function villagePaths() {
  const { default: data } = await import('./village.json');
  return {
    coast: new Path2D(data.coast),
    parks: new Path2D(data.parks),
    streets: new Path2D(data.streets),
    lanes: new Path2D(data.lanes),
    avenues: new Path2D(data.avenues),
  };
}

// Keep styles, controls and pointer listeners local to one listing. Only the
// chosen terrain or the Village street geometry is fetched as the map nears view.
export async function mountMap(container: HTMLElement, key: MapId, signal: AbortSignal) {
  const world = neighborhoods.find(w => w.id === key)!;
  const city = key === 'nyc' ? await villagePaths() : null;
  const terrain = city ? null : new Image();
  if (terrain) {
    terrain.src = '/images/neighborhoods/' + key + '.webp';
    await terrain.decode();
  }
  if (signal.aborted) return;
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
    const [x, y] = world.home;
    const s = Math.max(width / 675, height / 425);
    return within({ x, y, s });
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
      cam = within({
        x: start.x + (end.x - start.x) * f,
        y: start.y + (end.y - start.y) * f,
        s: start.s + (end.s - start.s) * f,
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
    upper = Math.max(2.65, lower * 3);
    if (reset) cam = initial();
    else cam = within({ ...cam, s: (cam.s * initialZoom()) / old });
    if (selected !== null) cam = targetFor(selected);
    cancelAnimationFrame(anim);
    render();
  }
  function initialZoom() {
    return Math.max(width / 675, height / 425);
  }
  function nycMap() {
    const s = cam.s;
    if (!city) return;
    ctx.fillStyle = '#bfe3f6';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2 - cam.x * s, height / 2 - cam.y * s);
    ctx.scale(s, s);
    function area(geometry: Path2D, fill: string | null, stroke?: string, size = 1) {
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(geometry, 'evenodd');
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = size;
        ctx.stroke(geometry);
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    area(city.coast, '#eeece9', '#aed9ed', 0.55);
    area(city.parks, '#d4edc2');
    const r = Math.pow(1.6 / s, 0.24);
    area(city.streets, null, '#dfdcd7', 3.7 * r);
    area(city.avenues, null, '#d9d6ce', 6.2 * r);
    area(city.lanes, null, '#fefefd', 1.4 * r);
    area(city.streets, null, '#fff', 3.1 * r);
    area(city.avenues, null, '#fffefa', 5.35 * r);
    ctx.restore();
  }
  function track(p: Place) {
    const curve = world.id === 'nyc' ? curveLinear : curveCatmullRom.alpha(0.45);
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
      if (!allRoutes && selected !== j) return;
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
      if (routeProgress === 1 && ['pandora', 'nyc', 'nile'].includes(world.id))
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
    const nodes = [$('field'), $('tools'), $('key'), $('layer'), $('detail')];
    return nodes
      .filter(n => n.offsetHeight > 0 && n.offsetTop < height)
      .map(n => {
        const top = n === $('field') ? $('find').offsetTop : n.offsetTop;
        const left = n === $('field') ? $('find').offsetLeft : n.offsetLeft;
        return [left - 5, top - 5, left + n.offsetWidth + 5, top + n.offsetHeight + 5];
      });
  }
  function layout() {
    const [hx, hy] = pixel(...world.home);
    const m = innerWidth <= 650 ? 22 : 24;
    const shift = (el: HTMLElement, x: number, y: number) =>
      (el.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px');
    shift(home, hx - m, hy - m);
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
    taken.push(box(hx, hy, m * 2, m * 2, 6), ...obstacles());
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
        [x, y] = pixel(pt.x, pt.y);
      const b = box(x, y, 29, 29, 3);
      if (!available(b)) {
        el.style.visibility = 'hidden';
        continue;
      }
      el.style.visibility = 'visible';
      shift(el, x - 20, y - 20);
      taken.push(b);
      draw.push({ j, el, name, x, y, pt });
    }
    for (const { j, el, name, x, y, pt } of draw) {
      const l = pins[j].w;
      const options: Record<string, [number, number]> = {
        bottom: [x, y + 26],
        top: [x, y - 26],
        left: [x - 19 - l / 2, y],
        right: [x + 19 + l / 2, y],
      };
      const side = [pt.side, 'bottom', 'top', 'left', 'right'].find(d =>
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
      const show = cam.s / initialZoom() >= limit && available(b);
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
  }
  function render() {
    if (terrain) {
      ctx.drawImage(
        terrain,
        width / 2 - cam.x * cam.s,
        height / 2 - cam.y * cam.s,
        SIZE * cam.s,
        H * cam.s
      );
    } else nycMap();
    drawRoutes();
    $<HTMLButtonElement>('minus').disabled = cam.s <= lower + 0.0001;
    $<HTMLButtonElement>('plus').disabled = cam.s >= upper - 0.0001;
    const unit = world.meters / cam.s;
    const length = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].reduce((a, b) =>
      Math.abs(b / unit - 62) < Math.abs(a / unit - 62) ? b : a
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
        el.className = 'pin';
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
  function targetFor(j: number) {
    const [x, y] = world.home;
    const [tx, ty] = j < 0 ? world.home : [world.points[j].x, world.points[j].y];
    const obstaclesHere = obstacles();
    const body = $('detail'),
      mini = innerWidth <= 650;
    const right = $('tools').offsetWidth + 20;
    const desired = clamp(initialZoom() * (j < 0 ? 1.12 : 1.52), lower, upper);
    const bottom = mini ? 0 : Math.max(0, height - body.offsetTop);
    const fx = (width - right) / 2,
      fy = (height - bottom + ($('find').offsetHeight ? 56 : 0)) / 2;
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
    const scales = Array.from({ length: 19 }, (_, i) => desired - ((desired - lower) * i) / 18);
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
            penalty(xx, yy, 27) +
            penalty(xx + dx, yy + dy, 23) * 4;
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
        if (i === selected) continue;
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
    $('layer').hidden = selected !== null;
    $('layer').setAttribute('aria-pressed', String(allRoutes));
    $('detail').hidden = selected === null;
  }
  function select(j: number, fromBelow = false) {
    dismiss();
    field.blur();
    allRoutes = false;
    if (j === selected && !fromBelow) {
      clearDetail(true);
      return;
    }
    selected = j;
    const point = world.points[j];
    if (j < 0) {
      content(
        $('fact'),
        '<div class="stay"><img src="' +
          world.cover +
          '" alt=""><div><strong>' +
          world.title +
          '</strong><p>' +
          world.location +
          ' · ' +
          world.year +
          '</p></div></div>'
      );
    } else {
      const mode =
        point.ride.includes('foot') || point.ride.includes('walk')
          ? 'person-simple-walk'
          : world.transport;
      content(
        $('fact'),
        '<strong>' +
          point.name +
          '</strong><div class="travel">' +
          symbol(mode) +
          point.ride +
          ' from your stay</div><p>' +
          point.note +
          '</p>'
      );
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
    if (reset) moveTo(initial());
    else render();
  }
  function resetView() {
    dismiss();
    allRoutes = false;
    clearDetail(true);
    $('feedback').textContent = 'Centered on ' + world.title;
  }
  function toggleLayer() {
    dismiss();
    allRoutes = !allRoutes;
    clearDetail(true);
    if (allRoutes) animateRoutes();
    else drawRoutes();
    $('feedback').textContent = world.layer + (allRoutes ? ' shown' : ' hidden');
  }
  function dismiss() {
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
  $('layer').onclick = toggleLayer;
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
    if (!results.hidden || !$('source').hidden) {
      dismiss();
      field.blur();
    } else if (selected !== null) {
      clearDetail(true);
      view.focus({ preventScroll: true });
    } else if (dialog.open) expand();
    else if (allRoutes) toggleLayer();
  });
  document.addEventListener(
    'pointerdown',
    e => {
      if (!(e.composedPath()[0] as Element).closest('#find,#source,#credit')) dismiss();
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
    moved = false;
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
  });
  view.addEventListener('pointermove', ev => {
    if (!pointers.has(ev.pointerId)) return;
    pointers.set(ev.pointerId, local(ev));
    const p = touchState(),
      g = gesture;
    if (Math.hypot(p.x - g.x, p.y - g.y) > 3) moved = true;
    if (!moved) return;
    const anchor = anchorZoom(g.start, g.d ? (g.start.s * p.d) / g.d : g.start.s, g.x, g.y);
    cam = within({
      x: anchor.x - (p.x - g.x) / anchor.s,
      y: anchor.y - (p.y - g.y) / anchor.s,
      s: anchor.s,
    });
    render();
  });
  function endTouch(ev: PointerEvent) {
    if (!pointers.delete(ev.pointerId)) return;
    if (pointers.size) {
      gesture = touchState();
      moved = true;
    } else {
      view.classList.remove('drag');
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
      if (!dialog.open && !ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      zoom(Math.exp(-clamp(ev.deltaY, -150, 150) * 0.0035), ...local(ev), 0);
    },
    { passive: false }
  );

  mapEl.style.setProperty('--ink', world.color);
  mapEl.setAttribute('aria-label', 'Map of ' + world.location);
  $('place').innerHTML =
    world.location + '<span class="year"><span class="dot">·</span>' + world.year + '</span>';
  $('intro').textContent = world.intro;
  $('credit').textContent = key === 'nyc' ? 'Map data' : 'Illustrated map';
  $('source').innerHTML =
    key === 'nyc'
      ? '<strong>Greenwich Village, 1995</strong>Street geometry from <a href="https://github.com/fillerwriter/nyc-streets" target="_blank" rel="noopener">US Census TIGER/Line</a> and <a href="https://github.com/dwillis/nyc-maps" target="_blank" rel="noopener">NYC borough boundaries</a>. The 1995 places, parks and walks are illustrative. Central Perk is fictional.'
      : '<strong>About this map</strong>' +
        {
          nile: 'An artistic reconstruction of Giza in the Old Kingdom.',
          bay: 'An imagined future of San Francisco’s Presidio.',
          moon: 'An imagined neighborhood around the Lunar Hilton.',
          mars: 'An imagined settlement on the slopes of Olympus Mons.',
          pandora: 'An imagined route through Pandora’s floating mountains.',
        }[key] +
        ' Distances and travel times are illustrative.';
  content($('layer'), symbol('path') + world.layer);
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
