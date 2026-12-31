// Le titre du jeu, dessiné en bandes comme la peinture d'un avion des années 70.
const LETTRES = { C: ['M76 17H42a25 25 0 0 0-25 25v16a25 25 0 0 0 25 25h34', 84], A: ['M17 100V42a25 25 0 0 1 25-25h10a25 25 0 0 1 25 25v58M17 64h60', 104], P: ['M17 100V17h38a23.500 23.500 0 0 1 0 47H17', 100], M: ['M17 100V40a23 23 0 0 1 23-23h2a23 23 0 0 1 23 23v60M65 100V40a23 23 0 0 1 23-23h2a23 23 0 0 1 23 23v60', 140], I: ['M17 0V100', 44], N: ['M17 100V42a25 25 0 0 1 25-25h10a25 25 0 0 1 25 25v58', 104], U: ['M17 0V58a25 25 0 0 0 25 25h10a25 25 0 0 0 25-25V0', 104], T: ['M-4 17H78M37 17V100', 76] };
const mot = (m, x0, y0) => { let x = x0, d = ''; for (const c of m) { d += `<path transform="translate(${x} ${y0})" d="${LETTRES[c][0]}"/>`; x += LETTRES[c][1]; } return [d, x]; };
export function logo() {
  const [a, xa] = mot('CAP', 0, 0), [b, xb] = mot('MINUIT', 0, 122), W = xb - 4, H = 222;
  const couche = (id, larg, vide, coul) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${W + 40}" height="${H + 40}"><g fill="none" stroke="#fff" stroke-width="${larg}">${a}${b}</g>${vide ? `<g fill="none" stroke="#000" stroke-width="${vide}">${a}${b}</g>` : ''}</mask><rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="${coul}" mask="url(#${id})"/>`;
  // les bandes filent après « CAP », comme une traînée
  const q = [[17, 9, '#f7f3ea'], [6.5, 4.5, '#f08a24'], [27.5, 4.5, '#f08a24'], [1.2, 3, '#dc3a20'], [32.8, 3, '#dc3a20']].map(([y, h, c]) => `<path d="M${xa + 4} ${y + 33}H${W}" stroke="${c}" stroke-width="${h}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${couche('l1', 34, 28, '#dc3a20')}${couche('l2', 24, 17, '#f08a24')}${couche('l3', 12, 0, '#f7f3ea')}${q}</svg>`;
}
