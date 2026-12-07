/* 管理端数据概览 · 独立明细页共用渲染器（2026-12-06，对齐上一版原型的数据明细页）
 * 原型：teacherDataDetail / teachingProcessDetail / teachingRiskDetail / courseStatisticsDetail
 * 本地：再加 teachReachDetail（教学达成，第 6 块）
 * 提供 AD.build(opts) → 一套「tab + 筛选 + 统计卡 + 表格 + 分页」页面；各明细页只写数据集
 */
(function (root) {
  'use strict';
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  /* ── 基础数据（与 dashboard.html 同源，取本地 store） ── */
  function base() {
    var S = root.TK.load(), E = S.edu, ctx = root.DEMO.getState(), iden = root.UI.currentIdentity(ctx);
    var LEAD = (function () {
      if (root.UI.hasPerm(ctx, iden, 'edu:base:manage')) return null;
      var names = {}; ctx.assignments.filter(function (a) { return a.accountId === iden.account.id && a.roleId === 'R-MAJOR-LEAD'; }).forEach(function (a) {
        ((a.teachingScope || {}).majorIds || []).forEach(function (mid) { var m = E.majors.filter(function (x) { return x.id === mid; })[0]; if (m) names[m.name] = 1; });
      });
      return E.majors.filter(function (m) { return names[m.name]; }).map(function (m) { return m.id; });
    })();
    var allTeachers = (function () { try { return ctx.accounts.filter(function (a) { return a.kind === '教师' && a.status === '正常'; }).map(function (a) { return a.name; }); } catch (e) { return ['李老师', '王老师', '何老师']; } })();
    return { S: S, E: E, ctx: ctx, iden: iden, LEAD: LEAD, allTeachers: allTeachers };
  }
  function majorOf(S, p) { return root.TK.planMajors(S, p)[0] || ''; }
  function inScope(E, scope, mid) { return !scope || scope === '__all__' || root.TK.majorSubIds(E, scope).indexOf(mid) >= 0; }
  function scopedPlans(B, scope) { return B.S.plans.filter(function (p) { return inScope(B.E, scope, majorOf(B.S, p)); }); }
  function scopedTeachers(B, scope) {
    if (!scope || scope === '__all__') return B.allTeachers;
    var t = {}; scopedPlans(B, scope).forEach(function (p) { t[p.teacher] = 1; });
    return B.allTeachers.filter(function (n) { return t[n]; });
  }
  function planOf(S, id) { return S.plans.filter(function (p) { return p.id === id; })[0] || {}; }
  function lessonTeacher(S, c) { var p = planOf(S, c.planId); return p.teacher || '—'; }
  function lessonMajor(S, c) { var p = planOf(S, c.planId); return root.TK.majorPath(S.edu, majorOf(S, p) || root.TK.planMajors(S, p)[0] || ''); }
  function dt(s) { var d = new Date(String(s || '').replace(' ', 'T')); return isNaN(d) ? null : d; }
  function inRange(s, rg) { var d = dt(s); return !!d && (!rg.a || d >= rg.a) && (!rg.b || d < rg.b); }
  function rangeOf(q) {
    var t = q.timeTab || 'semester', name = q.term || root.TK.TERM, now = new Date(), a, b;
    if (t === 'week') { a = new Date(now); a.setDate(a.getDate() - 7); b = new Date(now); }
    else if (t === 'month') { a = new Date(now.getFullYear(), now.getMonth(), 1); b = new Date(now); }
    else if (t === 'year') { a = new Date(now.getFullYear(), 0, 1); b = new Date(now); }
    else { var term = (B().E.terms || []).filter(function (x) { return x.year + ' ' + x.term === name; })[0]; a = term ? new Date(term.start + 'T00:00:00') : new Date(now.getFullYear(), 0, 1); b = term ? new Date(term.end + 'T23:59:59') : new Date(now); if (b > now) b = now; }
    return { a: a, b: b, key: t };
  }
  function weeksOf(rg) {
    var out = [], d = new Date(rg.a), n = 1;
    while (d < rg.b && n < 30) { var e = new Date(d); e.setDate(e.getDate() + 7); out.push({ a: new Date(d), b: e < rg.b ? e : new Date(rg.b.getTime() + 1), l: '第' + n + '周' }); d = e; n++; }
    return out;
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function daysOf(rg) {
    var end = new Date(rg.b.getFullYear(), rg.b.getMonth(), rg.b.getDate() + 1), start = new Date(end); start.setDate(start.getDate() - 7);
    var out = [];
    for (var d = new Date(start); d < end; d.setDate(d.getDate() + 1)) { var e = new Date(d); e.setDate(e.getDate() + 1); out.push({ a: new Date(d), b: e, l: p2(d.getMonth() + 1) + '-' + p2(d.getDate()) }); }
    return out;
  }
  function monthsOf(rg) {
    var out = [], d = new Date(rg.a.getFullYear(), rg.a.getMonth(), 1);
    while (d < rg.b && out.length < 24) { var e = new Date(d.getFullYear(), d.getMonth() + 1, 1); out.push({ a: new Date(d), b: e < rg.b ? e : new Date(rg.b.getTime() + 1), l: (d.getMonth() + 1) + '月' }); d = e; }
    return out;
  }
  function pctText(v) { return v == null ? '—' : v + '%'; }
  function B() { return base(); }   // 供 rangeOf 使用（每次重取）
  function profile(B, name) {
    var list = (B.ctx.profiles || (B.ctx.edu && B.ctx.edu.profiles) || []);
    var p = list.filter(function (x) { return x.name === name || x.teacher === name; })[0];
    return p || { name: name, title: '—', age: '—', edu: '—', s: [0, 0, 0, 0, 0] };
  }

  /* ── 数据集：每个返回 { cols, rows, stats, filters } ── */
  function teacherActive(B, scope, rg) {
    var plans = scopedPlans(B, scope), teachers = scopedTeachers(B, scope);
    var rows = teachers.map(function (n) {
      var ps = plans.filter(function (p) { return p.teacher === n; }), cids = {};
      ps.forEach(function (p) { root.TK.planClassIds(B.S, p).forEach(function (c) { cids[c] = 1; }); });
      var lessons = B.S.courses.filter(function (c) { return ps.some(function (p) { return p.id === c.planId; }) && inRange(c.start, rg); });
      var gen = 0, pub = 0, ev = 0;
      B.S.resources.filter(function (r) { return (r.owner || '李老师') === n; }).forEach(function (r) { if (inRange(r.createdAt, rg)) gen++; });
      lessons.forEach(function (c) { (c.publish || c.publishes || []).length && pub++; (c.submissions || []).forEach(function (s) { if (s.teacher && inRange(s.teacher.at, rg)) ev++; }); });
      var last = ''; [].concat.apply([], lessons.map(function (c) { return (c.submissions || []).map(function (s) { return s.at; }); })).sort().forEach(function (x) { last = x; });
      return { n: n, major: root.TK.majorPath(B.E, majorOf(B.S, ps[0] || {}) || ''), lessons: lessons.length, gen: gen, pub: pub, ev: ev, create: lessons.filter(function (c) { return c.source === '自建' && inRange(c.start, rg); }).length, at: last, active: !!(gen || pub || ev || lessons.length) };
    });
    return { cols: ['教师姓名', '所属专业', '课堂数', '备课生成数', '发布学习内容次数', '评价学生任务次数', '新建课程次数', '最近教学行为时间', '活跃状态'],
      rows: rows.map(function (x) { return [x.n, x.major, x.lessons, x.gen, x.pub, x.ev, x.create, x.at || '—', x.active ? '<span class="tag g">活跃</span>' : '<span class="tag w">未活跃</span>']; }),
      stats: [['教师总数', teachers.length, '人'], ['活跃教师', rows.filter(function (x) { return x.active; }).length, '人'], ['未活跃教师', rows.filter(function (x) { return !x.active; }).length, '人']],
      filters: ['major', 'time', 'active', 'teacher'] };
  }
  function teacherPortrait(B, scope) {
    var ts = scopedTeachers(B, scope).map(function (n) {
      var p = profile(B, n), avg = p.s.length ? Math.round(p.s.reduce(function (a, x) { return a + x; }, 0) / p.s.length) : 0;
      var lv = avg >= 85 ? '优秀（≥85分）' : avg >= 70 ? '良好（70~84分）' : avg >= 60 ? '中等（60~69分）' : '待提升（<60分）';
      return [n, root.TK.majorPath(B.E, majorOf(B.S, (scopedPlans(B, scope).filter(function (x) { return x.teacher === n; })[0] || {})) || ''), lv, avg].concat(p.s);
    });
    return { cols: ['教师姓名', '所属专业', '评分等级', '综合评分', '教学评价', '成果贡献', '科研教研', '专业发展', '教学建设与实施'], rows: ts,
      stats: [['教师总数', ts.length, '人'], ['综合平均分', ts.length ? Math.round(ts.reduce(function (a, x) { return a + x[3]; }, 0) / ts.length) : 0, ''], ['优秀', ts.filter(function (x) { return x[2].indexOf('优秀') === 0; }).length, '人']],
      filters: ['major', 'time', 'grade', 'teacher'] };
  }
  function teacherDuration(B, scope, rg) {
    var rows = scopedTeachers(B, scope).map(function (n) {
      var ls = B.S.courses.filter(function (c) { return lessonTeacher(B.S, c) === n && inRange(c.start, rg); });
      var h = ls.reduce(function (a, c) { var x = dt(c.start), y = dt(c.end); return a + (x && y ? (y - x) / 3600000 : 0); }, 0);
      return [n, root.TK.majorPath(B.E, majorOf(B.S, (scopedPlans(B, scope).filter(function (p) { return p.teacher === n; })[0] || {})) || ''), ls.length, Math.round(h * 10) / 10];
    }).sort(function (a, b) { return b[3] - a[3]; });
    return { cols: ['教师姓名', '所属专业', '课堂数', '授课时长（小时）'], rows: rows, stats: [['教师总数', rows.length, '人'], ['授课总时长', Math.round(rows.reduce(function (a, x) { return a + x[3]; }, 0) * 10) / 10, '小时'], ['人均时长', rows.length ? Math.round(rows.reduce(function (a, x) { return a + x[3]; }, 0) / rows.length * 10) / 10 : 0, '小时']], filters: ['major', 'time', 'teacher'] };
  }
  function teacherStructure(B, scope) {
    var ts = scopedTeachers(B, scope).map(function (n) { var p = profile(B, n); return [n, root.TK.majorPath(B.E, majorOf(B.S, (scopedPlans(B, scope).filter(function (x) { return x.teacher === n; })[0] || {})) || ''), p.title, p.age, p.edu]; });
    var cnt = function (i, keys) { return keys.map(function (k) { var n = ts.filter(function (x) { return k.test ? k.test(x[i]) : x[i] === k; }).length; return [String(k.label || k), n]; }); };
    return { cols: ['教师姓名', '所属专业', '职称', '年龄', '学历'], rows: ts,
      stats: [['教师总数', ts.length, '人'], ['正高+副高', ts.filter(function (x) { return /高级/.test(x[2]); }).length, '人'], ['博士+硕士', ts.filter(function (x) { return /博士|硕士/.test(x[4]); }).length, '人']],
      filters: ['major', 'teacher'], groups: [['教师职称结构', cnt(2, ['正高级', '副高级', '中级', '初级'])], ['年龄结构', cnt(3, [{ label: '25岁以下', test: function (x) { return +x < 25; } }, { label: '25-35岁', test: function (x) { return +x >= 25 && +x <= 35; } }, { label: '36-45岁', test: function (x) { return +x > 35 && +x <= 45; } }, { label: '46-55岁', test: function (x) { return +x > 45 && +x <= 55; } }, { label: '55岁以上', test: function (x) { return +x > 55; } }])], ['学历结构', cnt(4, ['博士', '硕士', '本科', '其他'])]] };
  }
  function prepFiles(B, scope, rg) {
    var rows = []; scopedTeachers(B, scope).forEach(function (n) {
      B.S.resources.filter(function (r) { return (r.owner || '李老师') === n && inRange(r.createdAt, rg); }).forEach(function (r) {
        (r.files || []).forEach(function (f) { rows.push([r.name || '—', f.type || '—', n, r.createdAt || '—', (r.files || []).length, '<span class="tag g">生成成功</span>']); });
      });
    });
    return { cols: ['资源名称', '资源类型', '教师', '生成时间', '成功资源项数', '状态'], rows: rows, stats: [['备课记录数', rows.length, '条'], ['成功资源项合计', rows.length, '项'], ['覆盖教师', new Set(rows.map(function (x) { return x[2]; })).size, '人']], filters: ['major', 'time', 'type', 'teacher'] };
  }
  function pubFiles(B, scope, rg) {
    var rows = [];
    scopedPlans(B, scope).forEach(function (p) {
      B.S.courses.filter(function (c) { return c.planId === p.id; }).forEach(function (c) {
        root.TK.pubsOf(c).forEach(function (pub) {
          if (!pub || !inRange(pub.at, rg)) return;
          (pub.fileIds || []).forEach(function (fid) {
            var nm = fid; B.S.resources.forEach(function (r) { (r.files || []).forEach(function (f) { if (f.id === fid) nm = f.name; }); });
            rows.push([nm, fid.indexOf('kb:') === 0 ? '知识库' : '文件', p.teacher, pub.at, c.name, '<span class="tag g">已发布</span>']);
          });
        });
      });
    });
    return { cols: ['资源名称', '资源类型', '教师', '发布时间', '来自课次', '状态'], rows: rows, stats: [['发布记录数', rows.length, '条'], ['学习资源项', rows.length, '项'], ['覆盖教师', new Set(rows.map(function (x) { return x[2]; })).size, '人']], filters: ['major', 'time', 'type', 'teacher'] };
  }
  function taskPub(B, scope, rg) { return pubFiles(B, scope, rg); }
  function submissions(B, scope, rg) {
    var rows = [];
    scopedPlans(B, scope).forEach(function (p) {
      B.S.courses.filter(function (c) { return c.planId === p.id; }).forEach(function (c) {
        (c.submissions || []).forEach(function (s) {
          if (s.status === '未提交' || !inRange(s.at, rg)) return;
          var t = p.course + ' · ' + (root.TK.planClsTxt(B.S, p) || ''), task = (c.publish && c.publish.task && c.publish.task.name) || c.name;
          rows.push([s.student, t, task, s.at, '<span class="tag ' + (s.status === '已评分' ? 'g' : s.status === '已退回' ? 'r' : 'k') + '">' + (s.status || '—') + '</span>', s.teacher && s.teacher.grade || '—']);
        });
      });
    });
    return { cols: ['学生', '课程 · 班级', '任务', '提交时间', '状态', '评价等级'], rows: rows, stats: [['提交总数', rows.length, '份'], ['已评价', rows.filter(function (x) { return x[4].indexOf('已评分') >= 0; }).length, '份'], ['已退回', rows.filter(function (x) { return x[4].indexOf('已退回') >= 0; }).length, '份']], filters: ['major', 'time', 'teacher'] };
  }
  function evaluations(B, scope, rg) {
    var d = submissions(B, scope, rg);
    d.rows = d.rows.filter(function (x) { return x[4].indexOf('已评分') >= 0; });
    d.cols = ['学生', '课程 · 班级', '任务', '评价时间', '状态', '评价等级'];
    d.stats = [['评价总数', d.rows.length, '份'], ['达成（合格+）', d.rows.filter(function (x) { return x[5] !== '需改进'; }).length, '份'], ['未达成（需改进）', d.rows.filter(function (x) { return x[5] === '需改进'; }).length, '份']];
    return d;
  }
  function feedbacks(B, scope, rg) {
    var rows = [];
    scopedPlans(B, scope).forEach(function (p) {
      B.S.courses.filter(function (c) { return c.planId === p.id && inRange(c.start, rg); }).forEach(function (c) {
        (c.feedbacks || []).forEach(function (f) { if (inRange(f.at, rg)) rows.push([c.name, p.course + ' · ' + (root.TK.planClsTxt(B.S, p) || ''), p.teacher, f.at, f.overall || '—', f.student || '—']); });
      });
    });
    return { cols: ['课次', '课程 · 班级', '授课教师', '反馈时间', '反馈均分', '学生'], rows: rows, stats: [['反馈总数', rows.length, '份'], ['覆盖课次', new Set(rows.map(function (x) { return x[0]; })).size, '堂'], ['平均评分', rows.length ? Math.round(rows.reduce(function (a, x) { return a + (+x[4] || 0); }, 0) / rows.length * 10) / 10 : '—', '分']], filters: ['major', 'time', 'teacher'] };
  }
  function riskInactive(B, scope, rg) {
    var d = teacherActive(B, scope, rg);
    d.rows = d.rows.filter(function (x) { return !x.active; }).map(function (x) { return [x.n, x.major, x.lessons, x.lessons * 2, '—', '—', '<span class="tag w">账号正常</span>']; });
    d.cols = ['教师姓名', '所属专业', '课堂数', '排课时长', '教学任务情况', '最近登录时间', '账号状态'];
    d.stats = [['未活跃教师', d.rows.length, '人'], ['有排课', d.rows.filter(function (x) { return +x[2] > 0; }).length, '人'], ['账号已停用', 0, '人']];
    d.filters = ['major', 'time', 'teacher'];
    return d;
  }
  function riskLow(B, scope, rg) {
    var d = feedbacks(B, scope, rg);
    d.rows = d.rows.filter(function (x) { return +x[4] > 0 && +x[4] < 70; });
    d.cols = ['课次', '课程 · 班级', '授课教师', '反馈时间', '反馈均分', '学生'];
    d.stats = [['低分课程', d.rows.length, '门'], ['涉及教师', new Set(d.rows.map(function (x) { return x[2]; })).size, '人'], ['最低分', d.rows.length ? Math.min.apply(null, d.rows.map(function (x) { return +x[4]; })) : '—', '分']];
    return d;
  }
  function courseStats(B, scope, rg) {
    var rows = [];
    scopedPlans(B, scope).forEach(function (p) {
      B.S.courses.filter(function (c) { return c.planId === p.id && inRange(c.start, rg); }).forEach(function (c) {
        var x = dt(c.start), y = dt(c.end), st = y && y < new Date() ? '已结束' : x && x > new Date() ? '待授课' : '授课中';
        rows.push([c.name, root.TK.majorPath(B.E, majorOf(B.S, p) || ''), root.TK.planClsTxt(B.S, p) || '', p.teacher, root.TK.TERM, c.start, (c.end || '').slice(11), Math.round((x && y ? (y - x) / 3600000 : 0) * 10) / 10 + 'h', st, c.source === '排课' ? '教务排课' : '教师自建', '<button class="lk">详情</button>']);
      });
    });
    var nEnd = rows.filter(function (x) { return x[8] === '已结束'; }).length, nWait = rows.filter(function (x) { return x[8] === '待授课'; }).length, nOn = rows.filter(function (x) { return x[8] === '授课中'; }).length;
    return { cols: ['课程名称', '专业', '班级', '授课教师', '授课时间', '开始时间', '结束时间', '时长', '状态', '来源', '操作'], rows: rows,
      stats: [['课程总数', rows.length, '堂'], ['排课总时长', Math.round(rows.reduce(function (a, x) { return a + parseFloat(x[7]); }, 0) * 10) / 10, '小时'], ['待授课', nWait, '堂'], ['已结束', nEnd, '堂'], ['授课中', nOn, '堂']], filters: ['major', 'time', 'class', 'status', 'source', 'teacher'] };
  }
  function reachCourses(B, scope, rg, q) {
    var plans = scopedPlans(B, scope), R = root.TR.compute(B.S, plans, rg), tsAll = root.TR.teachScope(B.S, plans), krAll = root.TR.kpRate(root.TR.kpsAgg(B.S, plans, rg.b));
    var rows = plans.map(function (p) {
      var b = R.stdByPlan[p.id], ib = R.issuedByPlan[p.id] || {}, k = root.TR.kpsAgg(B.S, [p], rg.b), kr = root.TR.kpRate(k), tc = root.TR.teachScope(B.S, [p]);
      return [p.course + ' · ' + (root.TK.planClsTxt(B.S, p) || ''), p.teacher, ib.issuedSk || 0, ib.stus || 0, b ? b.ok : 0, b && b.rate != null ? b.rate + '%' : '—', k.issuedDen, k.issuedOk, kr.r == null ? '—' : kr.r + '%', tc.skCoverRate == null ? '—' : tc.skCoverRate + '%', tc.kpCoverRate == null ? '—' : tc.kpCoverRate + '%'];
    });
    // 最低课程视图（2026-12-07）：概览「课程达成最低」面板移除后，由课程明细页承接排序与最低 N 门
    var sorted = !!(q && (q.sort === 'rateAsc' || q.top));
    if (sorted) {
      var rv = function (x) { return x === '—' ? 101 : (parseFloat(x) || 0); };
      rows.sort(function (a, b) { return rv(a[5]) - rv(b[5]); });
      if (+q.top > 0) rows = rows.slice(0, +q.top);
    }
    // 按专业汇总（2026-12-07）：概览「各专业达成对比」的明细展开——口径同统计卡（下发口径），全局 = 逐专业之和
    var byMajor = {};
    plans.forEach(function (p) {
      var mp = root.TK.majorPath(B.E, majorOf(B.S, p) || root.TK.planMajors(B.S, p)[0] || '') || '—';
      (byMajor[mp] = byMajor[mp] || []).push(p);
    });
    var sub = Object.keys(byMajor).sort().map(function (mp) {
      var gs = byMajor[mp], rm = root.TR.compute(B.S, gs, rg), km = root.TR.kpRate(root.TR.kpsAgg(B.S, gs, rg.b));
      return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;line-height:2"><span>' + esc(mp) + '<span style="color:var(--muted);font-size:11px;margin-left:8px">' + gs.length + ' 门课程计划</span></span>' +
        '<span style="white-space:nowrap">技能 <b>' + (rm.std.rate == null ? '—' : rm.std.rate + '%') + '</b><span style="color:var(--muted);margin:0 6px">·</span>知识点 <b>' + (km.r == null ? '—' : km.r + '%') + '</b></span></div>';
    }).join('');
    var u0 = new URLSearchParams(location.search); u0.set('tab', 'course'); u0.delete('page');
    var mk = function (extra) {
      var u = new URLSearchParams(u0.toString()); u.delete('sort'); u.delete('top');
      Object.keys(extra || {}).forEach(function (k) { u.set(k, extra[k]); });
      return location.pathname + '?' + u.toString();
    };
    var toolbar = sorted
      ? '<div style="font-size:11.5px;color:var(--muted);margin-bottom:8px">当前按技能达成率升序' + (+q.top > 0 ? '，仅显示最低 ' + (+q.top) + ' 门' : '') + '；上方统计卡仍为全量口径。<a class="lk" href="' + mk({}) + '">查看全部课程 ›</a></div>'
      : '<div style="display:flex;gap:14px;align-items:center;font-size:11.5px;margin-bottom:8px"><a class="lk" href="' + mk({ sort: 'rateAsc' }) + '">按技能达成率升序 ›</a><a class="lk" href="' + mk({ sort: 'rateAsc', top: '2' }) + '">只看最低 2 门 ›</a></div>';
    var subBlock = toolbar + (sub ? '<div style="border-top:1px solid var(--rule-2);margin-top:10px;padding-top:8px"><div style="font-size:12px;font-weight:600;color:var(--ink-2)">按专业汇总<span title="口径同统计卡：已达成人次 /（下发技能或知识点 × 接收学生数），未评价按未达成/未掌握计；各专业只用本专业课程计划计算，与数据概览「各专业达成对比」同源同数" style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:50%;background:var(--rule-2);color:var(--muted);font-size:10px;margin-left:6px;cursor:help">?</span></div>' + sub + '</div>' : '');
    return { cols: ['课程计划', '教师', '技能对数', '学生数', '已达成', '技能达成率', '知识点对', '已掌握', '知识点掌握率', '技能覆盖率', '知识点覆盖率'], rows: rows, sub: subBlock,
      stats: [['技能达成率', R.std.rate == null ? '—' : R.std.rate + '%', ''], ['知识点掌握率', krAll.r == null ? '—' : krAll.r + '%', ''], ['技能覆盖率', tsAll.skCoverRate == null ? '—' : tsAll.skCoverRate + '%', ''], ['知识点覆盖率', tsAll.kpCoverRate == null ? '—' : tsAll.kpCoverRate + '%', ''], ['已评价覆盖', R.issuedPairs ? Math.round(R.pairs * 100 / R.issuedPairs) + '%' : '—', '']], filters: ['major', 'time', 'teacher'] };
  }
  function reachAbility(B, scope, rg) {
    var R = root.TR.compute(B.S, scopedPlans(B, scope), rg);
    var rows = R.abilities.map(function (a) { return [a.name, a.sk.length, a.pairs, a.ok, a.no, root.TR.rate(a.ok, a.pairs) == null ? '—' : root.TR.rate(a.ok, a.pairs) + '%']; });
    return { cols: ['岗位能力', '支撑技能', '已评价对数', '达成', '未达成', '达成率'], rows: rows, stats: [['能力数', rows.length, '项'], ['有证据能力', rows.filter(function (x) { return +x[2] > 0; }).length, '项'], ['平均达成率', rows.length ? Math.round(rows.reduce(function (a, x) { return a + (parseFloat(x[5]) || 0); }, 0) / rows.length) + '%' : '—', '']], filters: ['major', 'time'] };
  }
  function reachTeacher(B, scope, rg) {
    var R = root.TR.compute(B.S, scopedPlans(B, scope), rg);
    var rows = Object.keys(R.byTeacher).map(function (t) { var b = R.byTeacher[t]; return [t, b.courses, b.pairs, b.ok, b.rate == null ? '—' : b.rate + '%', b.issuedDen, b.issuedRate == null ? '—' : b.issuedRate + '%']; });
    return { cols: ['教师', '课程计划数', '已评价对数', '达成（已评价）', '达成率（已评价）', '下发对数', '达成率（下发）'], rows: rows, stats: [['教师数', rows.length, '人'], ['下发达成率', R.std.rate == null ? '—' : R.std.rate + '%', ''], ['已评价对数', R.pairs, '对']], filters: ['major', 'time'] };
  }
  function reachProcess(B, scope, rg) {
    var plans = scopedPlans(B, scope), SS = root.TR.submitStats(B.S, plans, rg);
    // 技能/知识点对级漏斗明细（2026-12-07）：与数据概览第 6 块「评价覆盖漏斗」同源（TR.pairSubStats / compute / kpsAgg），四级链条逐级可查
    var R = root.TR.compute(B.S, plans, rg), A = root.TR.kpsAgg(B.S, plans, rg.b), PS = root.TR.pairSubStats(B.S, plans, rg);
    var kpMarked = A.rows.reduce(function (n, x) { return n + x.c.ok + x.c.miss; }, 0);
    var rows = [['应提交', SS.total, '份'], ['已提交', SS.submitted, '份'], ['提交率', SS.submitRate == null ? '—' : SS.submitRate + '%', ''], ['已退回', SS.returned, '份'], ['退回率', SS.returnRate == null ? '—' : SS.returnRate + '%', ''], ['超时未交', SS.overdue, '份'], ['AI 初评覆盖', SS.aiCoverRate == null ? '—' : SS.aiCoverRate + '%', ''], ['AI 一致率', SS.aiAgreeRate == null ? '—' : SS.aiAgreeRate + '%', ''], ['AI 漏判', SS.aiFalseNeg, '份'],
      ['技能评价 · 下发', R.issuedPairs, '对'], ['技能评价 · 已提交', PS.skSub, '对'], ['技能评价 · 已评价', R.pairs, '对'], ['技能评价 · 达成', R.std.ok, '对'], ['技能评价 · 未达成', R.pairs - R.std.ok, '对'],
      ['知识点评价 · 下发', A.issuedDen, '对'], ['知识点评价 · 已提交', PS.kpSub, '对'], ['知识点评价 · 已评价（掌握标注）', kpMarked, '对'], ['知识点评价 · 掌握', A.issuedOk, '对'], ['知识点评价 · 未掌握', kpMarked - A.issuedOk, '对']];
    return { cols: ['指标', '数值', '单位'], rows: rows, pageSize: 50, stats: [['提交率', SS.submitRate == null ? '—' : SS.submitRate + '%', ''], ['技能评价覆盖', R.issuedPairs ? Math.round(R.pairs * 100 / R.issuedPairs) + '%' : '—', ''], ['知识点评价覆盖', A.issuedDen ? Math.round(kpMarked * 100 / A.issuedDen) + '%' : '—', '']], filters: ['major', 'time'] };
  }

  /* 达成趋势（2026-12-07 合并自「教学达成分析」页）：本学期按周累计，6 条线与概览「达成趋势」同口径 */
  function lineSVG(ws, series) {
    var W = 640, H = 200, L = 36, Rr = 34, T = 14, B = 26, n = ws.length, iw = W - L - Rr, ih = H - T - B;
    var x = function (i) { return L + (n <= 1 ? iw / 2 : iw * i / (n - 1)); }, y = function (v) { return T + ih * (1 - v / 100); };
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="累计达成率趋势" style="width:100%;height:auto;font-family:var(--sans)">';
    [0, 25, 50, 75, 100].forEach(function (v) { h += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--rule-2)"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" font-size="10" text-anchor="end" fill="var(--muted)">' + v + '%</text>'; });
    var step = Math.max(1, Math.ceil(n / 9));
    ws.forEach(function (w, i) { if (i % step === 0 || i === n - 1) h += '<text x="' + x(i) + '" y="' + (H - 8) + '" font-size="10" text-anchor="middle" fill="var(--muted)">' + w.l + '</text>'; });
    series.forEach(function (sr) {
      var pts = sr.v.map(function (v, i) { return v == null ? null : [x(i), y(v), v, i]; }).filter(Boolean);
      if (pts.length > 1) h += '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + sr.c + '" stroke-width="2" stroke-linejoin="round"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>';
      pts.forEach(function (p) { h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + sr.c + '" stroke="var(--card)" stroke-width="2"><title>' + ws[p[3]].l + ' · ' + sr.n + ' ' + p[2] + '%</title></circle>'; });
    });
    return h + '</svg>';
  }
  function reachTrend(B, scope, rg, q) {
    var mode = q && q.timeTab === 'week' ? 'day' : q && q.timeTab === 'month' ? 'week' : 'month';
    var buckets = mode === 'day' ? daysOf(rg) : mode === 'week' ? weeksOf(rg) : monthsOf(rg);
    var unit = mode === 'day' ? '天' : mode === 'week' ? '周' : '月', head = mode === 'day' ? '日期' : mode === 'week' ? '周次' : '月份';
    var plans = scopedPlans(B, scope), ser = { sv: [], svStd: [], svExt: [], kv: [], kvStd: [], kvExt: [] }, rows = [];
    buckets.forEach(function (w) {
      var R = root.TR.compute(B.S, plans, { a: rg.a, b: w.b }), ss = R.stdSplit || {}, sstd = ss.std || {}, sext = ss.ext || {};
      var A = root.TR.kpsAgg(B.S, plans, w.b), K = root.TR.kpRate(A), sp = A.split || {}, pstd = sp.std || {}, pext = sp.ext || {};
      ser.sv.push(R.std.den ? R.std.rate : null);
      ser.svStd.push(sstd.den ? sstd.rate : null);
      ser.svExt.push(sext.den ? sext.rate : null);
      ser.kv.push(K.t ? K.r : null);
      ser.kvStd.push(pstd.den ? pstd.rate : null);
      ser.kvExt.push(pext.den ? pext.rate : null);
    });
    buckets.forEach(function (w, i) { rows.push([w.l, pctText(ser.sv[i]), pctText(ser.kv[i]), pctText(ser.svStd[i]), pctText(ser.kvStd[i]), pctText(ser.svExt[i]), pctText(ser.kvExt[i])]); });
    var series = [
      { n: '整体技能达成率', short: '技能', c: '#4f7cff', v: ser.sv },
      { n: '整体知识点掌握率', short: '知识点', c: '#f59e0b', v: ser.kv },
      { n: '标准技能达成率', short: '标准技能', c: '#7aa2ff', dash: '7 4', v: ser.svStd },
      { n: '标准知识点掌握率', short: '标准知识点', c: '#fbbf24', dash: '7 4', v: ser.kvStd },
      { n: '拓展技能达成率', short: '拓展技能', c: '#1d4ed8', dash: '2 4', v: ser.svExt },
      { n: '拓展知识点掌握率', short: '拓展知识点', c: '#b45309', dash: '2 4', v: ser.kvExt }
    ];
    var lg = '<div style="display:flex;flex-wrap:wrap;gap:2px 14px;font-size:11.5px;color:var(--muted);margin-bottom:6px">' + series.map(function (s) { return '<span style="display:inline-flex;align-items:center;gap:4px"><i style="display:inline-block;width:14px;border-top:2px ' + (s.dash === '2 4' ? 'dotted' : s.dash ? 'dashed' : 'solid') + ' ' + s.c + '"></i>' + s.n + '</span>'; }).join('') + '</div>';
    var yy = function (i) { for (var j = rows.length - 1; j >= 0; j--) { if (rows[j][i] !== '—') return rows[j][i]; } return '—'; };
    return {
      cols: [head, '整体技能达成率', '整体知识点掌握率', '标准技能达成率', '标准知识点掌握率', '拓展技能达成率', '拓展知识点掌握率'],
      rows: rows,
      sub: '<div style="margin-bottom:10px">' + lg + (rows.length ? lineSVG(buckets, series) : '<div class="empty3">当前时间范围还没有课堂证据</div>') + '<div style="font-size:11px;color:var(--muted);margin-top:4px">按' + unit + '统计；累计口径：每个刻度统计截至当' + (mode === 'day' ? '天' : mode === 'week' ? '周末' : '月末') + '的达成 / 掌握情况；整体 = 标准 + 拓展，虚线为标准、点线为拓展。</div></div>',
      stats: [['统计' + unit + '数', rows.length, unit], ['最新整体技能', yy(1), ''], ['最新整体知识点', yy(2), '']],
      filters: ['major', 'time']
    };
  }
  /* 学生分布（2026-12-07 合并）：每个学生的技能 / 知识点下发、达成与比例 */
  function reachStudents(B, scope, rg) {
    var plans = scopedPlans(B, scope), R = root.TR.compute(B.S, plans, rg), A = root.TR.kpsAgg(B.S, plans, rg.b);
    var names = {};
    Object.keys(R.stdStu || {}).forEach(function (n) { names[n] = 1; });
    Object.keys(A.stu || {}).forEach(function (n) { names[n] = 1; });
    var rows = Object.keys(names).sort().map(function (n) {
      var s = (R.stdStu || {})[n] || { den: 0, ok: 0 }, k = (A.stu || {})[n] || { den: 0, ok: 0 };
      var sr = s.den ? Math.round(s.ok * 100 / s.den) : null, kr = k.den ? Math.round(k.ok * 100 / k.den) : null;
      return [n, s.den, s.ok, pctText(sr), k.den, k.ok, pctText(kr)];
    });
    var low = function (i) { return rows.filter(function (r) { var v = parseFloat(r[i]); return v === v && v < 60; }).length; };
    return {
      cols: ['学生', '下发技能数', '已达成技能数', '技能达成率', '下发知识点数', '已掌握知识点数', '知识点掌握率'],
      rows: rows,
      stats: [['学生数', rows.length, '人'], ['技能低于60%', low(3), '人'], ['知识点低于60%', low(6), '人']],
      filters: ['major', 'time']
    };
  }
  /* 教学拓展（2026-12-07 合并）：老师超出标准多教的技能 / 知识点，标注来源课程与老师 */
  function reachExt(B, scope) {
    var plans = scopedPlans(B, scope), ts = root.TR.teachScope(B.S, plans);
    var nm = function (id, isKp) { var n = isKp ? (root.TK.kpById(id) || {}).name : root.TK.skillName(id); return (n && n !== id) ? n : id; };
    var uniq = function (ws) { var seen = {}, out = []; (ws || []).forEach(function (w) { var k = w.course + '|' + w.teacher; if (!seen[k]) { seen[k] = 1; out.push(w); } }); return out; };
    var rows = [];
    (ts.extSkIds || []).forEach(function (id) { var us = uniq((ts.skWhere || {})[id]); rows.push(['技能', nm(id, false), us.map(function (w) { return w.course; }).join('、') || '—', us.map(function (w) { return w.teacher; }).join('、') || '—']); });
    (ts.extKpIds || []).forEach(function (id) { var us = uniq((ts.kpWhere || {})[id]); rows.push(['知识点', nm(id, true), us.map(function (w) { return w.course; }).join('、') || '—', us.map(function (w) { return w.teacher; }).join('、') || '—']); });
    var courses = {}; rows.forEach(function (r) { if (r[2] !== '—') r[2].split('、').forEach(function (c) { courses[c] = 1; }); });
    return {
      cols: ['类型', '内容', '来自课程', '来自老师'], rows: rows,
      stats: [['拓展技能', (ts.extSkIds || []).length, '项'], ['拓展知识点', (ts.extKpIds || []).length, '个'], ['涉及课程', Object.keys(courses).length, '门']],
      filters: ['major']
    };
  }

  var DATASETS = {
    teacherActive: teacherActive, teacherPortrait: teacherPortrait, teacherDuration: teacherDuration, teacherStructure: teacherStructure,
    prepFiles: prepFiles, pubFiles: pubFiles, taskPub: taskPub, submissions: submissions, evaluations: evaluations, feedbacks: feedbacks,
    riskInactive: riskInactive, riskLow: riskLow, courseStats: courseStats,
    reachCourses: reachCourses, reachAbility: reachAbility, reachTeacher: reachTeacher, reachProcess: reachProcess,
    reachTrend: reachTrend, reachStudents: reachStudents, reachExt: reachExt
  };

  /* ── 通用 UI ── */
  var PAGE_SIZE = 10;
  function selectHTML(data, B, q, scope) {
    var opts = function (id, label, list, cur, allLabel) { return '<label>' + label + '<select class="sel" data-f="' + id + '"><option value="__all__">' + esc(allLabel || (label + '：全部')) + '</option>' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    var majors = root.TK.majorTree(B.E).filter(function (x) { return x.m.status === '启用' && (!B.LEAD || B.LEAD.some(function (id) { return root.TK.majorSubIds(B.E, id).indexOf(x.m.id) >= 0; })); }).map(function (x) { return [x.m.id, new Array(x.depth + 1).join('　') + x.m.name]; });
    var times = [['week', '本周'], ['month', '本月'], ['semester', '本学期'], ['year', '本学年']];
    var types = [['课件', '课件'], ['教案', '教案'], ['图片', '图片'], ['视频', '视频'], ['情景互动游戏', '情景互动游戏']];
    var states = [['已结束', '已结束'], ['待授课', '待授课'], ['授课中', '授课中'], ['已提交', '已提交'], ['已评分', '已评分'], ['已退回', '已退回']];
    var srcs = [['教务排课', '教务排课'], ['教师自建', '教师自建']];
    var acts = [['active', '活跃'], ['inactive', '未活跃']];
    var grades = [['优秀（≥85分）', '优秀'], ['良好（70~84分）', '良好'], ['中等（60~69分）', '中等'], ['待提升（<60分）', '待提升']];
    var teachers = scopedTeachers(B, scope || '__all__').map(function (n) { return [n, n]; });
    var classes = B.S.classes.filter(function (c) { return c.status !== '停用'; }).map(function (c) { return [c.name, c.name]; });
    var fs = data.filters || ['major', 'time'], h = '';
    fs.forEach(function (f) {
      if (f === 'major') h += opts('major', '专业', majors, scope || '__all__');
      else if (f === 'time') h += opts('timeTab', '时间范围', times, q.timeTab || 'semester', '时间范围：全部');
      else if (f === 'type') h += opts('type', '资源类型', types, q.type || '__all__');
      else if (f === 'teacher') h += opts('teacher', '教师', teachers, q.teacher || '__all__');
      else if (f === 'class') h += opts('class', '班级', classes, q.cls || '__all__');
      else if (f === 'status') h += opts('status', '状态', states, q.status || '__all__');
      else if (f === 'source') h += opts('source', '课堂来源', srcs, q.source || '__all__');
      else if (f === 'active') h += opts('active', '活跃状态', acts, q.active || '__all__');
      else if (f === 'grade') h += opts('grade', '评分等级', grades, q.grade || '__all__');
    });
    return h;
  }
  /* 明细表通用筛选：按列名语义匹配（教师/类型/状态/班级/来源），统计卡仍是全量（表上方标注） */
  function filterRows(data, q) {
    var rows = (data.rows || []).slice(), cols = data.cols || [];
    var col = function (re) { for (var i = 0; i < cols.length; i++) if (re.test(cols[i])) return i; return -1; };
    var plain = function (x) { return String(x).replace(/<[^>]*>/g, ''); };
    var ti = col(/教师|授课教师/), yi = col(/类型/), si = col(/状态|活跃状态/), ci = col(/班级/), ri = col(/来源/);
    if (q.teacher && q.teacher !== '__all__' && ti >= 0) rows = rows.filter(function (r) { return plain(r[ti]) === q.teacher; });
    if (q.type && q.type !== '__all__' && yi >= 0) rows = rows.filter(function (r) { return plain(r[yi]) === q.type; });
    if (q.status && q.status !== '__all__' && si >= 0) rows = rows.filter(function (r) { return plain(r[si]).indexOf(q.status) >= 0; });
    if (q.cls && q.cls !== '__all__' && ci >= 0) rows = rows.filter(function (r) { return plain(r[ci]).indexOf(q.cls) >= 0; });
    if (q.source && q.source !== '__all__' && ri >= 0) rows = rows.filter(function (r) { return plain(r[ri]).indexOf(q.source) >= 0; });
    if (q.active && q.active !== '__all__' && si >= 0) rows = rows.filter(function (r) { return /活跃/.test(plain(r[si])) === (q.active === 'active'); });
    if (q.grade && q.grade !== '__all__') { var gi = col(/评分等级/); if (gi >= 0) rows = rows.filter(function (r) { return plain(r[gi]).indexOf(q.grade.split('（')[0]) >= 0; }); }
    return rows;
  }
  function statsHTML(stats) { return '<div class="kpis">' + (stats || []).map(function (s) { return '<div class="kpi"><div><div class="k">' + esc(s[0]) + '</div><div class="v">' + esc(s[1]) + '<small>' + esc(s[2] || '') + '</small></div></div></div>'; }).join('') + '</div>'; }
  function tableHTML(cols, rows, page, ps) {
    var ps = ps || PAGE_SIZE, from = (page - 1) * ps, part = rows.slice(from, from + ps), pages = Math.max(1, Math.ceil(rows.length / ps));
    return '<div style="overflow-x:auto"><table class="tbl2' + (cols.length >= 9 ? ' tbl-wide' : '') + '"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (part.length ? part.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + (String(c).indexOf('<') === 0 ? c : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + cols.length + '"><div class="empty3">暂无数据</div></td></tr>') + '</tbody></table></div>' +
      '<div class="pager">共 ' + rows.length + ' 条记录　<button class="btn-s" data-page="' + Math.max(1, page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>' + page + ' / ' + pages + '<button class="btn-s" data-page="' + Math.min(pages, page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页</button></div>';
  }
  function build(opts) {
    // opts: { key, title, desc, tabs:[{k,n,ds}], scope, q }
    var B = base(), q = opts.q || {};
    var scope = q.scope || (B.LEAD ? (B.LEAD[0] || '__none__') : '__all__');
    var tab = q.tab || (opts.tabs[0] && opts.tabs[0].k);
    document.getElementById('pt').textContent = opts.title;
    document.getElementById('pd').textContent = opts.desc || '';
    document.getElementById('pd').hidden = false;
    var active = opts.tabs.filter(function (t) { return t.k === tab; })[0] || opts.tabs[0];
    var rg = rangeOf(q);
    var data = (DATASETS[active.ds] || function () { return { cols: [], rows: [], stats: [] }; })(B, scope, rg, q);
    var view = Object.assign({}, data, { rows: filterRows(data, q) });   // 保留 data.stats 为全量，表格用过滤后的行
    var filtered = view.rows.length !== (data.rows || []).length;
    var h = '<div class="tabs l2">' + opts.tabs.map(function (t) { return '<a class="tab" aria-selected="' + (t.k === tab ? 'true' : 'false') + '" href="' + link(opts.key, q, { tab: t.k, page: null }) + '">' + esc(t.n) + '</a>'; }).join('') + '</div>';
    h += '<div class="card filters">' + selectHTML(data, B, q, scope) + '<button class="btn-s" data-reset>重置</button></div>';
    h += '<div class="card pad" data-ds="' + active.ds + '">' + statsHTML(data.stats) + (data.sub || '') + (filtered ? '<div style="font-size:11.5px;color:var(--muted);margin-bottom:6px">已按筛选条件过滤，显示 ' + view.rows.length + ' / ' + (data.rows || []).length + ' 条；上方统计卡为全量口径。</div>' : '') + tableHTML(view.cols, view.rows, +(q.page || 1), data.pageSize) + '</div>';
    var main = document.getElementById('main'); main.innerHTML = h;
    main.addEventListener('click', function (e) {
      var p = e.target.closest('[data-page]'); if (p && !p.disabled) { var nq = Object.assign({}, q, { page: p.getAttribute('data-page') }); location.href = link(opts.key, nq); }
      if (e.target.closest('[data-reset]')) location.href = link(opts.key, { tab: tab, timeTab: q.timeTab || 'semester', scope: scope });
    });
    // 筛选器真正生效：写回 URL 并重载（P0 硬伤修复）
    main.addEventListener('change', function (e) {
      var s = e.target.closest('[data-f]'); if (!s) return;
      var k = s.getAttribute('data-f'), v = s.value, nq = Object.assign({}, q, { page: 1 });
      if (k === 'major') nq.scope = v; else nq[k] = v;
      location.href = link(opts.key, nq);
    });
  }
  function link(key, q, over) {
    var p = Object.assign({}, q || {}, over || {}), a = [];
    Object.keys(p).forEach(function (k) { if (p[k] != null && p[k] !== '') a.push(encodeURIComponent(k) + '=' + encodeURIComponent(p[k])); });
    return key + '.html' + (a.length ? '?' + a.join('&') : '');
  }
  root.AD = { build: build, link: link, DATASETS: DATASETS };
})(window);
