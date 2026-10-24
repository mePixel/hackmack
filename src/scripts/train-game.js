/**
 * Train game — clicking the footer skyline's train turns the track into a
 * small endless runner: the train holds still, obstacles roll in from the
 * right, Space (or a tap) jumps. Escape or the ✕ returns to the idle scene.
 * The scenery layers scroll at their data-depth for parallax, and each car
 * replays the locomotive's jump once it reaches the same spot on the track.
 * All units are SVG user units of the skyline (2 units per pixel block).
 * On narrow screens the viewBox crops to the left part of the scene so the
 * train and obstacles render larger; the game plays within that view.
 */
const B = 2;
const GROUND = 40;
const TRAIN_X = 20;
const WIDTH = 660;
const NARROW_WIDTH = 264;
const GRAVITY = 250;
const JUMP = 100;
const PALETTE = ['#526b35', '#323929', '#768f58'];
const SHAPES = [
  ['.#.', '###'],
  ['##', '##'],
  ['#', '#', '#'],
  ['###', '#.#'],
];

export function init() {
  const svg = document.querySelector('.footer__skyline');
  const train = svg?.querySelector('.sky__train');
  if (!svg || !train) return;
  const field = svg.querySelector('.sky__obstacles');
  const score = svg.querySelector('.sky__score');
  const quit = svg.querySelector('.sky__quit');
  const layers = [...svg.querySelectorAll('.sky__layer')].map((el) => ({ el, depth: Number(el.dataset.depth) }));
  const cars = [...train.querySelectorAll('.sky__car')].map((el) => ({ el, x: Number(el.dataset.x), w: Number(el.dataset.w), y: 0 }));
  const loco = cars[cars.length - 1];
  const front = loco.x + loco.w;

  let view = WIDTH;
  const narrow = window.matchMedia('(max-width: 810px)');
  const fit = () => {
    view = narrow.matches ? NARROW_WIDTH : WIDTH;
    svg.setAttribute('viewBox', `0 0 ${view} 43`);
    svg.setAttribute('width', view);
    score.setAttribute('x', view - 36);
    quit.setAttribute('x', view - 4);
  };
  fit();
  narrow.addEventListener('change', fit);

  let state = 'idle';
  let obstacles = [];
  let y = 0;
  let vy = 0;
  let dist = 0;
  let nextGap = 0;
  let last = 0;
  let clock = 0;
  let trail = [];
  let frame = 0;
  let best = 0;
  try { best = Number(localStorage.getItem('train-game-best')) || 0; } catch {}

  const speed = () => Math.min(110 + dist / 25, 240);
  const points = () => Math.floor(dist / 10);

  const spawn = () => {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    shape.forEach((row, r) => [...row].forEach((c, x) => {
      if (c !== '#') return;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x * B);
      rect.setAttribute('y', GROUND - (shape.length - r) * B);
      rect.setAttribute('width', B);
      rect.setAttribute('height', B);
      rect.setAttribute('fill', PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      g.appendChild(rect);
    }));
    field.appendChild(g);
    obstacles.push({ g, x: view, w: shape[0].length * B, h: shape.length * B });
    // Leave at least one full jump of track between obstacles, more as it speeds up.
    nextGap = speed() * (0.9 + Math.random() * 1.2) + front;
  };

  const draw = () => {
    const snap = (v) => Math.round(v / B) * B;
    train.style.transform = `translateX(${TRAIN_X}px)`;
    cars.forEach((c) => { c.el.style.transform = `translateY(${snap(-c.y)}px)`; });
    layers.forEach((l) => { l.el.style.transform = `translateX(${-snap((dist * l.depth) % WIDTH)}px)`; });
    obstacles.forEach((o) => { o.g.style.transform = `translateX(${snap(o.x)}px)`; });
  };

  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const v = speed();
    dist += v * dt;
    if (y > 0 || vy > 0) {
      vy -= GRAVITY * dt;
      y = Math.max(0, y + vy * dt);
      if (y === 0) vy = 0;
    }
    // Each car follows the loco's height from when the loco stood where the car is now.
    clock += dt;
    trail.push([clock, y]);
    while (trail.length > 2 && trail[1][0] < clock - 1) trail.shift();
    cars.forEach((c) => {
      const at = clock - (loco.x - c.x) / v;
      let h = 0;
      for (const [t, ty] of trail) { if (t > at) break; h = ty; }
      c.y = c === loco ? y : h;
    });
    obstacles.forEach((o) => { o.x -= v * dt; });
    obstacles = obstacles.filter((o) => (o.x + o.w > 0 ? true : (o.g.remove(), false)));
    const tail = obstacles[obstacles.length - 1];
    if (!tail || view - tail.x >= nextGap) spawn();

    const hit = obstacles.some((o) => cars.some((c) => o.x < TRAIN_X + c.x + c.w && o.x + o.w > TRAIN_X + c.x && c.y < o.h));
    draw();
    if (hit) return over();
    score.textContent = String(points());
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    obstacles.forEach((o) => o.g.remove());
    obstacles = [];
    y = vy = dist = clock = 0;
    trail = [];
    cars.forEach((c) => { c.y = 0; });
    nextGap = 0;
    state = 'playing';
    svg.classList.add('is-playing');
    train.setAttribute('aria-label', 'Jump (Space)');
    score.textContent = 'space to jump';
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const over = () => {
    state = 'over';
    best = Math.max(best, points());
    try { localStorage.setItem('train-game-best', String(best)); } catch {}
    score.textContent = `${points()} · best ${best} · space to retry`;
  };

  const exit = () => {
    cancelAnimationFrame(frame);
    obstacles.forEach((o) => o.g.remove());
    obstacles = [];
    state = 'idle';
    svg.classList.remove('is-playing');
    train.style.transform = '';
    cars.forEach((c) => { c.el.style.transform = ''; });
    layers.forEach((l) => { l.el.style.transform = ''; });
    train.setAttribute('aria-label', 'Play the train game');
    score.textContent = '';
  };

  const jump = () => {
    if (y === 0 && vy === 0) vy = JUMP;
  };

  const press = () => {
    if (state === 'playing') jump();
    else start();
  };

  // The train has a padded hit area; on touch screens a tap anywhere on the scene also starts.
  let pointer = 'mouse';
  train.addEventListener('click', (e) => {
    if (state === 'idle') { e.stopPropagation(); start(); }
  });
  svg.addEventListener('click', () => {
    if (state === 'idle' && pointer === 'touch') start();
  });
  svg.addEventListener('pointerdown', (e) => {
    pointer = e.pointerType;
    if (state === 'idle' || e.target === quit) return;
    e.preventDefault();
    press();
  });
  quit.addEventListener('click', exit);
  document.addEventListener('keydown', (e) => {
    if (state === 'idle') {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === train) { e.preventDefault(); start(); }
      return;
    }
    if (e.key === 'Escape') return exit();
    if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); press(); }
  });
}
