(function (root) {
  'use strict';
  var TABLE = {
    regular: [10, 11, 12, 14, 16, 18, 20],
    part_4: [7, 8, 9, 10, 12, 13, 15],
    part_3: [5, 6, 6, 8, 9, 10, 11],
    part_2: [3, 4, 4, 5, 6, 6, 7],
    part_1: [1, 2, 2, 2, 3, 3, 3]
  };
  var DEFAULTS = {
    work_pattern: 'regular', tenure_years: 3.5, attendance_rate_pct: 95.0,
    carryover_days: 6.0, planned_grant_days: 2, planned_use_days: 4.0,
    hourly_leave_hours: 0, is_retiring: false,
    wage_calc_method: 'normal', is_hourly_paid: false,
    monthly_base_salary: 280000, monthly_scheduled_days: 20,
    hourly_wage: 1250, daily_scheduled_hours: 8.0,
    past3m_total_wage: 840000, past3m_calendar_days: 91, past3m_worked_days: 60,
    std_monthly_remuneration: 280000
  };
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function tenureIdx(t) {
    if (t < 1.5) return 0; if (t < 2.5) return 1; if (t < 3.5) return 2;
    if (t < 4.5) return 3; if (t < 5.5) return 4; if (t < 6.5) return 5; return 6;
  }
  function calculate(input) {
    var p = {}, k;
    for (k in DEFAULTS) {
      p[k] = (typeof DEFAULTS[k] === 'number') ? Math.max(0, num(input && input[k], DEFAULTS[k])) : (input && input[k] !== undefined ? input[k] : DEFAULTS[k]);
    }
    if (!TABLE[p.work_pattern]) p.work_pattern = 'regular';
    var granted = 0;
    if (!(p.tenure_years < 0.5 || p.attendance_rate_pct < 80.0)) granted = TABLE[p.work_pattern][tenureIdx(p.tenure_years)];
    var total_available = Math.min(40.0, granted + p.carryover_days);
    var planned_max = Math.max(0.0, total_available - 5.0);
    var hourly_max_hours = Math.min(5, granted) * p.daily_scheduled_hours;
    var hourly_days = p.daily_scheduled_hours > 0 ? p.hourly_leave_hours / p.daily_scheduled_hours : 0;
    var has5 = granted >= 10;
    var counted = p.planned_grant_days + p.planned_use_days;
    var shortfall = has5 ? Math.max(0.0, 5.0 - counted) : 0.0;
    var used = Math.min(total_available, p.planned_grant_days + p.planned_use_days + hourly_days);
    var carry_used = Math.min(p.carryover_days, used);
    var expired = Math.max(0.0, p.carryover_days - carry_used);
    var next_carry = p.is_retiring ? 0.0 : Math.max(0.0, total_available - used - expired);
    var lost = p.is_retiring ? Math.max(0.0, total_available - used) : expired;
    var daily = 0, avg_cal = 0, avg_min = 0;
    if (p.wage_calc_method === 'average') {
      avg_cal = p.past3m_calendar_days > 0 ? p.past3m_total_wage / p.past3m_calendar_days : 0;
      avg_min = (p.is_hourly_paid && p.past3m_worked_days > 0) ? p.past3m_total_wage / p.past3m_worked_days * 0.6 : 0;
      daily = Math.round(Math.max(avg_cal, avg_min));
    } else if (p.wage_calc_method === 'std_monthly') {
      daily = Math.floor((p.std_monthly_remuneration / 30 + 5) / 10) * 10;
    } else {
      daily = p.is_hourly_paid ? Math.round(p.hourly_wage * p.daily_scheduled_hours)
        : (p.monthly_scheduled_days > 0 ? Math.round(p.monthly_base_salary / p.monthly_scheduled_days) : 0);
    }
    return {
      granted_days: granted, total_available_days: total_available,
      planned_grant_legal_max: planned_max, hourly_leave_max_hours: hourly_max_hours,
      hourly_leave_days_equiv: hourly_days, has_5day_obligation: has5,
      obligation_counted_days: counted, obligation_shortfall_days: shortfall,
      total_used_days: used, expired_days: expired, next_carryover_days: next_carry, lost_days: lost,
      daily_wage: daily, avg_cal: avg_cal, avg_min: avg_min, min_guarantee_applied: avg_min > avg_cal,
      total_entitlement_value: Math.round(total_available * daily),
      used_value: Math.round(used * daily),
      lost_value: Math.round(lost * daily),
      next_carryover_value: Math.round(next_carry * daily),
      warnings: {
        zero_grant: granted === 0,
        five_day_shortfall: shortfall > 0,
        hourly_not_counted: p.hourly_leave_hours > 0,
        hourly_over_limit: p.hourly_leave_hours > hourly_max_hours,
        planned_over_limit: p.planned_grant_days > planned_max + 1e-9,
        loss: lost > 0,
        min_guarantee: p.wage_calc_method === 'average' && avg_min > avg_cal
      }
    };
  }
  var api = { calculate: calculate, DEFAULTS: DEFAULTS, TABLE: TABLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PLCalc = api;
})(typeof window !== 'undefined' ? window : this);
