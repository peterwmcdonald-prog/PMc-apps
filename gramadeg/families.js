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
    ['hefyd', 'too = also', [['Dw i’n hoffi te hefyd.', 'I like tea too.']], ['V1042']]]},
  {t: "Say, speak, talk", tip: "Words come out: dweud. A conversation or a language: siarad.", rows: [
    ["dweud", "to say; dweud wrth = to tell someone", [["Beth wedest ti?", "What did you say?"], ["Dwedais i wrth Siân.", "I told Siân."]], ['V0005']],
    ["siarad", "to speak, to talk", [["Dw i’n siarad Cymraeg.", "I speak Welsh."], ["Dw i’n siarad â Siân.", "I’m talking to Siân."]], ['V0047', 'V0048']]]},
  {t: "To know", tip: "A fact: gwybod. A person or a place: nabod.", rows: [
    ["gwybod", "to know a fact", [["Dw i ddim yn gwybod.", "I don’t know."], ["Dw i’n gwybod yr ateb.", "I know the answer."]], ['V0011']],
    ["adnabod, nabod", "to know a person or a place", [["Dw i’n nabod Siân.", "I know Siân."], ["Dw i’n nabod Caerdydd yn dda.", "I know Cardiff well."]], ['V0012']]]},
  {t: "See, look, watch", tip: "It happens to you: gweld. On purpose: edrych. Over time: gwylio.", rows: [
    ["gweld", "to see", [["Dw i’n gweld y môr.", "I can see the sea."]], ['V0014']],
    ["edrych ar", "to look at", [["Edrychwch ar y llun.", "Look at the picture."]], ['V0015']],
    ["edrych", "to look, to seem", [["Rwyt ti’n edrych yn dda.", "You look well."]], ['V0016']],
    ["gwylio", "to watch", [["Dw i’n gwylio’r teledu.", "I’m watching television."]], ['V0017']]]},
  {t: "Hear, listen", tip: "It happens to you: clywed. On purpose: gwrando.", rows: [
    ["clywed", "to hear", [["Glywaist ti hynny?", "Did you hear that?"]], ['V0052']],
    ["gwrando ar", "to listen to", [["Dw i’n gwrando ar y radio.", "I’m listening to the radio."]], ['V0051']]]},
  {t: "Think, believe", tip: "Something on your mind: meddwl. Something you hold to be true: credu.", rows: [
    ["meddwl", "to think; meddwl am = think about", [["Dw i’n meddwl am y gwyliau.", "I’m thinking about the holidays."]], ['V0013']],
    ["credu", "to believe; also ’I think so’", [["Dw i’n credu bod e’n iawn.", "I think he’s right."], ["Dw i’n dy gredu di.", "I believe you."]], ['V0110']]]},
  {t: "Want, need, must", tip: "Want: eisiau. Need: angen. Must: rhaid i fi, or dw i’n gorfod.", rows: [
    ["eisiau", "want (no yn before it)", [["Dw i eisiau paned.", "I want a cuppa."]], ['V0018']],
    ["angen", "need (no yn before it)", [["Dw i angen help.", "I need help."]], ['V0019']],
    ["rhaid i", "must", [["Rhaid i fi fynd.", "I must go."]], ['V0155']],
    ["gorfod", "to have to (with yn, like any verb)", [["Dw i’n gorfod mynd.", "I have to go."]], ['V0154']]]},
  {t: "Can, may", tip: "Able to: gallu. Allowed to: cael.", rows: [
    ["gallu", "to be able to", [["Alla i ddim dod.", "I can’t come."]], ['V0153']],
    ["cael", "to be allowed to", [["Ga i fynd?", "May I go?"], ["Dw i’n cael mynd.", "I’m allowed to go."]], ['V0152']],
    ["caniatáu", "to allow someone (formal, signs and rules)", [["Dyw ysmygu ddim yn cael ei ganiatáu.", "Smoking is not permitted."]], ['V0151']]]},
  {t: "Take, bring", tip: "Take hold of: cymryd. Take there: mynd â. Bring here: dod â.", rows: [
    ["cymryd", "to take: hold, sugar, medicine", [["Dw i’n cymryd siwgr.", "I take sugar."]], ['V0022']],
    ["mynd â", "to take somewhere (go with)", [["Dw i’n mynd â’r plant i’r ysgol.", "I’m taking the children to school."]], ['V0023']],
    ["dod â", "to bring (come with)", [["Dw i’n dod â phwdin.", "I’m bringing pudding."]], ['V0024']]]},
  {t: "Have, get, arrive", tip: "Get a thing: cael. Get to a place: cyrraedd.", rows: [
    ["cael", "to have, to get", [["Dw i’n cael brecwast.", "I’m having breakfast."], ["Ces i anrheg.", "I got a present."]], ['V0002', 'V0009']],
    ["cyrraedd", "to arrive, to get to", [["Cyrhaeddon ni am ddeg.", "We arrived at ten."]], ['V0010', 'V0078']]]},
  {t: "Wake up, get up, pick up", tip: "Eyes open: deffro. Out of bed: codi.", rows: [
    ["deffro", "to wake up", [["Dw i’n deffro am chwech.", "I wake up at six."]], ['V0056']],
    ["codi", "to get up", [["Dw i’n codi am saith.", "I get up at seven."]], ['V0057']],
    ["codi", "to pick up, to lift", [["Codwch y bag.", "Pick up the bag."]], ['V0886']]]},
  {t: "Wash", tip: "Something: golchi. Yourself: ymolchi.", rows: [
    ["golchi", "to wash something", [["Dw i’n golchi’r car.", "I’m washing the car."]], ['V0059']],
    ["ymolchi", "to wash yourself", [["Dw i’n ymolchi yn y bore.", "I wash in the morning."]], ['V1256']]]},
  {t: "Like, love", tip: "Like: hoffi. Love a person: caru. Mad about a thing: dwlu ar.", rows: [
    ["hoffi", "to like", [["Dw i’n hoffi coffi.", "I like coffee."]], ['V0104']],
    ["caru", "to love a person", [["Dw i’n dy garu di.", "I love you."]], ['V0105']],
    ["dwlu ar", "to love a thing or a hobby", [["Dw i’n dwlu ar siocled!", "I love chocolate!"]], ['V1316']]]},
  {t: "Notice, realise", tip: "Your eyes: sylwi ar. Your brain: sylweddoli.", rows: [
    ["sylwi ar", "to notice", [["Sylwais i ar y car.", "I noticed the car."]], ['V1011']],
    ["sylweddoli", "to realise", [["Sylweddolais i fod hi’n hwyr.", "I realised that it was late."]], ['V1012']]]},
  {t: "Always, never, still", tip: "Never as a habit: byth. Never up to now: erioed.", rows: [
    ["bob amser", "always", [["Mae e bob amser yn hwyr.", "He’s always late."]], ['V0337']],
    ["trwy’r amser", "all the time", [["Mae’n bwrw glaw trwy’r amser.", "It rains all the time."]], ['V1037']],
    ["o hyd", "still", [["Dw i’n dysgu o hyd.", "I’m still learning."]], ['V1038']],
    ["byth", "never: now, usually, in future", [["Dw i byth yn yfed coffi.", "I never drink coffee."]], ['V0338']],
    ["erioed", "never, ever: up to now", [["Dw i erioed wedi bod yn Ffrainc.", "I’ve never been to France."]], ['V1069']]]},
  {t: "Just, only, exactly", tip: "Only: dim ond or yn unig. Just now: newydd. Exactly: yn union.", rows: [
    ["dim ond", "only, before the word", [["Dim ond un.", "Only one."]], ['V1061']],
    ["yn unig", "only, after the word", [["Un yn unig.", "One only."]], ['V1286']],
    ["jyst", "just (everyday speech)", [["Jyst un.", "Just one."]], ['V1039']],
    ["newydd", "just done", [["Dw i newydd orffen.", "I’ve just finished."]], []],
    ["yn union", "exactly", [["Yn union!", "Exactly!"]], ['V1015']]]},
  {t: "Home", tip: "A home: cartref. At home: gartref. Going home: adre.", rows: [
    ["cartref", "a home", [["Cartref newydd.", "A new home."]], ['V0487']],
    ["gartref, gartre", "at home", [["Dw i gartre heddiw.", "I’m at home today."]], ['V0488']],
    ["adref, adre", "homewards", [["Dw i’n mynd adre.", "I’m going home."]], ['V1087']]]},
  {t: "Everyone, someone, no one", tip: "", rows: [
    ["pawb", "everyone", [["Mae pawb yma.", "Everyone is here."]], ['V1046']],
    ["rhywun", "someone", [["Mae rhywun wrth y drws.", "There’s someone at the door."]], ['V1049']],
    ["unrhyw un", "anyone", [["Oes unrhyw un yma?", "Is anyone here?"]], ['V1074']],
    ["neb", "no one", [["Does neb yma.", "There’s no one here."]], ['V1075']]]},
  {t: "Everything, something, nothing", tip: "", rows: [
    ["popeth", "everything", [["Diolch am bopeth.", "Thanks for everything."]], ['V1047']],
    ["rhywbeth", "something", [["Dw i eisiau rhywbeth i fwyta.", "I want something to eat."]], ['V1048']],
    ["unrhyw beth", "anything", [["Oes unrhyw beth ar y teledu?", "Is there anything on television?"]], ['V1074']],
    ["dim byd", "nothing", [["Does dim byd ar y teledu.", "There’s nothing on television."]], ['V1060']]]},
  {t: "All, every, whole", tip: "All the: i gyd (after) or holl (before). Each one: pob. The whole of one thing: cyfan.", rows: [
    ["i gyd", "all, after the noun", [["Y plant i gyd.", "All the children."]], ['V1051']],
    ["holl", "all, before the noun", [["Yr holl blant.", "All the children."]], ['V1303']],
    ["pob", "every, + singular", [["Pob plentyn.", "Every child."]], ['V1050']],
    ["cyfan", "whole", [["Y dydd cyfan.", "The whole day."]], ['V0305']]]},
  {t: "More, less, enough", tip: "", rows: [
    ["mwy", "more", [["Mwy o de?", "More tea?"]], ['V1044']],
    ["llai", "less, fewer", [["Llai o siwgr.", "Less sugar."]], ['V1045']],
    ["digon", "enough", [["Mae digon o fwyd.", "There’s enough food."]], ['V0306']],
    ["gormod", "too much", [["Gormod o waith.", "Too much work."]], ['V1059']],
    ["llawer, lot", "a lot, many", [["Llawer o bobl.", "Many people."]], ['V0307']],
    ["ychydig", "a little, a few", [["Ychydig o laeth.", "A little milk."]], ['V1100']]]},
  {t: "Good, better, best", tip: "", rows: [
    ["da", "good", [["Mae hwn yn dda.", "This is good."]], ['V0194']],
    ["gwell", "better", [["Mae hwn yn well.", "This is better."]], ['V1053']],
    ["gorau", "best", [["Hwn yw’r gorau.", "This is the best."]], ['V1052']]]},
  {t: "Before", tip: "Before a noun or verb: cyn. On its own: o’r blaen.", rows: [
    ["cyn", "before something", [["Cyn brecwast.", "Before breakfast."]], ['V1055']],
    ["o’r blaen", "before, in the past", [["Dw i wedi bod yma o’r blaen.", "I’ve been here before."]], ['V1029']]]},
  {t: "Until, by", tip: "Up to a time: tan. Up to something happening: nes. No later than: erbyn.", rows: [
    ["tan", "until, + a time", [["Dw i’n gweithio tan bump.", "I work until five."]], ['V1070']],
    ["nes", "until, + something happening", [["Arhosais i nes iddi hi ddod.", "I waited until she came."]], ['V1071']],
    ["erbyn", "by a time", [["Erbyn dydd Gwener.", "By Friday."]], ['V1638']]]},
  {t: "For", tip: "For a person: i. How long: am. Since: ers. For a purpose: ar gyfer.", rows: [
    ["i", "for a person", [["Anrheg i ti.", "A present for you."]], []],
    ["am", "for a length of time", [["Am awr.", "For an hour."]], []],
    ["ers", "for or since, still going on", [["Dw i’n dysgu Cymraeg ers blwyddyn.", "I’ve been learning Welsh for a year."]], ['V1068']],
    ["ar gyfer", "for a purpose or event", [["Bwyd ar gyfer y parti.", "Food for the party."]], ['V1226']]]},
  {t: "From", tip: "From a person: oddi wrth. From a place: o.", rows: [
    ["oddi wrth", "from a person", [["Llythyr oddi wrth Siân.", "A letter from Siân."]], ['V1678']],
    ["o", "from a place", [["Dw i’n dod o Gaerdydd.", "I come from Cardiff."]], []]]},
  {t: "Question words", tip: "How on its own: sut. How + a describing word: pa mor. Which + a noun: pa.", rows: [
    ["beth?", "what?", [["Beth yw hwn?", "What is this?"]], ['V1025']],
    ["pwy?", "who?", [["Pwy yw e?", "Who is he?"]], ['V1026']],
    ["ble?", "where?", [["Ble wyt ti’n byw?", "Where do you live?"]], ['V1027']],
    ["pryd?", "when?", [["Pryd wyt ti’n gorffen?", "When do you finish?"]], ['V1022']],
    ["sut?", "how?", [["Sut wyt ti?", "How are you?"]], ['V1028']],
    ["pa mor?", "how, + a describing word", [["Pa mor fawr yw e?", "How big is it?"]], ['V1023']],
    ["pa?", "which, + a noun", [["Pa ddiwrnod wyt ti’n rhydd?", "Which day are you free?"]], ['V1019']],
    ["pa un?", "which one?", [["Pa un wyt ti eisiau?", "Which one do you want?"]], ['V1020']]]},
  {t: "Ill, cold, cough", tip: "You are ill: dw i’n sâl. You have a cold or a cough: it is ’on you’, arna i.", rows: [
    ["sâl", "ill", [["Dw i’n sâl.", "I’m ill."]], ['V0258']],
    ["salwch", "illness in general", [["Salwch y môr.", "Seasickness."]], ['V0471']],
    ["annwyd", "a cold", [["Mae annwyd arna i.", "I’ve got a cold."]], ['V0473']],
    ["peswch", "a cough", [["Mae peswch arna i.", "I’ve got a cough."]], ['V0474']],
    ["gwres", "a temperature", [["Mae gwres arno fe.", "He’s got a temperature."]], ['V0475']],
    ["oer", "cold (not an illness)", [["Dw i’n oer.", "I’m cold."]], ['V0208']]]},
  {t: "Lesson, class, course", tip: "The people: dosbarth. One session: gwers. The whole thing: cwrs.", rows: [
    ["dosbarth", "class: the group", [["Mae deg o bobl yn y dosbarth.", "There are ten people in the class."]], ['V0681']],
    ["gwers", "one lesson", [["Yn y wers heddiw, dyn ni’n dysgu’r amser gorffennol.", "In today’s lesson, we’re learning the past tense."]], ['V0682']],
    ["cwrs", "the whole course", [["Cwrs Sylfaen.", "Foundation course."]], ['V0683']]]},
  {t: "Work and jobs", tip: "", rows: [
    ["gwaith", "work: the activity, the place", [["Dw i yn y gwaith.", "I’m at work."]], ['V0671']],
    ["gweithio", "to work", [["Dw i’n gweithio yng Nghaerdydd.", "I work in Cardiff."]], ['V0028']],
    ["swydd", "a job, a post", [["Swydd newydd.", "A new job."]], ['V0672']],
    ["tasg", "a task", [["Tasg anodd.", "A hard task."]], ['V0854']]]},
  {t: "Day, night, evening", tip: "A named day or night: dydd, nos. One you spend: diwrnod, noson.", rows: [
    ["dydd", "day: named, or daytime", [["Dydd Llun.", "Monday."]], ['V0317']],
    ["diwrnod", "a day you spend", [["Diwrnod hyfryd.", "A lovely day."]], ['V0316']],
    ["nos", "night: named, or in general", [["Nos Lun.", "Monday night."]], ['V0327']],
    ["noson", "an evening or night you spend", [["Mwynheais i’r noson.", "I enjoyed the evening."]], ['V0328']]]},
  {t: "Last", tip: "The one before now: diwethaf. The end of the line: olaf.", rows: [
    ["diwethaf", "last, just gone", [["Wythnos diwethaf.", "Last week."]], ['V0289']],
    ["olaf", "last, final", [["Y bws olaf.", "The last bus."]], ['V0290']],
    ["neithiwr", "last night", [["Glaw trwm neithiwr.", "Heavy rain last night."]], ['V0333']],
    ["llynedd", "last year", [["Es i i Ffrainc llynedd.", "I went to France last year."]], ['V1090']]]},
  {t: "Open, closed", tip: "Doing it: agor, cau. The state it is in: ar agor, ar gau.", rows: [
    ["agor", "to open", [["Agorwch y ffenest.", "Open the window."]], ['V0035']],
    ["ar agor", "open", [["Mae’r siop ar agor.", "The shop is open."]], ['V0241']],
    ["cau", "to close", [["Caewch y drws.", "Close the door."]], ['V0036']],
    ["ar gau", "closed", [["Mae’r banc ar gau.", "The bank is closed."]], ['V0242']]]},
  {t: "Poor", tip: "No money: tlawd. Not good enough: gwael.", rows: [
    ["tlawd", "poor: no money", [["Roedden nhw’n dlawd.", "They were poor."]], ['V0244']],
    ["gwael", "poor: bad quality or health", [["Tywydd gwael.", "Bad weather."]], ['V1368']]]},
  {t: "Worry", tip: "Doing it: poeni. The thing itself: pryder.", rows: [
    ["poeni", "to worry", [["Dw i’n poeni am y gwaith.", "I’m worrying about work."]], ['V0139', 'V0946']],
    ["pryder", "a worry", [["Dim pryder.", "No worries."]], ['V0808']]]},
  {t: "Also, either", tip: "Yes sentence: hefyd. No sentence: chwaith.", rows: [
    ["hefyd", "too, also", [["Dw i’n hoffi te hefyd.", "I like tea too."]], ['V1042']],
    ["chwaith", "not… either", [["Dw i ddim yn hoffi te chwaith.", "I don’t like tea either."]], ['V1171']]]},
  {t: "Ice and frost", tip: "", rows: [
    ["iâ", "ice", [["Iâ ar y ffordd.", "Ice on the road."]], ['V0999']],
    ["rhew", "frost, icy weather", [["Mae rhew ar y ffordd.", "There’s ice on the road."]], ['V1268']]]},
  {t: "Lovely, great, excellent", tip: "", rows: [
    ["neis", "nice", [["Mae’n neis iawn.", "It’s very nice."]], ['V0233']],
    ["hyfryd", "lovely", [["Diwrnod hyfryd.", "A lovely day."]], ['V0234']],
    ["braf", "fine: weather, a place", [["Mae’n braf heddiw.", "It’s fine today."]], ['V0763']],
    ["gwych", "great, brilliant", [["Mae hynny’n wych!", "That’s great!"]], ['V0283']],
    ["ardderchog", "excellent", [["Gwaith ardderchog!", "Excellent work!"]], ['V0282']],
    ["bendigedig", "fantastic", [["Mae’r tywydd yn fendigedig.", "The weather is fantastic."]], ['V1289']]]}
];
const FAMOF = {}; FAMS.forEach(f => f.rows.forEach(r => r[3].forEach(id => { const l = FAMOF[id] || (FAMOF[id] = []); if(!l.includes(f)) l.push(f); })));
const famKey = s => String(s || '').toLowerCase().replace(/^to /, '').trim();
const famNorm = s => String(s || '').replace(/’/g, "'");
function famRow(on, cy, use, exs){ return `<div class="f-row${on ? ' on' : ''}"><div class="f-top"><b>${esc(cy)}</b><span>${esc(use)}</span></div>${exs.map(e => `<div class="f-ex">${esc(e[0])}<small>${esc(e[1])}</small></div>`).join('')}</div>`; }
// {html, ex}: ex = the card's own example is already in the panel
function famFor(w){
  const fs = FAMOF[w.id] || [], box = (t, tip, rows) => `<div class="w-fam"><div class="f-h">${esc(t)}</div>${tip ? `<div class="f-tip">${esc(tip)}</div>` : ''}${rows}</div>`;
  let html = fs.map(f => box('Which one? ' + f.t, f.tip, f.rows.map(r => famRow(r[3].includes(w.id), r[0], r[1], r[2])).join(''))).join('');
  let ex = fs.some(f => f.rows.some(r => r[2].some(e => famNorm(e[0]) === famNorm(w.exCy))));
  const seen = new Set(fs.flatMap(f => f.rows.flatMap(r => r[3]))), en = famKey(w.en), cy = famKey(w.cy), rel = x => x.id !== w.id && x.exCy && !seen.has(x.id);
  const row = x => famRow(x.id === w.id, x.cy, x.en + (x.sense && x.sense !== 'noun' ? ': ' + x.sense : ''), x.exCy ? [[x.exCy, x.exEn || '']] : []);
  const e = WORDS.filter(x => rel(x) && famKey(x.en) === en && famKey(x.cy) !== cy), c = WORDS.filter(x => rel(x) && famKey(x.cy) === cy && famKey(x.en) !== en);
  if(e.length){ html += box(`Which “${w.en}”?`, '', [w, ...e].map(row).join('')); ex = true; }
  if(c.length){ html += box(`All the meanings of ${w.cy}`, '', [w, ...c].map(row).join('')); ex = true; }
  return {html, ex};
}
const famHtml = w => famFor(w).html;
