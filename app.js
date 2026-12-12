(function () {
  'use strict';
  var KEY = 'paid_leave_days_checker_v1';
  var C = window.PLCalc, D = C.DEFAULTS;
  var NUM = [], i, k;
  for (k in D) NUM.push(k);
  function $(id) { return document.getElementById(id); }
  function yen(n) { return Math.round(n).toLocaleString('ja-JP') + '円'; }
  function d1(n) { return (Math.round(n * 10) / 10).toFixed(1) + '日'; }
  function read() {
    var o = {};
    NUM.forEach(function (key) {
      var el = $(key); if (!el) return;
      if (el.type === 'checkbox') o[key] = el.checked;
      else if (el.tagName === 'SELECT') o[key] = el.value;
      else o[key] = el.value === '' ? D[key] : Number(el.value);
    });
    return o;
  }
  function write(o) {
    NUM.forEach(function (key) {
      var el = $(key); if (!el) return;
      var v = (o && o[key] !== undefined) ? o[key] : D[key];
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
    });
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function load() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var last = null, lastText = '';
  function render() {
    var inp = read(); save(inp);
    var r = C.calculate(inp); last = r;
    var tiles = [
      ['今年度 法定付与日数', r.granted_days + '日'],
      ['総保有日数（上限40日）', d1(r.total_available_days)],
      ['有給1日あたりの価値', yen(r.daily_wage)],
      ['保有価値の合計', yen(r.total_entitlement_value)],
      ['年5日義務 カウント日数', r.has_5day_obligation ? d1(r.obligation_counted_days) : '対象外'],
      ['翌年繰越見込み', d1(r.next_carryover_days) + '（' + yen(r.next_carryover_value) + '）'],
      ['時効消滅・退職未消化', d1(r.lost_days), 'loss'],
      ['損失額', yen(r.lost_value), 'loss']
    ];
    $('summary').innerHTML = tiles.map(function (t) {
      return '<div class="tile ' + (t[2] || '') + '"><span>' + esc(t[0]) + '</span><b>' + esc(t[1]) + '</b></div>';
    }).join('');
    var w = r.warnings, msgs = [];
    if (w.zero_grant) msgs.push(['bad', '出勤率8割未満、または継続勤務6か月未満のため、今年度の付与は0日です（労基法39条）。']);
    if (r.has_5day_obligation && !w.five_day_shortfall) msgs.push(['ok', '年5日の取得義務：現在の計画で達成見込みです（' + d1(r.obligation_counted_days) + '）。']);
    if (w.five_day_shortfall) msgs.push(['bad', '年5日の取得義務が未達です（不足' + d1(r.obligation_shortfall_days) + '）。違反には30万円以下の罰金（労基法120条）。']);
    if (w.hourly_not_counted) msgs.push(['', '時間単位年休（' + inp.hourly_leave_hours + '時間＝' + d1(r.hourly_leave_days_equiv) + '相当）は年5日義務にカウントされません。']);
    if (w.hourly_over_limit) msgs.push(['bad', '時間単位年休は年5日分（' + r.hourly_leave_max_hours + '時間）が上限です。']);
    if (w.planned_over_limit) msgs.push(['bad', '計画的付与は保有日数のうち5日を超える部分（最大' + d1(r.planned_grant_legal_max) + '）に限られます（労基法39条6項）。']);
    if (w.loss) msgs.push(['bad', (inp.is_retiring ? '退職時に未消化の' : '時効（2年）で消滅する') + d1(r.lost_days) + '＝約' + yen(r.lost_value) + '分が失われる見込みです。']);
    if (w.min_guarantee) msgs.push(['', '平均賃金の最低保障額（総額÷労働日数×60%）が適用されています。']);
    $('warnings').innerHTML = msgs.map(function (m) { return '<div class="w ' + m[0] + '">' + esc(m[1]) + '</div>'; }).join('');
    chart(r);
    lastText = ['【有給休暇シミュレーション結果（概算）】',
      '今年度付与日数：' + r.granted_days + '日 / 総保有：' + d1(r.total_available_days),
      '有給1日の価値：' + yen(r.daily_wage) + ' / 保有価値：' + yen(r.total_entitlement_value),
      '年5日義務：' + (r.has_5day_obligation ? ('カウント' + d1(r.obligation_counted_days) + '・不足' + d1(r.obligation_shortfall_days)) : '対象外'),
      '消滅・未消化：' + d1(r.lost_days) + '（損失' + yen(r.lost_value) + '）',
      '翌年繰越：' + d1(r.next_carryover_days),
      '[チェックリスト] □年5日取得の予定を確認 □時間単位年休は5日義務に不算入 □計画的付与は5日超部分のみ □時効2年・退職日までの消化計画',
      '※概算です。就業規則・個別事情により異なります。'].join('\n');
  }
  function chart(r) {
    var total = Math.max(r.total_available_days, 0.0001), x = 10, W = 300, parts = [
      ['消化', r.total_used_days, '#1d4ed8'], ['消滅', r.lost_days, '#b91c1c'], ['繰越', r.next_carryover_days, '#15803d']];
    var s = '', ly = 100;
    parts.forEach(function (p, idx) {
      var wd = Math.min(W, Math.max(0, p[1] / total * W));
      s += '<rect x="' + x.toFixed(1) + '" y="30" width="' + wd.toFixed(1) + '" height="30" fill="' + p[2] + '"></rect>';
      x += wd;
      s += '<text x="' + (10 + idx * 100) + '" y="' + ly + '" font-size="11" fill="currentColor">■ ' + p[0] + ' ' + d1(p[1]) + '</text>';
    });
    s += '<text x="10" y="20" font-size="11" fill="currentColor">総保有 ' + d1(r.total_available_days) + ' の内訳</text>';
    $('chart').innerHTML = s;
    $('chartcap').textContent = '消化・消滅・繰越の日数（概算）';
  }
  var PRESETS = {
    regular35: {},
    student: { work_pattern: 'part_2', tenure_years: 1.5, attendance_rate_pct: 90, carryover_days: 1, planned_grant_days: 0, planned_use_days: 1, is_hourly_paid: true, hourly_wage: 1250, daily_scheduled_hours: 5 },
    retire: { tenure_years: 6.5, attendance_rate_pct: 98, carryover_days: 15, planned_grant_days: 0, planned_use_days: 5, is_retiring: true, monthly_base_salary: 360000 },
    hourly: { tenure_years: 2.5, attendance_rate_pct: 92, carryover_days: 4, planned_grant_days: 0, planned_use_days: 3, hourly_leave_hours: 24, wage_calc_method: 'std_monthly' }
  };
  function init() {
    var saved = load();
    write(saved || D);
    document.addEventListener('input', render);
    document.addEventListener('change', render);
    document.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () { write(Object.assign({}, D, PRESETS[b.getAttribute('data-preset')])); render(); });
    });
    $('reset').addEventListener('click', function () { write(D); render(); });
    $('copy').addEventListener('click', function () {
      function done(m) { $('copymsg').textContent = m; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lastText).then(function () { done('コピーしました'); }, function () { done('コピーに失敗しました'); });
      else { var t = document.createElement('textarea'); t.value = lastText; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done('コピーしました'); } catch (e) { done('コピーに失敗しました'); } document.body.removeChild(t); }
    });
    render();
  }
  init();
})();
