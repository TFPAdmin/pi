// Binary splitting for the Chudnovsky series. A partial sum is t / q.
function split(a, b) {
  if (b - a === 1) {
    if (a === 0) return {p: 1n, q: 1n, t: 13591409n};
    const k = BigInt(a);
    const p = (6n*k-5n) * (2n*k-1n) * (6n*k-1n);
    const q = k**3n * 10939058860032000n;
    const t = (a % 2 ? -p : p) * (13591409n + 545140134n*k);
    return {p, q, t};
  }
  const m = Math.floor((a+b)/2);
  const left = split(a,m), right = split(m,b);
  return {p: left.p*right.p, q: left.q*right.q, t: left.t*right.q + left.p*right.t};
}
function isqrt(n) {
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  while (true) {
    const y = (x + n/x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}
function decimals(count) {
  for (let guard = 12; ; guard *= 2) {
    const scale = 10n**BigInt(count+guard);
    const root = isqrt(10005n*scale*scale);
    const terms = 2*Math.ceil((count+guard)/28);
    const lo = split(0,terms), next = split(terms,terms+1);
    // The alternating series lies between consecutive partial sums.
    const hiQ = lo.q*next.q;
    const hiT = lo.t*next.q + lo.p*next.t;
    const divisor = 10n**BigInt(guard);
    const lower = 426880n*root*hiQ/(hiT*divisor);
    const upper = 426880n*(root+1n)*lo.q/(lo.t*divisor);
    if (lower === upper) return lower.toString().slice(1);
  }
}
let delivered = 0;
onmessage = () => {
  const count = Math.max(2048, delivered*2);
  postMessage(decimals(count).slice(delivered));
  delivered = count;
};
