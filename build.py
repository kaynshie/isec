#!/usr/bin/env python3
"""index.html이 불러오는 CSS·JS를 한 파일로 합쳐 dist/index.html을 만들어요.
   (게시용 단일 파일. 원본 소스는 그대로 두고, 빌드 도구 없이 파이썬만 있으면 돼요.)
   사용법: python3 build.py"""
import re, pathlib

root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')

def css(m):
    return '<style>\n' + (root / m.group(1)).read_text(encoding='utf-8') + '\n</style>'

def js(m):
    src = (root / m.group(1)).read_text(encoding='utf-8')
    # 인라인 스크립트 안에서 HTML 파서가 스크립트를 끝내지 않도록 막아요.
    src = src.replace('</script', '<\\/script').replace('<!--', '<\\!--')
    return '<script>\n' + src + '\n</script>'

html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, html)
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
html = re.sub(r'\n<!-- 불러오는 순서가[^\n]*-->', '', html)
out = root / 'dist'
out.mkdir(exist_ok=True)
(out / 'index.html').write_text(html, encoding='utf-8')
print('dist/index.html', len(html.encode('utf-8')) // 1024, 'KB')
