const { C } = require('./lib.js'); const { mark } = require('./marks.js');
const W = require('./wordmark.json');
// Lockup: font-size 100 units; mark 116 (1.16 x font-size, as in the site header 28/24); gap 30; mark centred on the cap height.
function lockup({ night = false, opsz = 'opsz48', id = 'lk' } = {}) {
  const w = W[opsz], s = 100 / w.upm, cap = w.cap * s;
  const M = 116, gap = 30, pad = 0;
  const textW = w.width * s;
  const H = 140, base = 70 + cap / 2;           // canvas height 140, cap band centred
  const my = base - cap / 2 - M / 2;
  const total = M + gap + textW;
  const m = mark({ id, tile: night ? C.ink : C.ink }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>.*?<\/title>/, '');
  const ink = night ? C.nightInk : C.ink;
  const tileStroke = night ? `<rect x="${0.5}" y="${my + 0.5}" width="${M - 1}" height="${M - 1}" rx="${M * .27}" fill="none" stroke="${C.nightLine}" stroke-width="1"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(total)} ${H}" role="img" aria-label="TwistDish"><title>TwistDish</title>` +
    `<svg x="0" y="${my}" width="${M}" height="${M}" viewBox="0 0 256 256">${m}</svg>${tileStroke}` +
    `<path transform="translate(${M + gap} ${base}) scale(${s})" fill="${ink}" d="${w.d}"/></svg>`;
}
module.exports = { lockup };
