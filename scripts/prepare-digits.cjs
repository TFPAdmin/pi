const { decimals } = require('../public/pi-math.js');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const output = path.join(__dirname, '../public/digits');
const chunkSize = 16384;
const digits = decimals(10_000_000);
// Reference digest from an independent MPFR calculation, truncated to 10M decimals.
if (createHash('sha256').update(digits).digest('hex') !== 'c3d3dd4bd5d1051fd5995db983eb898ac0308189a20c46e80e5f67d5f415edf1') {
  throw new Error('Pi archive failed its digit integrity check');
}
mkdirSync(output, { recursive: true });
for (let offset = 0; offset < digits.length; offset += chunkSize) {
  writeFileSync(path.join(output, offset / chunkSize + '.txt'), digits.slice(offset, offset + chunkSize));
}
