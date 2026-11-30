#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""本地保存服务：静态文件服务 + POST /api/save 把图谱数据写回项目原 html 文件。

用法：
    python3 tools/serve_graph.py 8765
    # 浏览器打开 http://localhost:8765/docs/教学闭环概念关系图-分层版.html
    # 页面点「保存到项目文件」→ 数据直接写回 docs/ 下的原 html（数据区被替换）

只绑定本机（localhost），仅供本机开发使用。
"""
import json
import re
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # 项目根
TARGET = ROOT / 'docs' / '教学闭环概念关系图-分层版.html'   # 写回目标

def replace_section(src, name, content):
    """替换 /* __NAME_DATA__ */ ... /* __NAME_DATA_END__ */ 之间的内容"""
    start = '/* __%s_DATA__ */' % name
    end = '/* __%s_DATA_END__ */' % name
    i = src.find(start)
    j = src.find(end, i)
    if i < 0 or j < 0:
        raise ValueError('data section %s not found in %s' % (name, TARGET.name))
    return src[:i + len(start)] + '\n' + content + '\n' + src[j:]

def save_data(payload):
    """payload: {nodes:[{id,label,d,layer,note,attrs,x,y,pinned}], edges:[{s,t,r,k,note,pending}], domains:{k:{label,color,fill,cx,cy}}}"""
    src = TARGET.read_text(encoding='utf-8')
    # DOMAINS
    doms = payload.get('domains') or {}
    dom_lines = []
    for k, d in doms.items():
        dom_lines.append("  %s: { label:'%s', color:'%s', fill:'%s', cx:%r, cy:%r }" % (
            k, d.get('label', k), d.get('color', '#64748B'), d.get('fill', '#F1F5F9'),
            round(float(d.get('cx', 850)), 3), round(float(d.get('cy', 700)), 3)))
    dom_src = 'const DOMAINS = {\n' + ',\n'.join(dom_lines) + '\n};'
    src = replace_section(src, 'DOMAINS', dom_src)
    # NODES
    nodes = payload.get('nodes') or []
    node_src = '[' + ',\n'.join(
        json.dumps([n.get('id'), n.get('label'), n.get('d'), n.get('note', ''),
                    [[a.get('k', ''), a.get('v', '')] for a in (n.get('attrs') or [])],
                    [round(n.get('x', 0)), round(n.get('y', 0)), 1 if n.get('pinned') else 0],
                    n.get('layer', '结构层')], ensure_ascii=False)
        for n in nodes) + ']'
    src = replace_section(src, 'NODES', node_src)
    # EDGES
    edges = payload.get('edges') or []
    edge_src = '[' + ',\n'.join(
        json.dumps([e.get('s'), e.get('t'), e.get('r'), e.get('k'),
                    e.get('note', ''), 1 if e.get('pending') else 0], ensure_ascii=False)
        for e in edges) + ']'
    src = replace_section(src, 'EDGES', edge_src)
    TARGET.write_text(src, encoding='utf-8')
    return {'ok': True, 'file': str(TARGET), 'nodes': len(nodes), 'edges': len(edges)}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        if self.path.rstrip('/') != '/api/save':
            self.send_error(404, 'not found'); return
        try:
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode('utf-8')
            result = save_data(json.loads(body))
            out = json.dumps(result, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Length', str(len(out)))
            self.end_headers()
            self.wfile.write(out)
        except Exception as e:
            out = json.dumps({'ok': False, 'error': str(e)}, ensure_ascii=False).encode('utf-8')
            self.send_response(500)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(out)))
            self.end_headers()
            self.wfile.write(out)

    def log_message(self, fmt, *args):
        sys.stderr.write('[serve] %s\n' % (fmt % args))

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    print('静态目录:', ROOT)
    print('保存目标:', TARGET)
    print('服务地址: http://localhost:%d/docs/教学闭环概念关系图-分层版.html' % port)
    HTTPServer(('127.0.0.1', port), Handler).serve_forever()
