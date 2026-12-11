import type { RawAnatomySvgAsset } from './types.js';

const LENS = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTS = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

interface HuffTable {
  counts: Int32Array;
  symbols: Int32Array;
}

function buildHuff(lengths: Uint8Array, numSyms: number): HuffTable {
  const counts = new Int32Array(16);
  for (let i = 0; i < numSyms; i++) counts[lengths[i]]++;
  counts[0] = 0;

  const offsets = new Int32Array(16);
  let total = 0;
  for (let bits = 1; bits <= 15; bits++) {
    offsets[bits] = total;
    total += counts[bits];
  }

  const symbols = new Int32Array(numSyms);
  for (let sym = 0; sym < numSyms; sym++) {
    const len = lengths[sym];
    if (len !== 0) {
      symbols[offsets[len]++] = sym;
    }
  }
  return { counts, symbols };
}

const FIXED_LIT_LEN = (() => {
  const lens = new Uint8Array(288);
  let i = 0;
  for (; i < 144; i++) lens[i] = 8;
  for (; i < 256; i++) lens[i] = 9;
  for (; i < 280; i++) lens[i] = 7;
  for (; i < 288; i++) lens[i] = 8;
  return buildHuff(lens, 288);
})();

const FIXED_DIST = (() => {
  const lens = new Uint8Array(32);
  lens.fill(5);
  return buildHuff(lens, 32);
})();

function decodeBase64(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Pure-JS synchronous RFC-1951 inflate (raw deflate) working identically in both
 * browsers (`auto.global.js`) and Node.js (`packages/vscode`, CJS, ESM).
 */
export function inflateRawBytes(src: Uint8Array): Uint8Array {
  let bytePos = 0;
  let bitBuf = 0;
  let bitCount = 0;

  const ensureBits = (n: number) => {
    while (bitCount < n) {
      bitBuf |= (bytePos < src.length ? src[bytePos++] : 0) << bitCount;
      bitCount += 8;
    }
  };

  const readBits = (n: number): number => {
    ensureBits(n);
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const decodeSym = (t: HuffTable): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= 15; len++) {
      ensureBits(1);
      code |= bitBuf & 1;
      bitBuf >>>= 1;
      bitCount--;
      const count = t.counts[len];
      if (code - count < first) {
        return t.symbols[index + (code - first)];
      }
      index += count;
      first += count;
      first <<= 1;
      code <<= 1;
    }
    throw new Error('Corrupt deflate stream');
  };

  let out = new Uint8Array(Math.max(4096, src.length * 4));
  let outPos = 0;

  const ensureOut = (needed: number) => {
    if (outPos + needed <= out.length) return;
    let nextLen = out.length * 2;
    while (nextLen < outPos + needed) nextLen *= 2;
    const grown = new Uint8Array(nextLen);
    grown.set(out.subarray(0, outPos));
    out = grown;
  };

  let bfinal = 0;
  do {
    bfinal = readBits(1);
    const btype = readBits(2);
    if (btype === 0) {
      bitBuf = 0;
      bitCount = 0;
      const len = src[bytePos] | (src[bytePos + 1] << 8);
      bytePos += 4;
      ensureOut(len);
      out.set(src.subarray(bytePos, bytePos + len), outPos);
      bytePos += len;
      outPos += len;
      continue;
    }

    let litTable: HuffTable;
    let distTable: HuffTable;
    if (btype === 1) {
      litTable = FIXED_LIT_LEN;
      distTable = FIXED_DIST;
    } else if (btype === 2) {
      const hlit = readBits(5) + 257;
      const hdist = readBits(5) + 1;
      const hclen = readBits(4) + 4;
      const clLens = new Uint8Array(19);
      for (let i = 0; i < hclen; i++) {
        clLens[CL_ORDER[i]] = readBits(3);
      }
      const clTable = buildHuff(clLens, 19);
      const total = hlit + hdist;
      const lengths = new Uint8Array(total);
      let idx = 0;
      while (idx < total) {
        const sym = decodeSym(clTable);
        if (sym < 16) {
          lengths[idx++] = sym;
        } else {
          let repeat = 0;
          let fill = 0;
          if (sym === 16) {
            fill = lengths[idx - 1];
            repeat = 3 + readBits(2);
          } else if (sym === 17) {
            repeat = 3 + readBits(3);
          } else {
            repeat = 11 + readBits(7);
          }
          lengths.fill(fill, idx, idx + repeat);
          idx += repeat;
        }
      }
      litTable = buildHuff(lengths.subarray(0, hlit), hlit);
      distTable = buildHuff(lengths.subarray(hlit), hdist);
    } else {
      throw new Error(`Invalid deflate block type: ${btype}`);
    }

    while (true) {
      const sym = decodeSym(litTable);
      if (sym < 256) {
        ensureOut(1);
        out[outPos++] = sym;
      } else if (sym === 256) {
        break;
      } else {
        const lIdx = sym - 257;
        const length = LENS[lIdx] + readBits(LEXT[lIdx]);
        const dIdx = decodeSym(distTable);
        const dist = DISTS[dIdx] + readBits(DEXT[dIdx]);
        ensureOut(length);
        for (let k = 0; k < length; k++) {
          out[outPos] = out[outPos - dist];
          outPos++;
        }
      }
    }
  } while (!bfinal);

  return out.subarray(0, outPos);
}

/**
 * Lazily inflates a compressed anatomy pack on first access so non-anatomy builds
 * pay zero parse/decompression cost while cutting distribution bundle size by ~4 MB per target.
 */
export function defineCompressedAnatomyPack(
  compressedBase64: string
): Record<string, RawAnatomySvgAsset> {
  let cache: Record<string, RawAnatomySvgAsset> | undefined;
  const load = (): Record<string, RawAnatomySvgAsset> => {
    if (!cache) {
      const bytes = inflateRawBytes(decodeBase64(compressedBase64));
      const json = new TextDecoder().decode(bytes);
      cache = JSON.parse(json) as Record<string, RawAnatomySvgAsset>;
    }
    return cache;
  };

  return new Proxy({} as Record<string, RawAnatomySvgAsset>, {
    get(_target, prop) {
      if (typeof prop === 'symbol') return undefined;
      return load()[prop];
    },
    has(_target, prop) {
      if (typeof prop === 'symbol') return false;
      return prop in load();
    },
    ownKeys() {
      return Reflect.ownKeys(load());
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop === 'symbol') return undefined;
      const obj = load();
      if (!Object.prototype.hasOwnProperty.call(obj, prop)) return undefined;
      return {
        configurable: true,
        enumerable: true,
        value: obj[prop],
        writable: true,
      };
    },
  });
}
