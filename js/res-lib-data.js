/* 资源库共享数据（2026-12-29）
 * 资源库管理（resource-lib.html）与教师端（teacher-tasks.html）共用这一份，
 * 避免两边各造一批资源 —— 老师端推荐的资源必须能追到资源库里的某一条记录。
 * 只放静态目录/模板 + 资源台账；各页面的状态（上下架、共享范围、接入知识库）仍由各页面自己维护。
 */
(function (root) {
  'use strict';

  /* 电子教材目录：上传后自动识别（演示用固定章节模板） */
  var TB_TOUR = [
    { ch: '第一章 旅游概述', secs: ['第一节 旅游的概念与特征', '第二节 旅游的类型', '第三节 旅游发展简史'] },
    { ch: '第二章 旅游者', secs: ['第一节 旅游者的定义与条件', '第二节 旅游者的行为特征'] },
    { ch: '第三章 旅游资源', secs: ['第一节 旅游资源的分类', '第二节 旅游资源的评价', '第三节 旅游资源开发与保护'] },
    { ch: '第四章 旅游业', secs: ['第一节 旅行社', '第二节 旅游饭店', '第三节 旅游交通'] },
    { ch: '第五章 旅游市场与影响', secs: ['第一节 旅游市场', '第二节 旅游的影响'] }
  ];
  function tbTpl(course) {
    if (course === '旅游学概论') return TB_TOUR;
    if (course === '旅行策划') return [
      { ch: '第一章 旅行产品认知', secs: ['第一节 旅行产品类型', '第二节 旅行市场与客户'] },
      { ch: '第二章 需求调研与分析', secs: ['第一节 客户需求访谈', '第二节 需求整理与画像', '第三节 竞品与资源分析'] },
      { ch: '第三章 行程与报价设计', secs: ['第一节 行程编排', '第二节 成本核算与报价'] },
      { ch: '第四章 方案呈现与落地', secs: ['第一节 方案撰写与呈现', '第二节 执行与风险预案'] }
    ];
    return [
      { ch: '第一章 课程导论', secs: ['第一节 课程定位与目标', '第二节 学习方法与要求'] },
      { ch: '第二章 基础知识', secs: ['第一节 核心概念', '第二节 基础原理', '第三节 典型案例'] },
      { ch: '第三章 实务操作', secs: ['第一节 流程与规范', '第二节 常见问题处理'] },
      { ch: '第四章 综合应用', secs: ['第一节 场景演练', '第二节 总结与提升'] }
    ];
  }

  /* 资源台账：类型 / 来源 / 归属人 / 共享范围 / 状态 / 关联知识点数 */
  var RES = [
    { id: 'R001', name: '《太和殿的建筑特色》课件.pptx', size: '12.4 MB', type: '课件', src: 'AI 生成', course: '古建筑鉴赏', major: '旅游管理', kp: 4, st: '已发布', owner: '王芳', up: '2026-12-20 10:24', ver: 'v3', scope: '校本可见' },
    { id: 'R002', name: '《太和殿的建筑特色》教案.docx', size: '236 KB', type: '教案', src: 'AI 生成', course: '古建筑鉴赏', major: '旅游管理', kp: 2, st: '已发布', owner: '王芳', up: '2026-12-20 10:22', ver: 'v2', scope: '校本可见' },
    { id: 'R003', name: '太和殿建筑构件示意图（3 张）', size: '5.6 MB', type: '图片素材', src: 'AI 生成', course: '古建筑鉴赏', major: '旅游管理', kp: 4, st: '已发布', owner: '王芳', up: '2026-12-20 10:25', ver: 'v1', scope: '校本可见' },
    { id: 'R004', name: '故宫中轴线讲解视频.mp4', size: '86.2 MB', type: '视频素材', src: 'AI 生成', course: '古建筑鉴赏', major: '旅游管理', kp: 3, st: '已下架', owner: '王芳', up: '2026-12-19 16:40', ver: 'v1', scope: '校本可见', note: '画面字幕有误，待修正后重新发布' },
    { id: 'R005', name: '导游投诉处理情景模拟.html', size: '1.2 MB', type: '情景互动游戏', src: 'AI 生成', course: '导游实务', major: '旅游管理', kp: 5, st: '已发布', owner: '李明', up: '2026-12-18 09:10', ver: 'v2', scope: '校本可见' },
    { id: 'R006', name: '旅游学概论（第 3 版）.pdf', size: '48.0 MB', type: '教材', src: '学校上传', course: '旅游学概论', major: '旅游管理', kp: 12, st: '已发布', owner: '教务处', up: '2026-12-15 14:05', ver: '第 3 版', scope: '校本可见', sys: '导游',
      book: { parsed: true, share: '全校老师', stu: true, toc: TB_TOUR, map: 'confirmed' }, kb: { status: 'done', refs: 2, hasData: true, lib: 'KB004' } },
    { id: 'R007', name: '酒店前厅服务流程.png', size: '2.1 MB', type: '图片素材', src: '老师上传', course: '前厅服务与管理', major: '酒店管理', kp: 0, st: '草稿', owner: '张丽', up: '2026-12-14 17:32', ver: 'v1', scope: '仅自己' },
    { id: 'R008', name: '教案模板（标准版）.docx', size: '68 KB', type: '模板', tplType: '教案模板', src: '学校上传', course: '通用', major: '—', kp: 0, st: '已发布', owner: '教务处', up: '2026-12-10 11:00', ver: 'v2', scope: '校本可见', share: '全校老师', uses: 36 },
    { id: 'R009', name: '景区突发事件应急处置.pptx', size: '8.7 MB', type: '课件', src: '老师上传', course: '景区开发与管理', major: '旅游管理', kp: 3, st: '已发布', owner: '李明', up: '2026-12-09 15:48', ver: 'v1', scope: '校本可见' },
    { id: 'R010', name: '导游词撰写要点.docx', size: '104 KB', type: '教案', src: 'AI 生成', course: '导游实务', major: '旅游管理', kp: 2, st: '草稿', owner: '李明', up: '2026-12-08 08:50', ver: 'v1', scope: '仅自己' },
    { id: 'R011', name: '旅行策划实务（第 2 版）.pdf', size: '36.2 MB', type: '教材', src: '学校上传', course: '旅行策划', major: '旅游管理', kp: 9, st: '已发布', owner: '教务处', up: '2026-12-12 09:30', ver: '第 2 版', scope: '校本可见', sys: '旅行社经营与管理',
      book: { parsed: true, share: '全校老师', stu: true, toc: tbTpl('旅行策划'), map: 'confirmed' }, kb: { status: 'none' } },
    { id: 'R017', name: '导游实务（第 2 版）.pdf', size: '52.4 MB', type: '教材', src: '学校上传', course: '导游实务', major: '旅游管理', kp: 8, st: '已发布', owner: '教务处', up: '2026-12-18 10:12', ver: '第 2 版', scope: '校本可见', sys: '导游',
      book: { parsed: true, share: '全校老师', stu: false, toc: tbTpl('导游实务'), map: 'confirmed' }, kb: { status: 'failed', reason: '扫描件未开启 OCR，无法识别文字', lib: 'KB005' } },
    { id: 'R018', name: '前厅服务与管理（第 2 版）.pdf', size: '41.8 MB', type: '教材', src: '学校上传', course: '前厅服务与管理', major: '酒店管理', kp: 7, st: '已发布', owner: '教务处', up: '2026-12-16 15:40', ver: '第 2 版', scope: '校本可见', sys: '酒店管理',
      book: { parsed: true, share: '全校老师', stu: true, toc: tbTpl('前厅服务与管理'), map: 'draft' }, kb: { status: 'none' } },
    { id: 'R012', name: '《旅游政策与法规》校级精品课件.pptx', size: '18.6 MB', type: '课件', src: '学校上传', course: '旅游政策与法规', major: '旅游管理', kp: 6, st: '已发布', owner: '教务处', up: '2026-12-11 15:20', ver: 'v2', scope: '校本可见' },
    { id: 'R013', name: '《导游实务》校级示范教案.docx', size: '312 KB', type: '教案', src: '学校上传', course: '导游实务', major: '旅游管理', kp: 4, st: '已发布', owner: '教务处', up: '2026-12-11 15:10', ver: 'v1', scope: '校本可见' },
    { id: 'R014', name: '《旅行策划》课件模板.pptx', size: '3.8 MB', type: '模板', tplType: '课件模板', src: '学校上传', course: '旅行策划', major: '旅游管理', kp: 0, st: '已发布', owner: '教务处', up: '2026-12-26 10:20', ver: 'v2', scope: '校本可见', share: '全校老师', uses: 18 },
    { id: 'R015', name: '《导游实务》情境教案模板.docx', size: '96 KB', type: '模板', tplType: '教案模板', src: '老师上传', course: '导游实务', major: '旅游管理', kp: 0, st: '已发布', owner: '李明', up: '2026-12-24 16:35', ver: 'v1', scope: '校本可见', share: '全校老师', uses: 9 },
    { id: 'R016', name: '《前厅服务与管理》课件模板.pptx', size: '4.2 MB', type: '模板', tplType: '课件模板', src: '学校上传', course: '前厅服务与管理', major: '酒店管理', kp: 0, st: '草稿', owner: '教务处', up: '2026-12-21 09:15', ver: 'v1', scope: '校本可见', share: '全校老师', uses: 0 },
    /* 与教师端开课课程对齐的教学资源（2026-12-29）：备课资源推荐只能从资源库里取，所以这些课程必须在库里有资源 */
    { id: 'R019', name: '《旅行策划》行程编排课件.pptx', size: '9.8 MB', type: '课件', src: 'AI 生成', course: '旅行策划', major: '旅游管理', kp: 5, st: '已发布', owner: '王芳', up: '2026-12-27 09:40', ver: 'v2', scope: '校本可见' },
    { id: 'R020', name: '旅行产品需求访谈提纲.docx', size: '88 KB', type: '教案', src: '老师上传', course: '旅行策划', major: '旅游管理', kp: 3, st: '已发布', owner: '王芳', up: '2026-12-27 09:52', ver: 'v1', scope: '校本可见' },
    { id: 'R021', name: '旅游学概论·旅游资源分类讲解.pptx', size: '7.6 MB', type: '课件', src: 'AI 生成', course: '旅游学概论', major: '旅游管理', kp: 4, st: '已发布', owner: '王芳', up: '2026-12-22 14:18', ver: 'v2', scope: '校本可见' },
    { id: 'R022', name: '旅游学概论·旅游者行为案例集.docx', size: '126 KB', type: '教案', src: 'AI 生成', course: '旅游学概论', major: '旅游管理', kp: 3, st: '已发布', owner: '王芳', up: '2026-12-22 14:26', ver: 'v1', scope: '校本可见' },
    { id: 'R023', name: '《导游业务》旅行社业务流程课件.pptx', size: '11.2 MB', type: '课件', src: '学校上传', course: '导游业务', major: '旅游管理', kp: 6, st: '已发布', owner: '教务处', up: '2026-12-23 10:05', ver: 'v1', scope: '校本可见' },
    { id: 'R024', name: '导游业务·旅游市场分析素材（图 4 张）', size: '3.4 MB', type: '图片素材', src: 'AI 生成', course: '导游业务', major: '旅游管理', kp: 2, st: '已发布', owner: '李明', up: '2026-12-23 10:12', ver: 'v1', scope: '校本可见' }
  ];

  /* 老师可见的资源库资源（2026-12-29）：已发布 + 共享范围不是「仅自己」；模板与教材不进上课资源 */
  function visibleLib() {
    return RES.filter(function (r) {
      return r.st === '已发布' && r.scope !== '仅自己' && r.type !== '模板' && r.type !== '教材';
    });
  }

  root.ResLibData = { TB_TOUR: TB_TOUR, tbTpl: tbTpl, RES: RES, visibleLib: visibleLib };
})(window);
