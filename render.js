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

  window.paintBubble = function paintBubble(canvas, message, settings, photoImage, width = 2550) {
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
  };
})();
