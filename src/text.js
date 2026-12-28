// Large sums in a few letters.
export function short(n) {
  if (n < 1e6) {
    return Math.floor(n).toLocaleString('en');
  }
  if (n < 1e9) {
    return `${(n / 1e6).toFixed(2)}M`;
  }
  if (n < 1e12) {
    return `${(n / 1e9).toFixed(2)}B`;
  }
  return `${(n / 1e12).toFixed(2)}T`;
}
