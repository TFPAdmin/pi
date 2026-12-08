importScripts('pi-math.js');
const chunkSize = 16384;
const archiveSize = 10_000_000;
onmessage = async ({data: start}) => {
  try {
    if (start < archiveSize) {
      const block = Math.floor(start / chunkSize);
      const response = await fetch('digits/' + block + '.txt');
      if (!response.ok) throw new Error('Digit file unavailable');
      const digits = await response.text();
      if (digits.length !== Math.min(chunkSize, archiveSize - block * chunkSize) || /[^0-9]/.test(digits)) throw new Error('Incomplete digit file');
      postMessage(digits.slice(start % chunkSize));
    } else {
      postMessage(decimals(start + chunkSize).slice(start));
    }
  } catch {
    postMessage(null);
  }
};
