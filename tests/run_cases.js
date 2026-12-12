const c = require('../calc.js'), cases = require('./cases.json');
const D = c.DEFAULTS; let bad = 0, n = 0;
for (const t of cases) {
  const r = c.calculate(Object.assign({}, D, t.over));
  for (const k in t.exp) { n++; if (Math.abs(Number(r[k]) - Number(t.exp[k])) > 1e-9) { bad++; console.log('FAIL', t.id, k, r[k], '!=', t.exp[k]); } }
  for (const k in r) if (typeof r[k] === 'number' && !isFinite(r[k])) { bad++; console.log('NaN', t.id, k); }
}
console.log(n + ' checks, ' + bad + ' failures'); process.exit(bad ? 1 : 0);
