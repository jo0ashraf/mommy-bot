document.addEventListener('DOMContentLoaded', function () {
  // ---------- عناصر الصفحة ----------
  var chat      = document.getElementById('chat'),
      genderEl  = document.getElementById('gender'),
      headAvatar= document.getElementById('headAvatar'),
      headName  = document.getElementById('headName'),
      headLine  = document.getElementById('headLine'),
      log       = document.getElementById('log'),
      inp       = document.getElementById('inp'),
      send      = document.getElementById('send'),
      clearBtn  = document.getElementById('clear');

  var PROFILE_KEY = 'mommy-bot-profile';
  var CHAT_KEY    = 'mommy-bot-chat';

  // ---------- الشخصية ----------
  var MOMMY = {
    id: 'rose', name: 'Mommy Ghada Ibrahim', tag: 'Soft and warm',
    img: 'imgs/avatar.jpg',
    bg: 'imgs/hero_ghada.jpg', heroPos: 'left 4%',
    tint: ['#4a0008', '#170105'],
    fit: 'cover',
    pos: 'left 18%',
    light: { accent: '#c2456b', me: '#3b1f2b', bot: '#f6d3dc', win: '#c2456b' },
    dark:  { accent: '#c2456b', me: '#c2456b', bot: '#3d2530', win: '#ff8fab' }
  };

  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  // أدوات ألوان صغيرة
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  function mix(a, b, f) {
    var A = hex2rgb(a), B = hex2rgb(b);
    var o = [];
    for (var i = 0; i < 3; i++) o.push(Math.round(A[i] + (B[i]-A[i])*f));
    return 'rgb(' + o[0] + ',' + o[1] + ',' + o[2] + ')';
  }
  function rgba(c, a) {
    var m = c.match(/\d+/g);
    return 'rgba(' + m[0] + ',' + m[1] + ',' + m[2] + ',' + a + ')';
  }

  // ألوان الموقع بتتغير مع الوضع الليلي
  function applyTheme(m) {
    var p = darkQuery.matches ? m.dark : m.light;
    var r = document.documentElement.style;
    r.setProperty('--accent', p.accent);
    r.setProperty('--me', p.me);
    r.setProperty('--bot', p.bot);
    r.setProperty('--win', p.win);
    r.setProperty('--photo', m.bg ? 'url("' + new URL(m.bg, document.baseURI).href + '")' : 'none');
    if (m.tint) {
      r.setProperty('--tint1', m.tint[0]);
      r.setProperty('--tint2', m.tint[1]);
    }
    r.setProperty('--photo-fit', m.fit || 'cover');
    r.setProperty('--photo-pos', m.pos || 'center top');

    // في الوضع الليلي الكارد والخطوط تاخد لون المامي
    if (darkQuery.matches && m.tint) {
      r.setProperty('--card', rgba(mix(m.tint[0], '#000000', 0.45), 0.92));
      r.setProperty('--line', mix(m.tint[0], '#ffffff', 0.22));
    } else {
      r.removeProperty('--card');
      r.removeProperty('--line');
    }
    document.body.style.backgroundImage = '';
  }

  darkQuery.addEventListener('change', function () { applyTheme(MOMMY); });

  var savedProfile = loadProfile();   // { gender: 'boy' } أو null
  var profile = savedProfile || { mommy: MOMMY.id, gender: 'boy' };
  var history = [];

  function loadProfile() {
    try {
      var s = localStorage.getItem(PROFILE_KEY);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  }

  function saveProfile() {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
  }

  function chatKey() {
    return CHAT_KEY + ':' + MOMMY.id;
  }

  // ---------- الردود ----------
  var goodBoy = [
    "good boy",
    "good boy 💕",
    "that’s my boy",
    "such a good boy",
    "aww, good boy",
    "who’s a good boy? you are.",
    "mommy’s here, good boy",
    "come here, good boy",
    "there you go, good boy",
    "proud of you, good boy",
    "my sweet good boy 💗",
    "good boy, that’s it",
    "mommy loves her good boy",
    "such a good, good boy",
    "there’s my good boy",
    "come get a kiss from mommy",
    "give mommy a kiss, good boy",
    "mommy’s got you",
    "you’re mommy’s good boy",
    "look at you, good boy",
    "good boy, always",
    "mommy’s so proud of you",
    "aww, my good boy",
    "that’s it, come here"
  ];

  var goodGirl = [
    "good girl",
    "good girl 💕",
    "that’s my girl",
    "such a good girl",
    "aww, good girl",
    "who’s a good girl? you are.",
    "mommy’s here, good girl",
    "come here, good girl",
    "there you go, good girl",
    "proud of you, good girl",
    "my sweet good girl 💗",
    "good girl, that’s it",
    "mommy loves her good girl",
    "such a good, good girl",
    "there’s my girl",
    "come get a kiss from mommy",
    "give mommy a kiss, good girl",
    "mommy’s got you, sweetheart",
    "you’re mommy’s good girl",
    "look at you, good girl",
    "good girl, always",
    "mommy’s so proud of you",
    "aww, my good girl",
    "that’s it, come here"
  ];

  var others = [
    "Say the magic word.",
    "Try again.",
    "I’m listening.",
    "Hmm? Say it properly.",
    "Warmer... but not yet.",
    "Something’s missing.",
    "Who are you calling?",
    "I think you forgot a word.",
    "Not quite.",
    "Say it again.",
    "Almost. Try once more.",
    "Mm? Not that.",
    "What was that?",
    "You’re close, keep going."
  ];

  var goodBoyAr = [
    "شطور يا حبيبي",
    "برافو يا حبيبي",
    "ده ولد شطور",
    "أيوه كده يا شطور",
    "مامي هنا يا حبيبي",
    "تعالى في حضن مامي",
    "هات بوسة لمامي",
    "خد بوسة يا حبيبي",
    "شطور أوي يا حبيبي",
    "برافو عليك يا شطور",
    "قرب كده يا حبيبي",
    "مامي فخورة بيك",
    "حبيبي والله",
    "شطور كده على طول",
    "تعالى خد بوسة من مامي",
    "مامي بتحبك يا حبيبي",
    "إنت ولد مامي",
    "شطور وابن مامي",
    "تعالى جنب مامي",
    "مامي مش هتسيبك",
    "قرب لمامي يا حبيبي",
    "برافو يا ولد مامي",
    "حضن مامي مستنيك",
    "إنت أحلى حبيبي",
    "مامي معاك دايماً",
    "يا حبيبي يا شطور",
    "كده يا ولد مامي"
  ];

  var goodGirlAr = [
    "شطوره يا حبيبتي",
    "برافو يا حبيبتي",
    "ده بنت شطوره",
    "أيوه كده يا شطوره",
    "مامي هنا يا حبيبتي",
    "تعالى في حضن مامي",
    "هات بوسة لمامي",
    "خد بوسة يا حبيبتي",
    "شطوره أوي يا حبيبتي",
    "برافو عليك يا شطوره",
    "قربي كده يا حبيبتي",
    "مامي فخورة بيكي",
    "حبيبتي والله",
    "شطوره كده على طول",
    "تعالى خدي بوسة من مامي",
    "مامي بتحبك يا حبيبتي",
    "إنتي بنت مامي",
    "شطوره وبنت مامي",
    "تعالى جنب مامي",
    "مامي مش هتسيبك",
    "قربي لمامي يا حبيبتي",
    "برافو يا بنت مامي",
    "حضن مامي مستنيك يا حبيبتي",
    "إنتي أحلى حبيبة",
    "مامي معاكي دايماً",
    "يا حبيبتي يا شطوره",
    "كده يا بنت مامي"
  ];

  var othersAr = [
    "قول الكلمة",
    "جرّب تاني",
    "أنا سامعاك",
    "همم؟ قولها صح",
    "قربت... بس مش أوي",
    "فيه حاجة ناقصة",
    "بتنادي على مين؟",
    "أتوقع نسيت كلمة",
    "مش كده يا حبيبي",
    "قولها تاني",
    "لسه مش دي",
    "فكر تاني",
    "إيه ده؟ قول الكلمة"
  ];

  // شنطة ردود: بتخلط وتطلع واحد واحد من غير تكرار
  function makeBag(list) {
    var bag = [], last = null;
    return function () {
      if (!bag.length) {
        bag = list.slice();
        for (var k = bag.length - 1; k > 0; k--) {
          var j = Math.floor(Math.random() * (k + 1));
          var tmp = bag[k]; bag[k] = bag[j]; bag[j] = tmp;
        }
        if (bag.length > 1 && bag[bag.length - 1] === last) bag.reverse();
      }
      last = bag.pop();
      return last;
    };
  }

  var bags = {
    boy:  { en: makeBag(goodBoy), ar: makeBag(goodBoyAr) },
    girl: { en: makeBag(goodGirl), ar: makeBag(goodGirlAr) },
    other: { en: makeBag(others), ar: makeBag(othersAr) }
  };

  var busy = false;

  // ---------- الكلمات ----------
  var MOMMY_WORDS = [
    // English
    'mommy', 'mommie', 'mom', 'mum', 'mummy', 'mumsy', 'mumma', 'mama', 'mamma', 'mammy',
    'mam', 'mother', 'mothers', 'mommies', 'mums', 'moms', 'mamas',
    // عربي
    'ماما', 'مامي', 'مومي', 'مامتي', 'ماميتي', 'ماميه', 'مامه',
    'امي', 'امه', 'والدتي', 'والدتى', 'امى',
    // Français / Español / Italiano / Deutsch / Türkçe
    'maman', 'mami', 'mamita', 'mamacita', 'mammina', 'mamma', 'mammi',
    'madre', 'mamina', 'mutti', 'mutter', 'annem', 'mamá', 'mamã'
  ];

  function norm(word) {
    return word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/(.)\1+/g, '$1');
  }

  var MOMMY_SET = {};
  MOMMY_WORDS.forEach(function (w) { MOMMY_SET[norm(w)] = true; });

  function isQuick(text) {
    var tokens = text.split(/[^a-zA-Z\u00C0-\u024F\u0600-\u06FF]+/);
    for (var k = 0; k < tokens.length; k++) {
      if (tokens[k] && MOMMY_SET[norm(tokens[k])]) return true;
    }
    return false;
  }

  function isArabic(text) {
    return /[\u0600-\u06FF]/.test(text);
  }

  // ---------- الحفظ ----------
  function loadChat() {
    try {
      var s = localStorage.getItem(chatKey());
      return s ? JSON.parse(s) : [];
    } catch (e) { return []; }
  }

  function saveChat() {
    try { localStorage.setItem(chatKey(), JSON.stringify(history)); } catch (e) {}
  }

  function timeStr(ts) {
    var d = ts ? new Date(ts) : new Date();
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  // ---------- التشغيل ----------
  function markSelected() {
    var gl = document.getElementById('genderLbl');
    if (gl) gl.textContent = (profile && profile.gender === 'girl') ? 'G' : 'B';
  }

  function pickGender(g) {
    profile = profile || {};
    profile.gender = g;
    profile.mommy = MOMMY.id;
    saveProfile();
    markSelected();
  }

  function startChat() {
    applyTheme(MOMMY);

    headAvatar.src = MOMMY.img || '';
    headAvatar.style.display = MOMMY.img ? '' : 'none';
    headName.textContent = MOMMY.name;
    headLine.textContent = 'Online · ' + MOMMY.tag;

    history = loadChat();
    log.innerHTML = '';
    if (history.length) history.forEach(renderLine);
    else showEmpty();
    inp.focus();
  }

  // ---------- الرسايل ----------
  var SUGGESTIONS = ['mommy', 'مامي', 'mamacita'];

  function showEmpty() {
    var wrap = document.createElement('div');
    wrap.className = 'empty';
    wrap.id = 'empty';

    var h = document.createElement('h2');
    h.textContent = 'Say the magic word';
    var p = document.createElement('p');
    p.textContent = 'Anything that calls out to her counts.';
    wrap.appendChild(h);
    wrap.appendChild(p);

    var chips = document.createElement('div');
    chips.className = 'chips';
    SUGGESTIONS.forEach(function (word) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = word;
      b.addEventListener('click', function () {
        inp.value = word;
        go();
      });
      chips.appendChild(b);
    });
    wrap.appendChild(chips);
    log.appendChild(wrap);
  }

  function renderLine(m) {
    var line = document.createElement('div');
    line.className = 'line ' + m.cls;

    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.dir = 'auto';
    bubble.textContent = m.text;

    var t = document.createElement('div');
    t.className = 'time';
    t.textContent = timeStr(m.ts);

    line.appendChild(bubble);
    line.appendChild(t);
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function add(text, cls) {
    var m = { text: text, cls: cls, ts: Date.now() };
    renderLine(m);
    history.push(m);
    saveChat();
  }

  function showTyping() {
    var e = document.getElementById('empty');
    if (e) e.remove();
    var line = document.createElement('div');
    line.className = 'line bot';
    var bubble = document.createElement('div');
    bubble.className = 'bubble typing';
    bubble.innerHTML = '<span></span><span></span><span></span>';
    line.appendChild(bubble);
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
    return line;
  }

  // بيسأل السيرفر. السيرفر بيرد { mommy: true/false, reply: "..." } أو { mommy:false, reply:null }.
  function askAI(text) {
    return fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, gender: (profile && profile.gender) || 'boy' })
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        return {
          mommy: d && d.mommy === true,
          reply: (d && typeof d.reply === 'string' && d.reply.trim()) ? d.reply.trim() : null
        };
      })
      .catch(function () { return 'error'; });
  }

  function go() {
    var t = inp.value.trim();
    if (!t || busy) return;
    busy = true;
    send.disabled = true;

    var e = document.getElementById('empty');
    if (e) e.remove();

    add(t, 'me');
    inp.value = '';
    inp.focus();

    var ar = isArabic(t);
    var who = (profile && profile.gender === 'girl') ? 'girl' : 'boy';
    var dots = showTyping();
    var minWait = new Promise(function (r) { setTimeout(r, 600); });
    var verdict = isQuick(t) ? Promise.resolve({ mommy: true, reply: null }) : askAI(t);

    Promise.all([verdict, minWait]).then(function (results) {
      var v = results[0];
      dots.remove();

      if (v === 'error') {
        add(ar ? 'مامي مش راضية تصحى دلوقتي. جرّب تاني بعد لحظة.'
               : 'Mommy is waking up. Try again in a moment.', 'bot err');
      } else if (v.mommy) {
        add(v.reply || bags[who][ar ? 'ar' : 'en'](), 'bot win');
      } else {
        add(v.reply || bags.other[ar ? 'ar' : 'en'](), 'bot');
      }

      busy = false;
      send.disabled = false;
    });
  }

  function clearChat() {
    history = [];
    saveChat();
    log.innerHTML = '';
    showEmpty();
    inp.focus();
  }

  // ---------- الأحداث ----------
  if (genderEl) genderEl.addEventListener('click', function () {
    pickGender((profile && profile.gender === 'girl') ? 'boy' : 'girl');
  });
  send.addEventListener('click', go);
  clearBtn.addEventListener('click', clearChat);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });

  // ---------- التشغيل ----------
  profile.mommy = MOMMY.id;
  saveProfile();
  markSelected();
  startChat();
});
