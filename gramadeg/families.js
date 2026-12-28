/* Word families: "which one do I use when?" panels on the back of a card (Peter, 28 Dec 2026: "we need to see
   full range on each card so we can see the different contexts").
   FAMS = written by hand for the sets that need explaining. Every card in `ids` shows the whole set, its own row marked.
   Any other card that shares its English or its Welsh with another card gets a panel made from those cards' own examples.
   row: [Welsh, when to use it, [[Welsh example, English], …], [card ids]] */
const FAMS = [
  {t: 'Number, amount, size', tip: 'Read it out: rhif. Count it: nifer. Add it up: swm. Measure it: maint.', rows: [
    ['rhif', 'a number you read out', [['Beth yw dy rif ffôn?', 'What’s your phone number?'], ['Dw i’n byw yn rhif deg.', 'I live at number ten.']], ['V0400']],
    ['nifer', 'how many: things you count', [['Mae nifer o blant yma.', 'There are a number of children here.'], ['Beth yw nifer y plant?', 'What’s the number of children?']], ['V0845']],
    ['swm', 'how much: a total, usually money', [['Mae swm mawr o arian yn y banc.', 'There’s a large amount of money in the bank.'], ['Beth yw’r swm i’w dalu?', 'What’s the amount to pay?']], ['V0846']],
    ['maint', 'how big: rooms, clothes, shoes', [['Beth yw maint yr ystafell?', 'What size is the room?'], ['Pa faint yw’r esgidiau?', 'What size are the shoes?']], ['V0847', 'V0724']],
    ['faint?', 'asking how much or how many', [['Faint yw e?', 'How much is it?'], ['Faint o blant sy gyda ti?', 'How many children have you got?']], ['V1024']],
    ['sawl', 'several; also how many? (+ singular)', [['Sawl gwaith.', 'Several times.'], ['Sawl plentyn sy gyda ti?', 'How many children have you got?']], ['V1530']]]},
  {t: 'Time', tip: 'Time you have: amser. One occasion: tro. How often: gwaith.', rows: [
    ['amser', 'time in general', [['Does dim amser gyda fi.', 'I haven’t got time.'], ['Mae’n amser cinio.', 'It’s lunchtime.']], ['V0313']],
    ['tro', 'one occasion', [['Y tro cyntaf.', 'The first time.'], ['Y tro nesa.', 'Next time.']], ['V0314']],
    ['gwaith', 'how often: once, twice, three times', [['Unwaith yr wythnos.', 'Once a week.'], ['Dwywaith y mis.', 'Twice a month.'], ['Tair gwaith y dydd.', 'Three times a day.']], ['V1079', 'V1183']],
    ['o’r gloch', 'clock time', [['Faint o’r gloch yw hi?', 'What time is it?'], ['Am dri o’r gloch.', 'At three o’clock.']], ['V0315']],
    ['pryd?', 'asking when', [['Pryd wyt ti’n gorffen?', 'When do you finish?']], ['V1022']]]},
  {t: 'Year', tip: 'After a number: blynedd. For someone’s age: oed.', rows: [
    ['blwyddyn', 'a year, no number in front', [['Blwyddyn Newydd Dda!', 'Happy New Year!'], ['Y flwyddyn nesa.', 'Next year.']], ['V0320']],
    ['blynedd', 'years after a number', [['Tair blynedd.', 'Three years.'], ['Pum mlynedd yn ôl.', 'Five years ago.']], []],
    ['oed', 'years old', [['Mae hi’n ddeg oed.', 'She’s ten years old.'], ['Faint yw dy oed di?', 'How old are you?']], ['V0442']],
    ['eleni', 'this year', [['Dw i’n dysgu gyrru eleni.', 'I’m learning to drive this year.']], ['V1089']],
    ['llynedd', 'last year', [['Es i i Ffrainc llynedd.', 'I went to France last year.']], ['V1090']]]},
  {t: 'Too', tip: 'Too big: rhy. Too much: gormod. Me too: hefyd.', rows: [
    ['rhy', 'too + a describing word', [['Mae’n rhy ddrud.', 'It’s too expensive.']], ['V1058']],
    ['gormod', 'too much, too many', [['Gormod o waith.', 'Too much work.'], ['Gormod o bobl.', 'Too many people.']], ['V1059']],
    ['hefyd', 'too = also', [['Dw i’n hoffi te hefyd.', 'I like tea too.']], ['V1042']]]}
];
const FAMOF = {}; FAMS.forEach(f => f.rows.forEach(r => r[3].forEach(id => FAMOF[id] = f)));
const famKey = s => String(s || '').toLowerCase().replace(/^to /, '').trim();
function famRow(on, cy, use, exs){ return `<div class="f-row${on ? ' on' : ''}"><div class="f-top"><b>${esc(cy)}</b><span>${esc(use)}</span></div>${exs.map(e => `<div class="f-ex">${esc(e[0])}<small>${esc(e[1])}</small></div>`).join('')}</div>`; }
function famHtml(w){
  const f = FAMOF[w.id], box = (t, tip, rows) => `<div class="w-fam"><div class="f-h">${esc(t)}</div>${tip ? `<div class="f-tip">${esc(tip)}</div>` : ''}${rows}</div>`;
  if(f) return box('Which one? ' + f.t, f.tip, f.rows.map(r => famRow(r[3].includes(w.id), r[0], r[1], r[2])).join(''));
  const en = famKey(w.en), cy = famKey(w.cy), rel = x => x.id !== w.id && x.exCy;
  const row = x => famRow(x.id === w.id, x.cy, x.en + (x.sense && x.sense !== 'noun' ? ': ' + x.sense : ''), x.exCy ? [[x.exCy, x.exEn || '']] : []);
  const e = WORDS.filter(x => rel(x) && famKey(x.en) === en && famKey(x.cy) !== cy), c = WORDS.filter(x => rel(x) && famKey(x.cy) === cy && famKey(x.en) !== en);
  return (e.length ? box(`Which “${w.en}”?`, '', [w, ...e].map(row).join('')) : '') + (c.length ? box(`All the meanings of ${w.cy}`, '', [w, ...c].map(row).join('')) : '');
}
