// Draw previews and downloads in the same logical coordinate system.
(() => {
  'use strict';
  const WIDTH = 1275;
  const FONT = '-apple-system, BlinkMacSystemFont, system-ui, "Helvetica Neue", Arial, "Inter", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

  function font(ctx, size, weight = 400) {
    ctx.font = weight + ' ' + size + 'px ' + FONT;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (-size * .011) + 'px';
  }

  function timestamp(date, time) {
    let day = '', clock = '';
    if (/^\d{4}-\d\d-\d\d$/.test(date)) {
      const local = new Date(date + 'T12:00');
      if (!isNaN(local.getTime())) {
        day = local.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
      }
    }
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      const hour = Number(time.slice(0, 2));
      clock = (hour % 12 || 12) + time.slice(2) + (hour < 12 ? ' AM' : ' PM');
    }
    return [day, clock];
  }

  // Preserve explicit blank lines, indentation and consecutive spaces. Split
  // words that cannot fit on a line at grapheme boundaries, including emoji.
  function wrap(text, max, measure) {
    const rows = [];
    for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
      let row = '', gap = '';
      for (const part of line.match(/ +|[^ ]+/gu) || []) {
        if (part.startsWith(' ')) { gap = part; continue; }
        if (row && measure(row + gap + part) > max) {
          rows.push(row);
          row = '';
          gap = gap.slice(1);
        }
        const next = gap + part;
        gap = '';
        if (measure(row + next) <= max) { row += next; continue; }
        const units = segmenter ? segmenter.segment(next) : Array.from(next);
        for (const piece of units) {
          const unit = segmenter ? piece.segment : piece;
          if (row && measure(row + unit) > max) {
            rows.push(row);
            row = '';
          }
          row += unit;
        }
      }
      rows.push(row);
    }
    return rows;
  }

  function outline(ctx, x, y, w, h, right) {
    const r = Math.min(73, h / 2, w / 2);
    const inset = r * .237;
    ctx.save();
    ctx.translate(right ? x + w : x, y);
    if (right) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.bezierCurveTo(w - inset, 0, w, inset, w, r);
    ctx.lineTo(w, h - r);
    ctx.bezierCurveTo(w, h - inset, w - inset, h, w - r, h);
    ctx.lineTo(65, h);
    ctx.bezierCurveTo(55, h, 48, h + 12, 28, h + 20);
    ctx.bezierCurveTo(24, h + 21, 23, h + 18, 25, h + 15);
    ctx.bezierCurveTo(32, h + 4, 33, h - 4, 25, h - 11);
    ctx.bezierCurveTo(6, h - 27, 0, h - 34, 0, h - r);
    ctx.lineTo(0, r);
    ctx.bezierCurveTo(0, inset, inset, 0, r, 0);
    ctx.closePath();
    ctx.fillStyle = right ? '#007aff' : '#e9e9eb';
    ctx.fill();
    ctx.restore();
  }

  // Sample a small copy once per decoded contact, favoring colorful areas over
  // highlights and shadows. Only the ink and paper change, never the photo.
  const paletteCache = new WeakMap();
  function photoColor(image) {
    if (!image) return [23, 105, 156];
    if (paletteCache.has(image)) return paletteCache.get(image);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 32;
    const ctx = tile.getContext('2d');
    ctx.drawImage(image, 0, 0, 32, 32);
    const pixels = ctx.getImageData(0, 0, 32, 32).data;
    const hues = Array.from({length: 12}, () => [0, 0, 0, 0]);
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
      const delta = Math.max(r, g, b) - Math.min(r, g, b);
      if (delta < 24 || pixels[i+3] < 128) continue;
      const angle = Math.atan2(Math.sqrt(3) * (g - b), 2*r - g - b);
      const bin = hues[(Math.round(angle * 6 / Math.PI) + 12) % 12];
      const weight = delta * delta / Math.max(r, g, b) * (r > g && g > b ? .45 : 1);
      bin[0] += r * weight;
      bin[1] += g * weight;
      bin[2] += b * weight;
      bin[3] += weight;
    }
    const best = hues.reduce((a, b) => a[3] >= b[3] ? a : b);
    const color = best[3] ? best.slice(0, 3).map(c => c / best[3]) : [73, 91, 109];
    paletteCache.set(image, color);
    return color;
  }

  function palette(image, custom) {
    const rgb = photoColor(image);
    const hex = arr => '#' + arr.map(c => Math.round(c).toString(16).padStart(2,'0')).join('');
    const tint = hex(rgb.map(c => 255 * .92 + c * .08));
    const background = custom || tint;
    const [r,g,b] = background.slice(1).match(/../g).map(s => {
      const f = parseInt(s, 16) / 255;
      return f < .04045 ? f / 12.92 : ((f + .055) / 1.055) ** 2.4;
    });
    const light = .2126*r + .7152*g + .0722*b;
    const dark = light < .179;
    const ink = dark ? '#ffffff' : light < .21 ? '#000000' : '#101011';
    const peak = Math.max(...rgb);
    const accent = hex(rgb.map(c => dark ? 177 + 78*c/peak : 112*c/peak));
    return {tint, background, ink, accent};
  }

  // Blur a small, cropped copy so the edge effect also works on browsers
  // without canvas filters. Only blend it into the selected transition.
  let soft;
  function blurEdge(ctx, image, source, w, h, left, spread, strength) {
    if (!strength) return;
    soft ??= document.createElement('canvas');
    const scale = Math.min(320, 2200 / strength) / Math.max(w, h);
    const cols = soft.width = Math.max(1, Math.round(w * scale));
    const rows = soft.height = Math.max(1, Math.round(h * scale));
    const layer = soft.getContext('2d', {willReadFrequently:true});
    layer.imageSmoothingQuality = 'high';
    layer.drawImage(image, ...source, 0, 0, cols, rows);
    const pixels = layer.getImageData(0, 0, cols, rows);
    const data = pixels.data, tmp = new Uint8ClampedArray(data.length);
    // Separable five-tap smoothing. Repeat the outside pixels at the bounds
    // to keep the bottom and right sides solid even at high blur settings.
    function smooth(src, dst, length, lines, step, stride) {
      for (let line = 0; line < lines; line++) {
        for (let i = 0; i < length; i++) {
          const offset = line*stride + i*step;
          const a = offset - Math.min(2, i)*step, b = offset - Math.min(1, i)*step;
          const d = offset + Math.min(1, length-1-i)*step, e = offset + Math.min(2, length-1-i)*step;
          for (let k = 0; k < 4; k++) {
            dst[offset+k] = (src[a+k] + 4*src[b+k] + 6*src[offset+k] + 4*src[d+k] + src[e+k]) / 16;
          }
        }
      }
    }
    smooth(data, tmp, cols, rows, 4, cols*4);
    smooth(tmp, data, rows, cols, cols*4, 4);
    const band = Math.max(spread, strength / 500);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const t = Math.min(1, (left ? x / cols : y / rows) / band);
        data[(y*cols+x)*4+3] *= Math.min(1, strength/12) * (1 - t*t*(3 - 2*t));
      }
    }
    layer.putImageData(pixels, 0, 0);
    ctx.drawImage(soft, 0, 0, w, h);
  }

  function fadeEdge(ctx, w, h, left, spread, color) {
    if (!spread) return;
    const gradient = ctx.createLinearGradient(0, 0, left ? w*spread : 0, left ? 0 : h*spread);
    gradient.addColorStop(0, color);
    gradient.addColorStop(.035, color);
    gradient.addColorStop(.25, color + 'd7');
    gradient.addColorStop(.75, color + '28');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }

  function drawPortrait(ctx, image, frame, q, background) {
    const {scale} = frame;
    const excessX = Math.max(0, image.naturalWidth * scale - frame.w);
    const excessY = Math.max(0, image.naturalHeight * scale - frame.h);
    const source = [excessX*q.x/(100*scale), excessY*q.y/(100*scale), frame.w/scale, frame.h/scale];
    // Even the widest fades leave an untouched area at the bottom right.
    const left = (q.leftSpread ?? 28) * .0085, top = (q.topSpread ?? 12) * .0085;
    // Align the photo and both fade layers to the same whole pixels. A
    // fractional first row can otherwise leave a hairline above the fade.
    const ratio = ctx.getTransform().a;
    const w = Math.round(frame.w * ratio), h = Math.round(frame.h * ratio);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, ctx.canvas.width - w, ctx.canvas.height - h);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, ...source, 0, 0, w, h);
    blurEdge(ctx, image, source, w, h, true, left, q.leftBlur);
    blurEdge(ctx, image, source, w, h, false, top, q.topBlur);
    fadeEdge(ctx, w, h, true, left, background);
    fadeEdge(ctx, w, h, false, top, background);
    ctx.restore();
    return {excessX, excessY};
  }

  function quoteFont(ctx, size) {
    ctx.font = '500 ' + size + 'px Georgia, "Times New Roman", Times, serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = -size * .034 + 'px';
  }

  function quotedText(raw) {
    let text = raw.trim();
    if (!text) return '';
    if (/^["“][\s\S]*["”]$/.test(text)) text = text.slice(1, -1).trim();
    return '“' + text + '”';
  }

  // Measure each candidate with the actual canvas font, including emoji and
  // explicit line breaks. Prefer one fewer line when it costs little type size.
  function fitQuote(ctx, text, width, height, cap) {
    const measure = line => ctx.measureText(line).width;
    function fit(maxLines) {
      let lo = 0, hi = cap + 1, lines;
      while (hi - lo > 1) {
        const size = Math.floor((lo + hi) / 2);
        quoteFont(ctx, size);
        const rows = wrap(text, width, measure);
        if (rows.length <= maxLines && rows.length * size * 1.08 <= height) {
          lo = size;
          lines = rows;
        } else hi = size;
      }
      if (!lines) {
        quoteFont(ctx, 1);
        lines = wrap(text, width, measure);
        lo = Math.min(1, height / (lines.length * 1.08));
      }
      return {lines, size: lo, height: lo * 1.08 * lines.length};
    }
    const block = fit(Infinity);
    if (block.lines.length >= 2 && block.lines.length <= 5) {
      const shorter = fit(block.lines.length - 1);
      if (shorter.size >= block.size * .86) return shorter;
    }
    return block;
  }

  function paintQuote(canvas, message, settings, image, width) {
    const q = message.quote;
    const square = q.shape === 'square';
    const W = 1536, H = square ? W : 864;
    canvas.width = square ? width : Math.ceil(width / 16) * 16;
    canvas.height = canvas.width * H / W;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not allocate the preview. Try closing other tabs.');
    const colors = palette(image, q.color);
    const text = quotedText(message.text);
    const name = q.showName ? settings.name.trim() : '';
    const local = new Date(message.date + 'T12:00');
    const date = q.showDate && !isNaN(local.getTime())
      ? local.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}) : '';
    const hasCredit = !!(name || date);
    const left = 136, gap = 24;
    const creditHeight = hasCredit ? 31 + (name ? 65 : 0) + (date ? 47 : 0) : 0;
    const space = hasCredit ? 46 : 0;
    ctx.save();
    ctx.scale(canvas.width / W, canvas.width / W);

    // Wide cards reserve a column for the photo. Square cards place it below
    // the quote, alongside the byline. Dense quotes reclaim some photo space.
    function layout(factor) {
      let frame = null;
      if (image) {
        const boxW = (square ? 666 : 604) * q.size / 100 * factor;
        const boxH = Math.min(square ? 742 : H, boxW * (square ? 1.04 : 1.25));
        const scale = Math.max(boxW / image.naturalWidth, boxH / image.naturalHeight) * q.zoom / 100;
        // Below cover zoom, shrink the visible bounds to the real image.
        // Always anchor to the corner, never sample outside the contact crop.
        const w = Math.min(boxW, image.naturalWidth * scale);
        const h = Math.min(boxH, image.naturalHeight * scale);
        frame = {x: W - w, y: H - h, w, h, scale};
      }
      const column = frame ? frame.x - left - gap : W - 2*left;
      const lineWidth = square ? W - 2*left : column;
      const stacked = square && frame;
      const area = stacked ? frame.y - 136 - gap : H - 2*(square ? 136 : 90) - creditHeight - space;
      const quote = fitQuote(ctx, text, lineWidth, area, square ? 146 : 122);
      const top = stacked ? 136 + (area - quote.height)/2
        : (H - quote.height - creditHeight - space)/2 + 12;
      const rule = stacked ? frame.y + (frame.h - creditHeight)/2 : top + quote.height + space;
      return {frame, column, lineWidth, quote, top, rule};
    }
    let plan = layout(1);
    if (image && plan.quote.size < 68) plan = layout(Math.max(.7, .7 + .3*plan.quote.size/68));
    const {frame, column, lineWidth, quote, top, rule} = plan;
    const pan = frame && drawPortrait(ctx, image, frame, q, colors.background);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = colors.ink;
    quoteFont(ctx, quote.size);
    quote.lines.forEach((line,i) => {
      ctx.fillText(line, left, top + (.88 + i * 1.08) * quote.size, lineWidth);
    });
    if (hasCredit) {
      ctx.fillStyle = colors.accent;
      ctx.fillRect(left + 2, rule, 110, 6);
      ctx.fillStyle = colors.ink;
      let y = rule + 31;
      if (name) {
        font(ctx, 54, 700);
        ctx.fillText(name, left, y + 63, column);
        y += 65;
      }
      if (date) {
        font(ctx, 37, 400);
        ctx.fillText(date, left, y + 42, column);
      }
    }
    ctx.restore();
    return {colors, pan, width: W, height: H};
  }

  window.paintMessage = function(canvas, message, settings, image, width = 2550) {
    if (message.mode === 'quote') return paintQuote(canvas, message, settings, image, width);
    paintBubble(canvas, message, settings, image, width);
  };

  function paintBubble(canvas, message, settings, photoImage, width = 2550) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not allocate the preview. Try closing other tabs.');
    const right = settings.side === 'right';
    const edge = photoImage ? 178 : 60;
    const name = settings.showName === false ? '' : (settings.name || '').trim();
    const title = [name, message.note].filter(Boolean).join('  ·  ');
    const [day, clock] = settings.showTime === false ? ['', ''] : timestamp(message.date, message.time);
    const header = (day || clock ? 56 : 0) + (title ? 50 : 0);
    const measure = s => ctx.measureText(s).width;

    font(ctx, 47);
    const rows = wrap(String(message.text ?? ''), photoImage ? 810 : 864, measure);
    const bubbleW = Math.max(143, Math.ceil(Math.max(...rows.map(measure))) + 85);
    const bubbleH = rows.length * 57 + 60;
    const layoutH = header + bubbleH + 20 + 108;
    const fullH = settings.shape === 'square' ? WIDTH : layoutH;
    const fit = Math.min(1, WIDTH / layoutH);
    const contentScale = settings.shape === 'square' ? fit : 1;

    // Cap bitmap area and longest edge for mobile canvas implementations.
    const scale = Math.min(width / WIDTH, 4096 / Math.max(fullH, WIDTH),
      Math.sqrt(10000000 / (WIDTH * fullH)));
    canvas.width = Math.max(1, Math.round(WIDTH * scale));
    canvas.height = Math.max(1, Math.round(fullH * scale));
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale * contentScale, scale * contentScale);
    ctx.translate(-WIDTH / 2, -layoutH / 2);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const y = 54 + header;
    const x = right ? WIDTH - edge - bubbleW : edge;
    if (day || clock) {
      ctx.fillStyle = '#8e8e93';
      font(ctx, 32.5, 600);
      const dw = measure(day);
      font(ctx, 32.5);
      const gap = day && clock ? 10 : 0;
      const left = (WIDTH - dw - measure(clock) - gap) / 2;
      ctx.fillText(clock, left + dw + gap, 80);
      font(ctx, 32.5, 600);
      ctx.fillText(day, left, 80);
    }
    if (title) {
      font(ctx, 35, 600);
      ctx.fillStyle = '#76767c';
      ctx.textAlign = right ? 'right' : 'left';
      ctx.fillText(title, right ? x + bubbleW - 42 : x + 42, y - 24, WIDTH - edge - 122);
      ctx.textAlign = 'left';
    }
    if (photoImage) {
      const cx = right ? WIDTH - 100 : 100;
      const cy = y + bubbleH - 43;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 53, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(photoImage, cx - 53, cy - 53, 106, 106);
      ctx.restore();
    }
    outline(ctx, x, y, bubbleW, bubbleH, right);
    font(ctx, 47);
    ctx.fillStyle = right ? '#fff' : '#000';
    rows.forEach((line, index) => {
      ctx.fillText(line, x + 42, y + 76 + index * 57, bubbleW - 84);
    });
    ctx.restore();
    return canvas;
  }
})();
