/* 知识体系导入 / 导出（原有内容保留；层级不符或存在同名内容时整批不导入） */
(function (root) {
  'use strict';

  var TYPE_LABEL = {
    root: '体系', major: '专业', category: '分类', course: '课程', task: '工作任务',
    skill: '技能', process: '流程', step: '操作步骤', standard: '标准',
    case: '案例', knowledge: '知识点'
  };
  var LABEL_TYPE = {
    '体系': 'root', '根节点': 'root', '专业': 'major', '分类': 'category', '课程分类': 'category',
    '专业大类': 'category', '课程': 'course', '工作任务': 'task', '任务': 'task',
    '技能': 'skill', '流程': 'process', '过程': 'process', '操作步骤': 'step', '步骤': 'step',
    '标准': 'standard', '规范': 'standard', '案例': 'case', '知识点': 'knowledge',
    '概念': 'knowledge', '原理': 'knowledge', '方法': 'knowledge'
  };
  var TYPE_COLOR = {
    root: '#5149e9', major: '#f59e0b', category: '#22c55e', course: '#3b82f6',
    task: '#8b5cf6', skill: '#14b8a6', process: '#06b6d4', step: '#3b82f6',
    standard: '#8b5cf6', case: '#8b5cf6', knowledge: '#8b5cf6'
  };
  // 层级从高到低：体系 > 专业 > 分类 > 课程 > 工作任务 > 技能/流程/步骤/标准/案例/知识点
  var TYPE_LEVEL = {
    root: 0, major: 1, category: 2, course: 3, task: 4,
    skill: 5, process: 5, step: 5, standard: 5, case: 5, knowledge: 5
  };
  function levelOf(type) { return TYPE_LEVEL[type] === undefined ? 5 : TYPE_LEVEL[type]; }
  function checkLevel(targetNode, incoming) {
    var min = levelOf(targetNode.type);
    for (var i = 0; i < (incoming || []).length; i++) {
      var n = incoming[i];
      if (levelOf(n.type) <= min) {
        return '无法导入：文件中的「' + n.name + '」不能放到「' + targetNode.name
          + '」下面。请改选更上层的导入位置，或调整文件开头的内容。';
      }
    }
    return '';
  }
  // 所选节点的下级已有同名节点时，整批导入失败，不做部分写入
  function checkDuplicate(targetNode, incoming) {
    var hit = '';
    (incoming || []).forEach(function (n) {
      if (hit) return;
      var name = String(n.name || '').trim();
      if (!name) return;
      var existing = (targetNode.children || []).filter(function (c) { return c.name === name; })[0];
      if (existing) hit = name;
    });
    return hit
      ? '导入失败：所选位置下已存在「' + hit + '」。请修改文件内容，或改选其它导入位置后重试。'
      : '';
  }
  var ACCEPT = '.json,.md,.markdown,.csv,.txt,.xlsx';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nowStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' '
      + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function compactDate() {
    var d = new Date();
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }
  function countNodes(n) {
    var c = 1;
    (n.children || []).forEach(function (x) { c += countNodes(x); });
    return c;
  }
  function cleanNode(n, depth) {
    var name = String((n && n.name) || '').trim();
    if (!name) return null;
    var type = n.type || (depth <= 0 ? 'root' : 'knowledge');
    var o = { name: name, type: type, color: TYPE_COLOR[type] || '#8b5cf6' };
    if (n.desc) o.desc = String(n.desc);
    if (n.children && n.children.length) {
      var kids = [];
      n.children.forEach(function (c) {
        var k = cleanNode(c, (depth || 0) + 1);
        if (k) kids.push(k);
      });
      if (kids.length) o.children = kids;
    }
    return o;
  }
  function stripLabel(name) {
    var m = /^(.*?)\s*[（(]([^（）()]+)[）)]\s*$/.exec(name);
    if (!m) return { name: name, type: '' };
    var t = LABEL_TYPE[m[2]] || '';
    return t ? { name: m[1].trim(), type: t } : { name: name, type: '' };
  }
  function labelOf(type) { return TYPE_LABEL[type] || '知识点'; }

  // ---------- 解析 ----------
  function jsonToNodes(data) {
    if (Array.isArray(data)) return data.map(function (x) { return cleanNode(x, 1); }).filter(Boolean);
    if (!data || typeof data !== 'object') return [];
    if (data.tree) return [cleanNode(data.tree, 0)].filter(Boolean);
    if (Array.isArray(data.nodes)) return data.nodes.map(function (x) { return cleanNode(x, 1); }).filter(Boolean);
    if (data.name) return [cleanNode(data, 0)].filter(Boolean);
    return [];
  }
  function parseJson(text) {
    var data = JSON.parse(text);
    var nodes = jsonToNodes(data);
    if (!nodes.length) throw new Error('文件中没有识别到可用内容，请检查文件后重试');
    var isExport = !!(data && data.format === 'ks-export-v1');
    return { nodes: nodes, containerName: isExport && data.name ? String(data.name) : '', isExport: isExport };
  }
  function parseOutline(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var roots = [], stack = [], rootDepth = null;
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      var descMatch = /^>\s*(.+)$/.exec(line);
      if (descMatch) {
        if (stack.length) {
          var last = stack[stack.length - 1].node;
          last.desc = (last.desc ? last.desc + ' ' : '') + descMatch[1].trim();
        }
        return;
      }
      var heading = /^(#{1,6})\s+(.+)$/.exec(raw);
      var depth, content;
      if (heading) {
        depth = heading[1].length - 1;
        content = heading[2].trim();
      } else {
        var m = /^(\s*)(?:[-*+]\s+)?(.+)$/.exec(raw);
        if (!m) return;
        var indent = m[1].replace(/\t/g, '  ').length;
        content = m[2].trim();
        if (/^\d+[.、)]\s*/.test(content)) content = content.replace(/^\d+[.、)]\s*/, '');
        depth = Math.floor(indent / 2) + 1;
      }
      content = content.replace(/^[-*+]\s+/, '').trim();
      if (!content) return;
      var parsed = stripLabel(content);
      var node = cleanNode({ name: parsed.name, type: parsed.type || (depth === 0 ? 'root' : 'knowledge') }, depth);
      if (!node) return;
      while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
      if (stack.length) {
        var p = stack[stack.length - 1].node;
        p.children = p.children || [];
        p.children.push(node);
      } else {
        if (rootDepth === null) rootDepth = depth;
        roots.push(node);
      }
      stack.push({ depth: depth, node: node });
    });
    if (!roots.length) throw new Error('没有识别到可用内容，请检查文件是否有层级内容，或改用本平台导出的文件');
    // 本平台导出的 Markdown 以 "# 体系名" 开头且节点带（类型）标注
    var isExport = roots.length === 1 && rootDepth === 0 && /（[^）]+）/.test(String(text || ''));
    return {
      nodes: roots,
      containerName: isExport ? roots[0].name : '',
      isExport: isExport
    };
  }
  function parseCsv(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n').filter(function (x) { return x.trim(); });
    if (!lines.length) throw new Error('文件内容为空，请检查后重试');
    var sep = lines[0].indexOf('\t') >= 0 ? '\t' : ',';
    function cells(line) {
      var out = [], cur = '', quoted = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line[i];
        if (ch === '"') { quoted = !quoted; continue; }
        if (ch === sep && !quoted) { out.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      out.push(cur.trim());
      return out;
    }
    var head = cells(lines[0]).map(function (x) { return x.replace(/^\ufeff/, ''); });
    function col(aliases) {
      for (var i = 0; i < head.length; i++) {
        if (aliases.indexOf(head[i]) >= 0) return i;
      }
      return -1;
    }
    var iName = col(['名称', '节点名称', 'name', '知识点']);
    var iPath = col(['层级路径', '路径', 'path']);
    var iParent = col(['父级', '父级名称', 'parent']);
    var iType = col(['类型', '节点类型', 'type']);
    var iDesc = col(['描述', '说明', 'desc']);
    var hasHead = iName >= 0 || iPath >= 0;
    if (!hasHead) { iName = 0; iType = 1; iParent = 2; iDesc = 3; lines = lines.slice(0); }
    else lines = lines.slice(1);
    var map = {}, roots = [];
    lines.forEach(function (line) {
      var c = cells(line);
      var name = iName >= 0 ? c[iName] : '';
      var typeRaw = iType >= 0 ? c[iType] : '';
      var desc = iDesc >= 0 ? c[iDesc] : '';
      var parentName = iParent >= 0 ? c[iParent] : '';
      var path = iPath >= 0 ? c[iPath] : '';
      var parts = path ? path.split(/[/>｜|]/).map(function (x) { return x.trim(); }).filter(Boolean) : [];
      if (parts.length) name = parts[parts.length - 1];
      if (!name) return;
      var parsedName = stripLabel(name);
      name = parsedName.name;
      var type = LABEL_TYPE[typeRaw] || parsedName.type || 'knowledge';
      var node = cleanNode({ name: name, type: type, desc: desc }, 1);
      if (!node) return;
      var parentKey = parts.length > 1 ? parts.slice(0, -1).join('/') : (parentName || '');
      if (parentKey && map[parentKey]) {
        map[parentKey].children = map[parentKey].children || [];
        map[parentKey].children.push(node);
      } else {
        roots.push(node);
      }
      map[(path || (parentKey ? parentKey + '/' : '') + name)] = node;
      map[name] = map[name] || node;
    });
    if (!roots.length) throw new Error('没有识别到可用内容，请检查文件内容或改用标准模板');
    return { nodes: roots, rootName: '' };
  }
  // ---------- XLSX 轻量解析（离线可用，读取第一个工作表） ----------
  function utf8(u8) { return new TextDecoder('utf-8').decode(u8); }
  function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') {
      return Promise.reject(new Error('当前浏览器不支持解析 Excel，请另存为 CSV / Markdown / JSON 后导入'));
    }
    var ds = new DecompressionStream('deflate-raw');
    var writer = ds.writable.getWriter();
    writer.write(u8); writer.close();
    return new Response(ds.readable).arrayBuffer().then(function (buf) { return utf8(new Uint8Array(buf)); });
  }
  function openZip(buf) {
    var bytes = new Uint8Array(buf), view = new DataView(buf), eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('无法读取这个 Excel 文件，请确认文件未损坏，或另存为 .xlsx 后重试');
    var count = view.getUint16(eocd + 10, true), p = view.getUint32(eocd + 16, true), entries = {};
    for (var k = 0; k < count; k++) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      var method = view.getUint16(p + 10, true), csize = view.getUint32(p + 20, true);
      var fnLen = view.getUint16(p + 28, true), exLen = view.getUint16(p + 30, true);
      var cmLen = view.getUint16(p + 32, true), locOff = view.getUint32(p + 42, true);
      entries[utf8(bytes.subarray(p + 46, p + 46 + fnLen))] = { method: method, csize: csize, locOff: locOff };
      p += 46 + fnLen + exLen + cmLen;
    }
    return { bytes: bytes, view: view, entries: entries };
  }
  function readZip(zip, name) {
    var e = zip.entries[name];
    if (!e) return Promise.resolve(null);
    var p = e.locOff, fnLen = zip.view.getUint16(p + 26, true), exLen = zip.view.getUint16(p + 28, true);
    var raw = zip.bytes.subarray(p + 30 + fnLen + exLen, p + 30 + fnLen + exLen + e.csize);
    if (e.method === 0) return Promise.resolve(utf8(raw));
    if (e.method === 8) return inflateRaw(raw);
    return Promise.reject(new Error('无法读取这个 Excel 文件，请另存为 .xlsx 后重试'));
  }
  function xlsxShared(xml) {
    if (!xml) return [];
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    return Array.prototype.map.call(doc.getElementsByTagNameNS('*', 'si'), function (si) {
      var ts = si.getElementsByTagNameNS('*', 't'), s = '';
      for (var i = 0; i < ts.length; i++) s += ts[i].textContent || '';
      return s;
    });
  }
  function xlsxRows(xml, ss) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    return Array.prototype.map.call(doc.getElementsByTagNameNS('*', 'row'), function (row) {
      var cells = [];
      Array.prototype.forEach.call(row.getElementsByTagNameNS('*', 'c'), function (c) {
        var ref = c.getAttribute('r') || '', col = 0;
        for (var i = 0; i < ref.length; i++) {
          var n = ref.charCodeAt(i) - 64;
          if (n >= 1 && n <= 26) col = col * 26 + n; else break;
        }
        if (!col) col = cells.length + 1;
        var t = c.getAttribute('t'), val = '';
        if (t === 'inlineStr') {
          var ts = c.getElementsByTagNameNS('*', 't');
          for (var j = 0; j < ts.length; j++) val += ts[j].textContent || '';
        } else {
          var v = c.getElementsByTagNameNS('*', 'v')[0];
          val = v ? (v.textContent || '') : '';
          if (t === 's') val = ss[parseInt(val, 10)] || '';
        }
        cells[col - 1] = val;
      });
      return cells;
    });
  }
  function csvCell(s) {
    s = s == null ? '' : String(s);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function parseXlsx(buf) {
    var zip = openZip(buf);
    var sheets = Object.keys(zip.entries).filter(function (n) { return /^xl\/worksheets\/[^/]+\.xml$/.test(n); })
      .sort(function (a, b) {
        var x = /sheet(\d+)\.xml$/.exec(a), y = /sheet(\d+)\.xml$/.exec(b);
        return (x ? +x[1] : 999) - (y ? +y[1] : 999);
      });
    if (!sheets.length) return Promise.reject(new Error('无法读取这个 Excel 文件，请确认文件中包含内容'));
    return Promise.all([readZip(zip, 'xl/sharedStrings.xml'), readZip(zip, sheets[0])])
      .then(function (res) {
        var rows = xlsxRows(res[1] || '', xlsxShared(res[0]));
        var text = rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n');
        return parseCsv(text);
      });
  }
  function parseContent(fileName, content) {
    var ext = (fileName.split('.').pop() || '').toLowerCase();
    if (ext === 'xlsx') return parseXlsx(content);
    if (ext === 'json') return parseJson(content);
    if (ext === 'csv') return parseCsv(content);
    if (ext === 'md' || ext === 'markdown' || ext === 'txt') return parseOutline(content);
    if (ext === 'xls') throw new Error('暂不支持旧版 .xls，请另存为 .xlsx 后导入');
    throw new Error('暂不支持 .' + ext + ' 导入，请选择 JSON / Excel (.xlsx) / Markdown / CSV / TXT 文件');
  }

  // 去掉本平台导出文件的「体系名」外壳；若根节点与当前导入位置同名，则展开其子节点做增量对比
  function unwrapForTarget(parsed, targetName) {
    var nodes = (parsed.nodes || []).slice();
    if (parsed.isExport && parsed.containerName && nodes.length === 1 && nodes[0].name === parsed.containerName) {
      nodes = nodes[0].children || [];
    }
    while (nodes.length === 1 && nodes[0].name === targetName && nodes[0].children) {
      nodes = nodes[0].children;
    }
    return nodes;
  }

  // ---------- 差异对比与写入 ----------
  function buildDiff(attachParent, incoming, parentRow, path) {
    var rows = [];
    (incoming || []).forEach(function (n) {
      var name = String(n.name || '').trim();
      if (!name) return;
      var existing = attachParent ? (attachParent.children || []).filter(function (c) { return c.name === name; })[0] : null;
      // 下级已有同名节点直接跳过，不覆盖、不另建；其子节点可继续向下比对
      var status = existing ? 'same' : 'new';
      var action = existing ? 'skip' : 'import';
      var p = path ? path + ' / ' + name : name;
      var row = {
        name: name, node: n, existing: existing, status: status, action: action,
        parentRow: parentRow, path: p, depth: parentRow ? parentRow.depth + 1 : 1, _attach: null
      };
      rows.push(row);
      if (n.children && n.children.length) {
        rows = rows.concat(buildDiff(existing, n.children, row, p));
      }
    });
    return rows;
  }
  function applyDiff(rootParent, rows, meta) {
    var batch = 'IMP-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    var added = 0, updated = 0, skipped = 0;
    rows.forEach(function (r) {
      if (r.parentRow && !r.parentRow._attach) return; // 父节点未导入，子级级联跳过
      var dest = r.parentRow ? r.parentRow._attach : rootParent;
      if (!dest) return;
      if (r.status === 'new') {
        if (r.action !== 'import') { skipped++; return; }
        var created = cleanNode(r.node, r.depth);
        created.expanded = true;
        created._import = { batch: batch, file: meta.file, at: meta.at, by: meta.by };
        dest.children = dest.children || [];
        dest.children.push(created);
        r._attach = created;
        added++;
      } else if (r.status === 'conflict') {
        if (r.action === 'asnew') {
          var extra = cleanNode(r.node, r.depth);
          extra.expanded = true;
          extra._import = { batch: batch, file: meta.file, at: meta.at, by: meta.by };
          dest.children = dest.children || [];
          dest.children.push(extra);
          r._attach = extra;
          added++;
        } else if (r.action === 'update') {
          var before = { type: r.existing.type, desc: r.existing.desc };
          if (r.node.type) r.existing.type = r.node.type;
          if (r.node.desc !== undefined) r.existing.desc = r.node.desc;
          r.existing._importUpdate = { batch: batch, file: meta.file, at: meta.at, by: meta.by, before: before };
          r._attach = r.existing;
          updated++;
        } else { skipped++; r._attach = r.existing; }
      } else { skipped++; r._attach = r.existing; }
    });
    return { batch: batch, added: added, updated: updated, skipped: skipped };
  }
  function undoBatch(tree, system, batchId) {
    var removed = 0, reverted = 0;
    (function walk(n) {
      if (n.children && n.children.length) {
        n.children = n.children.filter(function (c) {
          if (c._import && c._import.batch === batchId) { removed++; return false; }
          return true;
        });
      }
      if (n._importUpdate && n._importUpdate.batch === batchId) {
        var b = n._importUpdate.before;
        n.type = b.type;
        if (b.desc === undefined) delete n.desc; else n.desc = b.desc;
        delete n._importUpdate;
        reverted++;
      }
      (n.children || []).forEach(walk);
    })(tree);
    if (system && system.importLogs) {
      system.importLogs = system.importLogs.filter(function (x) { return x.id !== batchId; });
    }
    return { removed: removed, reverted: reverted };
  }

  // ---------- 导出 ----------
  function exportJson(system, tree) {
    return JSON.stringify({
      format: 'ks-export-v1',
      name: system.name,
      exportedAt: nowStr(),
      nodeCount: countNodes(tree),
      tree: cleanNode(tree, 0)
    }, null, 2);
  }
  function exportMarkdown(system, tree) {
    var lines = ['# ' + system.name, ''];
    (function walk(n, depth) {
      var indent = new Array(Math.max(0, depth)).join('  ');
      lines.push(indent + '- ' + n.name + '（' + labelOf(n.type) + '）');
      if (n.desc) lines.push(indent + '  > ' + n.desc);
      (n.children || []).forEach(function (c) { walk(c, depth + 1); });
    })(tree, 1);
    return lines.join('\n');
  }
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 200);
  }
  function safeName(s) { return String(s || '知识体系').replace(/[\\/:*?"<>|]/g, '_').slice(0, 50); }

  // ---------- 弹窗基础 ----------
  function mount(html, narrow) {
    var mask = document.createElement('div');
    mask.className = 'ksio-mask';
    mask.innerHTML = '<div class="ksio-box' + (narrow ? ' narrow' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    function close() {
      document.removeEventListener('keydown', onKey);
      mask.remove();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    mask.addEventListener('click', function (e) { if (e.target === mask || e.target.closest('[data-ksio-x]')) close(); });
    document.body.appendChild(mask);
    return { el: mask, close: close };
  }

  function flattenTree(tree) {
    var out = [];
    (function walk(n, depth, path) {
      out.push({ node: n, depth: depth, path: path || n.name });
      (n.children || []).forEach(function (c) { walk(c, depth + 1, path + ' / ' + c.name); });
    })(tree, 0, '');
    return out;
  }

  // ---------- 导入弹窗 ----------
  function openImport(cfg) {
    var actor = cfg.actor || (root.CURRENT_USER && root.CURRENT_USER.name) || '当前用户';
    var getSystem = cfg.getSystem;
    var getTree = cfg.getTree;
    var state = { file: null, locationIdx: 0 };
    var ui = null;

    function currentSystem() { return getSystem ? getSystem() : cfg.system; }
    function currentTree() { return getTree ? getTree() : cfg.tree; }
    function doImport() {
      var errEl = ui.el.querySelector('#ksioErr');
      var btn = ui.el.querySelector('#ksioDo');
      var file = state.file;
      if (!file) return;
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ACCEPT.indexOf('.' + ext) < 0) {
        errEl.textContent = ext === 'xls'
          ? '暂不支持旧版 .xls，请另存为 .xlsx 后导入'
          : '暂不支持 .' + ext + ' 导入，请选择 JSON / Excel (.xlsx) / Markdown / CSV / TXT 文件';
        return;
      }
      errEl.textContent = '';
      btn.disabled = true;
      var reader = new FileReader();
      reader.onerror = function () { errEl.textContent = '读取文件失败，请重试'; btn.disabled = false; };
      reader.onload = function () {
        Promise.resolve().then(function () {
          return parseContent(file.name, reader.result);
        }).then(function (parsed) {
          var sys = currentSystem(), tree = currentTree();
          var flat = flattenTree(tree);
          var target = flat[state.locationIdx] || flat[0];
          var incoming = unwrapForTarget(parsed, target.node.name);
          var levelErr = checkLevel(target.node, incoming);
          if (levelErr) { errEl.textContent = levelErr; btn.disabled = false; return; }
          var dupErr = checkDuplicate(target.node, incoming);
          if (dupErr) { errEl.textContent = dupErr; btn.disabled = false; return; }
          var rows = buildDiff(target.node, incoming, null, '');
          var meta = { file: file.name, at: nowStr(), by: actor };
          var res = applyDiff(target.node, rows, meta);
          if (!res.added && !res.updated) {
            errEl.textContent = '文件中没有可导入的内容，请检查文件后重试。';
            btn.disabled = false;
            return;
          }
          sys.importLogs = sys.importLogs || [];
          sys.importLogs.push({
            id: res.batch, file: meta.file, at: meta.at, by: meta.by,
            added: res.added, updated: res.updated, skipped: res.skipped,
            target: target.path
          });
          sys.updatedAt = meta.at;
          if (cfg.onSave) cfg.onSave();
          if (cfg.onChange) cfg.onChange();
          showResult(res);
        }).catch(function (ex) {
          errEl.textContent = ex.message || '文件解析失败，请检查格式后重试';
          btn.disabled = false;
        });
      };
      if (ext === 'xlsx') reader.readAsArrayBuffer(file);
      else reader.readAsText(file, 'utf-8');
    }
    function refresh() {
      var sys = currentSystem();
      if (ui) ui.close();
      var flat = flattenTree(currentTree());
      if (state.locationIdx >= flat.length) state.locationIdx = 0;
      var opts = flat.map(function (x, i) {
        return '<option value="' + i + '"' + (i === state.locationIdx ? ' selected' : '')
          + '>' + new Array(x.depth + 1).join('　') + esc(x.node.name)
          + '（' + labelOf(x.node.type) + '）</option>';
      }).join('');
      var linked = cfg.linkedCount ? cfg.linkedCount() : 0;
      var impact = (linked > 0)
        ? '<div class="ksio-warn">该体系已关联 ' + linked + ' 门教务课程。本次仅追加新增内容，不覆盖原有节点，不影响现有课程关联与历史评价。</div>'
        : '';
      var html = '<div class="ksio-head"><div><h2>导入文件 · ' + esc(sys ? sys.name : '知识体系') + '</h2>'
        + '<p>先选择要导入到哪个节点下，再上传文件；原有内容会全部保留，只补充新内容。</p></div>'
        + '<button type="button" class="ksio-x" data-ksio-x aria-label="关闭">×</button></div>'
        + '<div class="ksio-body">'
        + impact
        + '<label class="ksio-field"><span>导入位置（追加到该节点下）</span><select id="ksioLoc">' + opts + '</select>'
        + '<span class="ksio-hint">默认导入到体系根节点；也可以选某门课程或某个任务，只给它补充下级内容。</span></label>'
        + '<div class="ksio-drop" id="ksioDrop"><input type="file" id="ksioFile" accept="' + ACCEPT + '" />'
        + '<span class="up">⇧</span><span class="main" id="ksioFileName">'
        + (state.file ? esc(state.file.name) : '点击选择或拖拽文件到此处') + '</span>'
        + '<span class="sub">支持本平台导出的 JSON，以及 Excel (.xlsx) / Markdown / CSV / TXT 层级大纲<br />PDF / Word 正式版支持解析；.xls 请另存为 .xlsx</span></div>'
        + '<div class="ksio-err" id="ksioErr"></div>'
        + '</div><div class="ksio-foot">'
        + '<button type="button" class="ksio-btn" data-ksio-x>取消</button>'
        + '<button type="button" class="ksio-btn pri" id="ksioDo"' + (state.file ? '' : ' disabled') + '>导入</button></div>';
      ui = mount(html, false);
      var sel = ui.el.querySelector('#ksioLoc');
      var fileInput = ui.el.querySelector('#ksioFile');
      var errEl = ui.el.querySelector('#ksioErr');
      var doBtn = ui.el.querySelector('#ksioDo');
      sel.addEventListener('change', function () {
        state.locationIdx = +sel.value;
        errEl.textContent = '';
      });
      function pickFile(f) {
        state.file = f || null;
        errEl.textContent = '';
        ui.el.querySelector('#ksioFileName').textContent = state.file ? state.file.name : '点击选择或拖拽文件到此处';
        doBtn.disabled = !state.file;
      }
      fileInput.addEventListener('change', function () { pickFile(fileInput.files && fileInput.files[0]); });
      var drop = ui.el.querySelector('#ksioDrop');
      drop.addEventListener('click', function () { fileInput.click(); });
      drop.addEventListener('dragover', function (e) { e.preventDefault(); });
      drop.addEventListener('drop', function (e) {
        e.preventDefault();
        pickFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
      });
      doBtn.addEventListener('click', doImport);
    }

    function showResult(res) {
      ui.close();
      cfg.toast('导入完成：新增 ' + res.added + ' 条');
    }

    refresh();
  }

  // ---------- 导出弹窗 ----------
  function openExport(cfg) {
    var sys = cfg.system, tree = cfg.tree;
    var format = 'json';
    var ui = mount('<div class="ksio-head"><div><h2>导出知识体系 · ' + esc(sys.name) + '</h2>'
      + '<p>当前共 ' + countNodes(tree) + ' 个节点，可导出后留档或再导入到其他体系。</p></div>'
      + '<button type="button" class="ksio-x" data-ksio-x aria-label="关闭">×</button></div>'
      + '<div class="ksio-body"><div class="ksio-radio">'
      + '<label class="active" data-fmt="json"><input type="radio" name="ksioFmt" value="json" checked />JSON 完整结构'
      + '<small>保留层级、类型与描述，可无损再导入本平台</small></label>'
      + '<label data-fmt="md"><input type="radio" name="ksioFmt" value="md" />Markdown 层级大纲'
      + '<small>便于阅读与手工编辑，也可作为导入文件</small></label></div>'
      + '<div class="ksio-note">导出内容仅包含体系节点，不包含课程关联、权限与评价记录；导入时只补充新内容，不会覆盖原有内容。</div></div>'
      + '<div class="ksio-foot"><button type="button" class="ksio-btn" data-ksio-x>取消</button>'
      + '<button type="button" class="ksio-btn pri" id="ksioExport">导出文件</button></div>', true);
    ui.el.querySelectorAll('[data-fmt]').forEach(function (lb) {
      lb.addEventListener('click', function () {
        format = lb.getAttribute('data-fmt');
        ui.el.querySelectorAll('[data-fmt]').forEach(function (x) { x.classList.toggle('active', x === lb); });
        ui.el.querySelector('input[value="' + format + '"]').checked = true;
      });
    });
    ui.el.querySelector('#ksioExport').addEventListener('click', function () {
      var isJson = format === 'json';
      var text = isJson ? exportJson(sys, tree) : exportMarkdown(sys, tree);
      var fn = safeName(sys.name) + '-' + compactDate() + (isJson ? '.json' : '.md');
      download(fn, text, isJson ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8');
      ui.close();
      cfg.toast('已导出 ' + fn + '（' + countNodes(tree) + ' 个节点）');
    });
  }

  root.KsIO = {
    openImport: openImport,
    openExport: openExport,
    parseContent: parseContent,
    unwrapForTarget: unwrapForTarget,
    buildDiff: buildDiff,
    applyDiff: applyDiff,
    undoBatch: undoBatch,
    exportJson: exportJson,
    exportMarkdown: exportMarkdown,
    countNodes: countNodes
  };
})(window);
