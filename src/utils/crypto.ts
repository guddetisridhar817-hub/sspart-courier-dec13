const PBKDF2_PREFIX = 'pbkdf2';
const PBKDF2_ITERATIONS = 20000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function generateSalt(): Uint8Array {
  const salt = new Uint8Array(SALT_BYTES);
  if (globalThis.crypto !== undefined && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(salt);
    return salt;
  }
  for (let i = 0; i < SALT_BYTES; i++) {
    salt[i] = Math.floor(Math.random() * 256);
  }
  return salt;
}

function sha256Fallback(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const padLen = data.length + 1;
  const mod = padLen % 64;
  const zeros = mod <= 56 ? 56 - mod : 120 - mod;
  const padded = new Uint8Array(padLen + zeros + 8);
  padded.set(data, 0);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  const high = Math.floor(bitLen / 4294967296);
  const low = bitLen >>> 0;
  view.setUint32(padded.length - 8, high, false);
  view.setUint32(padded.length - 4, low, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const digest = new Uint8Array(32);
  const dv = new DataView(digest.buffer);
  dv.setUint32(0, h0, false);
  dv.setUint32(4, h1, false);
  dv.setUint32(8, h2, false);
  dv.setUint32(12, h3, false);
  dv.setUint32(16, h4, false);
  dv.setUint32(20, h5, false);
  dv.setUint32(24, h6, false);
  dv.setUint32(28, h7, false);
  return digest;
}

function hmacSha256Fallback(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const k = key.length > 64 ? sha256Fallback(key) : key;
  const oPad = new Uint8Array(96);
  const iPad = new Uint8Array(64 + msg.length);
  for (let i = 0; i < 64; i++) {
    const b = i < k.length ? k[i] : 0;
    oPad[i] = b ^ 0x5c;
    iPad[i] = b ^ 0x36;
  }
  iPad.set(msg, 64);
  const inner = sha256Fallback(iPad);
  oPad.set(inner, 64);
  return sha256Fallback(oPad);
}

function pbkdf2Fallback(passwordBytes: Uint8Array, salt: Uint8Array): Uint8Array {
  const block1 = new Uint8Array(salt.length + 4);
  block1.set(salt, 0);
  block1[salt.length] = 0;
  block1[salt.length + 1] = 0;
  block1[salt.length + 2] = 0;
  block1[salt.length + 3] = 1;
  let u = hmacSha256Fallback(passwordBytes, block1);
  const out = new Uint8Array(u);
  for (let i = 1; i < PBKDF2_ITERATIONS; i++) {
    u = hmacSha256Fallback(passwordBytes, u);
    for (let j = 0; j < KEY_BYTES; j++) {
      out[j] ^= u[j];
    }
  }
  return out;
}

async function derivePbkdf2Key(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const pwdBytes = new TextEncoder().encode(password);
  const subtle = globalThis.crypto === undefined ? undefined : globalThis.crypto.subtle;
  if (subtle) {
    try {
      const key = await subtle.importKey('raw', pwdBytes, {name: 'PBKDF2'}, false, ['deriveBits']);
      const saltBuffer = new Uint8Array(salt).buffer;
      const bits = await subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBuffer,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        key,
        256
      );
      return new Uint8Array(bits);
    } catch {
      // Fallback for restricted contexts
    }
  }
  return pbkdf2Fallback(pwdBytes, salt);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPartnerPassword(password: string): Promise<string> {
  const salt = generateSalt();
  const derived = await derivePbkdf2Key(password, salt);
  return `${PBKDF2_PREFIX}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

export async function verifyPartnerPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== PBKDF2_PREFIX) return false;
  const [, saltHex, expectedHex] = parts;
  if (!/^[0-9a-f]{32}$/i.test(saltHex) || !/^[0-9a-f]{64}$/i.test(expectedHex)) {
    return false;
  }
  const derived = await derivePbkdf2Key(password, hexToBytes(saltHex));
  return constantTimeEqual(bytesToHex(derived), expectedHex.toLowerCase());
}
