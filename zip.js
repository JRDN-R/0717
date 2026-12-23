// PNGs are already compressed. Store them directly and scan one file at a time.
(() => {
  'use strict';
  const utf8 = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  function checksum(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    }
    return (crc ^ -1) >>> 0;
  }

  // A canvas encoder may omit the PNG density or supply a screen density.
  // Replace its pHYs chunk, or add one before IDAT, without changing pixels.
  window.printPng = function (bytes, ppi) {
    const chunk = new Uint8Array(21);
    const out = new DataView(chunk.buffer);
    const ppm = Math.round(ppi / .0254);
    out.setUint32(0, 9);
    chunk.set(utf8.encode('pHYs'), 4);
    out.setUint32(8, ppm);
    out.setUint32(12, ppm);
    chunk[16] = 1; // Metres
    out.setUint32(17, checksum(chunk.subarray(4, 17)));

    const png = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let pos = 8; pos + 12 <= bytes.length;) {
      const end = pos + png.getUint32(pos) + 12;
      if (end > bytes.length) break;
      const type = png.getUint32(pos + 4);
      const density = type === 0x70485973; // pHYs
      if (density || type === 0x49444154) { // IDAT
        return new Blob([bytes.subarray(0, pos), chunk, bytes.subarray(density ? end : pos)],
          {type: 'image/png'});
      }
      pos = end;
    }
    throw new Error('Could not set the PNG print size.');
  };

  window.makePngZip = async function (count, getEntry) {
    if (!Number.isInteger(count) || count < 0 || count >= 65535) {
      throw new RangeError('Invalid ZIP file count.');
    }
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const files = [], directory = [];
    let offset = 0, directorySize = 0;
    for (let i = 0; i < count; i++) {
      const { name, blob } = await getEntry(i);
      const filename = utf8.encode(name);
      if (!filename.length || filename.length > 65535 || /[\\:\x00]/.test(name) ||
          name.split('/').some(part => !part || part === '..' || part === '.')) {
        throw new Error('Invalid ZIP filename.');
      }
      if (offset + directorySize + 76 + 2 * filename.length + blob.size + 22 >= 0xffffffff) {
        throw new RangeError('The archive is too large. Export fewer messages at once.');
      }

      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8 filename
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, checksum(new Uint8Array(await blob.arrayBuffer())), true);
      local.setUint32(18, blob.size, true);
      local.setUint32(22, blob.size, true);
      local.setUint16(26, filename.length, true);
      files.push(local.buffer, filename, blob);

      const central = new DataView(new ArrayBuffer(46));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      new Uint8Array(central.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
      central.setUint32(42, offset, true);
      directory.push(central.buffer, filename);
      offset += 30 + filename.length + blob.size;
      directorySize += 46 + filename.length;
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, count, true);
    end.setUint16(10, count, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob(files.concat(directory, end.buffer), { type: 'application/zip' });
  };
})();
