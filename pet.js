// วาดตัวการ์ตูนจากลักษณะที่ผู้เล่นเลือก (ไม่ใช่ AI)
let petId = 0;

function defaultLook(type) {
  return type === 'dog'
    ? { ears: 'floppy', muzzle: 'normal', pattern: 'none', tail: 'long', main: '#c98f5a', patch: '#8d5a34' }
    : { ears: 'pointed', muzzle: 'normal', pattern: 'none', tail: 'long', main: '#f2a65a', patch: '#c9762f' };
}

function drawPet(type, mood, look, stage = 'adult') {
  const size = { baby: .68, child: .84, adult: 1 }[stage];
  const headSize = { baby: 1.14, child: 1.06, adult: 1 }[stage];
  const collar = stage === 'adult' ? '#e8504f' : '#4f9be8';
  const L = Object.assign(defaultLook(type), look);
  const id = 'p' + (++petId);
  const shade = shape => shape.replace('FILL', `url(#${id}s)`);
  const part = (shape, color) => shape.replace('FILL', color) + shade(shape);

  const tails = {
    long: `<path d="M162 180 Q215 175 205 125" stroke="${L.patch}" stroke-width="18" fill="none" stroke-linecap="round"/>`,
    short: `<ellipse cx="170" cy="165" rx="18" ry="13" fill="${L.patch}"/>`,
    curl: `<path d="M160 170 C200 170 205 125 178 128 C162 132 170 155 184 148" stroke="${L.main}" stroke-width="13" fill="none" stroke-linecap="round"/>`
  };

  const ears = {
    pointed: `<g class="ear l"><path d="M64 80 L68 18 L112 52Z" fill="${L.patch}"/></g><g class="ear r"><path d="M176 80 L172 18 L128 52Z" fill="${L.patch}"/></g>`,
    floppy: `<g class="ear l">${part('<ellipse cx="62" cy="95" rx="21" ry="43" fill="FILL" transform="rotate(14 62 95)"/>', L.patch)}</g><g class="ear r">${part('<ellipse cx="178" cy="95" rx="21" ry="43" fill="FILL" transform="rotate(-14 178 95)"/>', L.patch)}</g>`,
    folded: `<g class="ear l"><path d="M88 42 Q44 36 42 92 Q70 96 80 66Z" fill="${L.patch}"/></g><g class="ear r"><path d="M152 42 Q196 36 198 92 Q170 96 160 66Z" fill="${L.patch}"/></g>`
  };

  const clip = `<clipPath id="${id}c"><circle cx="120" cy="92" r="62"/></clipPath>`;
  const patterns = {
    none: '',
    mask: `<ellipse cx="85" cy="85" rx="31" ry="39" fill="${L.patch}" transform="rotate(25 85 85)"/><ellipse cx="155" cy="85" rx="31" ry="39" fill="${L.patch}" transform="rotate(-25 155 85)"/>`,
    half: `<rect x="120" y="20" width="80" height="150" fill="${L.patch}"/>`,
    spots: `<circle cx="80" cy="60" r="18" fill="${L.patch}"/><circle cx="165" cy="110" r="14" fill="${L.patch}"/><circle cx="140" cy="45" r="9" fill="${L.patch}"/>`,
    stripes: `<path d="M120 30 v30 M98 34 l7 26 M142 34 l-7 26 M56 100 h22 M184 100 h-22" stroke="${L.patch}" stroke-width="8" stroke-linecap="round" fill="none"/>`
  };

  const flat = L.muzzle === 'flat';
  const eye = x => mood === 'sleep'
    ? `<path d="M${x - 12} 88 q12 10 24 0" stroke="#160d08" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${x}" cy="88" r="${flat ? 13 : 10}" fill="#160d08" stroke="#fff" stroke-width="1.5"/><circle cx="${x + 4}" cy="83" r="4" fill="#fff"/><circle cx="${x - 4}" cy="93" r="2" fill="#fff"/>`;
  const eyes = `<g class="eyes">${eye(flat ? 90 : 96)}${eye(flat ? 150 : 144)}</g>`;

  const tongue = mood === 'happy' ? `<path class="tongue" d="M113 ${flat ? 127 : 130} q7 20 14 0Z" fill="#f27f8f"/>` : '';
  const mouth = mood === 'sad'
    ? '<path d="M104 134 q16 -13 32 0" stroke="#2a1a12" stroke-width="3" fill="none"/>'
    : '<path d="M103 123 q8 11 17 0 q9 11 17 0" stroke="#2a1a12" stroke-width="3" fill="none"/>';
  const muzzle = flat
    ? `<ellipse cx="120" cy="118" rx="35" ry="25" fill="#5a4a46"/><path d="M93 100 q27 -15 54 0" stroke="#3a2c28" stroke-width="5" fill="none"/><ellipse cx="120" cy="108" rx="14" ry="9" fill="#14100f"/><path d="M120 115 v10" stroke="#14100f" stroke-width="3"/>`
    : `<ellipse cx="120" cy="120" rx="30" ry="22" fill="#fff" opacity=".75"/><ellipse cx="120" cy="110" rx="10" ry="7" fill="#2a1a12"/><path d="M120 116 v8" stroke="#2a1a12" stroke-width="3"/>`;

  const leg = (x, c) => `<g class="leg ${c}">${part(`<rect x="${x}" y="178" width="25" height="40" rx="12" fill="FILL"/>`, L.main)}</g>`;

  return `<svg viewBox="0 0 240 225" role="img" aria-label="ตัวการ์ตูนสัตว์เลี้ยง">
    <defs>
      <radialGradient id="${id}s" cx=".36" cy=".3" r=".75">
        <stop offset="0" stop-color="#fff" stop-opacity=".35"/>
        <stop offset=".55" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".28"/>
      </radialGradient>${clip}
    </defs>
    <ellipse cx="120" cy="217" rx="72" ry="7" fill="#000" opacity=".15"/>
    <g transform="translate(120 217) scale(${size}) translate(-120 -217)">
    <g class="tail">${tails[L.tail]}</g>
    ${leg(70, 'a')}${leg(145, 'b')}
    ${part('<ellipse cx="120" cy="170" rx="54" ry="40" fill="FILL"/>', L.main)}
    ${leg(92, 'b')}${leg(123, 'a')}
    ${stage === 'baby' ? '' : `<path d="M82 146 q38 22 76 0" stroke="${collar}" stroke-width="9" fill="none"/><circle cx="120" cy="162" r="7" fill="#ffd34d"/>`}
    <g transform="translate(120 150) scale(${headSize}) translate(-120 -150)">
    <g class="head">
      ${L.ears === 'pointed' ? ears.pointed : ''}
      <circle cx="120" cy="92" r="62" fill="${L.main}"/>
      <g clip-path="url(#${id}c)">${patterns[L.pattern]}</g>
      <circle cx="120" cy="92" r="62" fill="url(#${id}s)"/>
      ${L.ears === 'pointed' ? '' : ears[L.ears]}
      ${muzzle}${tongue}${mouth}${eyes}
    </g>
    </g>
    </g>
  </svg>`;
}
