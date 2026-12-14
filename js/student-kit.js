/* 学生端业务页共用（我的任务 / 学生成长中心）
   和教师端共用一份 mock 数据（teacher-kit.js 的 teacherDemo），学生看到的「任务」就是老师已发布、发给本人所在班级的课程：
   学生提交 → 教师端「情景任务评价」可评；老师评价 / 退回 → 学生端可见；学习资源、课程反馈同理。
   抽屉 / 弹窗 / 轻提示沿用 TK，页面需先引入 teacher-kit.js */
(function (root) {
  'use strict';
  var STAR = TK.STU_STAR;
  var GTYPES = ['学习资源', '提交任务', '老师评价', '课程反馈'];

  function me() { try { return UI.currentIdentity(DEMO.getState()).account.name; } catch (e) { return ''; } }
  function cls(S, id) { return S.classes.find(function (c) { return c.id === id; }); }
  function mine(S, c, who) { return c.status === '已发布' && c.publish && (!c.targets || c.targets.indexOf(who) >= 0) && c.publish.classIds.some(function (id) { return ((cls(S, id) || {}).students || []).indexOf(who) >= 0; }); }

  /* 教师端的一条提交记录 → 学生看到的「第 n 次提交」 */
  function attempt(x, n) {
    var te = x.teacher, back = te && te.result === '退回修改';
    return { n: n, at: x.at, late: !!x.late, items: x.files,
      returned: back ? { at: te.at || '', reason: te.comment || '请修改后重新提交' } : null,
      eval: te && !back ? { grade: te.grade, comment: te.comment, at: te.at || '', items: te.items || [], kpMarks: te.kpMarks || null } : null,
      grades: te ? te.items || [] : [], kpMarks: te ? (te.kpMarks || null) : null };
  }
  /* 一课次多次发布：每次发布各自一个任务视图；学生端列表按课次分组、卡内按发布顺序列出（2026-12-09）
     onlyPub 传入时只构建该次发布（详情页打开历史任务用）；不传时构建全部，最近一次作为 t 本身，其余挂在 t.pubs */
  function taskView(S, c, who, onlyPub) {
    var pl = (S.plans || []).find(function (x) { return x.id === c.planId; });
    var learn = (c.learn || {})[who] || {};
    var raws = onlyPub ? [onlyPub] : TK.pubsOf(c);
    var kbStore = {}; try { kbStore = JSON.parse(localStorage.getItem('kbDocs.v1') || '{}'); } catch (e) {}
    function filesOf(p) {   // 该次发布下发的文件：包内文件 + 单文件 + 知识库文档 + 发布后追加
      var ids = (p.fileIds || []).slice();
      (p.adds || []).forEach(function (a) { (a.fileIds || []).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); });
      var out = [], seen = {};
      c.resIds.forEach(function (rid) {
        var r = S.resources.find(function (x) { return x.id === rid; }); if (!r) return;
        r.files.forEach(function (f) {
          if (ids.indexOf(f.id) < 0 || seen[f.id]) return; seen[f.id] = 1;
          var ad = (p.adds || []).filter(function (x) { return x.fileIds.indexOf(f.id) >= 0; })[0];
          out.push({ id: f.id, type: f.type, name: f.name, size: f.size, pack: r.name || '独立文件', learnedAt: learn[f.id] || '', addedAt: ad ? ad.at : '' });
        });
      });
      (c.resFileIds || []).forEach(function (k) {   // 单文件：'资源ID|文件ID'
        var pr = k.split('|'), r = S.resources.find(function (x) { return x.id === pr[0]; });
        var f = r && (r.files || []).find(function (x) { return x.id === pr[1]; });
        if (f && !seen[f.id] && ids.indexOf(f.id) >= 0) { seen[f.id] = 1; out.push({ id: f.id, type: f.type, name: f.name, size: f.size, pack: r.name || '独立文件', learnedAt: learn[f.id] || '', addedAt: '' }); }
      });
      ids.forEach(function (id) {   // 知识库文档：只读引用，预览即已学习
        if (String(id).indexOf('kb:') !== 0 || seen[id]) return;
        var pr = id.slice(3).split('|'), lib = kbStore[pr[0]], d = lib && (lib.docs || []).find(function (x) { return x.id === pr[1]; });
        if (d) { seen[id] = 1; out.push({ id: id, type: ({ text: '文档', image: '图片', av: '视频' })[d.cat] || '文档', name: d.name, size: d.size, pack: '知识库 · ' + (lib.name || pr[0]), learnedAt: learn[id] || '', addedAt: '' }); }
      });
      return out;
    }
    var firstId = (TK.pubsOf(c)[0] || {}).id;   // 迁移前的提交记录没有 taskId，统一归属第一次发布
    function mk(p) {
      var sub = p.task && p.task.on ? c.submissions.find(function (x) {
        return x.student === who && (x.taskId ? x.taskId === p.id : p.id === firstId);
      }) : null;
      var subs = [];
      if (sub) { (sub.history || []).forEach(function (h, i) { subs.push(attempt(h, i + 1)); }); if (sub.at) subs.push(attempt(sub, subs.length + 1)); }
      // 没有提交记录、但有下发任务：视为待提交（第二次及以后发布的正常状态）
      var st = !sub ? ((p.task && p.task.on) ? '待提交' : '') : sub.status === '已提交' ? '已提交' : sub.status === '已退回' ? '已退回' : sub.status === '已评分' ? '已评价' : '待提交';
      var fb = c.feedbacks.find(function (f) { return f.student === who; });
      if (fb && !fb.overall) fb = Object.assign({ overall: Math.round((fb.scores['讲授内容'] + fb.scores['教学方式'] + fb.scores['互动体验'] + fb.scores['学习收获']) / 4), tags: [] }, fb);
      return { id: c.id, courseId: c.id, pubId: p.id, course: c.name, plan: pl ? pl.course : '', major: c.major, teacher: (pl && pl.teacher) || S.teacher || '老师', publishAt: p.at,
        due: (p.task && p.task.on) ? p.task.due : '', status: st,
        task: (p.task && p.task.on) ? { name: p.task.name, desc: p.task.desc, modes: p.task.modes, criteria: p.task.criteria || [], skillIds: p.task.skillIds || [], skillExt: p.task.skillExt || [], kpIds: p.task.kpIds || [], kpSnap: p.task.kpSnap || null, kpCrit: p.task.kpCrit || null, aiReq: p.task.aiReq || '' } : null,
        files: filesOf(p), submissions: subs,
        evalSeen: !sub || sub.evalSeen !== false, feedbackOn: !!p.feedback, feedback: fb || null };
    }
    var list = raws.map(mk);
    // 课次级汇总对象用副本：避免把并集写回某一次发布的视图（详情页按发布查看时提交记录会被串）
    var t = Object.assign({}, list[list.length - 1] || mk({ id: '', at: '', fileIds: [], adds: [] }));
    t.pubs = list;
    // 课次级文件并集：学习资源是课次的资源，多次发布共用（详情、成长统计均按这个口径）
    var seenF = {}, all = [];
    list.forEach(function (v) { v.files.forEach(function (f) { if (!seenF[f.id]) { seenF[f.id] = 1; all.push(f); } }); });
    t.files = all;
    t.submissions = [].concat.apply([], list.map(function (v) { return v.submissions; }));   // 课次级提交记录（成长中心等按课次统计）
    return t;
  }
  /* 当前学生的视图：{ name, klass, tasks, growth } */
  function view() {
    var S = TK.load(), who = me();
    var k = S.classes.find(function (c) { return c.students.indexOf(who) >= 0; });
    return { name: who, klass: k ? k.name : '', tasks: S.courses.filter(function (c) { return mine(S, c, who); }).map(function (c) { return taskView(S, c, who); }),
      growth: (S.stuGrowth[who] || []).slice(), skills: skillView(S, who), kps: kpView(S, who) };
  }

  /* 技能达成：只看老师确认通过的证据，同一技能只要有一次达成即达成（2026-12-07 用户口径，替代「取最近一次」）；
     全局去重：同一学生同一技能只有一个状态，后续判「需改进」不推翻已有达成；展示取最近一次达成证据（无达成则取最近一次），与状态自洽。
     能力经已确认的能力—技能映射汇总，显示「支撑技能几个、已达成几个」，支撑技能只算已开课程 */
  function skillView(S, who) {
    var K = TK.kn(), last = {}, hist = {};
    (S.evidence || []).forEach(function (e) {
      if (e.student !== who) return;
      (hist[e.sid] = hist[e.sid] || []).push(e);
      if (!last[e.sid] || e.at >= last[e.sid].at) last[e.sid] = e;   // 无达成时的兜底展示：最近一次证据
    });
    var list = Object.keys(last).map(function (sid) {
      var okEv = hist[sid].slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).filter(function (x) { return x.grade !== '需改进'; })[0];
      var e = okEv || last[sid], c = S.courses.find(function (x) { return x.id === e.tid; }) || {}, pl = (S.plans || []).find(function (x) { return x.id === e.planId; }) || {};
      return { sid: sid, name: TK.skillName(sid), grade: e.grade, ok: !!okEv, at: e.at, tid: e.tid, session: c.name || '', course: pl.course || '', times: hist[sid].length };
    }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    // 支撑技能只算本人已开课程（所在班级的课程计划）里的技能
    var k = S.classes.find(function (c) { return c.students.indexOf(who) >= 0; }) || {};
    var opened = (S.plans || []).filter(function (pl) { return pl.classId === k.id; }).map(function (pl) { return pl.courseId; });
    var inOpened = function (sid) { var x = K.skill[sid], t = x && K.task[x.taskId]; return !!t && opened.indexOf(t.courseId) >= 0; };
    var abl = {};
    list.forEach(function (x) { (K.map[x.sid] || []).forEach(function (m) { abl[m.abl] = abl[m.abl] || { id: m.abl, name: (K.abl[m.abl] || {}).name || m.abl }; }); });
    var abls = Object.keys(abl).map(function (id) {
      var sup = Object.keys(K.map).filter(function (sid) { return inOpened(sid) && K.map[sid].some(function (m) { return m.abl === id; }); });
      var got = sup.filter(function (sid) { return hist[sid] && hist[sid].some(function (e) { return e.grade !== '需改进'; }); });   // 任一次达成即达成
      return { id: id, name: abl[id].name, total: sup.length, ok: got.length, evd: sup.filter(function (sid) { return last[sid]; }).map(TK.skillName) };
    }).sort(function (a, b) { return b.ok / b.total - a.ok / a.total; });
    return { list: list, abls: abls };
  }

  /* 知识点掌握统计（学生端，两维独立）：知识点不按技能分组，按任务维度统计——
     每个任务取本人最近一次老师确认的评价（含退回的那次），看发布时勾选的考查知识点（task.kpIds；存量任务没有则视为全部）是否体现；
     只统计老师明确标注过的知识点，未标注（未考查）的不进明细；只用于学习参考，不进证据、不汇总到技能达成 */
  function kpView(S, who) {
    var last = {};
    S.courses.forEach(function (c) {
      if (!mine(S, c, who) || !c.publish.task) return;
      var t = c.publish.task;
      (c.submissions || []).forEach(function (sb) {
        if (sb.student !== who || !sb.teacher) return;
        if (!last[c.id] || sb.teacher.at >= last[c.id].at)
          last[c.id] = { at: sb.teacher.at, marks: TK.kpMarksOf(sb, t, null), tid: c.id, task: t.name, course: c.name, ks: TK.taskKps(t) };
      });
    });
    var list = Object.keys(last).map(function (cid) {
      var l = last[cid];
      // 未考查（老师没标注的知识点）不进入明细（2026-11-25）：只保留明确判定为已掌握 / 未掌握的知识点
      var kps = l.ks.map(function (k) { return { id: k.id, name: k.name, type: k.type, core: k.core, ext: k.ext ? 1 : 0, miss: l.marks[k.id] === 'miss', none: l.marks[k.id] !== 'miss' && l.marks[k.id] !== 'ok' }; })
        .filter(function (k) { return !k.none; });
      return { name: l.task, kps: kps, ok: kps.filter(function (k) { return !k.miss; }).length, miss: kps.filter(function (k) { return k.miss; }).length,
        at: l.at, tid: l.tid, task: l.task, course: l.course };
    }).filter(function (g) { return g.kps.length; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var all = list.reduce(function (a, x) { return a.concat(x.kps); }, []), seen = {}, uni = [];
    all.forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; uni.push(k); } });
    return { list: list, total: uni.length, ok: uni.filter(function (k) { return !k.miss; }).length, miss: uni.filter(function (k) { return k.miss; }).length };
  }

  /* ── 学生操作（写回共用数据） ── */
  function edit(cid, fn) { var S = TK.load(), c = S.courses.find(function (x) { return x.id === cid; }), r = fn(S, c, me()); TK.save(S); return r; }
  function learn(cid, fid, name) {
    return edit(cid, function (S, c, who) {
      c.learn = c.learn || {}; var m = c.learn[who] = c.learn[who] || {};
      if (m[fid]) return false;
      m[fid] = TK.fmt(new Date());
      TK.addStuGrowth(S, who, { type: '学习资源', target: name, desc: '学习资源完成', stars: STAR.learn, tid: cid });
      return true;
    });
  }
  // 演示用 AI 初评：按提交内容是否完整，逐项给出技能等级，同时按任务维度标注考查知识点（两维独立），供老师在教师端确认或修改
  var AI_REASON = { '合格': '基本做到，细节和依据还需完善。', '需改进': '提交内容中没有体现该项要求。' };
  function mockAi(items, modes, crit, who, task) {
    var types = items.map(function (x) { return x.type; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
    var txt = items.filter(function (x) { return x.type === '文字'; }).map(function (x) { return x.text; }).join('');
    var full = items.length >= 2 || txt.length >= 50;
    var per = (crit || []).map(function (x, i) {
      var g = full || i === 0 ? '合格' : '需改进';
      return { sid: x.sid, grade: g, reason: AI_REASON[g] };
    });
    var result = per.length ? TK.overall(per) : full ? '合格' : '需改进';
    var kpAllow = (task && task.kpIds && task.kpIds.length) ? task.kpIds.slice() : null;
    return { result: result, items: per, kpMarks: TK.aiKpMarks(task || {}, result, who || '', kpAllow), summary: '提交了' + types.join('、') + '，共 ' + items.length + ' 项内容。',
      highlights: full ? '内容覆盖了任务要求的主要方面，结构比较完整。' : '按时提交，结论明确。',
      problems: full ? '部分分析缺少数据来源。' : '内容较少，缺少分析过程' + (modes.length > types.length ? '，未使用' + modes.filter(function (m) { return types.indexOf(m) < 0; }).join('、') + '等形式补充' : '') + '。',
      advice: full ? '补充关键数据的来源，结论部分再精炼一些。' : '对照任务说明补充分析过程与依据。' };
  }
  function submit(cid, items, pid) {
    return edit(cid, function (S, c, who) {
      var pubs = TK.pubsOf(c), pub = (pid && pubs.find(function (p) { return p.id === pid; })) || c.publish || pubs[0];
      var sub = c.submissions.find(function (x) { return x.student === who && x.taskId === pub.id; }), t = pub.task, late = t.due < TK.fmt(new Date());
      if (!sub) { sub = { student: who, taskId: pub.id, status: '待提交', at: '', history: [], files: [] }; c.submissions.push(sub); }   // 新一次发布还没有提交记录
      var first = !sub.at;
      if (!first) { sub.history = sub.history || []; sub.history.push({ at: sub.at, late: !!sub.late, files: sub.files, teacher: sub.teacher }); }
      Object.assign(sub, { status: '已提交', at: TK.fmt(new Date()), late: late, files: items, modes: items.map(function (x) { return x.type; }).filter(function (m, i, a) { return a.indexOf(m) === i; }), teacher: null, ai: t.ai ? mockAi(items, t.modes, t.criteria, who, t) : null, evalSeen: true });
      // 成长星只记第一次提交，退回后重新提交不重复计
      var stars = first ? (late ? STAR.submitLate : STAR.submit) : 0;
      if (first) TK.addStuGrowth(S, who, { type: '提交任务', target: t.name, desc: late ? '超时提交情景任务' : '正常提交情景任务', stars: stars, tid: cid });
      return { first: first, stars: stars };
    });
  }
  function feedback(cid, v) {
    edit(cid, function (S, c, who) {
      c.feedbacks.push({ student: who, at: TK.fmt(new Date()), pid: c.publish && c.publish.id, overall: v.overall, scores: v.scores, tags: v.tags, text: v.text, read: false });   // pid：归属本次发布，教师端按任务筛选反馈用
      TK.addStuGrowth(S, who, { type: '课程反馈', target: c.name, desc: '提交课程反馈', stars: STAR.feedback, tid: cid });
    });
  }
  function seen(cid, pid) { edit(cid, function (S, c, who) { var s = c.submissions.find(function (x) { return x.student === who && (!pid || x.taskId === pid); }); if (s) s.evalSeen = true; }); }
  /* 指定某一次发布的视图（学生端打开历史任务详情用） */
  function pubView(cid, pid) {
    var S = TK.load(), who = me(), c = (S.courses || []).find(function (x) { return x.id === cid; });
    if (!c) return null;
    var p = TK.pubsOf(c).find(function (x) { return x.id === pid; });
    if (!p) return null;
    var v = taskView(S, c, who, p);
    v.files = taskView(S, c, who).files;   // 学习资源按课次展示（多次发布共用）
    return v;
  }

  /* ── 期间（可前后翻：off=-1 上一期） ── */
  var PNAME = { week: '周', month: '月', term: '学期', year: '学年' };
  function periodRange(p, off) {
    off = off || 0;
    var now = new Date(), fmt = TK.fmt, a, b, label;
    if (p === 'week') { a = new Date(now); a.setDate(now.getDate() - (now.getDay() + 6) % 7 + off * 7); a.setHours(0, 0, 0, 0); b = new Date(a); b.setDate(a.getDate() + 7); }
    else if (p === 'month') { a = new Date(now.getFullYear(), now.getMonth() + off, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 1); }
    else if (p === 'year') { var y0 = (now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1) + off; a = new Date(y0, 8, 1); b = new Date(y0 + 1, 8, 1); label = y0 + '-' + (y0 + 1) + ' 学年'; }
    else {
      // 第一学期 9/1–1/31，第二学期 2/1–8/31
      var y = now.getFullYear(), m = now.getMonth(), idx = m >= 8 ? y * 2 : m >= 1 ? (y - 1) * 2 + 1 : (y - 1) * 2;
      idx += off; var sy = Math.floor(idx / 2), second = idx % 2 === 1;
      a = second ? new Date(sy + 1, 1, 1) : new Date(sy, 8, 1); b = second ? new Date(sy + 1, 8, 1) : new Date(sy + 1, 1, 1);
      label = sy + '-' + (sy + 1) + (second ? ' 第二学期' : ' 第一学期');
    }
    var span = fmt(a, false) + ' ~ ' + fmt(new Date(b - 864e5), false);
    return { a: a, b: b, label: label ? label + ' (' + span + ')' : span, unit: PNAME[p] };
  }

  /* ── 任务状态派生 ── */
  function overdue(t) { return !!t.due && t.due < TK.fmt(new Date()); }
  function soon(t) { if (!t.due) return false; var d = new Date(t.due.replace(' ', 'T')) - Date.now(); return d > 0 && d <= 24 * 3600e3; }
  function canSubmit(t) { return !!t.task && (t.status === '待提交' || t.status === '已退回'); }
  function learned(t) { return t.files.filter(function (f) { return f.learnedAt; }).length; }
  function maxStars(t) { return t.files.length * STAR.learn + (t.task ? STAR.submit + STAR.grade['优秀'] : 0) + (t.feedbackOn ? STAR.feedback : 0); }

  root.SK = { view: view, pubView: pubView, learn: learn, submit: submit, feedback: feedback, seen: seen, periodRange: periodRange, kpView: kpView,
    STAR: STAR, GTYPES: GTYPES, maxStars: maxStars, overdue: overdue, soon: soon, canSubmit: canSubmit, learned: learned,
    GCOL: { '学习资源': '#6366f1', '提交任务': '#10b981', '老师评价': '#f59e0b', '课程反馈': '#8b5cf6' } };
})(window);
