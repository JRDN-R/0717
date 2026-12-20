// PNGs are already compressed. Store them directly and scan one file at a time.
(() => {
  'use strict';
  const utf8 = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  async function checksum(blob) {
    let crc = -1;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    for (let i = 0; i < bytes.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    }
    return (crc ^ -1) >>> 0;
  }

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
      local.setUint32(14, await checksum(blob), true);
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
