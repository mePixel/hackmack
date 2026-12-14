// One logical pixel is about 3 CSS pixels. Keep the horizon at the same
// height while adapting the width of the valley to the screen.
export function createValley(canvas, train) {
  const height = canvas.height;
  const width = Math.round(height * canvas.clientWidth / canvas.clientHeight);
  canvas.width = width;
  const narrow = width < 255;
  const scenery = document.createElement('canvas');
  scenery.width = width;
  scenery.height = height;
  const background = scenery.getContext('2d');
  const frame = canvas.getContext('2d');

  // Stable details across redraws.
  let seed = 42;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  function box(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  const sky = background.createLinearGradient(0, 0, 0, 166);
  sky.addColorStop(0, '#112e2a');
  sky.addColorStop(0.52, '#426a50');
  sky.addColorStop(0.78, '#aaba69');
  sky.addColorStop(1, '#ffe09a');
  box(background, sky, 0, 0, width, height);

  const stars = Array.from({ length: Math.round(width / 3) }, () => ({
    x: Math.floor(random() * width),
    y: Math.floor(random() * 98),
    phase: random() * 6.28,
  })).filter(({ x, y }) => y < 46 || Math.abs(x - width / 2) > 90);

  // Cut a crescent out of the sky with two offset circular arcs.
  const moonX = Math.round(width * 0.83);
  const moonY = narrow ? 22 : 32;
  for (let y = -8; y <= 8; y++) {
    for (let x = -8; x <= 8; x++) {
      if (x ** 2 + y ** 2 <= 64 && (x - 4) ** 2 + (y + 3) ** 2 > 56) {
        box(background, '#fff1be', moonX + x, moonY + y, 1, 1);
      }
    }
  }

  // Sunlit cloud banks.
  for (let i = 0; i < width / 10; i++) {
    const x = random() * width;
    const y = 93 + random() * 58;
    for (let j = 0; j < 5; j++) {
      const rise = 1 + Math.floor(random() * 5);
      box(background, '#93ad76', x + j * 6, y - rise, 9, rise);
    }
    box(background, '#e9e99e', x - 5, y, 44, 1);
  }

  // Draw each peak in horizontal strips with a jagged, shaded snow cap.
  function peak(x, top, size, rock, shadow) {
    let edge = 0;
    for (let row = 0; row < size; row++) {
      edge += random() - 0.5;
      const left = Math.round(x - row * 0.92 + edge + random() * 2);
      const right = Math.round(x + row * 1.15 + random() * 2);
      const split = Math.round(x + row * 0.28 + edge * 2);
      const snow = row < size * 0.21;
      box(background, snow ? '#fff9db' : rock, left, top + row, split - left, 1);
      box(background, snow ? '#c1d7b6' : shadow, split, top + row, right - split, 1);
      for (let ridge = 1; ridge <= 3; ridge++) {
        const offset = row * ridge * 0.29;
        const ice = row < size * (0.32 + Math.sin(ridge * 2) * 0.07);
        box(background, ice ? '#fff9db' : shadow, split - offset, top + row, Math.ceil(random() * 3), 1);
      }
    }
  }

  for (let x = 0; x < width + 50; x += 38) {
    peak(x, 131 + Math.floor(random() * 20), 80, '#91a56c', '#688955');
  }
  const summit = narrow ? 125 : 91;
  peak(width * 0.08, summit, 119, '#76955d', '#436d50');
  peak(width * 0.93, summit - 10, 136, '#82a165', '#406449');

  function pine(x, base, size, color) {
    for (let row = 0; row < size; row++) {
      const spread = Math.floor(row * 0.22 + (row % 5) * 0.4);
      box(background, color, x - spread, base - size + row, spread * 2 + 1, 1);
    }
  }

  function powerLines() {
    const steel = '#203a2e';
    const inset = Math.round(width * (narrow ? 0.1 : 0.17));
    const span = width - 2 * inset;
    const top = narrow ? 136 : 109;
    const sag = narrow ? 19 : 36;

    // Continue the cables uphill beyond the two pylons.
    for (let x = 0; x < width; x++) {
      const t = (x - inset) / span;
      const drop = t < 0 || t > 1
        ? Math.min(x - inset, width - inset - x) * 0.22
        : 4 * sag * t * (1 - t);
      box(background, steel, x, top + 5 + drop, 1, 1);
      box(background, steel, x, top + 12 + drop, 1, 1);
    }

    for (const x of [inset, width - inset]) {
      for (let row = 0; row < 180 - top; row++) {
        const leg = Math.floor(row / 8);
        const brace = Math.round(leg * (1 - (row % 8) / 4));
        for (const side of [-1, 1]) {
          box(background, steel, x + side * leg, top + row, 1, 1);
          box(background, steel, x + side * brace, top + row, 1, 1);
        }
      }
      for (const offset of [5, 12]) {
        const arm = offset === 5 ? 5 : 7;
        box(background, steel, x - arm, top + offset - 2, arm * 2 + 1, 1);
        for (const side of [-1, 1]) {
          box(background, steel, x + side * arm, top + offset - 1, 1, 2);
        }
      }
    }
  }

  for (let layer = 0; layer < 2; layer++) {
    if (layer === 1) powerLines();
    const color = layer ? '#214532' : '#39643f';
    for (let x = 0; x < width; x++) {
      const slope = Math.abs(x / width - 0.5) * 2;
      const y = 170 + layer * 14 - slope * (narrow ? 14 : 33) + Math.sin(x / 16) * 4;
      box(background, color, x, y, 1, 70);
      if (x % 3 === 0) pine(x, y, Math.floor(random() * 10), color);
    }
  }

  const rail = 181;
  const ink = '#112b21';
  for (let x = 0; x < width; x++) {
    const arch = x % 32 - 16;
    const depth = Math.abs(arch) >= 13 ? 26 : 17 - Math.sqrt(169 - arch * arch);
    box(background, ink, x, rail, 1, Math.round(depth));
    box(background, '#547457', x, rail + 1, 1, 1);
    if (x % 4 === 0) box(background, ink, x, rail - 2, 1, 2);
  }
  box(background, ink, 0, rail - 2, width, 1);
  for (let x = 0; x < width; x += 4) {
    const size = 6 + 43 * Math.pow(Math.abs(2 * x / width - 1), 6);
    pine(x, 210, Math.floor(size * (0.6 + random())), '#0e231c');
  }

  function balloon(x, y) {
    const stripes = ['#db4e53', '#fff0bd', '#ff805b', '#fff0bd', '#cc4256'];
    const radii = [4, 6, 8, 9, 9, 10, 10, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3];
    radii.forEach((radius, row) => {
      for (let i = -radius; i <= radius; i++) {
        const stripe = Math.floor((i + radius) * 5 / (2 * radius + 1));
        box(frame, stripes[stripe], x + i, y + row, 1, 1);
      }
    });
    for (const dx of [-2, 2]) box(frame, ink, x + dx, y + 19, 1, 4);
    box(frame, '#ffbc68', x - 2, y + 22, 5, 3);
    box(frame, '#953b48', x - 2, y + 24, 5, 1);
  }

  // Draw the train once. Moving its own layer lets it travel between
  // the enlarged pixels of the landscape without blurring the artwork.
  const sprite = train.getContext('2d');
  const pixelWidth = canvas.clientWidth / width;
  train.style.width = train.width * pixelWidth + 'px';
  train.style.height = train.height / height * 100 + '%';
  train.style.top = (rail - 12) / height * 100 + '%';
  for (let car = 0; car < 4; car++) {
    const x = car * 26;
    box(sprite, ink, x, 7, 26, 3);
    box(sprite, '#de3849', x, 1, 25, 8);
    box(sprite, '#fff0cf', x + 1, 0, 23, 2);
    box(sprite, '#ff9770', x, 7, 25, 1);
    for (let pane = 0; pane < 5; pane++) {
      box(sprite, '#ffdf86', x + 2 + pane * 5, 3, 3, 3);
    }
  }
  box(sprite, '#ff5751', 103, 3, 2, 6);
  box(sprite, '#fff6b8', 104, 6, 2, 2);

  const shade = frame.createRadialGradient(width / 2, 108, 12, width / 2, 108, narrow ? 94 : 144);
  shade.addColorStop(0, '#0d2417ce');
  shade.addColorStop(1, '#0d241700');

  let lastSkyFrame = -1;
  return (time) => {
    const front = (width * 0.7 + time * 25) % (width + 110);
    train.style.transform = `translateX(${(front - 103) * pixelWidth}px)`;

    // The stars and balloon only need 20 frames per second.
    const skyFrame = Math.floor(time * 20);
    if (skyFrame === lastSkyFrame) return;
    lastSkyFrame = skyFrame;
    frame.drawImage(scenery, 0, 0);
    for (const star of stars) {
      const glow = Math.sin(time * 2 + star.phase + star.y);
      frame.globalAlpha = 0.65 + glow * 0.35;
      const arm = glow > 0.94 ? 1 : 0;
      box(frame, '#fff4cd', star.x - arm, star.y, 1 + arm * 2, 1);
      box(frame, '#fff4cd', star.x, star.y - arm, 1, 1 + arm * 2);
    }
    frame.globalAlpha = 1;
    balloon(width * (narrow ? 0.2 : 0.14) + 7 * Math.sin(time / 4),
      (narrow ? 10 : 33) + 4 * Math.sin(time * 1.4));
    box(frame, shade, 0, 0, width, height);
  };
}
