export const brandMark = {
  size: 40,
  background: '#fdfaf2',
  radius: 9,
  shapes: [
    { fill: '#26392d', d: 'M4 33V22H10V15H18V7H30V14H26V21H15V33Z' },
    { fill: '#a3432d', d: 'M17 33V23H28V16H36V33H24V27H20V33Z' },
  ],
} as const;

export const brandMarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${brandMark.size} ${brandMark.size}" width="${brandMark.size}" height="${brandMark.size}">
  <rect width="${brandMark.size}" height="${brandMark.size}" rx="${brandMark.radius}" fill="${brandMark.background}"/>
  ${brandMark.shapes.map(({ d, fill }) => `<path d="${d}" fill="${fill}"/>`).join('')}
</svg>`;
