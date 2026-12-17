/* 知识体系学习进度（window.KSP）
   基于 ASSESS_DATA.knowledge（课程→任务→技能→知识点）与 TK.load() 学习证据，
   输出每门课的达标状态。运行时给岗位应用/综合拓展类课补「项目」层，不改生成数据。
   口径：技能达标=evidence 任一次合格；知识点掌握=teacher.kpMarks=='ok'；
         任务达标=该任务下技能全达标；课程名模糊匹配教学课程计划，对不上=noMatch。 */
(function (root) {
  'use strict';
  function LS(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function state() { return LS('teacherDemo.v1', null); }
  function norm(s) { return String(s || '').replace(/[\s（）()·、,，\-—_:：]/g, '').toLowerCase(); }
  function core(s) { return String(s || '').replace(/(概论|基础|实务|应用|管理|运营|与维护|设计|开发|演练|实训)$/g, ''); }

  /* ── 学习证据：技能达标集合 / 知识点掌握集合 ── */
  function evidence() {
    var st = state(), skOk = {}, kpOk = {}, kpDone = {};
    (st && st.evidence ? st.evidence : []).forEach(function (e) {
      if (e.grade === '合格' || e.grade === '优秀') skOk[e.sid] = 1;
    });
    (st && st.courses ? st.courses : []).forEach(function (c) {
      (c.submissions || []).forEach(function (sb) {
        if (!sb.teacher || !sb.teacher.kpMarks) return;
        Object.keys(sb.teacher.kpMarks).forEach(function (k) {
          var v = sb.teacher.kpMarks[k];
          if (v === 'ok' || v === 'miss') kpDone[k] = 1;
          if (v === 'ok') kpOk[k] = 1;
        });
      });
    });
    return { skOk: skOk, kpOk: kpOk, kpDone: kpDone };
  }

  /* ── 课程名模糊匹配教学课程计划 ── */
  function matchPlan(courseName, plans) {
    var n = norm(courseName), nc = norm(core(courseName));
    var best = null;
    (plans || []).forEach(function (p) {
      var pn = norm(p.course), pc = norm(core(p.course));
      var score = 0;
      if (pn === n || pc === nc) score = 100;
      else if (pn && (pn.indexOf(n) >= 0 || n.indexOf(pn) >= 0)) score = 80;
      else if (pc && nc && (pc.indexOf(nc) >= 0 || nc.indexOf(pc) >= 0) && pc.length >= 3) score = 60;
      if (score > (best ? best.score : 0)) best = { plan: p, score: score };
    });
    return best && best.score >= 60 ? best.plan : null;
  }

  /* ── 项目层（12-17 改）：按课程配真实教学项目 mock，不再用任务名拼接 ──
     每门课的项目名/场景/交付物是真实感 mock；任务按顺序归入项目（take=该项目含几个任务，
     所有项目 take 之和须覆盖该课任务数）。未配置的课仍按每 3 个任务一组兜底。 */
  var PROJECT_MOCKS = {
    '旅行社经营与管理': [
      { name: '旅行社门店客户接待服务', scene: '在门店/线上接待客户，完成咨询、礼仪与需求沟通', deliver: '客户接待记录与需求登记表', take: 1 },
      { name: '旅行社产品定制与营销推广', scene: '面向客户需求推荐、销售并定制旅行社产品', deliver: '产品定制方案与营销话术', take: 1 },
      { name: '旅行社门店运营与资源管理', scene: '统筹门店人力、财务与设备等日常经营', deliver: '门店运营台账与资源调配方案', take: 1 }
    ],
    '导游业务': [
      { name: '旅游团接待与沿途导览服务', scene: '完成接站、沿途讲解与送站全流程带团', deliver: '带团服务记录与导览讲解方案', take: 1 },
      { name: '游客投诉与突发事件处理', scene: '应对行程变更、游客投诉与旅游突发事件', deliver: '突发事件处理记录与复盘报告', take: 1 },
      { name: '线上咨询与数字导览服务', scene: '提供线上咨询、制作数字导览并运营行中社群', deliver: '数字导览作品与社群运营方案', take: 1 }
    ],
    '旅行策划': [
      { name: '客户画像与行程主题定位', scene: '分析客户需求，确定行程主题与产品定位', deliver: '客户需求分析报告与行程主题方案', take: 1 },
      { name: '旅行线路规划与资源整合', scene: '设计线路并整合吃住行游购娱资源', deliver: '旅行线路方案与资源清单', take: 1 },
      { name: '策划方案呈现与营销推广', scene: '向客户呈现策划方案并完成营销推广', deliver: '策划方案演示文稿与推广计划', take: 1 }
    ]
  };
  function withProjects(course) {
    var tasks = course.tasks || [], name = course.name;
    var cfg = PROJECT_MOCKS[name];
    if (cfg && cfg.length) {
      var groups = [], k = 0;
      cfg.forEach(function (p) {
        var chunk = tasks.slice(k, k + (p.take || 1)); k += (p.take || 1);
        if (chunk.length) groups.push({ name: p.name, result: p.scene, deliver: p.deliver, mock: 1, tasks: chunk });
      });
      if (k < tasks.length) groups.push({ name: '综合拓展项目', result: '完成课程综合实践任务', tasks: tasks.slice(k) });
      return groups;
    }
    var need = course.type === '岗位应用类' || course.type === '综合拓展类';
    if (!need || !tasks.length) return [{ name: '', result: '', tasks: tasks }];
    var fallback = [], size = 3;
    for (var i = 0; i < tasks.length; i += size) {
      var chunk = tasks.slice(i, i + size);
      fallback.push({ name: name + ' · 综合实践项目 ' + (fallback.length + 1), result: '完成课程综合实践任务', tasks: chunk });
    }
    return fallback;
  }

  /* ── 任务/技能/知识点状态 ── */
  function taskState(task, ev) {
    var skills = (task.skills || []).map(function (s) {
      var kps = (s.kps || []).map(function (k) {
        return { id: k.id, name: k.name, type: k.type, core: k.core, state: ev.kpOk[k.id] ? 'ok' : (ev.kpDone[k.id] ? 'miss' : 'none') };
      });
      return { id: s.id, name: s.name, require: s.require, result: s.result, kps: kps,
        state: ev.skOk[s.id] ? 'ok' : 'none',
        okKp: kps.filter(function (k) { return k.state === 'ok'; }).length, kpTotal: kps.length };
    });
    var ok = skills.length && skills.every(function (s) { return s.state === 'ok'; });
    return { id: task.id, name: task.name, skills: skills, state: ok ? 'ok' : 'none',
      okSk: skills.filter(function (s) { return s.state === 'ok'; }).length, skTotal: skills.length };
  }

  function build() {
    var st = state(), ev = evidence(), plans = (st && st.plans) || [];
    var out = [];
    Object.keys(ASSESS_DATA.knowledge).forEach(function (mk) {
      var m = ASSESS_DATA.knowledge[mk], courses = [];
      (m.courses || []).forEach(function (c) {
        var plan = matchPlan(c.name, plans);
        var tasks = (c.tasks || []).map(function (t) { return taskState(t, ev); });
        var groups = withProjects({ name: c.name, type: c.type, tasks: tasks });
        groups = groups.map(function (g) {
          var gt = g.tasks.map(function (t) { return taskState(t, ev); });
          return { name: g.name, result: g.result, deliver: g.deliver || '', mock: g.mock || 0, tasks: gt,
            okTask: gt.filter(function (t) { return t.state === 'ok'; }).length, taskTotal: gt.length };
        });
        var allTasks = groups.reduce(function (a, g) { return a.concat(g.tasks); }, []);
        var allSkills = allTasks.reduce(function (a, t) { return a.concat(t.skills); }, []);
        courses.push({ id: c.id, name: c.name, type: c.type, category: c.category,
          plan: plan ? { id: plan.id, course: plan.course } : null,
          groups: groups,
          okTask: allTasks.filter(function (t) { return t.state === 'ok'; }).length,
          taskTotal: allTasks.length,
          okSk: allSkills.filter(function (s) { return s.state === 'ok'; }).length,
          skTotal: allSkills.length });
      });
      out.push({ key: mk, name: m.name, courses: courses });
    });
    return out;
  }

  function summary() {
    var trees = build(), cAll = 0, cMatch = 0, tAll = 0, tOk = 0, sAll = 0, sOk = 0;
    trees.forEach(function (m) { m.courses.forEach(function (c) {
      cAll++; if (c.plan) cMatch++; tAll += c.taskTotal; tOk += c.okTask; sAll += c.skTotal; sOk += c.okSk;
    }); });
    return { courses: cAll, matched: cMatch, tasks: tAll, tasksOk: tOk, skills: sAll, skillsOk: sOk };
  }

  /* ── 学生端「这门课的学习地图」（12-17 拍板）──
     骨架=课程标准结构（课程→项目→任务→技能→知识点，保留项目层）；血肉=老师实际下发/评价。
     状态按「我现在该做什么」分（12-17 改，替代旧的 已掌握/已学习/待学习 三态）：
       老师还没讲到 = 老师下发的任务没覆盖该节点（中性，不算学生欠账）；
       已掌握 = 老师评价合格/掌握；未达成（技能）/ 未掌握（知识点）= 老师评过但没达标；
       「优秀/合格/需改进」是任务整体评价三档，不用于技能或知识点；
       待完成 = 老师讲过、学生还没交作业也没看资料；待评价 = 学生做过、等老师批。
     与课程详情三格口径对齐：应学=全部节点；老师已教=非「老师还没讲到」；我已掌握=「已掌握」。
     单课地图只收本课下发的任务（plan=课程名），避免把别的课下发的技能算进来。
     只对能匹配到教学课程计划的课返回；体系任务按「技能交集最大」挂对应的学生作业。 */
  function learnCtx(S, cn) {
    var c = { issuedSk: {}, learnedSk: {}, okSk: {}, missSk: {}, issuedKp: {}, learnedKp: {}, okKp: {}, missKp: {}, taskBySk: {}, pubs: [] };
    (S.tasks || []).forEach(function (t) {
      if (cn && t.plan !== cn) return;
      var pub = { id: t.id, name: (t.task && t.task.name) || '', course: t.course, plan: t.plan, skillIds: (t.task && t.task.skillIds) || [] };
      c.pubs.push(pub);
      var acted = !!(t.submissions && t.submissions.length) || (t.files || []).some(function (f) { return f.learnedAt; });
      pub.skillIds.forEach(function (id) {
        c.issuedSk[id] = 1;
        if (acted) c.learnedSk[id] = 1;
        (c.taskBySk[id] = c.taskBySk[id] || []).push(pub);
      });
      ((t.task && t.task.kpSnap) || []).forEach(function (k) {
        c.issuedKp[k.id] = 1;
        if (acted) c.learnedKp[k.id] = 1;
      });
    });
    (S.skills && S.skills.list || []).forEach(function (x) { if (x.ok) c.okSk[x.sid] = 1; else c.missSk[x.sid] = 1; });
    (S.kps && S.kps.list || []).forEach(function (g) { (g.kps || []).forEach(function (k) {
      if (k.miss) c.missKp[k.id] = 1;
      else if (!k.none) c.okKp[k.id] = 1;
    }); });
    return c;
  }
  function tri(kind, id, ctx) {
    var ok = kind === 'sk' ? ctx.okSk : ctx.okKp, miss = kind === 'sk' ? ctx.missSk : ctx.missKp,
      issued = kind === 'sk' ? ctx.issuedSk : ctx.issuedKp, learned = kind === 'sk' ? ctx.learnedSk : ctx.learnedKp;
    if (ok[id]) return 'done';
    if (miss[id]) return 'miss';
    if (!issued[id]) return 'nottaught';
    return learned[id] ? 'waiting' : 'pending';
  }
  /* 上层状态 = 这一块最该关注什么：全掌握才「已掌握」，全没讲到才「老师还没讲到」，
     否则按 未达成/未掌握 > 待完成 > 待评价 取最需要行动的一项。 */
  function rollup(states) {
    if (!states.length || states.every(function (x) { return x === 'nottaught'; })) return 'nottaught';
    if (states.every(function (x) { return x === 'done'; })) return 'done';
    var rank = ['miss', 'pending', 'waiting'];
    for (var i = 0; i < rank.length; i++) if (states.indexOf(rank[i]) >= 0) return rank[i];
    return 'nottaught';
  }
  function matchPub(skills, ctx) {
    var best = null, bestN = 0;
    ctx.pubs.forEach(function (p) {
      var n = skills.filter(function (id) { return p.skillIds.indexOf(id) >= 0; }).length;
      if (n > bestN) { bestN = n; best = p; }
    });
    return bestN ? best : null;
  }
  /* 返回：{ course, groups:[{name, tasks:[{name,state,pub,skills:[{name,state,kps:[{name,state}]}]}]}], stat } */
  function courseTree(cn, S) {
    if (!S) return null;
    var ctx = learnCtx(S, cn), tree = null;
    build().forEach(function (m) { m.courses.forEach(function (c) {
      if (!tree && c.plan && c.plan.course === cn) tree = c;
    }); });
    if (!tree) return null;
    var groups = tree.groups.map(function (g) {
      var tasks = g.tasks.map(function (t) {
        var skills = t.skills.map(function (s) {
          var kps = (s.kps || []).map(function (k) { return { name: k.name, type: k.type || '', core: k.core || '', state: tri('kp', k.id, ctx) }; });
          return { name: s.name, require: s.require || '', result: s.result || '', state: tri('sk', s.id, ctx), kps: kps };
        });
        var pub = matchPub((t.skills || []).map(function (s) { return s.id; }), ctx);
        return { name: t.name, state: rollup(skills.map(function (s) { return s.state; })), pub: pub, skills: skills };
      });
      return { name: g.name, result: g.result || '', deliver: g.deliver || '', tasks: tasks, state: rollup(tasks.map(function (t) { return t.state; })) };
    });
    var allSk = [], allKp = [], allTk = [];
    groups.forEach(function (g) { allTk.push(g.state); g.tasks.forEach(function (t) { t.skills.forEach(function (s) { allSk.push(s.state); s.kps.forEach(function (k) { allKp.push(k.state); }); }); }); });
    var cnt = function (a) {
      var o = { done: 0, miss: 0, pending: 0, waiting: 0, nottaught: 0, total: a.length };
      a.forEach(function (x) { if (o[x] !== undefined) o[x]++; });
      return o;
    };
    return { course: cn, courseType: tree.type || '', category: tree.category || '', groups: groups, stat: { sk: cnt(allSk), kp: cnt(allKp), task: cnt(allTk) } };
  }

  /* 课程三层口径汇总（12-17 拍板）：应学=课程标准结构总数；已教=老师下发任务覆盖
     （标准内 + 标准外拓展）；已掌握=老师评价合格/掌握。三者是不同主体的动作，不互除。 */
  function courseBrief(cn, S) {
    if (!S) return null;
    var ctx = learnCtx(S), raw = null;
    build().forEach(function (m) { m.courses.forEach(function (c) {
      if (!raw && c.plan && c.plan.course === cn) raw = c;
    }); });
    if (!raw) return null;
    var stdSk = {}, stdKp = {};
    raw.groups.forEach(function (g) { g.tasks.forEach(function (t) {
      t.skills.forEach(function (s) {
        stdSk[s.id] = 1;
        (s.kps || []).forEach(function (k) { stdKp[k.id] = 1; });
      });
    }); });
    var skIds = Object.keys(stdSk), kpIds = Object.keys(stdKp);
    function hit(ids, set) { var c = 0; ids.forEach(function (id) { if (set[id]) c++; }); return c; }
    // 「老师已教」按本课下发的任务统计（t.plan=课程计划名），不能把别的课下发的技能算成拓展
    var issSk = {}, issKp = {};
    (S.tasks || []).forEach(function (t) {
      if (t.plan !== cn) return;
      ((t.task && t.task.skillIds) || []).forEach(function (id) { issSk[id] = 1; });
      ((t.task && t.task.kpSnap) || []).forEach(function (k) { issKp[k.id] = 1; });
    });
    return {
      should: { sk: skIds.length, kp: kpIds.length },
      mastered: { sk: hit(skIds, ctx.okSk), kp: hit(kpIds, ctx.okKp) },
      taught: { stdSk: hit(skIds, issSk), stdKp: hit(kpIds, issKp),
        extSk: Object.keys(issSk).filter(function (id) { return !stdSk[id]; }).length,
        extKp: Object.keys(issKp).filter(function (id) { return !stdKp[id]; }).length }
    };
  }

  root.KSP = { build: build, summary: summary, courseTree: courseTree, courseBrief: courseBrief };
})(window);
