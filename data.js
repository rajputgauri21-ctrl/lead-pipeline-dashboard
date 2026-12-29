// Invented sample data. Every company, person, number and email here is fictional.
// Dates are built relative to today, so the demo always has a live "current quarter".
(function (root) {
  var REPS = ['Asha Menon', 'Rohan Kapoor', 'Neha Iyer', 'Vikram Sethi', 'Farah Qureshi'];
  var FIRST = ['Bluefern', 'Oakmere', 'Tallowby', 'Quillstone', 'Marrowdale', 'Pinecrag', 'Saltwick', 'Embervale', 'Foxglen', 'Harrowmint', 'Juniper Row', 'Kitefield', 'Larkspun', 'Mossbridge', 'Nettlecombe', 'Orchardine', 'Pebblewright', 'Rookhaven', 'Silverthatch', 'Thistlemoor', 'Umberleigh', 'Velvetine', 'Willowmarch', 'Yarrowfen', 'Zephyrane', 'Copperlane'];
  var KINDS = [
    ['Retail & FMCG', ['Foods', 'Home Goods', 'Apparel']], ['Manufacturing', ['Castings', 'Tools', 'Plastics']],
    ['IT & Software', ['Systems', 'Labs', 'Cloud']], ['Healthcare', ['Clinics', 'Diagnostics', 'Wellness']],
    ['Logistics', ['Freight', 'Couriers', 'Warehousing']], ['Finance', ['Capital', 'Insurance', 'Lending']],
    ['Education', ['Academy', 'Learning', 'Schools']]
  ];
  var CONTACTS = ['Ira', 'Dev', 'Maya', 'Kabir', 'Leela', 'Omar', 'Tara', 'Nikhil', 'Sana', 'Arjun'];
  var SURNAMES = ['Bose', 'Nair', 'Dutta', 'Rao', 'Gill', 'Mathew', 'Das', 'Pillai'];
  var CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Jaipur', 'Kochi', 'Indore'];
  var LOST = ['No response', 'Budget too low', 'Chose another vendor', 'Requirement too small', 'Service not offered', 'Wrong contact details'];
  var REMARKS = {
    Hot: ['Proposal shared, decision expected this week.', 'Pricing agreed in principle, legal is reviewing.'],
    Warm: ['Asked for a second demo with the operations head.', 'Interested, waiting for budget approval.'],
    Cold: ['Asked us to call back next month.', 'Comparing vendors, no timeline yet.'],
    Dead: ['Closed after three follow-ups.', 'Client confirmed they will not go ahead.'],
    Signed: ['Agreement signed, onboarding planned.']
  };
  var STAGE = { Hot: ['50% Negotiation', '65% Terms agreed'], Warm: ['30% Demo', '50% Negotiation'], Cold: ['5% Approach', '15% Discovery call'], Dead: ['5% Approach', '15% Discovery call'], Signed: ['80% Agreement signed', '90% Onboarding', '100% Live'] };

  function makeSample(now) {
    var seed = 20260;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function pick(list) { return list[Math.floor(rnd() * list.length)]; }
    function weighted(pairs) { var r = rnd(), s = 0; for (var i = 0; i < pairs.length; i++) { s += pairs[i][1]; if (r < s) return pairs[i][0]; } return pairs[0][0]; }
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

    var names = [];
    FIRST.forEach(function (f) { KINDS.forEach(function (k) { k[1].forEach(function (s) { names.push([f + ' ' + s, k[0]]); }); }); });
    for (var i = names.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = names[i]; names[i] = names[j]; names[j] = t; }

    var leads = [], clients = [], startMonth = now.getMonth() - now.getMonth() % 3;
    for (var back = 4; back >= 0; back--) {
      var from = new Date(now.getFullYear(), startMonth - back * 3, 1), to = new Date(now.getFullYear(), startMonth - back * 3 + 3, 0);
      var days = Math.round((to - from) / 86400000), elapsed = back ? days : Math.min(days, Math.floor((now - from) / 86400000));
      var total = Math.max(back ? 1 : 6, Math.round([58, 66, 49, 57, 44][back] * (elapsed + 1) / (days + 1)));
      var dates = [];
      for (var n = 0; n < total; n++) dates.push(Math.floor(rnd() * (elapsed + 1)));
      dates.sort(function (a, b) { return a - b; });
      dates.forEach(function (offset, index) {
        var date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset), age = (now - date) / 86400000;
        var status = age < 12 ? weighted([['', .6], ['Warm', .25], ['Hot', .15]])
          : back === 0 ? weighted([['Dead', .28], ['', .24], ['Warm', .18], ['Cold', .13], ['Hot', .08], ['Signed', .09]])
          : weighted([['Dead', .56], ['Signed', .16], ['Cold', .12], ['Warm', .1], ['', .06]]);
        var who = names.pop(), contact = pick(CONTACTS) + ' ' + pick(SURNAMES), slug = who[0].toLowerCase().replace(/[^a-z]/g, '');
        var lead = {
          id: 'lead-' + (leads.length + 1), sno: index + 1, date: iso(date), company: who[0], industry: who[1],
          rep: rnd() < .06 && !status ? '' : weighted([[REPS[0], .28], [REPS[1], .24], [REPS[2], .2], [REPS[3], .16], [REPS[4], .12]]),
          contact: contact, designation: pick(['HR Manager', 'Founder', 'Operations Head', 'Procurement Lead']),
          email: contact.split(' ')[0].toLowerCase() + '@' + slug + '.example', phone: '+91 00000 ' + ('0000' + (leads.length + 1)).slice(-5),
          level: weighted([['A+', .2], ['A', .3], ['B', .32], ['C', .18]]),
          service: weighted([['Implementation', .3], ['Consulting', .24], ['Support plan', .2], ['Training', .15], ['Integration', .11]]),
          source: weighted([['Google Search', .46], ['LinkedIn Ads', .18], ['Referral', .16], ['Email campaign', .12], ['Google Ads', .08]]),
          status: status === 'Signed' ? '' : status, stage: status ? pick(STAGE[status]) : '', remark: status ? pick(REMARKS[status]) : '',
          city: rnd() < .85 ? pick(CITIES) : '', lostReason: status === 'Dead' && rnd() < .9 ? pick(LOST) : '',
          message: 'We would like to know more about your services for our ' + pick(['new office', 'growing team', 'regional branches']) + '. Please share details and pricing.'
        };
        leads.push(lead);
        if (status === 'Signed') {
          var fee = 20000 + Math.floor(rnd() * 90) * 1000, revenue = [];
          // The running quarter has no revenue yet, as in a real finance cycle.
          for (var q = back; q >= 1; q--) revenue.push({ back: q, amount: q === back ? Math.round(fee * .4) : fee });
          clients.push({ leadId: lead.id, company: lead.company, rep: lead.rep, source: lead.source, revenue: revenue, stopped: back > 1 && rnd() < .15 });
        }
      });
    }
    return { leads: leads, clients: clients, quarterStart: function (b) { return new Date(now.getFullYear(), startMonth - b * 3, 1); } };
  }

  root.SampleData = { makeSample: makeSample, REPS: REPS, LOST: LOST, INDUSTRIES: KINDS.map(function (k) { return k[0]; }).concat('Other') };
})(typeof window === 'undefined' ? module.exports : window);
