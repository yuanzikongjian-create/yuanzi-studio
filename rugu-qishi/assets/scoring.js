/* 入谷七试 · scoring (pure logic, also loaded by _tools/test_logic.js under node) */
(function (root) {
  var TRIBES = ['tesi', 'lage', 'yaonan', 'shuoying'];
  // Nemesis cycle: each breaks the next. Lage -> Tesi -> Yaonan -> Shuoying -> Lage
  var RING = ['lage', 'tesi', 'yaonan', 'shuoying'];
  function breaks(t) { return RING[(RING.indexOf(t) + 1) % 4]; }
  function brokenBy(t) { return RING[(RING.indexOf(t) + 3) % 4]; }

  // Every trial hands out exactly 2 points, split by how the trial was solved.
  // Each rule returns {p: points, tag: outcome key (used for the "strengths" lines)}.
  var RULES = {
    rope: function (r) {
      if (r.frayed === 0) return { p: { shuoying: 2 }, tag: 'rope_safe' };
      if (r.frayed === 1) return { p: { shuoying: 1, lage: 1 }, tag: 'rope_mixed' };
      return { p: { lage: 2 }, tag: 'rope_bold' };
    },
    echo: function (r) {
      if (r.taps <= 4) return { p: { shuoying: 2 }, tag: 'echo_sharp' };
      if (r.taps <= 8) return { p: { shuoying: 1, yaonan: 1 }, tag: 'echo_steady' };
      return { p: { lage: 1, tesi: 1 }, tag: 'echo_dogged' };
    },
    read: function (r) {
      if (r.timeout) return { p: { yaonan: 1, shuoying: 1 }, tag: 'read_wait' };
      if (!r.correct) return { p: { lage: 1, shuoying: 1 }, tag: 'read_miss' };
      if (r.ms <= 4000) return { p: { tesi: 2 }, tag: 'read_fast' };
      return { p: { tesi: 1, yaonan: 1 }, tag: 'read_sure' };
    },
    stones: function (r) {
      if (!r.success) return { p: { lage: 2 }, tag: 'stones_through' };
      if (r.watched) return { p: { yaonan: 2 }, tag: 'stones_watch' };
      return { p: { tesi: 2 }, tag: 'stones_once' };
    },
    breath: function (r) {
      if (r.sync >= 0.75) return { p: { lage: 2 }, tag: 'breath_deep' };
      if (r.sync >= 0.5) return { p: { lage: 1, tesi: 1 }, tag: 'breath_mid' };
      return { p: { tesi: 1, shuoying: 1 }, tag: 'breath_own' };
    },
    grass: function (r) {
      if (!r.correct) return { p: { tesi: 1, lage: 1 }, tag: 'grass_miss' };
      if (r.replays === 0) return { p: { yaonan: 2 }, tag: 'grass_read' };
      return { p: { yaonan: 1, shuoying: 1 }, tag: 'grass_check' };
    },
    link: function (r) {
      if (r.ratio <= 1.08) return { p: { yaonan: 2 }, tag: 'link_tight' };
      if (r.ratio <= 1.3) return { p: { yaonan: 1, tesi: 1 }, tag: 'link_good' };
      return { p: { tesi: 1, lage: 1 }, tag: 'link_loose' };
    }
  };
  var ORDER = ['rope', 'echo', 'read', 'stones', 'breath', 'grass', 'link'];

  function tally(results) {
    var s = { tesi: 0, lage: 0, yaonan: 0, shuoying: 0 }, log = [];
    ORDER.forEach(function (k) {
      var o = RULES[k](results[k]);
      log.push({ trial: k, p: o.p, tag: o.tag });
      for (var t in o.p) s[t] += o.p[t];
    });
    return { scores: s, log: log };
  }

  function pick(results) {
    var r = tally(results), s = r.scores, how = 'top';
    var max = Math.max.apply(null, TRIBES.map(function (t) { return s[t]; }));
    var tied = TRIBES.filter(function (t) { return s[t] === max; });
    var winner = null;
    if (tied.length === 1) winner = tied[0];
    else {
      // Tie-break 1 (Nemesis): a tied tribe that breaks another tied tribe and is broken by none of them.
      var c = tied.filter(function (t) {
        return tied.indexOf(breaks(t)) >= 0 && tied.indexOf(brokenBy(t)) < 0;
      });
      if (c.length === 1) { winner = c[0]; how = 'nemesis'; }
      else {
        // Tie-break 2: the latest trial in which one tied tribe took strictly more points than the other tied tribes.
        for (var i = r.log.length - 1; i >= 0 && !winner; i--) {
          var p = r.log[i].p, best = null, bv = 0, dup = false;
          tied.forEach(function (t) {
            var v = p[t] || 0;
            if (v > bv) { bv = v; best = t; dup = false; } else if (v === bv && v > 0) dup = true;
          });
          if (best && !dup) { winner = best; how = 'latest'; }
        }
        if (!winner) { winner = tied[0]; how = 'order'; }
      }
    }
    // Two strengths: trials where the winner scored, most points first, later trials first on ties.
    var mine = r.log.filter(function (e) { return (e.p[winner] || 0) > 0; })
      .sort(function (a, b) { return (b.p[winner] - a.p[winner]) || (ORDER.indexOf(b.trial) - ORDER.indexOf(a.trial)); });
    var strengths = mine.slice(0, 2).map(function (e) { return e.tag; });
    if (strengths.length < 2) {
      r.log.slice().reverse().forEach(function (e) {
        if (strengths.length < 2 && strengths.indexOf(e.tag) < 0) strengths.push(e.tag);
      });
    }
    return { winner: winner, how: how, scores: s, log: r.log, strengths: strengths,
      breaks: breaks(winner), brokenBy: brokenBy(winner) };
  }

  var api = { TRIBES: TRIBES, RING: RING, ORDER: ORDER, RULES: RULES, tally: tally, pick: pick, breaks: breaks, brokenBy: brokenBy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Scoring = api;
})(this);
