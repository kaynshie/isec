/* helpers.js — 데이터 파일이 함께 쓰는 서식 도우미 (가장 먼저 불러와야 해요)
   본문 HTML 안에서 [[핵심어]] 로 감싼 부분은 형광펜 + '핵심어 가리기' 대상이 됩니다. */
window.ISEC = window.ISEC || { chapters: [], modules: [] };
(function (A) {
  'use strict';
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s).replace(/[&<>"']/g, c => MAP[c]);
  const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/\[\[|\]\]/g, '');
  A.esc = esc;
  A.strip = strip;
  A.H = {
    // 표: 머리글 배열, 행 배열(셀은 HTML). 휴대폰에서는 카드처럼 쌓이며 data-l 이 칸 이름이 됩니다.
    t(head, rows, cls) {
      const labels = head.map(strip);
      return '<div class="tbl"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' +
        head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + r.map((c, i) => '<td data-l="' + esc(labels[i] || '') + '"><div class="c">' + c + '</div></td>').join('') + '</tr>').join('') +
        '</tbody></table></div>';
    },
    ex: y => '<span class="ex">기출 ' + y + '</span>',
    pt: h => '<div class="call pt"><b class="call-h">기출 포인트</b><div>' + h + '</div></div>',
    tip: h => '<div class="call tip"><b class="call-h">암기 팁</b><div>' + h + '</div></div>',
    trap: h => '<div class="call trap"><b class="call-h">함정 주의</b><div>' + h + '</div></div>',
    note: h => '<div class="call note"><b class="call-h">참고</b><div>' + h + '</div></div>',
    code: (txt, label) => '<figure class="code">' + (label ? '<figcaption>' + label + '</figcaption>' : '') +
      '<pre><code>' + esc(txt) + '</code></pre></figure>',
    ul: items => '<ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul>',
    steps: items => '<ol class="steps">' + items.map(i => '<li>' + i + '</li>').join('') + '</ol>'
  };
})(window.ISEC);
