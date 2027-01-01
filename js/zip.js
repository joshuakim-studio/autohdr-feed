/* A small ZIP writer. JPEGs do not compress further, so entries are stored as they are. */
(function () {
  const TABLE = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const pack = (parts) => { // [value, bytes] pairs, little endian
    const v = new DataView(new ArrayBuffer(parts.reduce((n, p) => n + p[1], 0)));
    let at = 0;
    parts.forEach(([x, n]) => { if (n === 4) v.setUint32(at, x, true); else v.setUint16(at, x, true); at += n; });
    return v.buffer;
  };
  /* files: [{ name, blob }]. Repeated names get a number. */
  window.AH.zip = async function (files) {
    const out = [], dir = [], used = new Set(), d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let at = 0, size = 0;
    for (const f of files) {
      let name = f.name;
      for (let i = 2; used.has(name); i++) name = f.name.replace(/(\.\w+)?$/, "-" + i + "$1");
      used.add(name);
      const label = new TextEncoder().encode(name), data = new Uint8Array(await f.blob.arrayBuffer());
      // flag 0x0800: the name is UTF-8
      const head = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [day, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [label.length, 2], [0, 2]];
      out.push(pack([[0x04034b50, 4]].concat(head)), label, data);
      const entry = pack([[0x02014b50, 4], [20, 2]].concat(head, [[0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]));
      dir.push(entry, label);
      at += 30 + label.length + data.length;
      size += 46 + label.length;
    }
    const end = pack([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]]);
    return new Blob(out.concat(dir, end), { type: "application/zip" });
  };
})();
