// วาดสัตว์ตัวอย่าง (ยังไม่ได้สร้างจากรูปจริง)
function drawPet(type, mood) {
  const fur = type === 'dog' ? '#c98f5a' : '#f2a65a';
  const ears = type === 'dog'
    ? '<ellipse cx="48" cy="80" rx="22" ry="42" fill="#8d5a34"/><ellipse cx="152" cy="80" rx="22" ry="42" fill="#8d5a34"/>'
    : `<path d="M45 75 L52 18 L95 48Z M155 75 L148 18 L105 48Z" fill="${fur}"/>`;
  const eyes = mood === 'sleep'
    ? '<path d="M68 88 q10 8 20 0 M112 88 q10 8 20 0" stroke="#3b2a20" stroke-width="4" fill="none"/>'
    : '<circle cx="78" cy="88" r="8" fill="#3b2a20"/><circle cx="122" cy="88" r="8" fill="#3b2a20"/><circle cx="81" cy="85" r="3" fill="#fff"/><circle cx="125" cy="85" r="3" fill="#fff"/>';
  const mouth = mood === 'sad'
    ? 'M86 125 q14 -12 28 0'
    : 'M84 116 q8 12 16 0 q8 12 16 0';
  return `<svg viewBox="0 0 200 210" role="img" aria-label="สัตว์เลี้ยง">
    <ellipse cx="100" cy="165" rx="52" ry="42" fill="${fur}"/>
    ${type === 'cat' ? ears : ''}
    <circle cx="100" cy="92" r="60" fill="${fur}"/>
    ${type === 'dog' ? ears : ''}
    ${eyes}
    <ellipse cx="100" cy="108" rx="8" ry="5" fill="#3b2a20"/>
    <path d="${mouth}" stroke="#3b2a20" stroke-width="3" fill="none"/>
    <ellipse cx="75" cy="200" rx="20" ry="9" fill="#fff"/><ellipse cx="125" cy="200" rx="20" ry="9" fill="#fff"/>
  </svg>`;
}
