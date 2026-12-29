// Run with: node test.js
const { SampleData } = require('./data.js'), { Logic } = require('./logic.js');
let failed = 0;
const check = (name, ok) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name); };
const at = d => new Date(d + 'T10:00:00');
const settings = { testMode: false, ownerEmail: 'manager@company.example', minDays: 2, show: 3 };
const addresses = Object.fromEntries(SampleData.REPS.map(r => [r, r.split(' ')[0].toLowerCase() + '@company.example']));

check('January to March is Q4 of the year before', Logic.fiscalQuarter(2027, 2) === 'Q4-2026');
check('April starts Q1', Logic.fiscalQuarter(2027, 4) === 'Q1-2027');
check('Quarter before Q1 is last year\'s Q4', Logic.previousQuarter('Q1-2026') === 'Q4-2025');
check('Email type follows the date', ['2026-12-30', '2027-01-06', '2027-01-13', '2027-02-10'].map(d => Logic.reminderKind(at(d))).join() === 'weekly,monthly,quarterly,weekly');

// The demo must look right on any day, including the first and last day of a quarter.
['2026-12-29', '2027-01-01', '2027-03-31', '2027-04-02', '2027-08-15', '2028-02-29'].forEach(day => {
  const now = at(day), data = Logic.buildData(SampleData.makeSample(now), now);
  const ids = data.leads.map(l => l.key), names = data.leads.map(l => l.company);
  check(day + ': five quarters, newest is current', data.quarters.length === 5 && data.quarters[0] === data.currentQuarter);
  check(day + ': no lead from the future', data.leads.every(l => at(l.date) <= at(day)));
  check(day + ': ids and companies are unique', new Set(ids).size === ids.length && new Set(names).size === names.length);
  check(day + ': every client links to a signed lead', data.closed.every(c => data.leads.find(l => l.key === c.leadKey).signed));
  ['weekly', 'monthly', 'quarterly'].forEach(kind => {
    const r = Logic.buildReminders(data, settings, addresses, kind, now), text = JSON.stringify(r);
    const pending = data.leads.filter(l => l.owners.length && l.status === 'No status' && l.ageDays > 2 && [data.currentQuarter, Logic.previousQuarter(data.currentQuarter)].includes(l.quarter)).length;
    const counted = r.mails.reduce((n, m) => n + Number((/update \((\d+)\)/.exec(m.body) || [0, 0])[1]), 0);
    check(day + ' ' + kind + ': one email per rep, all pending leads counted', new Set(r.mails.map(m => m.to)).size === r.mails.length && counted === pending);
    check(day + ' ' + kind + ': no broken text', !/undefined|NaN|null/.test(text));
  });
});
const now = at('2026-12-29'), hostile = Logic.buildData(SampleData.makeSample(now), now);
hostile.leads.forEach(l => { l.company = '<img src=x>'; });
check('Company names are escaped in emails', Logic.buildReminders(hostile, settings, addresses, 'weekly', now).mails.every(m => !m.html.includes('<img')));
console.log(failed ? failed + ' failed' : 'All checks passed');
process.exit(failed ? 1 : 0);
