const { decimals } = require('../public/pi-math.js');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const output = path.join(__dirname, '../public/digits');
const chunkSize = 16384;
const digits = decimals(1048576);
mkdirSync(output, { recursive: true });
for (let offset = 0; offset < digits.length; offset += chunkSize) {
  writeFileSync(path.join(output, offset / chunkSize + '.txt'), digits.slice(offset, offset + chunkSize));
}
