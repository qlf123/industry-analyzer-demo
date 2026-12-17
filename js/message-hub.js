/* 三端统一消息中心 · 数据层（window.MH）
   纯读 localStorage，不依赖 TK/SK/DEMO 是否已加载，可在 common.js 之前引入。
   消息分两类：todo=要我去做某事；info=只需我知道。
   统一结构：{ id, kind:'todo'|'info', type, title, text, href, at }
   已读状态：localStorage 'msgHub.read.v1' = { <id>: 1 }；学生端旧 'stuMsgRead.v1' 兼容读取。 */
(function (root) {
  'use strict';
  var READ_KEY = 'msgHub.read.v1';
  function ls(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function state() { return ls('teacherDemo.v1', null); }
  function demo() { return ls('permission-demo-state', null); }
  function readMap() { return ls(READ_KEY, {}); }
  function oldRead() { return ls('stuMsgRead.v1', {}); }
  function now() { return new Date(); }
  function fmt(d) { function p(n) { return n < 10 ? '0' + n : '' + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function L(href, q) { return href + (href.indexOf('?') >= 0 ? '&' : '?') + q; }

  /* ── 学生端：从 teacherDemo.v1 按本人班级派生（口径同原 student-messages.html） ── */
  function studentMsgs(st, who) {
    var out = [];
    if (!st || !who) return out;
    var classes = st.classes || [];
    function inMyClass(c) {
      var ids = (c.classIds || []).slice();
      (st.plans || []).forEach(function (p) { if (p.id === c.planId) ids = ids.concat(p.classIds || []); });
      return ids.some(function (id) { var k = classes.find(function (x) { return x.id === id; }); return k && (k.students || []).indexOf(who) >= 0; });
    }
    function pubsOf(c) { return c.pubs && c.pubs.length ? c.pubs : (c.publish ? [c.publish] : []); }
    st.courses.forEach(function (c) {
      if (!inMyClass(c)) return;
      var pubs = pubsOf(c), pub = pubs[0] || {};
      var tname = (pub.task && pub.task.name) || c.name || '任务';
      var href = L('student-tasks.html', 'open=' + encodeURIComponent(c.id));
      // 提交在 course 级、带 student 与 taskId；评价字段是 teacher.result / teacher.grade
      var mine = (c.submissions || []).filter(function (s) { return s.student === who; });
      // 按 taskId 分组，每个任务取最后一次提交的评价结果
      var byTask = {};
      mine.forEach(function (s) { var k = s.taskId || '_'; (byTask[k] = byTask[k] || []).push(s); });
      Object.keys(byTask).forEach(function (tid) {
        var last = byTask[tid][byTask[tid].length - 1], te = last && last.teacher;
        if (!te) return;
        var suffix = c.id + ':' + tid;
        if (te.result === '退回修改') out.push({ id: 's:ret:' + suffix, kind: 'info', type: '退回', title: '作业被退回：' + tname,
          text: '老师退回了「' + tname + '」，请修改后重新提交。' + (te.comment ? '老师留言：' + te.comment : ''), href: href, at: te.at || last.at || '' });
        else out.push({ id: 's:eval:' + suffix, kind: 'info', type: '评价', title: '作业已评价：' + tname,
          text: '老师已评价「' + tname + '」，等级 ' + (te.grade || '—') + (te.comment ? '，评语：' + te.comment : '') + '。', href: href, at: te.at || last.at || '' });
      });
      // 催交：发布任务已过截止，且该生没有任何提交
      if (pub.task && pub.task.due && !mine.length && new Date(String(pub.task.due).replace(/-/g, '/')) < now())
        out.push({ id: 's:due:' + c.id, kind: 'todo', type: '催交', title: '任务已过截止：' + tname,
          text: '「' + tname + '」截止 ' + pub.task.due + '，你还没有提交，请尽快补交。', href: href, at: pub.task.due + ' 23:59' });
      var fb = (c.feedbacks || []).find(function (f) { return f.student === who; });
      if (fb) out.push({ id: 's:fb:' + c.id, kind: 'info', type: '反馈', title: '课程反馈已提交：' + (c.name || '课程'),
        text: '你对「' + (c.name || '课程') + '」的课程反馈已提交。' + (fb.reply ? '老师回复：' + fb.reply : fb.read ? '老师已查看。' : '老师还未查看。'),
        href: L('student-tasks.html', 'open=' + encodeURIComponent(c.id) + '&tab=feedback'), at: fb.at || '' });
    });
    return out;
  }

  /* ── 教师端：待评价 / 未读反馈 / 过期未发布 / 待审核 / 改进建议 ── */
  function teacherMsgs(st, who) {
    var out = [];
    if (!st) return out;
    var today = fmt(now()).slice(0, 10);
    (st.courses || []).forEach(function (c) {
      var pl = (st.plans || []).find(function (x) { return x.id === c.planId; });
      var label = (pl ? pl.course : (c.name || '课次'));
      var pend = (c.submissions || []).filter(function (s) { return s.status === '已提交'; }).length;
      if (pend) out.push({ id: 't:eval:' + c.id, kind: 'todo', type: '待评价', title: '待评价作业 · ' + label,
        text: '「' + (c.name || label) + '」有 ' + pend + ' 份作业已提交、等待你确认评价。', href: 'teacher-tasks.html?t=eval&evf=待评价', at: c.start || '' });
      var unread = (c.feedbacks || []).filter(function (f) { return !f.read; }).length;
      if (unread) out.push({ id: 't:fb:' + c.id, kind: 'todo', type: '未读反馈', title: unread + ' 条课程反馈未读 · ' + label,
        text: '「' + (c.name || label) + '」有 ' + unread + ' 条学生课程反馈尚未查看。', href: 'teacher-tasks.html?t=courses&filter=feedback', at: c.start || '' });
      var pubd = c.status === '已发布';
      if (!pubd && c.start && c.start.slice(0, 10) < today && ['待审核', '已驳回'].indexOf(c.status) < 0 && !c.disabled)
        out.push({ id: 't:overdue:' + c.id, kind: 'todo', type: '过期未发布', title: '课次内容未发布 · ' + label,
          text: '「' + (c.name || label) + '」上课时间已过，学习内容仍未发布，请尽快补发。', href: 'teacher-tasks.html?t=courses&filter=overdue', at: c.start || '' });
    });
    (st.lessonReqs || []).filter(function (q) { return q.status === '待审核'; }).forEach(function (q) {
      out.push({ id: 't:audit:' + q.id, kind: 'info', type: '审核', title: '课次审核待教务处理',
        text: '你提交的课次冲突审核仍在等待教务处理。', href: 'course-plan.html?t=tt#audit', at: q.at || q.createdAt || '' });
    });
    (st.improves || []).filter(function (x) { return x.status === '待处理'; }).forEach(function (x) {
      out.push({ id: 't:imp:' + x.id, kind: 'info', type: '改进建议', title: '课程改进建议已提交',
        text: '你提交的「' + (x.target || x.type || '改进建议') + '」正在等待专业负责人处理。', href: 'teacher-tasks.html', at: x.at || '' });
    });
    return out;
  }

  /* ── 管理端：课次审核 / 映射审核 / 图谱建议审核 / 平台待处理 ── */
  function adminMsgs(st) {
    var out = [];
    (st && st.lessonReqs ? st.lessonReqs : []).filter(function (q) { return q.status === '待审核'; }).forEach(function (q) {
      var c = (st.courses || []).find(function (x) { return x.id === q.courseId; });
      out.push({ id: 'a:audit:' + q.id, kind: 'todo', type: '课次审核', title: '待审核课次' + (c ? '：' + (c.name || '') : ''),
        text: '老师提交了课次冲突审核，请在课程计划的「课次审核」页签处理。', href: 'course-plan.html#audit', at: q.at || q.createdAt || '' });
    });
    // 图谱建议审核
    var sug = ls('graphSuggest.v1', []);
    (Array.isArray(sug) ? sug : (sug.items || [])).filter(function (x) { return x.status === '待审核'; }).forEach(function (x) {
      out.push({ id: 'a:sug:' + (x.id || JSON.stringify(x).slice(0, 16)), kind: 'todo', type: '图谱建议', title: '待审核的图谱建议',
        text: (x.title || x.name || '老师提交了一条图谱建议') + '，请在图谱建议审核中处理。', href: 'graph/suggest-review.html', at: x.at || '' });
    });
    // 映射审核（sessionStorage 由图谱流程写入，跨页可丢，容错读取）
    var rev = ls('gc_map_review', []);
    (Array.isArray(rev) ? rev : []).filter(function (x) { return ['pending', 'expert_required', 'revision_requested'].indexOf(x.status) >= 0; }).forEach(function (x) {
      out.push({ id: 'a:map:' + (x.id || JSON.stringify(x).slice(0, 16)), kind: 'todo', type: '映射审核', title: '待复核的映射建议',
        text: '有一条能力—知识映射建议等待复核。', href: 'graph/mapping-review.html', at: x.at || '' });
    });
    // 平台侧待处理（院校开通 / 停用 / 无业务数据）
    var pf = ls('platform.v1', null);
    if (pf && pf.schools) pf.schools.forEach(function (s) {
      var accounts = (pf.accounts || []).filter(function (a) { return a.schoolId === s.id; });
      if (!accounts.length) out.push({ id: 'a:pf:admin:' + s.id, kind: 'todo', type: '平台待处理', title: '院校尚未开通管理员：' + (s.name || s.id),
        text: '该院校还没有院校管理员账号，请创建。', href: 'platform/schools.html', at: '' });
      if (s.status === '停用') out.push({ id: 'a:pf:off:' + s.id, kind: 'info', type: '平台待处理', title: '院校已停用：' + (s.name || s.id),
        text: '该院校当前为停用状态。', href: 'platform/schools.html', at: '' });
    });
    return out;
  }

  function byPortal(portal, who) {
    var st = state();
    if (portal === 'student') return studentMsgs(st, who);
    if (portal === 'teacher') return teacherMsgs(st, who);
    if (portal === 'admin' || portal === 'platform') return adminMsgs(st);
    return [];
  }
  function isRead(m) {
    var r = readMap(), o = oldRead();
    return !!(r[m.id] || o[m.id]);
  }
  function all(portal, who) {
    return byPortal(portal, who).sort(function (a, b) { return (a.at < b.at ? 1 : a.at > b.at ? -1 : 0); }).map(function (m) {
      m.unread = !isRead(m); return m;
    });
  }
  function list(portal, who, kind) { var a = all(portal, who); return kind ? a.filter(function (m) { return m.kind === kind; }) : a; }
  function count(portal, who, kind) { return list(portal, who, kind).filter(function (m) { return m.unread; }).length; }
  function mark(id) { var r = readMap(); r[id] = 1; try { localStorage.setItem(READ_KEY, JSON.stringify(r)); } catch (e) {} }
  function markAll(portal, who) { all(portal, who).forEach(function (m) { mark(m.id); }); }

  root.MH = { all: all, list: list, count: count, mark: mark, markAll: markAll, isRead: isRead };
})(window);
