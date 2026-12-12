/* पैरा हिसाब - hisaab engine + UI */
(function () {
  'use strict';

  var DEFAULTS = {
    lot:    { bori: 80, buyRate: 60 },
    sale:   { direct: 180, stock: 250 },
    buyTrip:{ diesel: 3000, labour: 3300 },
    sellTrip:{ diesel: 3000, labour: 3300 },
    place:  { yearlyRent: 20000, tripsPerYear: 20 },
    timing: { days: 30, weekTrips: 2 },
    other:  { bag: 0, misc: 0 },
    trips:  []
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function div(a, b) { var r = a / b; return isFinite(r) ? r : null; }

  /* ---------- engine ---------- */
  function compute(s) {
    var bori = num(s.lot.bori), buyRate = num(s.lot.buyRate);
    var bag = num(s.other.bag), misc = num(s.other.misc);
    var rentPerLot = div(num(s.place.yearlyRent), num(s.place.tripsPerYear));
    var days = num(s.timing.days);

    function trip(sellRate, extraTrip, trips) {
      var purchase = bori * buyRate;
      var d1 = num(s.buyTrip.diesel), l1 = num(s.buyTrip.labour);
      var d2 = extraTrip ? num(s.sellTrip.diesel) : 0;
      var l2 = extraTrip ? num(s.sellTrip.labour) : 0;
      var rent = extraTrip && rentPerLot !== null ? rentPerLot : 0;
      var expense = purchase + d1 + l1 + d2 + l2 + rent + bag + misc;
      var revenue = bori * sellRate;
      var profit = revenue - expense;
      return {
        bori: bori, buyRate: buyRate, sellRate: sellRate, purchase: purchase,
        dieselBuy: d1, labourBuy: l1, dieselSell: d2, labourSell: l2, rent: rent,
        bag: bag, misc: misc, expense: expense, revenue: revenue, profit: profit,
        trips: trips,
        perBoriExpense: div(expense, bori),
        perBoriProfit: div(profit, bori),
        perTripProfit: div(profit, trips),
        pctExpense: div(profit, expense),
        pctRevenue: div(profit, revenue),
        breakEven: div(expense, bori)
      };
    }

    var direct = trip(num(s.sale.direct), false, 1);
    var stock = trip(num(s.sale.stock), true, 2);
    stock.perDay = div(stock.profit, days);
    stock.per30 = stock.perDay === null ? null : stock.perDay * 30;
    var diff = stock.profit - direct.profit;
    var equalRate = div(stock.expense + direct.profit, bori);
    var gap = equalRate === null ? null : equalRate - num(s.sale.stock);

    return {
      direct: direct, stock: stock, rentPerLot: rentPerLot, days: days,
      diff: diff, equalRate: equalRate, gap: gap,
      weekTrips: num(s.timing.weekTrips),
      weekDirect: num(s.timing.weekTrips) * direct.profit
    };
  }

  function tripProfit(t) {
    var bori = num(t.bori), buy = num(t.buyRate), sell = num(t.sellRate);
    var expense = bori * buy + num(t.dieselBuy) + num(t.labourBuy) + num(t.dieselSell) + num(t.labourSell) + num(t.rent) + num(t.other);
    var revenue = bori * sell;
    return { expense: expense, revenue: revenue, profit: revenue - expense, bori: bori };
  }
  function isStock(t) { return (num(t.dieselSell) + num(t.labourSell) + num(t.rent)) > 0; }

  /* ---------- formatting ---------- */
  function grp(v, dec) {
    var f = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: dec, maximumFractionDigits: dec
    });
    return f.format(Math.abs(v));
  }
  function money(n, noDec) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var v = Math.abs(n) < 0.005 ? 0 : n;
    var a = Math.abs(v);
    var dec = (noDec || Math.abs(a - Math.round(a)) < 0.005) ? 0 : 2;
    return (v < 0 ? '−' : '') + '₹' + grp(v, dec);
  }
  function plain(n, d) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: d === undefined ? 2 : d }).format(n);
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(n * 100) + '%';
  }
  function signed(n, fmt) {
    if (n === null || !isFinite(n)) return '—';
    var s = fmt(Math.abs(n));
    return (n > 0 ? '+' : n < 0 ? '−' : '') + s;
  }
  function dateLabel(iso) {
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return { day: '—', mon: '—' };
    var months = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिसं'];
    return { day: String(d.getDate()).padStart(2, '0'), mon: months[d.getMonth()], key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), full: months[d.getMonth()] + ' ' + d.getFullYear() };
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------- storage ---------- */
  var KEY = 'para-hisaab-v1';
  function load() {
    var raw = null;
    try {
      if (window.Android && window.Android.getState) raw = window.Android.getState();
      if (!raw) raw = localStorage.getItem(KEY);
    } catch (e) { raw = null; }
    var st = clone(DEFAULTS);
    if (raw) {
      try {
        var p = JSON.parse(raw);
        ['lot', 'sale', 'buyTrip', 'sellTrip', 'place', 'timing', 'other'].forEach(function (k) {
          if (p[k]) Object.keys(st[k]).forEach(function (f) { if (p[k][f] !== undefined) st[k][f] = p[k][f]; });
        });
        if (Array.isArray(p.trips)) st.trips = p.trips;
      } catch (e) {}
    }
    return st;
  }
  var state = load();
  function save() {
    var raw = JSON.stringify(state);
    try {
      if (window.Android && window.Android.setState) window.Android.setState(raw);
      localStorage.setItem(KEY, raw);
    } catch (e) {}
  }

  /* ---------- dom helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }
  function setVal(id, v, n, base) {
    var e = $(id); if (!e) return;
    e.textContent = v;
    e.className = (base || '') + (n < 0 ? ' neg' : '');
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  var TABS = {
    home: { title: 'पैरा हिसाब', sub: function (s) { var d = new Date(); return num(s.lot.bori) + ' बोरी का एक लॉट · ' + dateLabel(todayISO()).day + ' ' + dateLabel(todayISO()).mon; } },
    compare: { title: 'तुलना', sub: function () { return 'सीधा बेचना vs स्टॉक करके'; } },
    inputs: { title: 'आंकड़े', sub: function () { return 'एक बार भरो, हर जगह लगेगा'; } },
    log: { title: 'ट्रिप लॉग', sub: function () { return 'हर ट्रिप एक लाइन में'; } }
  };
  var activeTab = 'home';

  function go(tab) {
    activeTab = tab;
    ['home', 'compare', 'inputs', 'log'].forEach(function (t) {
      var sc = $('screen-' + t);
      if (sc) sc.classList.toggle('on', t === tab);
    });
    var its = document.querySelectorAll('.nav .it');
    for (var i = 0; i < its.length; i++) its[i].classList.toggle('on', its[i].getAttribute('data-tab') === tab);
    setText('hTitle', TABS[tab].title);
    setText('hSub', TABS[tab].sub(state));
    var sc = $('screen-' + tab);
    if (sc) { var s = sc.querySelector('.scroll'); if (s) s.scrollTop = 0; }
    render();
  }

  /* ---------- home ---------- */
  function renderHome() {
    var m = compute(state);
    var d = m.direct, st = m.stock;
    var hero = $('hero');
    var loss = d.profit < 0 && st.profit < 0;
    hero.classList.toggle('bad', loss);

    var verdict, sub;
    if (!num(state.lot.bori) || !num(state.lot.buyRate)) {
      verdict = 'पहले आंकड़े भरो';
      sub = 'बोरी और खरीद rate डालो, फिर पूरा हिसाब अपने आप बनेगा।';
    } else if (m.diff < 0) {
      verdict = 'स्टॉक करने से ' + '<b>' + money(Math.abs(m.diff)) + ' कम</b>';
      sub = money(st.sellRate) + ' पर स्टॉक ' + money(st.profit) + ' देता है, सीधा बेचना ' + money(d.profit) + '। दो ट्रिप और जगह का किराया मुनाफ़ा खा जाते हैं।';
    } else if (m.diff > 0) {
      verdict = 'स्टॉक करने से ' + '<b>' + money(m.diff) + ' ज़्यादा</b>';
      sub = money(st.sellRate) + ' पर स्टॉक ' + money(st.profit) + ' देता है, सीधा बेचना ' + money(d.profit) + '। rate काम कर रहा है।';
    } else {
      verdict = 'दोनों बराबर हैं';
      sub = 'सीधा बेचना और स्टॉक करके — दोनों में ' + money(d.profit) + '।';
    }
    $('verdict').innerHTML = verdict;
    setText('verdictSub', sub);

    setText('chipEqual', m.equalRate === null ? 'बराबरी का rate —' : 'बराबरी का rate ' + money(m.equalRate));
    if (m.gap === null) setText('chipGap', '—');
    else if (m.gap > 0) setText('chipGap', 'अभी ' + money(m.gap) + ' कम');
    else if (m.gap < 0) setText('chipGap', 'अभी ' + money(-m.gap) + ' ऊपर');
    else setText('chipGap', 'बराबर');

    setVal('miniDirect', money(d.profit), d.profit, 'val g');
    setVal('miniStock', money(st.profit), st.profit, 'val w');
    setText('noteDirect', d.trips + ' ट्रिप · ' + money(d.perBoriProfit) + ' प्रति बोरी');
    setText('noteStock', st.trips + ' ट्रिप · ' + money(st.perTripProfit) + ' प्रति ट्रिप');
    var max = Math.max(Math.abs(d.profit), Math.abs(st.profit), 1);
    $('barDirect').style.width = Math.max(4, Math.round(Math.abs(d.profit) / max * 100)) + '%';
    $('barStock').style.width = Math.max(4, Math.round(Math.abs(st.profit) / max * 100)) + '%';

    setVal('k1a', money(d.perBoriProfit), d.perBoriProfit, 'v1'); setVal('k1b', money(st.perBoriProfit), st.perBoriProfit, 'v2');
    setVal('k2a', money(d.perTripProfit), d.perTripProfit, 'v1'); setVal('k2b', money(st.perTripProfit), st.perTripProfit, 'v2');
    setVal('k3a', money(d.breakEven), 1, 'v1'); setVal('k3b', money(st.breakEven), 1, 'v2');
    setVal('k4a', pct(d.pctExpense), d.pctExpense, 'v1'); setVal('k4b', pct(st.pctExpense), st.pctExpense, 'v2');

    setText('wkTrips', plain(m.weekTrips, 0));
    var wd = $('wkDirect'), ws = $('wkStock');
    wd.innerHTML = money(m.weekDirect) + '<small> /हफ्ता</small>';
    ws.innerHTML = money(st.profit) + '<small> /' + plain(m.days, 0) + ' दिन</small>';
    wd.className = 'v1' + (m.weekDirect < 0 ? ' neg' : '');
    ws.className = 'v2' + (st.profit < 0 ? ' neg' : '');
  }

  /* ---------- compare ---------- */
  function row(cells, cls) {
    var r = el('div', 'r' + (cls ? ' ' + cls : ''));
    cells.forEach(function (c, i) {
      var s = el('span', i === 0 ? 'n' : (c.cls || ''), c.t !== undefined ? c.t : c);
      r.appendChild(s);
    });
    return r;
  }
  function head(cells) {
    var h = el('div', 'hd');
    cells.forEach(function (c) { h.appendChild(el('span', '', c)); });
    return h;
  }
  function fillTable(id, header, rows) {
    var t = $(id);
    if (!t) return;
    t.innerHTML = '';
    if (header) t.appendChild(head(header));
    rows.forEach(function (r) { t.appendChild(r); });
  }

  function renderCompare() {
    var m = compute(state), d = m.direct, st = m.stock;
    setText('ovDirectVal', money(d.profit));
    setText('ovStockVal', money(st.profit));
    setText('ovStockLabel', 'स्टॉक करके (' + money(st.sellRate) + ')');
    var max = Math.max(Math.abs(d.profit), Math.abs(st.profit), 1);
    $('ovBarDirect').style.width = Math.max(4, Math.round(Math.abs(d.profit) / max * 100)) + '%';
    $('ovBarStock').style.width = Math.max(4, Math.round(Math.abs(st.profit) / max * 100)) + '%';
    $('ovFoot').innerHTML = m.diff < 0
      ? 'स्टॉक ' + money(-m.diff) + ' पीछे है — बराबरी के लिए rate <span class="gold" style="font-weight:700">' + money(m.equalRate) + '</span> चाहिए'
      : m.diff > 0
        ? 'स्टॉक ' + money(m.diff) + ' आगे है — ' + money(m.equalRate) + ' से ऊपर का rate काम कर रहा है'
        : 'दोनों बराबर — बराबरी का rate ' + money(m.equalRate);

    var rows = [
      ['कुल खर्च', money(d.expense), money(st.expense), signed(st.expense - d.expense, money), false],
      ['कुल बिक्री', money(d.revenue), money(st.revenue), signed(st.revenue - d.revenue, money), true],
      ['कुल मुनाफ़ा', money(d.profit), money(st.profit), signed(st.profit - d.profit, money), true],
      ['प्रति बोरी मुनाफ़ा', money(d.perBoriProfit), money(st.perBoriProfit), signed(st.perBoriProfit - d.perBoriProfit, money), true],
      ['प्रति ट्रिप मुनाफ़ा', money(d.perTripProfit), money(st.perTripProfit), signed(st.perTripProfit - d.perTripProfit, money), true],
      ['ब्रेक-ईवन rate', money(d.breakEven), money(st.breakEven), signed(st.breakEven - d.breakEven, money), false],
      ['मुनाफ़ा % (खर्च पर)', pct(d.pctExpense), pct(st.pctExpense), signed((st.pctExpense || 0) - (d.pctExpense || 0), pct), true]
    ];
    fillTable('cmpTable', ['बात', 'सीधा', 'स्टॉक', 'फ़र्क'], rows.map(function (r) {
      var good = r[4] ? num2(r[3]) >= 0 : num2(r[3]) <= 0;
      return row([{ t: r[0] }, { t: r[1], cls: 'pos' }, { t: r[2], cls: 'gold' }, { t: r[3], cls: good ? 'pos' : 'neg' }], r[0] === 'कुल मुनाफ़ा' ? 'hi' : '');
    }));

    var trips = [1, 2, 3, 4, 6, 8, 10];
    fillTable('monthTable', ['ट्रिप', 'सीधा', 'स्टॉक', 'बराबरी rate'], trips.map(function (n) {
      var directProfit = n * d.profit;
      var eq = m.stock.expense + directProfit;
      var rate = num(state.lot.bori) ? eq / num(state.lot.bori) : null;
      return row([{ t: plain(n, 0) }, { t: money(directProfit), cls: 'pos' }, { t: money(st.profit), cls: 'gold' }, { t: money(rate), cls: rate !== null && rate <= st.sellRate ? 'pos' : '' }]);
    }));

    var daysList = [5, 10, 15, 20, 30, 45, 60];
    fillTable('daysTable', ['दिन', 'स्टॉक/दिन', 'उतने दिन में सीधा', 'फ़र्क'], daysList.map(function (dd) {
      var perDay = num(m.days) ? st.profit / dd : null;
      var directSame = m.weekTrips * d.profit * (dd / 7);
      var diff = directSame - st.profit;
      return row([{ t: plain(dd, 0) }, { t: money(perDay), cls: 'gold' }, { t: money(directSame), cls: 'pos' }, { t: signed(diff, money), cls: diff > 0 ? 'neg' : 'pos' }]);
    }));

    /* rate table */
    var base = num(state.sale.stock);
    var rates = [base - 40, base - 30, base - 20, base - 10, base, base + 10, base + 20, base + 30, base + 50]
      .filter(function (r) { return r > 0; });
    if (m.equalRate !== null) rates.push(Math.round(m.equalRate * 100) / 100);
    rates = rates.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    setText('rateNow', money(base));
    setText('rateHint', m.equalRate === null ? '—' : 'बराबरी का rate ' + money(m.equalRate) + ' — इससे ऊपर बेचोगे तभी स्टॉक आगे निकलेगा।');
    fillTable('rateTable', ['बिक्री rate', 'स्टॉक मुनाफ़ा', 'सीधा से फ़र्क', ''], rates.map(function (r) {
      var profit = num(state.lot.bori) * r - st.expense;
      var diff = profit - d.profit;
      var cls = '';
      if (m.equalRate !== null && Math.abs(r - m.equalRate) < 0.005) cls = 'hi';
      else if (Math.abs(r - base) < 0.005) cls = 'me';
      var tag = cls === 'hi' ? { t: 'बराबर', cls: 'pos' } : cls === 'me' ? { t: 'अभी', cls: 'gold' } : { t: '' };
      return row([{ t: money(r) }, { t: money(profit), cls: profit >= 0 ? 'gold' : 'neg' }, { t: signed(diff, money), cls: diff >= 0 ? 'pos' : 'neg' }, tag], cls);
    }));

    var full = num(state.lot.bori);
    var boriList = [full, Math.round(full * 0.95), Math.round(full * 0.9), Math.round(full * 0.85), Math.round(full * 0.8), Math.round(full * 0.75)]
      .filter(function (v, i, a) { return v > 0 && a.indexOf(v) === i; });
    $('boriTable').className = 'tbl tbl3';
    fillTable('boriTable', ['बोरी बिकीं', 'स्टॉक मुनाफ़ा', 'सीधा से फ़र्क'], boriList.map(function (b) {
      var profit = b * st.sellRate - st.expense;
      var diff = profit - d.profit;
      return row([{ t: plain(b, 0) }, { t: money(profit), cls: profit >= 0 ? 'gold' : 'neg' }, { t: signed(diff, money), cls: diff >= 0 ? 'pos' : 'neg' }], b === full ? 'me' : '');
    }));
  }
  function num2(s) {
    if (s === null || s === undefined) return 0;
    var t = String(s).replace(/[₹,%+\s]/g, '').replace('−', '-');
    var v = parseFloat(t);
    return isFinite(v) ? v : 0;
  }

  /* ---------- inputs ---------- */
  var INPUT_GROUPS = [
    { name: 'लॉट', fields: [
      { label: 'बोरी की संख्या', path: 'lot.bori', int: true },
      { label: 'खरीद rate ₹/बोरी', path: 'lot.buyRate' }
    ] },
    { name: 'बिक्री rate ₹/बोरी', fields: [
      { label: 'सीधा बेचना', path: 'sale.direct' },
      { label: 'स्टॉक करके', path: 'sale.stock' }
    ] },
    { name: 'खरीद वाली ट्रिप', fields: [
      { label: 'डीज़ल', path: 'buyTrip.diesel' },
      { label: 'लेबर', path: 'buyTrip.labour' }
    ] },
    { name: 'बेचने वाली ट्रिप', note: 'सिर्फ स्टॉक में', fields: [
      { label: 'डीज़ल', path: 'sellTrip.diesel' },
      { label: 'लेबर', path: 'sellTrip.labour' }
    ] },
    { name: 'जगह और समय', fields: [
      { label: 'सालाना किराया', path: 'place.yearlyRent' },
      { label: 'साल में गाड़ी', path: 'place.tripsPerYear', int: true },
      { label: 'एक लॉट पर किराया', auto: 'rentPerLot' },
      { label: 'स्टॉक में दिन', path: 'timing.days', int: true }
    ] }
  ];

  function getPath(p) { var parts = p.split('.'); return state[parts[0]][parts[1]]; }
  function setPath(p, v) { var parts = p.split('.'); state[parts[0]][parts[1]] = v; }

  function buildInputs() {
    var host = $('inputGroups');
    host.innerHTML = '';
    INPUT_GROUPS.forEach(function (g) {
      var box = el('div', 'grp');
      var gh = el('div', 'gh');
      gh.appendChild(el('span', 'd'));
      gh.appendChild(el('span', '', g.name));
      if (g.note) { var sm = el('small', '', '· ' + g.note); gh.appendChild(sm); }
      box.appendChild(gh);
      var grid = el('div', 'grid2');
      g.fields.forEach(function (f) {
        if (f.auto) {
          var wrap = el('div', 'fld auto');
          wrap.appendChild(el('span', 'fl', f.label));
          var fv = el('span', 'fv', '—');
          fv.id = 'auto_' + f.auto;
          wrap.appendChild(fv);
          grid.appendChild(wrap);
          return;
        }
        var lab = el('label', 'fld');
        lab.appendChild(el('span', 'fl', f.label));
        var inp = el('input');
        inp.type = 'text';
        inp.inputMode = f.int ? 'numeric' : 'decimal';
        inp.value = plain(getPath(f.path), 2);
        inp.addEventListener('focus', function () {
          inp.value = String(getPath(f.path) || '');
          setTimeout(function () { try { inp.select(); } catch (e) {} }, 20);
        });
        inp.addEventListener('input', function () {
          var raw = String(inp.value).replace(/[^0-9.\-]/g, '');
          var v = raw === '' ? 0 : parseFloat(raw);
          setPath(f.path, isFinite(v) ? v : 0);
          save();
          renderExceptInputs();
        });
        inp.addEventListener('blur', function () { inp.value = plain(getPath(f.path), 2); });
        lab.appendChild(inp);
        grid.appendChild(lab);
      });
      box.appendChild(grid);
      host.appendChild(box);
    });
  }

  function render() {
    renderHome();
    renderCompare();
    renderLog();
    var a = $('auto_rentPerLot');
    if (a) { var m = compute(state); a.textContent = m.rentPerLot === null ? '—' : money(m.rentPerLot); }
  }

  function renderExceptInputs() {
    renderHome();
    renderCompare();
    renderLog();
    var autoEl = $('auto_rentPerLot');
    if (autoEl) {
      var m = compute(state);
      autoEl.textContent = m.rentPerLot === null ? '—' : money(m.rentPerLot);
    }
    if (activeTab === 'home' || activeTab === 'log') setText('hSub', TABS[activeTab].sub(state));
  }

  /* ---------- log ---------- */
  var logFilter = 'all';
  function renderLog() {
    var trips = state.trips.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var months = {};
    trips.forEach(function (t) { if (t.date) months[dateLabel(t.date).key] = dateLabel(t.date).full; });
    var chips = $('logChips');
    chips.innerHTML = '';
    var all = el('span', 'chip' + (logFilter === 'all' ? ' on' : ''), 'सब');
    all.style.cssText = logFilter === 'all' ? 'background:rgba(47,217,138,.16);border-color:rgba(47,217,138,.3);color:#4BE39B' : '';
    all.addEventListener('click', function () { logFilter = 'all'; renderLog(); });
    chips.appendChild(all);
    Object.keys(months).sort().reverse().forEach(function (k) {
      var c = el('span', 'chip' + (logFilter === k ? ' on' : ''), months[k]);
      if (logFilter === k) c.style.cssText = 'background:rgba(47,217,138,.16);border-color:rgba(47,217,138,.3);color:#4BE39B';
      c.addEventListener('click', function () { logFilter = k; renderLog(); });
      chips.appendChild(c);
    });

    var list = trips.filter(function (t) { return logFilter === 'all' || dateLabel(t.date).key === logFilter; });
    var tot = { profit: 0, bori: 0, n: list.length };
    list.forEach(function (t) { var p = tripProfit(t); tot.profit += p.profit; tot.bori += p.bori; });

    setText('logTitle', logFilter === 'all' ? 'सारी ट्रिप' : months[logFilter] + ' की ट्रिप');
    setText('logTotal', money(tot.profit));
    setText('logTrips', plain(tot.n, 0));
    setText('logBori', plain(tot.bori, 0));
    setText('logAvg', tot.n ? money(tot.profit / tot.n, true) : '—');
    $('logTotal').parentNode.classList.toggle('neg-any', tot.profit < 0);

    var dsum = 0, ssum = 0, dn = 0, sn = 0;
    list.forEach(function (t) { var p2 = tripProfit(t); if (isStock(t)) { ssum += p2.profit; sn++; } else { dsum += p2.profit; dn++; } });
    var bd = $('logBreak');
    if (bd) {
      if (!list.length) { bd.hidden = true; }
      else {
        bd.hidden = false;
        var mx = Math.max(Math.abs(dsum), Math.abs(ssum), 1);
        bd.innerHTML = '<div class="bdl">' + (logFilter === 'all' ? 'सारी ट्रिप का बंटवारा' : months[logFilter] + ' का बंटवारा') + '</div>' +
          '<div class="bdrow"><span>सीधा बेचा · ' + dn + ' ट्रिप</span><span class="pos">' + money(dsum) + '</span></div>' +
          '<div class="bar"><span class="g" style="width:' + Math.max(3, Math.round(Math.abs(dsum) / mx * 100)) + '%"></span></div>' +
          '<div class="bdrow" style="margin-top:12px"><span>स्टॉक करके · ' + sn + ' ट्रिप</span><span class="gold">' + money(ssum) + '</span></div>' +
          '<div class="bar"><span class="w" style="width:' + Math.max(3, Math.round(Math.abs(ssum) / mx * 100)) + '%"></span></div>';
      }
    }

    var host = $('tripList');
    host.innerHTML = '';
    $('logEmpty').hidden = list.length > 0;
    list.forEach(function (t) {
      var p = tripProfit(t);
      var dl = dateLabel(t.date);
      var stock = isStock(t);
      var item = el('div', 'trip');
      var dt = el('div', 'date');
      dt.appendChild(el('b', '', dl.day));
      dt.appendChild(el('s', '', dl.mon));
      item.appendChild(dt);
      var mid = el('div', 'mid');
      mid.appendChild(el('b', '', plain(p.bori, 0) + ' बोरी · ' + (stock ? 'स्टॉक करके' : 'सीधा बेचा')));
      mid.appendChild(el('span', '', money(t.buyRate) + ' खरीद · ' + money(t.sellRate) + ' बिक्री · ' + (stock ? '2' : '1') + ' ट्रिप'));
      item.appendChild(mid);
      var right = el('div');
      right.style.textAlign = 'right';
      var amt = el('div', 'amt ' + (p.profit >= 0 ? 'pos' : 'neg'), money(p.profit));
      right.appendChild(amt);
      right.appendChild(el('span', 'pill ' + (stock ? 's' : 'd'), stock ? 'स्टॉक' : 'सीधा'));
      item.appendChild(right);
      item.addEventListener('click', function () { openTrip(t.id); });
      host.appendChild(item);
    });
  }

  /* ---------- trip sheet ---------- */
  var editingId = null;
  function setTripType(stock) {
    if (stock) {
      $('tDs').value = num(state.sellTrip.diesel);
      $('tLs').value = num(state.sellTrip.labour);
      $('tRent').value = compute(state).rentPerLot === null ? 0 : Math.round(compute(state).rentPerLot * 100) / 100;
      $('tSell').value = num(state.sale.stock);
    } else {
      $('tDs').value = 0; $('tLs').value = 0; $('tRent').value = 0;
      $('tSell').value = num(state.sale.direct);
    }
    var b = document.querySelectorAll('#tripType div');
    for (var i = 0; i < b.length; i++) b[i].classList.toggle('on', (b[i].getAttribute('data-type') === 'stock') === !!stock);
    updateTripCalc();
  }

  function openTrip(id) {
    editingId = id || null;
    var t = id ? state.trips.filter(function (x) { return x.id === id; })[0] : null;
    setText('tripTitle', t ? 'ट्रिप बदलो' : 'नई ट्रिप');
    $('tDate').value = t && t.date ? t.date : todayISO();
    $('tBori').value = t ? t.bori : num(state.lot.bori);
    $('tBuy').value = t ? t.buyRate : num(state.lot.buyRate);
    $('tSell').value = t ? t.sellRate : num(state.sale.direct);
    $('tDb').value = t ? num(t.dieselBuy) : num(state.buyTrip.diesel);
    $('tLb').value = t ? num(t.labourBuy) : num(state.buyTrip.labour);
    $('tDs').value = t ? num(t.dieselSell) : 0;
    $('tLs').value = t ? num(t.labourSell) : 0;
    $('tRent').value = t ? num(t.rent) : 0;
    $('tOther').value = t ? num(t.other) : 0;
    $('tNote').value = t && t.note ? t.note : '';
    $('tripDelete').hidden = !t;
    var stockNow = t ? isStock(t) : false;
    var tb = document.querySelectorAll('#tripType div');
    for (var i3 = 0; i3 < tb.length; i3++) tb[i3].classList.toggle('on', (tb[i3].getAttribute('data-type') === 'stock') === stockNow);
    updateTripCalc();
    $('tripSheet').hidden = false;
  }
  function closeSheets() { $('tripSheet').hidden = true; $('setSheet').hidden = true; }
  function readTripForm() {
    return {
      id: editingId || 't' + Date.now(),
      date: $('tDate').value || todayISO(),
      bori: num($('tBori').value),
      buyRate: num($('tBuy').value),
      sellRate: num($('tSell').value),
      dieselBuy: num($('tDb').value),
      labourBuy: num($('tLb').value),
      dieselSell: num($('tDs').value),
      labourSell: num($('tLs').value),
      rent: num($('tRent').value),
      other: num($('tOther').value),
      note: $('tNote').value.trim()
    };
  }
  function updateTripCalc() {
    var t = readTripForm(), p = tripProfit(t);
    $('tripCalc').innerHTML = 'खर्च ' + money(p.expense) + ' · बिक्री ' + money(p.revenue) +
      ' · मुनाफ़ा <b>' + money(p.profit) + '</b>' + (p.bori ? ' · ' + money(p.profit / p.bori) + ' प्रति बोरी' : '');
  }

  /* ---------- settings ---------- */
  function openSettings() {
    $('sBag').value = num(state.other.bag);
    $('sMisc').value = num(state.other.misc);
    $('sWeek').value = num(state.timing.weekTrips);
    $('sDays').value = num(state.timing.days);
    $('setSheet').hidden = false;
  }

  /* ---------- wiring ---------- */
  function init() {
    buildInputs();

    var navs = document.querySelectorAll('.nav .it');
    for (var i = 0; i < navs.length; i++) {
      (function (n) { n.addEventListener('click', function () { go(n.getAttribute('data-tab')); }); })(navs[i]);
    }
    var gos = document.querySelectorAll('[data-goto]');
    for (var j = 0; j < gos.length; j++) {
      (function (g) { g.addEventListener('click', function () { go(g.getAttribute('data-goto')); }); })(gos[j]);
    }
    var segs = document.querySelectorAll('#cmpSeg div');
    for (var k = 0; k < segs.length; k++) {
      (function (sg) {
        sg.addEventListener('click', function () {
          for (var x = 0; x < segs.length; x++) segs[x].classList.toggle('on', segs[x] === sg);
          var rate = sg.getAttribute('data-cmp') === 'rate';
          $('cmpRate').hidden = !rate;
          $('cmpOverview').hidden = rate;
        });
      })(segs[k]);
    }
    var tts = document.querySelectorAll('#tripType div');
    for (var tt = 0; tt < tts.length; tt++) {
      (function (d) { d.addEventListener('click', function () { setTripType(d.getAttribute('data-type') === 'stock'); }); })(tts[tt]);
    }
    $('fabAdd').addEventListener('click', function () { openTrip(null); });
    $('logAdd').addEventListener('click', function () { openTrip(null); });
    $('btnSet').addEventListener('click', openSettings);
    $('setClose').addEventListener('click', closeSheets);
    var closers = document.querySelectorAll('[data-close]');
    for (var c = 0; c < closers.length; c++) closers[c].addEventListener('click', closeSheets);

    ['tDate', 'tBori', 'tBuy', 'tSell', 'tDb', 'tLb', 'tDs', 'tLs', 'tRent', 'tOther'].forEach(function (id) {
      $(id).addEventListener('input', updateTripCalc);
    });
    $('tripSave').addEventListener('click', function () {
      var t = readTripForm();
      if (!t.bori) { updateTripCalc(); $('tripCalc').innerHTML = '<b>बोरी डालो</b> — बोरी के बिना हिसाब नहीं बनेगा।'; return; }
      var idx = -1;
      for (var i2 = 0; i2 < state.trips.length; i2++) if (state.trips[i2].id === t.id) idx = i2;
      if (idx >= 0) state.trips[idx] = t; else state.trips.push(t);
      save(); closeSheets(); go('log');
    });
    $('tripDelete').addEventListener('click', function () {
      if (!editingId) return;
      state.trips = state.trips.filter(function (x) { return x.id !== editingId; });
      save(); closeSheets(); renderLog();
    });

    ['sBag', 'sMisc', 'sWeek', 'sDays'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.other.bag = num($('sBag').value);
        state.other.misc = num($('sMisc').value);
        state.timing.weekTrips = num($('sWeek').value);
        state.timing.days = num($('sDays').value);
        save();
        renderExceptInputs();
        var dEl = $('auto_rentPerLot');
        if (dEl) dEl.textContent = compute(state).rentPerLot === null ? '—' : money(compute(state).rentPerLot);
      });
    });

    window.appBack = function () {
      if (!$('tripSheet').hidden || !$('setSheet').hidden) { closeSheets(); return true; }
      if (activeTab !== 'home') { go('home'); return true; }
      return false;
    };

    var h = (location.hash || '').replace('#', '');
    go(TABS[h] ? h : 'home');
  }

  if (typeof document === 'undefined') {
    module.exports = { compute: compute, tripProfit: tripProfit, DEFAULTS: DEFAULTS, money: money };
  } else {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})();
