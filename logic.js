// Business rules: lead status, financial quarters and who gets which reminder email.
// No page code here, so test.js can check it on its own.
(function (root) {
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function buildData(sample, now) {
    function quarterOf(date) { return fiscalQuarter(date.getFullYear(), date.getMonth() + 1); }
    var clientOf = {}, quarters = {};
    sample.clients.forEach(function (c) { clientOf[c.leadId] = c; });
    var leads = sample.leads.map(function (s) {
      var date = new Date(s.date + 'T00:00:00'), signed = !!clientOf[s.id];
      var l = {
        key: s.id, sno: s.sno, date: s.date, quarter: quarterOf(date), company: s.company, owners: s.rep ? [s.rep] : [],
        contact: s.contact, designation: s.designation, email: s.email, phone: s.phone, level: s.level, service: s.service, source: s.source,
        message: s.message, stage: s.stage, status: signed ? 'Signed' : s.status || 'No status', signed: signed,
        remarks: s.remark ? [s.remark] : [], saved: {}, auto: { industry: s.industry, location: s.city, deadReason: s.lostReason }
      };
      l.open = !signed && l.status !== 'Dead';
      l.ageDays = Math.max(0, Math.floor((now - date) / 86400000));
      l.issues = [];
      if (!l.owners.length) l.issues.push('No rep');
      if (l.status === 'No status') l.issues.push('No status');
      else if (l.open && l.ageDays > 30) l.issues.push('Open over 30 days');
      quarters[l.quarter] = true;
      return l;
    });
    var closed = sample.clients.map(function (c) {
      return {
        company: c.company, owners: [c.rep], source: c.source, leadKey: c.leadId,
        state: c.stopped ? 'Inactive' : c.revenue.length ? 'Active' : 'Not started',
        revenue: c.revenue.map(function (r) { return { quarter: quarterOf(sample.quarterStart(r.back)), amount: r.amount, entered: true }; })
      };
    });
    return {
      leads: leads, closed: closed, currentQuarter: quarterOf(now), readAt: now.toISOString(),
      quarters: Object.keys(quarters).sort(function (a, b) { return quarterSort(b) - quarterSort(a); })
    };
  }

  function leadLink(l) { return l ? '#lead=' + l.key : '#leads'; }

  function reminderKind(now) {
    var day = now.getDate();
    if (day <= 7) return 'monthly';
    return day <= 14 && now.getMonth() % 3 === 0 ? 'quarterly' : 'weekly';
  }
  
  function buildReminders(data, settings, emails, kind, now) {
    var lastQ = previousQuarter(data.currentQuarter), beforeQ = previousQuarter(lastQ);
    var lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    var monthKey = lastMonth.getFullYear() + '-' + ('0' + (lastMonth.getMonth() + 1)).slice(-2);
    var monthName = MONTHS[lastMonth.getMonth()];
    var week = Math.floor(now.getTime() / 604800000);
    function tally(list) {
      var t = { all: list.length, signed: 0, progress: 0, dead: 0, none: 0 };
      list.forEach(function (l) {
        if (l.signed) t.signed++; else if (l.status === 'No status') t.none++;
        else if (l.open) t.progress++; else if (l.status === 'Dead') t.dead++;
      });
      return t;
    }
    function counts(t) { return t.signed + ' signed, ' + t.progress + ' in progress, ' + t.dead + ' dead, ' + t.none + ' without a status'; }
    function story(list) {
      if (kind === 'weekly') return '';
      var now_ = tally(list.filter(function (l) { return kind === 'monthly' ? l.date.slice(0, 7) === monthKey : l.quarter === lastQ; }));
      var name = kind === 'monthly' ? monthName : quarterText(lastQ);
      var s = name + ': ' + (now_.all ? many(now_.all, 'lead') + '. ' + counts(now_) + '.' : 'no new leads.');
      if (kind === 'quarterly') {
        var old = tally(list.filter(function (l) { return l.quarter === beforeQ; }));
        s += ' The quarter before: ' + many(old.all, 'lead') + ', ' + old.signed + ' signed.';
      }
      return s;
    }
    function needsUpdate(l) { return l.status === 'No status' && l.ageDays > settings.minDays; }
  
    var recent = data.leads.filter(function (l) { return [data.currentQuarter, lastQ].indexOf(l.quarter) >= 0; });
    var byRep = {}, noRep = recent.filter(function (l) { return !l.owners.length && needsUpdate(l); }), lines = [], mails = [];
    data.leads.forEach(function (l) { if (l.owners.length) (byRep[l.owners[0]] = byRep[l.owners[0]] || []).push(l); });
    Object.keys(byRep).sort().forEach(function (rep) {
      var mine = byRep[rep], live = mine.filter(function (l) { return recent.indexOf(l) >= 0; });
      var update = live.filter(needsUpdate).sort(function (a, b) { return b.ageDays - a.ageDays; });
      var follow = live.filter(function (l) { return l.open && l.status !== 'No status'; });
      if (!(kind === 'weekly' ? update.length + follow.length : live.length)) return;
      // Hot leads always come first. The others take turns, so the same names do not repeat every week.
      var hot = follow.filter(function (l) { return l.status === 'Hot'; }), rest = follow.filter(function (l) { return l.status !== 'Hot'; });
      var turn = rest.length ? week * settings.show % rest.length : 0;
      follow = hot.concat(rest.slice(turn), rest.slice(0, turn));
  
      var email = emails[rep] || '', to = settings.testMode ? settings.ownerEmail : email;
      lines.push(rep + ': ' + update.length + ' to update, ' + follow.length + ' to follow up' + (settings.testMode ? '' : email ? '' : ' (not sent, no email address saved)'));
      if (!to) return;
      var subject = subjectLine(kind, firstName(rep), hot[0] || update[0] || follow[0], update.length + follow.length, quarterText(lastQ));
      mails.push(writeMail(rep, to, (settings.testMode ? '[TEST for ' + rep + '] ' : '') + subject, kind === 'quarterly' ? story(mine) : '', update, follow, settings.show));
    });
    if (noRep.length) lines.push('No rep assigned: ' + noRep.length + ' (' + noRep.map(function (l) { return l.company; }).join(', ') + ')');
    var total = story(data.leads);
    var text = (total ? 'Whole team, ' + total + '\n\n' : '') + (lines.join('\n') || 'Nothing is pending. No reminders were needed.');
    return {
      mails: mails,
      summary: { rep: '', to: settings.ownerEmail, subject: (settings.testMode ? '[TEST] ' : '') + 'Team summary: ' + kind + ' lead reminders', body: text,
        html: '<div style="font:15px/1.6 Arial,sans-serif;color:#17252A">' + safe(text).replace(/\n/g, '<br>') + '</div>' }
    };
  }
  
  function writeMail(rep, to, subject, story, update, follow, show) {
    var first = firstName(rep);
    var open = leadLink(update[0] || follow[0]), ask = !update.length && !follow.length ? 'Nothing is pending for you right now.' : [
      update.length ? 'Please fill in the stage, status and a short remark for the leads waiting for your update.' : '',
      follow.length ? 'After you speak to a client, please note what they said in the remarks and change the status if needed.' : 'It takes a few minutes.'
    ].filter(Boolean).join(' ');
    var body = ['Hi ' + first + ','], html = ['<p>Hi ' + safe(first) + ',</p>'];
    if (story) { body.push(story); html.push('<p>' + safe(story) + '</p>'); }
    [[update, 'Waiting for your update'], [follow, 'Good to follow up with']].forEach(function (x) {
      var list = x[0], more = list.length - show, tail = more > 0 ? ' and ' + more + ' more in the dashboard' : '';
      if (!list.length) return;
      body.push(x[1] + ' (' + list.length + '): ' + list.slice(0, show).map(shown).join(', ') + tail);
      html.push('<p><b>' + x[1] + ' (' + list.length + ')</b><br>' + list.slice(0, show).map(function (l) {
        return '<a href="' + leadLink(l) + '" style="color:#0B5750">' + safe(shown(l)) + '</a>';
      }).join(', ') + tail + '</p>');
    });
    body.push(ask, 'Open: ' + open, 'Thank you,\nSales Operations');
    html.push('<p>' + ask + '</p><p><a href="' + open + '" style="background:#0F766E;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Open my leads</a></p><p>Thank you,<br>Sales Operations</p>');
    return { rep: rep, to: to, subject: subject, body: body.join('\n\n'), html: '<div style="font:15px/1.5 Arial,sans-serif;color:#17252A;max-width:560px">' + html.join('') + '</div>' };
  }
  
  function subjectLine(kind, first, top, total, quarter) {
    if (kind === 'quarterly') return first + ', your ' + quarter + ' results are here';
    if (!total) return first + ', your leads are all up to date';
    if (kind === 'monthly') return first + ', ' + many(total, 'lead') + (total === 1 ? ' is' : ' are') + ' waiting for your next move';
    return shown(top) + (total === 1 ? ' is' : ' and ' + many(total - 1, 'more lead') + ' are') + ' waiting for you';
  }
  
  function firstName(rep) { return rep.split(' ')[0]; }
  
  function shown(l) { return l.company.replace(/[\s,.]+$/, ''); }
  
  function many(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  
  function quarterText(q) {
    var m = /Q(\d)-(\d+)/.exec(q);
    return ['Apr-Jun', 'Jul-Sep', 'Oct-Dec', 'Jan-Mar'][m[1] - 1] + ' ' + (m[1] === '4' ? +m[2] + 1 : m[2]);
  }
  
  function safe(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  
  function previousQuarter(q) {
    var m = /Q(\d)-(\d+)/.exec(q);
    return m[1] === '1' ? 'Q4-' + (m[2] - 1) : 'Q' + (m[1] - 1) + '-' + m[2];
  }
  
  function fiscalQuarter(year, month) {
    var q = month <= 3 ? 4 : Math.ceil(month / 3) - 1;
    return 'Q' + q + '-' + (month <= 3 ? year - 1 : year);
  }
  
  function quarterSort(q) { var m = /Q(\d)-(\d+)/.exec(q); return m ? +m[2] * 10 + +m[1] : 0; }

  root.Logic = { buildData: buildData, buildReminders: buildReminders, reminderKind: reminderKind, fiscalQuarter: fiscalQuarter, previousQuarter: previousQuarter };
})(typeof window === 'undefined' ? module.exports : window);
