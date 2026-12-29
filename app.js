(function () {
  var D = null, tab = 'overview', F = { quarter: '', rep: '', source: '', service: '' }, find = '', findStatus = '', mailRep = '', mailKind = 'weekly';
  var TABS = [['overview', 'Overview'], ['leads', 'All leads'], ['attention', 'Needs attention'], ['quarter', 'Quarter overview'], ['team', 'Team'], ['clients', 'Clients & revenue'], ['emails', 'Reminder emails']];
  var STAGES = ['5% Approach', '15% Discovery call', '30% Demo', '50% Negotiation', '65% Terms agreed', '80% Agreement signed', '90% Onboarding', '100% Live'];
  var STATUSES = ['No status', 'Hot', 'Warm', 'Cold', 'Signed', 'Dead'];
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function money(n) { return '\u20B9' + Math.round(n).toLocaleString('en-IN'); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function repOf(x) { return x.owners[0] || 'No rep'; }
  function dateText(iso) { return iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'; }
  function qText(q) {
    var m = /Q(\d)-(\d+)/.exec(q); if (!m) return q;
    return ['Apr-Jun', 'Jul-Sep', 'Oct-Dec', 'Jan-Mar'][m[1] - 1] + ' ' + (m[1] === '4' ? +m[2] + 1 : m[2]);
  }
  function val(l, f) { return l.saved[f] || l.auto[f] || ''; }
  function count(list, fn) { return list.filter(fn).length; }
  function groups(list, fn) { var g = {}; list.forEach(function (x) { var k = fn(x); (g[k] = g[k] || []).push(x); }); return g; }
  function tag(s) { return '<span class="tag ' + esc(s.split(' ')[0]) + '">' + esc(s) + '</span>'; }

  function leadByKey(k) { return D.leads.find(function (l) { return l.key === k; }); }
  function leadsIn(quarter) {
    return D.leads.filter(function (l) {
      return (!quarter || l.quarter === quarter) && (!F.rep || repOf(l) === F.rep) && (!F.source || l.source === F.source) && (!F.service || l.service === F.service);
    });
  }
  function clientsIn() {
    return D.closed.filter(function (c) {
      var l = leadByKey(c.leadKey);
      return (!F.rep || repOf(c) === F.rep) && (!F.source || c.source === F.source) && (!F.service || (l && l.service === F.service));
    });
  }
  function revenueOf(c, quarter) { return c.revenue.reduce(function (s, r) { return s + (!quarter || r.quarter === quarter ? r.amount : 0); }, 0); }
  function revenueTotal(list, quarter) { return list.reduce(function (s, c) { return s + revenueOf(c, quarter); }, 0); }
  function revenueEntered(quarter) { return D.closed.some(function (c) { return c.revenue.some(function (r) { return r.entered && (!quarter || r.quarter === quarter); }); }); }

  function card(title, body, note) { return '<section class="card"><div class="head"><h2>' + title + '</h2>' + (note ? '<span class="note">' + note + '</span>' : '') + '</div>' + body + '</section>'; }
  function bars(items, show) {
    var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat(1));
    if (!items.length) return '<p class="empty">Nothing to show for these filters.</p>';
    return items.map(function (i) {
      var v = show ? show(i[1]) : i[1];
      return '<div class="bar" title="' + esc(i[0] + ': ' + v) + '"><span>' + esc(i[0]) + '</span><span class="track"><i style="width:' + (i[1] ? i[1] / max * 100 : 0) + '%' + (i[1] ? '' : ';min-width:0') + '"></i></span><b>' + esc(v) + '</b></div>';
    }).join('');
  }
  function columns(items, show) {
    var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat(1));
    return '<div class="cols">' + items.map(function (i) {
      return '<div title="' + esc(i[0] + ': ' + show(i[1])) + '">' + (i[1] ? esc(show(i[1])) + '<i style="height:' + i[1] / max * 150 + 'px"></i>' : '<span class="note">None</span>') + '</div>';
    }).join('') + '</div><div class="names">' + items.map(function (i) { return '<span>' + esc(i[0]) + '</span>'; }).join('') + '</div>';
  }
  function table(heads, rows, empty) {
    if (!rows.length) return '<p class="empty">' + (empty || 'Nothing to show for these filters.') + '</p>';
    return '<div class="scroll"><table><thead><tr>' + heads.map(function (h) { return '<th' + (h[1] ? ' class="num"' : '') + ' scope="col">' + h[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (heads[i][1] ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function opener(l) { return '<button class="link" data-lead="' + esc(l.key) + '">' + esc(l.company) + '</button>'; }

  function overview() {
    var L = leadsIn(F.quarter), C = clientsIn(), i = D.quarters.indexOf(F.quarter), prev = i >= 0 ? D.quarters[i + 1] : '';
    var P = prev ? leadsIn(prev) : [];
    function was(fn) { return prev ? count(P, fn) + ' in ' + qText(prev) : 'All quarters'; }
    function tile(label, n, sub, small) { return '<div class="card tile"><div class="l">' + label + '</div><div class="n' + (small ? ' small' : '') + '">' + n + '</div><div class="l">' + sub + '</div></div>'; }
    var entered = revenueEntered(F.quarter), all = function () { return true; };
    var signed = function (l) { return l.signed; }, dead = function (l) { return l.status === 'Dead'; }, none = function (l) { return l.status === 'No status'; };
    var html = '<div class="tiles">' +
      tile('Leads received', L.length, was(all)) +
      tile('No status yet', count(L, none), was(none)) +
      tile('Hot, warm or cold', count(L, function (l) { return /^(Hot|Warm|Cold)$/.test(l.status); }), was(function (l) { return /^(Hot|Warm|Cold)$/.test(l.status); })) +
      tile('Signed', count(L, signed), was(signed)) +
      tile('Dead', count(L, dead), was(dead)) +
      tile('Revenue earned', entered ? money(revenueTotal(C, F.quarter)) : 'Not entered yet', prev ? money(revenueTotal(C, prev)) + ' in ' + qText(prev) : 'All quarters', !entered || revenueTotal(C, F.quarter) > 999999) + '</div>';
    var reached = STAGES.map(function (s) { return [s, count(L, function (l) { return l.stage === s; })]; });
    var noStage = count(L, function (l) { return STAGES.indexOf(l.stage) < 0; });
    if (noStage) reached.unshift(['No stage', noStage]);
    var reasons = groups(L.filter(dead), function (l) { return val(l, 'deadReason') || 'Reason not clear'; });
    var qs = D.quarters.slice(0, 6).reverse();
    html += '<div class="grid">' + card('Pipeline stage', bars(reached), 'Leads at each stage') +
      card('Why leads were lost', bars(Object.keys(reasons).map(function (k) { return [k, reasons[k].length]; }).sort(function (a, b) { return b[1] - a[1]; })), 'Read from rep remarks') +
      card('Leads by quarter', columns(qs.map(function (q) { return [qText(q), leadsIn(q).length]; }), String)) +
      card('Revenue by quarter', columns(qs.filter(function (q) { return revenueEntered(q); }).map(function (q) { return [qText(q), revenueTotal(C, q)]; }), money), 'From signed clients') + '</div>';
    return html;
  }

  function leadsView() {
    return '<section class="card"><div class="head"><div class="row"><label class="note" for="find">Search</label><input type="search" id="find" placeholder="Company, contact, location" value="' + esc(find) + '">' +
      '<label class="note" for="findStatus">Status</label><select id="findStatus"><option value="">All</option>' + STATUSES.map(function (s) { return '<option' + (s === findStatus ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div><span class="note" id="found"></span></div><div id="rows"></div></section>';
  }
  function leadRows() {
    var q = find.toLowerCase();
    var L = leadsIn(F.quarter).filter(function (l) {
      return (!findStatus || l.status === findStatus) && (!q || [l.company, l.contact, l.email, l.phone, repOf(l), val(l, 'location'), val(l, 'industry'), l.remarks.join(' ')].join(' ').toLowerCase().indexOf(q) >= 0);
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    $('found').textContent = plural(L.length, 'lead');
    $('rows').innerHTML = table([['Date'], ['Company'], ['Sales rep'], ['Status'], ['Stage'], ['Service'], ['Source'], ['Level'], ['Industry'], ['Location']], L.map(function (l) {
      return ['<span style="white-space:nowrap">' + dateText(l.date) + '</span>', opener(l), esc(l.owners.join(', ') || 'No rep'), tag(l.status), esc(l.stage || '-'), esc(l.service), esc(l.source), esc(l.level), esc(val(l, 'industry') || '-'), esc(val(l, 'location') || '-')];
    }), 'No leads match. Try clearing the search or a filter.');
  }

  function reminder(rep, list) {
    return 'Hi ' + rep.split(' ')[0] + ',\n\nPlease update these leads:\n\n' + list.map(function (l, i) {
      return (i + 1) + '. ' + l.company + ' (' + dateText(l.date) + '): ' + l.issues.join(', ').toLowerCase();
    }).join('\n') + '\n\nPlease fill in the stage, status and a short remark. Thank you.';
  }
  function attention() {
    var L = leadsIn(F.quarter).filter(function (l) { return l.issues.length; }), g = groups(L, repOf);
    var kinds = ['No status', 'No rep', 'Open over 30 days'];
    var html = '<div class="stack">' + card('What needs fixing', bars(kinds.map(function (k) { return [k, count(L, function (l) { return l.issues.indexOf(k) >= 0; })]; })), 'One lead can appear in more than one row');
    Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; }).forEach(function (rep) {
      html += '<section class="card"><div class="head"><h2>' + esc(rep) + ' (' + g[rep].length + ')</h2>' + (rep === 'No rep' ? '<span class="note">Assign these first</span>' : '<button class="btn" data-remind="' + esc(rep) + '">Write reminder</button>') + '</div>' +
        table([['Company'], ['Received'], ['Days old', 1], ['Status'], ['Problem']], g[rep].sort(function (a, b) { return b.ageDays - a.ageDays; }).map(function (l) {
          return [opener(l), dateText(l.date), l.ageDays == null ? '-' : l.ageDays, tag(l.status), esc(l.issues.join(', '))];
        })) + '</section>';
    });
    if (!L.length) html += card('All up to date', '<p class="empty">No lead needs attention for these filters.</p>');
    return html + '</div>';
  }

  function breakdown(L, C, fn, clientFn) {
    var g = groups(L, fn), rev = {};
    C.forEach(function (c) { var k = clientFn(c); rev[k] = (rev[k] || 0) + revenueOf(c, F.quarter); if (rev[k] && !g[k]) g[k] = []; });
    return Object.keys(g).map(function (k) {
      return { name: k, leads: g[k].length, signed: count(g[k], function (l) { return l.signed; }), dead: count(g[k], function (l) { return l.status === 'Dead'; }), revenue: rev[k] || 0 };
    }).sort(function (a, b) { return b.revenue - a.revenue || b.signed - a.signed || b.leads - a.leads; });
  }
  function quarterView() {
    var Q = F.quarter || D.currentQuarter, L = leadsIn(Q), C = clientsIn(), prev = D.quarters[D.quarters.indexOf(Q) + 1] || '', P = prev ? leadsIn(prev) : [];
    function pick(list, status) { return list.filter(function (l) { return l.status === status; }); }
    function names(list) { return list.slice(0, 5).map(opener).join(', ') + (list.length > 5 ? ' and ' + (list.length - 5) + ' more' : ''); }
    function split(fn) {
      var g = groups(L, fn), all = Object.keys(g).map(function (k) { return [k, g[k].length]; }).sort(function (a, b) { return b[1] - a[1]; });
      if (all.length > 8) all = all.slice(0, 7).concat([["All others", all.slice(7).reduce(function (s, x) { return s + x[1]; }, 0)]]);
      return bars(all);
    }
    var signed = pick(L, 'Signed'), dead = pick(L, 'Dead'), none = pick(L, 'No status'), active = L.filter(function (l) { return l.open && l.status !== 'No status'; });
    var says = [], diff = L.length - P.length;
    says.push(plural(L.length, 'lead') + ' came in' + (prev ? (diff ? ', ' + Math.abs(diff) + (diff > 0 ? ' more' : ' fewer') + ' than ' : ', the same as ') + qText(prev) + ' (' + P.length + ')' : '') + '.');
    says.push(signed.length ? signed.length + ' signed: ' + names(signed) + '.' : 'None of these leads has signed yet.');
    if (active.length) says.push(plural(active.length, 'lead is', 'leads are') + ' in progress: ' + ['Hot', 'Warm', 'Cold'].map(function (s) { return pick(active, s).length + ' ' + s.toLowerCase(); }).join(', ') + '.');
    if (dead.length) {
      var why = groups(dead.filter(function (l) { return val(l, 'deadReason'); }), function (l) { return val(l, 'deadReason'); });
      var top = Object.keys(why).sort(function (a, b) { return why[b].length - why[a].length; })[0];
      says.push(plural(dead.length, 'lead is', 'leads are') + ' dead.' + (top && why[top].length > 1 ? ' Most common reason: ' + esc(top.toLowerCase()) + ' (' + why[top].length + ').' : ''));
    }
    if (none.length) says.push(plural(none.length, 'lead has', 'leads have') + ' no status yet, so the real picture may be different.');
    says.push(revenueEntered(Q) ? money(revenueTotal(C, Q)) + ' revenue was earned in the quarter, including from older clients.' : 'Revenue for this quarter is not entered yet.');
    var months = groups(L, function (l) { return l.date ? l.date.slice(0, 7) : ''; });
    var near = L.filter(function (l) { return l.open && (l.status === 'Hot' || parseInt(l.stage, 10) >= 50); }).sort(function (a, b) { return (parseInt(b.stage, 10) || 0) - (parseInt(a.stage, 10) || 0); });
    return '<div class="stack">' + card(qText(Q) + ' at a glance', '<ul class="points"><li>' + says.join('</li><li>') + '</li></ul>', Q === D.currentQuarter ? 'This quarter is still running' : '') +
      card('Month by month', table([['Month'], ['Leads', 1], ['Signed', 1], ['In progress', 1], ['Dead', 1], ['No status', 1]], Object.keys(months).sort().map(function (m) {
        var x = months[m];
        return [m ? new Date(m + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : 'No date', x.length, pick(x, 'Signed').length, count(x, function (l) { return l.open && l.status !== 'No status'; }), pick(x, 'Dead').length, pick(x, 'No status').length];
      })), 'By the month the lead came in') +
      card('Closest to signing', table([['Company'], ['Sales rep'], ['Status'], ['Stage'], ['Received']], near.map(function (l) { return [opener(l), esc(l.owners.join(', ') || 'No rep'), tag(l.status), esc(l.stage || '-'), dateText(l.date)]; }), 'No hot lead or lead at 50% or above right now.'), 'Hot, or at 50% stage or above') + '</div>' +
      '<div class="grid">' + card('Where leads came from', split(function (l) { return l.source; })) + card('What they asked for', split(function (l) { return l.service; })) +
      card('Leads by rep', split(repOf)) + card('Lead level', split(function (l) { return l.level; })) + card('Industry', split(function (l) { return val(l, 'industry') || 'Not set'; })) +
      card('Location', split(function (l) { return val(l, 'location') || 'Not mentioned'; })) + '</div>';
  }

  function team() {
    var L = leadsIn(F.quarter), C = clientsIn(), rows = breakdown(L, C, repOf, repOf), g = groups(L, repOf);
    return card('Team performance', table([['Sales rep'], ['Leads', 1], ['No status', 1], ['Open', 1], ['Signed', 1], ['Signed %', 1], ['Dead', 1], ['Revenue earned', 1]], rows.map(function (r) {
      var mine = g[r.name] || [];
      return ['<button class="link" data-rep="' + esc(r.name) + '">' + esc(r.name) + '</button>', r.leads, count(mine, function (l) { return l.status === 'No status'; }), count(mine, function (l) { return l.open && l.status !== 'No status'; }), r.signed, pct(r.signed, r.leads), r.dead, r.revenue ? money(r.revenue) : '-'];
    })));
  }

  function clients() {
    var C = clientsIn(), qs = D.quarters.filter(revenueEntered).slice(0, 4).reverse(), g = groups(C, function (c) { return c.state; });
    return '<div class="stack">' + card('Client status', bars(['Active', 'Not started', 'Inactive'].map(function (s) { return [s, (g[s] || []).length]; })), 'All signed clients, any quarter') +
      card('Clients and revenue', table([['Client'], ['Sales rep'], ['Status'], ['Source']].concat(qs.map(function (q) { return [qText(q), 1]; })), C.slice().sort(function (a, b) { return revenueOf(b) - revenueOf(a); }).map(function (c) {
        var l = leadByKey(c.leadKey);
        return [l ? '<button class="link" data-lead="' + esc(l.key) + '">' + esc(c.company) + '</button>' : esc(c.company), esc(c.owners.join(', ') || '-'), esc(c.state), esc(c.source)].concat(qs.map(function (q) { var n = revenueOf(c, q); return n ? money(n) : '-'; }));
      })), 'From signed clients') + '</div>';
  }

  function emails() {
    var addresses = {};
    SampleData.REPS.forEach(function (r) { addresses[r] = r.split(' ')[0].toLowerCase() + '@company.example'; });
    var out = Logic.buildReminders(D, { testMode: false, ownerEmail: 'manager@company.example', minDays: 2, show: 3 }, addresses, mailKind, new Date());
    var mails = out.mails.concat(Object.assign({}, out.summary, { rep: 'Manager summary' }));
    var mail = mails.find(function (m) { return m.rep === mailRep; }) || mails[0];
    function options(list, value) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
    return '<section class="card"><div class="head"><h2>Reminder emails</h2><span class="note">Preview only. This demo never sends email.</span></div>' +
      '<p class="lead">Every Wednesday each rep gets one short email. It names a few leads and counts the rest, so the rep opens the dashboard to see them.</p>' +
      '<div class="row pickers"><label>Email type<select id="mailKind">' + options([['weekly', 'Weekly'], ['monthly', 'Monthly (first week)'], ['quarterly', 'Quarterly (second week)']], mailKind) + '</select></label>' +
      '<label>Goes to<select id="mailRep">' + options(mails.map(function (m) { return [m.rep, m.rep]; }), mail.rep) + '</select></label></div>' +
      '<article class="mail"><dl><dt>To</dt><dd>' + esc(mail.to) + '</dd><dt>Subject</dt><dd><b>' + esc(mail.subject) + '</b></dd></dl><div class="mailBody">' + mail.html + '</div></article></section>';
  }

  function showLead(l) {
    function options(list, field) {
      var saved = l.saved[field] || '', auto = l.auto[field];
      return '<option value="">' + (auto ? 'Automatic: ' + esc(auto) : 'Not set') + '</option>' + list.map(function (o) { return '<option' + (o === saved ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
    }
    var facts = [['Received', dateText(l.date)], ['Sales rep', l.owners.join(', ') || 'No rep'], ['Stage', l.stage], ['Remarks', l.remarks.join('\n')],
      ['Contact', l.contact + ', ' + l.designation], ['Phone', l.phone], ['Email', l.email], ['Lead level', l.level], ['Service', l.service], ['Source', l.source], ['Message', l.message]].filter(function (f) { return f[1]; });
    $('dlgBody').innerHTML = '<div class="head"><h2>' + esc(l.company) + '</h2>' + tag(l.status) + '</div>' +
      '<form class="edit" id="edit"><label>Industry<select name="industry">' + options(SampleData.INDUSTRIES, 'industry') + '</select></label>' +
      '<label>Location<input type="text" name="location" maxlength="60" value="' + esc(l.saved.location || '') + '" placeholder="' + esc(l.auto.location ? 'Automatic: ' + l.auto.location : 'Not set') + '"></label>' +
      (l.status === 'Dead' ? '<label>Dead reason<select name="deadReason">' + options(SampleData.LOST, 'deadReason') + '</select></label>' : '') +
      '<div class="row" style="align-self:end"><button class="btn main">Save</button><span class="note" id="saved" role="status">Saved in this browser only</span></div></form>' +
      '<dl>' + facts.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl><p style="margin:20px 0 0"><button class="btn" data-close>Close</button></p>';
    $('edit').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, fields = { industry: f.industry.value, location: f.location.value, deadReason: f.deadReason ? f.deadReason.value : (l.saved.deadReason || '') };
      l.saved = fields;
      $('saved').textContent = remember(l.key, fields) ? 'Saved' : 'Saved until you close this page';
      draw();
    };
    $('dlg').showModal();
  }
  function showReminder(rep) {
    var list = leadsIn(F.quarter).filter(function (l) { return l.issues.length && repOf(l) === rep; });
    $('dlgBody').innerHTML = '<div class="head"><h2>Reminder for ' + esc(rep) + '</h2></div><textarea id="msg" aria-label="Reminder message" rows="14" style="width:100%">' + esc(reminder(rep, list)) + '</textarea><p class="note">Copy this into WhatsApp or email. Nothing is sent from here.</p><div class="row"><button class="btn main" id="copy">Copy message</button><button class="btn" data-close>Close</button></div>';
    $('copy').onclick = function () { $('msg').select(); $('copy').textContent = document.execCommand('copy') ? 'Copied' : 'Press Ctrl+C to copy'; };
    $('dlg').showModal();
  }

  function drawFilters() {
    function options(list, value, all) { return '<option value="">' + all + '</option>' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
    function distinct(fn) { return Object.keys(groups(D.leads, fn)).sort().map(function (x) { return [x, x]; }); }
    function one(id, label, opts) { return '<label>' + label + '<select data-filter="' + id + '">' + opts + '</select></label>'; }
    $('filters').innerHTML = one('quarter', 'Quarter', options(D.quarters.map(function (q) { return [q, qText(q) + ' (' + q + ')']; }), F.quarter, 'All quarters')) +
      one('rep', 'Sales rep', options(distinct(repOf), F.rep, 'All reps')) + one('source', 'Lead source', options(distinct(function (l) { return l.source; }), F.source, 'All sources')) +
      one('service', 'Service', options(distinct(function (l) { return l.service; }), F.service, 'All services')) + '<button class="btn" id="clear">Clear filters</button>';
  }
  function draw() {
    if (!D) return;
    $('nav').innerHTML = TABS.map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('');
    $('main').innerHTML = { overview: overview, leads: leadsView, attention: attention, quarter: quarterView, team: team, clients: clients, emails: emails }[tab]();
    $('filters').hidden = tab === 'emails';
    if (tab === 'leads') leadRows();
  }
  // Edits stay in this browser. Storage can be blocked, so the page must work without it.
  function savedEdits() { try { return JSON.parse(localStorage.getItem('lead-edits')) || {}; } catch (e) { return {}; } }
  function remember(key, fields) {
    try { var all = savedEdits(); all[key] = fields; localStorage.setItem('lead-edits', JSON.stringify(all)); return true; } catch (e) { return false; }
  }
  function load() {
    var now = new Date(), edits = savedEdits();
    D = Logic.buildData(SampleData.makeSample(now), now);
    D.leads.forEach(function (l) { if (edits[l.key]) l.saved = edits[l.key]; });
    F.quarter = D.currentQuarter;
    drawFilters(); draw();
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#lead"]');
    if (link) {
      e.preventDefault();
      var key = link.getAttribute('href').split('=')[1];
      if (key) showLead(leadByKey(key)); else { tab = 'leads'; draw(); }
      return;
    }
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'clear') { F = { quarter: '', rep: '', source: '', service: '' }; drawFilters(); draw(); }
    else if (b.dataset.tab) { tab = b.dataset.tab; draw(); }
    else if (b.dataset.lead) showLead(leadByKey(b.dataset.lead));
    else if (b.dataset.remind) showReminder(b.dataset.remind);
    else if (b.dataset.rep) { F.rep = b.dataset.rep; tab = 'leads'; drawFilters(); draw(); }
    else if (b.hasAttribute('data-close')) $('dlg').close();
  });
  document.addEventListener('change', function (e) {
    if (e.target.dataset.filter) { F[e.target.dataset.filter] = e.target.value; draw(); }
    if (e.target.id === 'mailRep') { mailRep = e.target.value; draw(); $('mailRep').focus(); }
    if (e.target.id === 'mailKind') { mailKind = e.target.value; draw(); $('mailKind').focus(); }
    if (e.target.id === 'findStatus') { findStatus = e.target.value; leadRows(); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'find') { find = e.target.value; leadRows(); } });
  load();
})();
