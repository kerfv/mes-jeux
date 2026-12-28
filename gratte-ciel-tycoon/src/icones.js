// Icônes dessinées en SVG (24 × 24) + portraits des managers.
const P = {
  boulangerie: '<path d="M3 13c0-4 4-7 9-7s9 3 9 7c0 2-1 3-2 3v2a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-2c-1 0-2-1-2-3z"/><path d="M8.5 9.5l1.8 3M12 8.8l1.8 3.2M15.6 9.4l1.6 2.8" class="t"/>',
  cafe: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10.5h1.6a2.4 2.4 0 0 1 0 5H17M8 3.5c-1 1.2 1 1.8 0 3M12.500 3.500c-1 1.200 1 1.800 0 3" class="l"/>',
  restaurant: '<path d="M6 3v6a2.500 2.500 0 0 0 2 2.400V21h2v-9.600A2.500 2.500 0 0 0 12 9V3h-1.300v5H9.700V3H8.300v5H7.300V3zM15 3c3 1 4 5 4 9h-2v9h-2z"/>',
  boutique: '<path d="M4 8h16l-1 12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500" class="l"/>',
  sport: '<path d="M2 10h2v4H2zM4.500 7h3.500v10H4.500zM9 10.700h6v2.600H9zM16 7h3.500v10H16zM20 10h2v4h-2z"/>',
  bureaux: '<path d="M3 8h18v5l-7 1.500v-1h-4v1L3 13z"/><path d="M3 14.500l7 1.500v1h4v-1l7-1.500V20H3z"/><path d="M9 7.500V5h6v2.500" class="l"/>',
  cinema: '<path d="M3 11h18v9H3z"/><path d="M2.600 7.200L20 3.600l.7 3.100L3.300 10.300z"/><path d="M7 6.400l2 2.500M12 5.300l2 2.500M17 4.300l2 2.500" class="t"/>',
  hotel: '<path d="M2 5h2v8h18v6h-2v-2.500H4V19H2z"/><circle cx="7.500" cy="9.700" r="2.200"/><path d="M11 7.500h7a4 4 0 0 1 4 4v.5H11z"/>',
  piscine: '<path d="M2 14c2-2 3.500-2 5 0s3 2 5 0 3-2 5 0 3 2 5 0M2 19c2-2 3.500-2 5 0s3 2 5 0 3-2 5 0 3 2 5 0" class="l"/><circle cx="16" cy="6.500" r="2.500"/><path d="M4 11.500l6-5.500 4.500 5" class="l"/>',
  laboratoire: '<path d="M9 3h6v2h-1v5l5.500 9A1.400 1.400 0 0 1 18.300 21H5.700a1.400 1.400 0 0 1-1.200-2L10 10V5H9z"/><circle cx="10.500" cy="16.500" r="1.300" class="v"/><circle cx="14" cy="14.500" r=".9" class="v"/>',
  heliport: '<path d="M3 4h18v1.600h-8V8h2c4 0 7 2.600 7 6v1.500h-9c-3 0-4-1.500-5-3.500L2 10.500V8h7l2 0V5.600H3z"/><path d="M9 19.500h11M12 15.500v4M17 15.500v4" class="l"/>',
  station: '<path d="M12 2c4 3 5 7 4.500 12h-9C7 9 8 5 12 2z"/><path d="M7 11l-3.500 5v3L8 16.500zM17 11l3.500 5v3L16 16.500zM10 16h4l-2 6z"/><circle cx="12" cy="8.700" r="1.700" class="v"/>',
  construire: '<path d="M5 3h2.500l13.500 3v2h-3v4h-1.600V8H9v13H5zM15 14h5v5h-5z"/>',
  etages: '<path d="M5 3h14v4.500H5zM5 9.300h14v4.500H5zM5 15.600h14V21H5z"/><path d="M8 5.200h2M14 5.200h2M8 11.500h2M14 11.500h2M8 18.300h2M14 18.300h2" class="t"/>',
  equipe: '<circle cx="12" cy="7.500" r="4.500"/><path d="M3.500 21c0-5 3.800-8 8.500-8s8.500 3 8.500 8z"/>',
  missions: '<path d="M5 3h14v18l-7-4-7 4z"/><path d="M8.500 9.500l2.500 2.500 4.500-5" class="t"/>',
  monde: '<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c-5 5-5 14 0 19M12 2.500c5 5 5 14 0 19" class="t"/>',
  etoile: '<path d="M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/>',
  reglages: '<path d="M10.300 2h3.400l.5 2.700 2.200 1.200 2.600-1 1.700 3-2.100 1.700v2.600l2.100 1.700-1.700 3-2.600-1-2.200 1.200-.5 2.900h-3.400l-.5-2.900-2.200-1.200-2.600 1-1.700-3 2.100-1.700V9.600L3.300 7.900l1.700-3 2.600 1 2.200-1.200z"/><circle cx="12" cy="11" r="3" class="v"/>',
  ascenseur: '<path d="M4 2h16v20H4z"/><path d="M12 6l3 3.500H9zM12 18l3-3.500H9z" class="v"/>',
  piece: '<circle cx="12" cy="12" r="9.500"/><path d="M15 8.500a4.500 4.500 0 1 0 0 7M7 11h5.500M7 13.200h5" class="t"/>',
  cadenas: '<path d="M5 10h14v11H5z"/><path d="M8 10V7a4 4 0 0 1 8 0v3" class="l"/>',
  fermer: '<path d="M5 5l14 14M19 5L5 19" class="l g"/>',
  coeur: '<path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z"/>',
  soleil: '<circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M4.600 19.400l2-2M17.400 6.600l2-2" class="l"/>',
  lune: '<path d="M20 14.500A9 9 0 1 1 10 3a7.500 7.500 0 0 0 10 11.500z"/>',
  eclair: '<path d="M13.500 2L4 13.500h6L8.500 22 19 9.500h-6.500z"/>', cadeau: '<path d="M3 8h18v4H3zM4.500 13h6.500v8H4.500zM13 13h6.500v8H13z"/><path d="M12 8C8 8 6 6.500 7 4.500S11 4 12 8c1-4 4-5.500 5-3.500S16 8 12 8z" class="l"/>',
  outil: '<path d="M14.500 3a5.500 5.500 0 0 0-5 7.500L3 17v4h4l6.500-6.500A5.500 5.500 0 0 0 21 7.500L17.500 11 14 10l-1-3.500z"/>', fleche: '<path d="M12 3l8 9h-5v9H9v-9H4z"/>', trophee: '<path d="M6 3h12v2h3.500c0 5-2 7-5 7.500A5 5 0 0 1 13.300 15v3H17v3H7v-3h3.700v-3a5 5 0 0 1-3.200-2.500c-3-.5-5-2.500-5-7.500H6z"/>',
  son: '<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8.500c2 2 2 5 0 7M18.500 6c3.500 3.500 3.500 8.500 0 12" class="l"/>', muet: '<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" class="l"/>', bus: '<path d="M3 5h18v13H3z"/><path d="M5 7.500h3.500V11H5zM10.200 7.500h3.600V11h-3.600zM15.500 7.500H19V11h-3.500z" class="v"/><circle cx="7.500" cy="19" r="2"/><circle cx="16.500" cy="19" r="2"/>',
  album: '<path d="M4 3h14a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2z"/><path d="M12 6.500l1.500 3.200 3.500.4-2.600 2.300.7 3.400-3.100-1.700-3.100 1.700.7-3.400L7 10.100l3.500-.4z" class="v"/>', avion: '<path d="M22 12c0-1.200-1-2-2.500-2H15L9.500 2.500H7L9.500 10H5L3 7.500H1.500L3 12l-1.500 4.500H3L5 14h4.500L7 21.500h2.500L15 14h4.500c1.500 0 2.500-.8 2.500-2z"/>', valide: '<path d="M4 12.500l5.500 5.500L20 6.500" class="l g"/>',
};
export const ico = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.etoile}</svg>`;
const PEAUX = ['#f8d0ac', '#d79a6b', '#8a5636', '#f0c090', '#5f3b26', '#fbdcc0'], CHEV = ['#2b2030', '#7a4526', '#e0a94a', '#c4512d', '#dcdce4', '#4a3040'];
export function portrait(k, coul) {
  const p = PEAUX[(k * 5 + 1) % 6], c = CHEV[(k * 7 + 2) % 6], t = k % 6;
  const ch = ['<path d="M14 26c0-12 6-17 16-17s16 5 16 17c-3-7-8-9-16-9s-13 2-16 9z"/>', '<path d="M12 40c-2-18 3-31 18-31s20 13 18 31c-3-5-3-14-6-19-7 2-17 1-22-1-4 5-5 14-8 20z"/>', '<circle cx="30" cy="8" r="7"/><path d="M14 25c0-11 7-15 16-15s16 4 16 15c-5-5-10-7-16-7s-11 2-16 7z"/>', '<path d="M13 27c-1-14 7-19 19-18 10 0 15 7 14 18l-4-8c-9 2-17-1-21-3-4 2-7 6-8 11z"/>', '<path d="M13 22c4-15 30-15 34 0l2 2H11z"/><path d="M12 21h36v4H12z" opacity=".7"/>', '<circle cx="19" cy="16" r="7"/><circle cx="28" cy="11" r="8"/><circle cx="38" cy="13" r="8"/><circle cx="44" cy="20" r="5"/><circle cx="15" cy="23" r="4"/>'][t];
  const ac = ['<path d="M22 40c4 4 12 4 16 0" stroke="#5a2b22" stroke-width="2.500" fill="none" stroke-linecap="round"/>', '<path d="M20 36c4-3 8-1 10 1 2-2 6-4 10-1-3 4-8 4-10 2-2 2-7 2-10-2z" fill="#3a2a2a"/>', '<path d="M22 39c4 5 12 5 16 0z" fill="#fff" stroke="#5a2b22" stroke-width="1.500"/>'][k % 3], lun = k % 4 === 1 || k % 4 === 3 && k > 6 ? '<g fill="none" stroke="#23283f" stroke-width="2"><circle cx="23" cy="30" r="5"/><circle cx="37" cy="30" r="5"/><path d="M28 30h4"/></g>' : '';
  return `<svg class="pt" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${coul}"/><path d="M8 62c0-12 9-17 22-17s22 5 22 17z" fill="#fff"/><path d="M24 44h12v8l-6 5-6-5z" fill="${p}"/><path d="M27 50l3 4 3-4v12h-6z" fill="${coul}"/><circle cx="14.500" cy="31" r="4" fill="${p}"/><circle cx="45.500" cy="31" r="4" fill="${p}"/><path d="M15 27c0-9 6-14 15-14s15 5 15 14c0 12-6 20-15 20s-15-8-15-20z" fill="${p}"/><circle cx="23" cy="30" r="2.300" fill="#23283f"/><circle cx="37" cy="30" r="2.300" fill="#23283f"/>${ac}${lun}<g fill="${c}">${ch}</g></svg>`;
}
