(() => {
  'use strict';

  window.cropPhoto = async function cropPhoto(file) {
    if (!file) return null;
    const image = new Image();
    const url = URL.createObjectURL(file);
    const dialog = document.createElement('dialog');
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Couldn’t open that image. Try a JPEG or PNG photo.'));
        image.src = url;
      });
      const w = image.naturalWidth, h = image.naturalHeight;
      if (!w || !h) throw new Error('That photo has no visible pixels. Choose another photo.');

      dialog.className = 'photo-crop';
      dialog.setAttribute('aria-labelledby', 'photo-crop-heading');
      dialog.innerHTML = `
        <style>
          dialog.photo-crop {
            color-scheme: light; background: white; color: #17202b; margin: auto; padding: 22px;
            width: min(364px, calc(100vw - 26px)); box-sizing: border-box;
            max-height: calc(100dvh - 32px); overflow: auto; overscroll-behavior: contain;
            border: 1px solid #e6e9ef; border-radius: 20px; text-align: center;
            box-shadow: 0 18px 65px #0f245426; font: 16px/1.4 -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
          }
          dialog.photo-crop::backdrop { background: #111b3066; backdrop-filter: blur(5px); }
          .photo-crop h2 { margin: 0; font: 650 21px/1.3 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; letter-spacing: -.45px; }
          .photo-crop p { margin: 6px 0 16px; font-size: 14px; color: #576477; }
          .photo-crop canvas {
            display: block; margin: auto; width: min(100%, 248px, 43dvh); height: auto;
            max-height: none; aspect-ratio: 1; border-radius: 50%; touch-action: none;
            cursor: grab; user-select: none; box-shadow: 0 0 0 1px #10244918;
          }
          .photo-crop canvas:active { cursor: grabbing; }
          .photo-crop label { display: flex; align-items: center; gap: 14px; margin: 12px 0; font-size: 14px; }
          .photo-crop input[type=range] { flex: 1; min-width: 0; padding: 0; height: 44px; accent-color: #0878f4; }
          .photo-crop .photo-actions { display: flex; gap: 10px; }
          .photo-crop button {
            border: 0; min-height: 44px; flex: 1; padding: 8px 4px; border-radius: 13px; cursor: pointer;
            background: #f0f3f8; color: #24334b; font: inherit; font-weight: 600; font-size: 15px;
          }
          .photo-crop button:last-child { color: white; background: #0878f4; }
          .photo-crop :focus-visible { outline: 3px solid #0878f4; outline-offset: 3px; }
        </style>
        <h2 id="photo-crop-heading">Adjust photo</h2>
        <p id="photo-crop-help">Drag or use the arrow keys to reposition.</p>
        <canvas tabindex="0" aria-label="Photo position" aria-describedby="photo-crop-help" width="384" height="384"></canvas>
        <label>Zoom <input type="range" min="1" max="5" step="0.01" value="1"></label>
        <div class="photo-actions"><button type="button">Cancel</button><button type="button">Use photo</button></div>`;
      const canvas = dialog.querySelector('canvas');
      const slider = dialog.querySelector('input');
      const [cancel, apply] = dialog.querySelectorAll('button');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Couldn’t load the photo editor. Try a smaller photo.');
      ctx.imageSmoothingQuality = 'high';
      let x = w / 2, y = h / 2, side, drag;

      // Keep the crop in source pixels regardless of display size or zoom.
      function draw() {
        side = Math.min(w, h) / Number(slider.value);
        const r = side / 2;
        x = Math.max(r, Math.min(x, w - r));
        y = Math.max(r, Math.min(y, h - r));
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, 384, 384);
        ctx.drawImage(image, x - r, y - r, side, side, 0, 0, 384, 384);
      }
      slider.oninput = draw;
      canvas.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      };
      canvas.onpointermove = e => {
        if (drag?.id !== e.pointerId) return;
        const scale = side / canvas.getBoundingClientRect().width;
        x -= (e.clientX - drag.x) * scale;
        y -= (e.clientY - drag.y) * scale;
        drag.x = e.clientX;
        drag.y = e.clientY;
        draw();
      };
      canvas.onlostpointercapture = () => { drag = null; };
      canvas.onkeydown = e => {
        const step = side / (e.shiftKey ? 8 : 40);
        switch (e.key) {
          case 'ArrowLeft': x += step; break;
          case 'ArrowRight': x -= step; break;
          case 'ArrowUp': y += step; break;
          case 'ArrowDown': y -= step; break;
          default: return;
        }
        e.preventDefault();
        draw();
      };
      draw();
      document.body.append(dialog);
      const result = await new Promise(resolve => {
        dialog.onclose = () => resolve(dialog.returnValue);
        cancel.onclick = () => dialog.close('cancel');
        apply.onclick = () => dialog.close('apply');
        dialog.showModal();
      });
      if (result !== 'apply') return null;
      // Preserve detail for large quote portraits while storing a single
      // cropped image for the contact, never an uncropped original.
      const pixels = Math.max(384, Math.min(1024, Math.round(side)));
      if (pixels > 384) {
        canvas.width = canvas.height = pixels;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, pixels, pixels);
        ctx.drawImage(image, x - side/2, y - side/2, side, side, 0, 0, pixels, pixels);
      }
      const data = canvas.toDataURL('image/jpeg', pixels > 384 ? 0.88 : 0.93);
      if (!data.startsWith('data:image/jpeg;base64,')) {
        throw new Error('Couldn’t save that photo. Try a smaller image.');
      }
      return data;
    } finally {
      dialog.remove();
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    }
  };
})();
