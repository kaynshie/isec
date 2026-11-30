/* 우선순위 학습 ②~⑤ : 헷갈리는 짝 비교 · 리눅스 직접 실행 · 기본서 미출제 단원 · OWASP 2017·2021·2025 비교
   ① 기출 실전은 다음 단계에서 추가할 예정이라 여기엔 없어요. */
{
const H = ISEC.H;

/* ───────────────────────── ② 헷갈리는 짝 ───────────────────────── */
ISEC.modules.push({
id: 'pairs', no: '②', title: '헷갈리는 짝 비교', short: '헷갈리는 짝 비교',
lead: '출제자가 보기를 바꿔치기할 때 쓰는 짝들을 한 표에 모았어요. 2024년의 포맷 스트링 설명이 2026년에 버퍼 오버플로의 오답이 된 것처럼, 짝을 구별하는 힘이 조합형 문제의 점수를 좌우해요.',
sections: [
{ id: 'p1', title: '버퍼 오버플로 · 포맷 스트링 · 레이스 컨디션', html: `
${H.t(['구분', '버퍼 오버플로', '포맷 스트링', '레이스 컨디션'], [
  ['원인', '데이터 [[길이]]에 대한 불명확한 정의', '데이터 [[형태(타입)]]에 대한 불명확한 정의', '실행 [[순서·타이밍]]의 틈'],
  ['공격 방법', '버퍼를 넘치게 해 반환 주소를 덮어씀', 'printf(buf)에 %x(읽기), %n(쓰기)를 넣음', '임시 파일을 같은 이름의 심볼릭 링크로 바꿔치기'],
  ['대응', '스택 가드, 스택 실드, ASLR, NX, 안전한 함수', 'printf("%s", buf)처럼 서식 지정', 'mkstemp·O_EXCL, 링크 확인, SetUID 제거'],
  ['기출', "'20 '22 '26", "'24", "'20 '25"]
])}
${H.tip('"길이는 버퍼, 형태는 포맷." 2026년 문 14의 정답 보기(틀린 설명)가 바로 이 바꿔치기였어요.')}
` },
{ id: 'p2', title: '스택 가드 · 스택 실드 · NX · ASLR', html: `
${H.t(['기법', '무엇을 하나', '핵심어'], [
  ['[[스택 가드]]', '반환 주소 앞에 값을 넣고 함수 끝에서 변조 확인', '[[canary]]'],
  ['[[스택 실드]]', '반환 주소를 별도 영역에 복사해 두고 함수 끝에서 비교', '[[Global RET Stack]]'],
  ['NX · DEP', '스택·힙에서 코드 실행 금지', '실행 불가 영역'],
  ['[[ASLR]]', '실행할 때마다 메모리 주소를 무작위 배치', '주소 무작위화']
])}
` },
{ id: 'p3', title: 'SetUID · SetGID · Sticky Bit', html: `
${H.t(['구분', 'SetUID', 'SetGID', 'Sticky Bit'], [
  ['숫자', '[[4000]]', '[[2000]]', '[[1000]]'],
  ['표시 위치', '소유자 실행 자리', '그룹 실행 자리', '[[기타 사용자 실행 자리]]'],
  ['표시 문자', 's (실행 권한 없으면 S)', 's (S)', 't (T)'],
  ['주로 거는 곳', '실행 파일', '실행 파일, 공유 디렉터리', '[[디렉터리]]'],
  ['효과', '실행 동안 파일 [[소유자]] 권한', '실행 동안 소유 그룹 권한 / 디렉터리 그룹 상속', '남의 파일 [[삭제·이름 변경 금지]]'],
  ['예', '/usr/bin/passwd -rwsr-xr-x', '/usr/bin/wall -rwxr-sr-x', '/tmp drwxrwxrwt']
])}
${H.trap('대문자 S·T는 "특수 권한은 있는데 그 자리의 실행 권한(x)은 없다"는 뜻이에요. <code>chmod 4644</code> → <code>-rwSr--r--</code>.')}
` },
{ id: 'p4', title: '로그인 기록 로그: utmp · wtmp · btmp · lastlog', html: `
${H.t(['로그', '기록', '형식', '확인 명령'], [
  ['[[utmp]]', '<b>현재</b> 로그인 중인 사용자', '바이너리', '[[w · who]]'],
  ['[[wtmp]]', '로그인·로그아웃·<b>재부팅</b> 이력', '바이너리', '[[last]]'],
  ['[[btmp]]', '로그인 <b>실패</b>', '바이너리', '[[lastb]]'],
  ['[[lastlog]]', '계정별 <b>가장 최근</b> 로그인', '바이너리', '[[lastlog]]'],
  ['sulog', 'su 사용 기록', '[[텍스트]]', 'cat'],
  ['pacct', '실행한 모든 명령', '바이너리', 'lastcomm']
])}
` },
{ id: 'p5', title: '/etc/passwd · /etc/shadow', html: `
${H.t(['구분', '/etc/passwd', '/etc/shadow'], [
  ['내용', '계정 정보', '암호화된 패스워드와 사용 기간 정책'],
  ['필드 수', '[[7개]]', '[[9개]]'],
  ['필드', '계정:x:UID:GID:설명:홈:셸', '계정:해시:최종변경:최소:최대:경고:[[비활성]]:[[만료일]]:예약'],
  ['권한 (KISA 권고)', 'root 소유, 644 이하', 'root 소유, [[400 이하]]'],
  ['자주 나오는 함정', 'x는 패스워드가 아님', '7번째(비활성)와 8번째(만료일) 혼동']
])}
` },
{ id: 'p6', title: '윈도 인증: LSA · SAM · SRM', html: `
${H.t(['구성 요소', '한 줄 정의', '키워드'], [
  ['[[LSA]]', '보안 서브시스템의 총괄', '로그인 검증, 접근 권한 검사, 감사 로그 [[기록]]'],
  ['[[SAM]]', '계정 데이터베이스', '사용자·그룹 계정 정보 [[DB]]'],
  ['[[SRM]]', '참조 모니터', '[[SID 부여]], 접근 허용 결정, 감사 메시지 [[생성]]']
])}
${H.tip('감사 메시지를 "생성"하는 건 SRM, 그 로그를 "기록"하는 건 LSA예요.')}
` },
{ id: 'p7', title: 'XSS · CSRF · SSRF', html: `
${H.t(['구분', 'XSS', 'CSRF', 'SSRF'], [
  ['누가 무엇을', '[[사용자 브라우저]]에서 스크립트 실행', '사용자의 권한으로 [[서버에 위조 요청]]', '[[서버가]] 공격자가 지정한 [[내부 자원]]에 요청'],
  ['피해', '쿠키·세션 탈취, 화면 변조', '원치 않는 송금·글 작성·설정 변경', '내부망·클라우드 메타데이터 노출, 접근통제 우회'],
  ['신뢰 관계', '사용자가 사이트를 믿음', '사이트가 사용자 브라우저를 믿음', '내부망이 서버를 믿음'],
  ['대응', '출력 인코딩, HttpOnly, CSP', 'CSRF 토큰, SameSite, 재인증', '요청 대상 화이트리스트, 내부 주소 차단'],
  ['OWASP 위치', '2017 A7 → 2021부터 Injection', '독립 항목 없음 (2021부터 Broken Access Control에 포함)', '2021 A10 → 2025 Broken Access Control']
])}
` },
{ id: 'p8', title: 'XSS 세 유형: Stored · Reflected · DOM', html: `
${H.t(['유형', '스크립트가 있는 곳', '성립 조건'], [
  ['[[Stored]]', '서버(게시판, DB)에 저장', '피해자가 그 글을 열기만 하면 됨'],
  ['[[Reflected]]', 'URL 파라미터 → 응답에 반사', '피해자가 공격자의 링크를 눌러야 함, 서버에 저장 안 됨'],
  ['[[DOM 기반]]', '브라우저의 자바스크립트가 DOM을 조작', '서버 응답과 무관하게 클라이언트에서 실행']
])}
` },
{ id: 'p9', title: '바이러스 · 웜 · 트로이 목마', html: `
${H.t(['구분', '바이러스', '웜', '트로이 목마'], [
  ['숙주', '[[필요]]', '[[불필요 (독립 실행)]]', '불필요 (정상 프로그램으로 위장)'],
  ['자기 복제', '함', '함', '[[하지 않음]]'],
  ['전파', '감염된 프로그램이 실행될 때', '네트워크로 [[스스로]]', '사용자가 속아서 설치'],
  ['예', 'CIH', '코드레드, 슬래머, 워너크라이', 'NetBus, Back Orifice']
])}
${H.trap('파일을 암호화해 돈을 요구하는 건 랜섬웨어, 몰래 정보를 보내는 건 스파이웨어예요(2026년 문 3).')}
` },
{ id: 'p10', title: '오용 탐지 · 이상 탐지', html: `
${H.t(['구분', '오용 탐지', '이상 탐지'], [
  ['다른 이름', '[[시그니처]]·지식·규칙 기반', '[[행위]]·통계·프로파일 기반'],
  ['비교 대상', '알려진 공격 패턴', '정상 상태(평균)'],
  ['오탐', '낮음', '높음'],
  ['제로데이', '탐지 [[못 함]]', '탐지 [[가능]]']
])}
` },
{ id: 'p11', title: '접근통제 정책 · 보안 모델', html: `
${H.t(['정책', '권한을 정하는 주체', '특징'], [
  ['[[DAC]]', '정보 [[소유자]]', '유연, 중앙 통제 어려움, 신분 기반'],
  ['[[MAC]]', '시스템([[보안 등급]] 비교)', '엄격, 중앙 관리, 군사용'],
  ['[[RBAC]]', '관리자가 [[역할]]에 권한 부여', '인사 이동이 잦은 조직, 최소 권한']
])}
${H.t(['모델', '목표', '규칙·키워드'], [
  ['BLP', '[[기밀성]]', 'No Read Up, No Write Down'],
  ['Biba', '[[무결성]]', 'No Read Down, No Write Up'],
  ['Clark-Wilson', '무결성(상업)', '잘 구성된 트랜잭션, 직무 분리, 내·외부 일관성'],
  ['만리장성', '[[이해 충돌]] 방지', '경쟁 회사 간 정보 흐름 차단']
])}
` },
{ id: 'p12', title: 'PGP · S/MIME · PEM · DKIM', html: `
${H.t(['구분', 'PGP', 'S/MIME', 'PEM', 'DKIM'], [
  ['만든 곳', '[[필 짐머만]]', 'RSA사 제안, IETF 표준', '[[IETF]]', 'IETF'],
  ['신뢰 모델', '[[신뢰의 웹]](분산)', '[[X.509 v3]] + 신뢰의 웹 혼합', '엄격한 [[중앙 집중]] CA', '[[DNS]]에 공개한 도메인 공개키'],
  ['서명 키', '송신자 개인키', '송신자 개인키', '송신자 개인키', '[[발신 도메인]]의 개인키'],
  ['특징', 'ZIP 압축, Radix-64', '봉인·서명·클리어 서명 데이터', '보안성 높지만 구현 어려움', '종단 사용자에게 투명']
])}
` },
{ id: 'p13', title: '대칭키 · 공개키 · 해시, SEED · ARIA', html: `
${H.t(['구분', '키', '대표', '용도'], [
  ['대칭키', '[[같은 키]]', 'AES, SEED, ARIA, IDEA, 3DES, RC4', '대용량 데이터 암호화'],
  ['공개키', '[[키 쌍]]', 'RSA, ECC, ElGamal, DSA', '키 교환, 전자서명'],
  ['해시', '[[키 없음]]', 'MD5, SHA-1, SHA-256, RIPEMD-160, HAS-160', '무결성']
])}
${H.t(['구분', 'SEED', 'ARIA'], [
  ['개발', '[[KISA]], 1999', '[[국가보안기술연구소]] + 학·연·관, 2004'],
  ['구조', '[[Feistel]]', '[[ISPN(SPN)]]'],
  ['블록 · 키', '128 · 128(256)', '128 · 128/192/256'],
  ['표준', 'TTA, ISO/IEC, RFC 4269', 'KS X 1213, RFC 5794']
])}
` },
{ id: 'p14', title: '리버싱 기법 · 안티 리버싱', html: `
${H.t(['리버싱 기법 (분석하는 쪽)', '안티 리버싱 (막는 쪽)'], [
  ['[[언패킹]], 디버깅(OllyDbg), 디스어셈블(IDA), 디컴파일, 행위 분석', '[[패킹]], [[난독화]], [[안티 디버깅]], 안티 VM']
])}
` },
{ id: 'p15', title: 'SSO · OAuth · Kerberos', html: `
${H.t(['구분', 'SSO', 'OAuth', 'Kerberos'], [
  ['한 줄 정의', '한 번 인증 → [[여러 시스템 재인증 없이]]', '다른 사이트에 [[권한(토큰) 위임]]', '[[신뢰하는 제3자]] 티켓 인증'],
  ['핵심어', '편의, 단일 실패 지점', '네이버·구글 계정으로 가입 없이', 'KDC(AS+TGS), TGT, 대칭키, 타임스탬프']
])}
` },
{ id: 'p16', title: 'CVE · CWE · CVSS · NVD', html: `
${H.t(['이름', '무엇', '형식·예'], [
  ['[[CVE]]', '개별 취약점의 [[고유 식별자]]', 'CVE-연도-일련번호'],
  ['[[CWE]]', '약점 [[유형 분류]]', 'CWE-79, CWE-89'],
  ['[[CVSS]]', '심각도 [[점수]]', '0.0~10.0, Critical 9.0 이상'],
  ['[[NVD]]', '취약점 [[데이터베이스]]', 'NIST 운영']
])}
` },
{ id: 'p17', title: 'GET · POST, 401 · 403 · 404 · 405 · 413', html: `
${H.t(['구분', 'GET', 'POST'], [
  ['데이터 위치', '[[URL 쿼리 문자열]]', '[[본문(body)]]'],
  ['쓰는 곳', '목록, 글 보기', '파일 업로드, 저장·수정·삭제, 대용량'],
  ['보안', '기록·로그에 노출', 'URL에 드러나지 않음']
])}
${H.t(['코드', '의미'], [
  ['401', '[[인증]]이 필요함 (Unauthorized)'],
  ['403', '인증과 상관없이 [[권한]]이 없음 (Forbidden)'],
  ['404', '자원이 없음 (Not Found)'],
  ['405', '허용되지 않은 [[메서드]] (Method Not Allowed)'],
  ['413', '요청 본문이 [[너무 큼]] (Content Too Large, 예전 이름 Payload Too Large)']
])}
` },
{ id: 'p18', title: 'WEP · WPA · WPA2 · WPA3', html: `
${H.t(['기술', '암호화', '핵심어'], [
  ['WEP', '[[RC4]]', '24비트 IV, 취약'],
  ['WPA', 'RC4 기반 [[TKIP]]', '패킷마다 키 변경, 인증 서버 가능'],
  ['WPA2', '[[CCMP(AES)]]', '802.11i'],
  ['WPA3', 'SAE', '오프라인 사전 공격 방지']
])}
` },
{ id: 'p19', title: '윈도 감사: 계정 로그온 · 로그온 · 개체 액세스 · 권한 사용', html: `
${H.t(['감사 항목', '기록하는 때'], [
  ['[[계정 로그온 이벤트]]', '자격 증명을 [[검증]]할 때 (도메인 컨트롤러)'],
  ['[[로그온 이벤트]]', '이 컴퓨터에 [[로그온·로그오프]]할 때'],
  ['[[개체 액세스]]', '파일·폴더·레지스트리·프린터 같은 [[개체]]에 접근할 때'],
  ['[[권한 사용]]', '관리자 [[권한이 필요한 작업]]을 할 때'],
  ['계정 관리', '계정 생성·변경·삭제, 패스워드 변경']
])}
` },
{ id: 'p20', title: 'IaaS · PaaS · SaaS', html: `
${H.t(['모델', '빌려 쓰는 것', '사용자가 관리', '예'], [
  ['[[IaaS]]', '[[인프라]] (가상 서버·스토리지)', 'OS, 미들웨어, 앱, 데이터', 'AWS EC2'],
  ['[[PaaS]]', '[[플랫폼]] (런타임·DB)', '앱, 데이터', 'Google App Engine'],
  ['[[SaaS]]', '[[소프트웨어]]', '데이터와 설정', 'Gmail, Microsoft 365']
])}
` }
],
quiz: [
{ q: `다음 (가), (나)에 들어갈 공격으로 옳은 것은?`, box: [`(가)는 데이터의 길이에 대한 불명확한 정의 때문에 발생한다.`, `(나)는 데이터의 형태에 대한 불명확한 정의 때문에 발생한다.`], o: [`(가) 버퍼 오버플로 (나) 포맷 스트링`, `(가) 포맷 스트링 (나) 버퍼 오버플로`, `(가) 레이스 컨디션 (나) 포맷 스트링`, `(가) 버퍼 오버플로 (나) 레이스 컨디션`], a: 0, e: `길이는 버퍼 오버플로, 형태는 포맷 스트링이에요.`, t: `2024·2026 기출` },
{ q: `리눅스 특수 권한에 대한 설명으로 옳은 것만을 모두 고르면?`, box: [`ㄱ. SetUID는 4000이며 소유자 실행 자리에 s로 표시된다.`, `ㄴ. SetGID는 2000이며 그룹 실행 자리에 s로 표시된다.`, `ㄷ. Sticky Bit는 1000이며 소유자 실행 자리에 t로 표시된다.`, `ㄹ. Sticky Bit는 주로 여러 사용자가 함께 쓰는 디렉터리에 설정한다.`], o: [`ㄱ, ㄴ`, `ㄱ, ㄷ`, `ㄱ, ㄴ, ㄹ`, `ㄴ, ㄷ, ㄹ`], a: 2, e: `Sticky Bit는 기타 사용자 실행 자리에 t로 표시돼요.`, t: `2022 기출 응용` },
{ q: `<code>-rwSr--r--</code> 권한의 의미로 옳은 것은?`, o: [`SetUID가 설정되어 있고 소유자에게 실행 권한도 있다.`, `SetUID가 설정되어 있지만 소유자에게 실행 권한은 없다.`, `SetGID가 설정되어 있지만 그룹에게 실행 권한은 없다.`, `Sticky Bit가 설정되어 있지만 기타 사용자에게 실행 권한은 없다.`], a: 1, e: `소유자 실행 자리의 대문자 S는 SetUID는 있으나 x가 없다는 뜻이에요(chmod 4644).` },
{ q: `로그 파일과 확인 명령어의 연결로 옳지 않은 것은?`, o: [`utmp — w`, `wtmp — last`, `btmp — lastlog`, `pacct — lastcomm`], a: 2, e: `btmp(로그인 실패)는 lastb로 봐요. lastlog 명령은 lastlog 파일을 읽어요.` },
{ q: `다음 윈도 구성 요소 (가)~(다)를 바르게 연결한 것은?`, box: [`(가) 사용자·그룹 계정 정보 데이터베이스를 관리한다.`, `(나) SID를 부여하고 접근 허용 여부를 결정하며 감사 메시지를 생성한다.`, `(다) 모든 계정의 로그인을 검증하고 감사 로그를 기록한다.`], o: [`(가) SAM (나) SRM (다) LSA`, `(가) SAM (나) LSA (다) SRM`, `(가) LSA (나) SRM (다) SAM`, `(가) SRM (나) SAM (다) LSA`], a: 0, e: `계정 DB는 SAM, SID 부여·접근 결정은 SRM, 로그인 검증·감사 로그 기록은 LSA예요.` },
{ q: `XSS와 CSRF에 대한 설명으로 옳은 것만을 모두 고르면?`, box: [`ㄱ. XSS는 사용자의 브라우저에서 악성 스크립트가 실행된다.`, `ㄴ. CSRF는 사용자의 권한으로 서버에 위조된 요청을 보내게 한다.`, `ㄷ. 쿠키에 HttpOnly를 설정하면 CSRF를 근본적으로 막을 수 있다.`, `ㄹ. 요청마다 예측할 수 없는 토큰을 확인하는 것은 CSRF 대응책이다.`], o: [`ㄱ, ㄴ`, `ㄱ, ㄹ`, `ㄱ, ㄴ, ㄹ`, `ㄴ, ㄷ, ㄹ`], a: 2, e: `HttpOnly는 스크립트의 쿠키 읽기를 막아 XSS 피해를 줄일 뿐, 브라우저가 쿠키를 자동으로 붙여 보내는 CSRF는 막지 못해요.` },
{ q: `피해자가 공격자가 만든 링크를 눌러야 공격이 성립하며, 악성 스크립트가 서버에 저장되지 않는 XSS 유형은?`, o: [`Stored XSS`, `Reflected XSS`, `DOM 기반 XSS`, `Blind XSS`], a: 1, e: `URL 파라미터의 스크립트가 응답에 반사되는 Reflected XSS예요.` },
{ q: `다음 악성코드 (가)~(다)를 바르게 연결한 것은?`, box: [`(가) 다른 프로그램에 자신을 복사해 감염시키며 혼자서는 실행되지 못한다.`, `(나) 독립적으로 실행되며 네트워크를 통해 스스로 복제·전파한다.`, `(다) 정상 프로그램으로 위장하며 자기 복제는 하지 않는다.`], o: [`(가) 웜 (나) 바이러스 (다) 트로이 목마`, `(가) 바이러스 (나) 웜 (다) 트로이 목마`, `(가) 바이러스 (나) 트로이 목마 (다) 웜`, `(가) 트로이 목마 (나) 웜 (다) 바이러스`], a: 1, e: `숙주가 필요한 바이러스, 스스로 퍼지는 웜, 위장하는 트로이 목마예요.` },
{ q: `침입 탐지 방식에 대한 설명으로 옳은 것만을 모두 고르면?`, box: [`ㄱ. 오용 탐지는 알려진 공격 패턴과 비교한다.`, `ㄴ. 이상 탐지는 제로데이 공격 탐지에 유리하다.`, `ㄷ. 오용 탐지는 이상 탐지보다 오탐률이 높다.`, `ㄹ. 이상 탐지는 시그니처 기반 탐지라고도 한다.`], o: [`ㄱ, ㄴ`, `ㄱ, ㄷ`, `ㄴ, ㄹ`, `ㄱ, ㄴ, ㄷ`], a: 0, e: `오탐률이 높은 쪽은 이상 탐지이고, 시그니처 기반은 오용 탐지예요.` },
{ q: `"자기보다 낮은 등급의 데이터는 읽지 않고, 높은 등급에는 쓰지 않는다(No Read Down, No Write Up)"는 규칙으로 무결성을 지키는 모델은?`, o: [`Bell-LaPadula`, `Biba`, `Chinese Wall`, `Clark-Wilson`], a: 1, e: `BLP와 방향이 정반대인 Biba 모델이에요.` },
{ q: `전자우편 보안 기술에 대한 설명으로 옳은 것만을 모두 고르면?`, box: [`ㄱ. PGP는 사용자끼리 공개키에 서명해 주는 신뢰의 웹을 사용한다.`, `ㄴ. S/MIME은 X.509 v3 인증서를 사용한다.`, `ㄷ. PEM은 IETF 표준으로 중앙 집중식 인증 체계를 사용한다.`, `ㄹ. DKIM은 수신자의 개인키로 메일 본문을 암호화한다.`], o: [`ㄱ, ㄴ`, `ㄴ, ㄹ`, `ㄱ, ㄴ, ㄷ`, `ㄱ, ㄷ, ㄹ`], a: 2, e: `DKIM은 발신 도메인의 개인키로 '서명'하고 수신 측이 DNS의 공개키로 검증해요.` },
{ q: `국산 블록 암호 SEED와 ARIA에 대한 설명으로 옳은 것은?`, o: [`SEED는 Feistel 구조, ARIA는 SPN(ISPN) 구조다.`, `SEED는 국가보안기술연구소가 주도해 개발했다.`, `ARIA는 64비트 블록을 사용한다.`, `SEED는 256비트 키만 사용한다.`], a: 0, e: `SEED는 KISA가 개발한 128비트 블록 Feistel 암호, ARIA는 국보연 주도의 128비트 블록 SPN 암호예요.` },
{ q: `리버스 엔지니어링 기법에 해당하는 것만을 모두 고르면?`, box: [`ㄱ. 언패킹`, `ㄴ. 디버깅`, `ㄷ. 패킹`, `ㄹ. 코드 난독화`], o: [`ㄱ, ㄴ`, `ㄱ, ㄷ`, `ㄴ, ㄹ`, `ㄷ, ㄹ`], a: 0, e: `패킹과 난독화는 분석을 막는 안티 리버싱이에요.`, t: `2025 기출 응용` },
{ q: `티켓을 사용하며, 대칭키 암호에 기반하고, 신뢰하는 제3자(KDC)가 인증을 맡는 방식은?`, o: [`OAuth`, `Kerberos`, `CAPTCHA`, `OTP`], a: 1, e: `KDC(AS+TGS)가 TGT와 서비스 티켓을 발급하는 Kerberos예요.` },
{ q: `취약점 관련 체계의 설명으로 옳지 않은 것은?`, o: [`CVE: 공개된 개별 취약점의 고유 식별자`, `CWE: 개별 취약점마다 부여하는 고유 식별 번호`, `CVSS: 취약점의 심각도를 0~10점으로 평가하는 프레임워크`, `NVD: NIST가 운영하는 취약점 데이터베이스`], a: 1, e: `CWE는 취약점의 원인이 되는 약점 '유형'의 분류예요. 개별 취약점 번호는 CVE예요.` },
{ q: `인증은 되었지만 해당 자원에 접근할 권한이 없을 때 서버가 돌려주는 HTTP 상태 코드는?`, o: [`401`, `403`, `405`, `413`], a: 1, e: `403 Forbidden이에요. 401은 인증 자체가 필요할 때예요.` },
{ q: `윈도 감사 정책에서 "사용자가 이 컴퓨터에 로그온하거나 로그오프할 때"를 기록하는 항목은?`, o: [`계정 로그온 이벤트`, `로그온 이벤트`, `개체 액세스`, `권한 사용`], a: 1, e: `시험에서는 로그온 이벤트 = 이 컴퓨터의 로그온·로그오프, 계정 로그온 이벤트 = 자격 증명 검증(도메인 컨트롤러)으로 구분해요.` },
{ q: `AES 기반의 CCMP로 암호화하는 무선 랜 보안 기술은?`, o: [`WEP`, `WPA`, `WPA2`, `WAP`], a: 2, e: `WEP는 RC4, WPA는 TKIP, WPA2는 CCMP(AES)예요. WAP은 무선 인터넷 접속 프로토콜이에요.` }
]
});

/* ───────────────────────── ③ 리눅스 직접 실행 ───────────────────────── */
const READERS = ['cat', 'head', 'tail', 'grep', 'less', 'more'];
const hasFlag = (args, ch) => args.some(a => /^-[a-zA-Z]+$/.test(a) && a.includes(ch));
ISEC.modules.push({
id: 'linux', no: '③', title: '리눅스 직접 실행해 보기', short: '리눅스 직접 실행',
lead: '브라우저 안의 실습 터미널에서 기출에 나온 파일과 명령어를 직접 다뤄 봐요. 미션 16개를 따라 하면 passwd·shadow, 특수 권한, umask, 로그, cron까지 손으로 확인할 수 있어요.',
terminal: true,
missions: [
{ id: 'm01', title: '계정 파일 구조 보기', goal: '<code>/etc/passwd</code>를 출력해서 root 줄의 7개 필드를 확인하세요.', cmds: ['cat /etc/passwd'],
  done: '<code>root:x:0:0:root:/root:/bin/bash</code> = 계정명 : x(패스워드는 shadow에) : UID : GID : 설명 : 홈 : 셸. UID 0이 root 권한이에요. (2021·2025 기출)',
  check: ev => READERS.includes(ev.cmd) && /\/etc\/passwd\b/.test(ev.line) && ev.status === 0 },
{ id: 'm02', title: '일반 사용자로 shadow 열어 보기', goal: 'student 계정 그대로 <code>/etc/shadow</code>를 읽어 보세요. 어떤 오류가 나오나요?', cmds: ['cat /etc/shadow', 'ls -l /etc/shadow'],
  done: '<code>-rw-r----- root shadow</code>라서 일반 사용자는 읽을 수 없어요(KISA 점검 기준은 root 소유, 400 이하). 해시가 새어 나가면 크래킹 공격을 받으니까요.',
  check: ev => ev.uid !== 0 && /\/etc\/shadow\b/.test(ev.line) && /Permission denied/.test(ev.err) },
{ id: 'm03', title: 'root 권한으로 shadow 읽기', goal: '<code>sudo</code>를 붙여 shadow를 읽고 9개 필드를 확인하세요.', cmds: ['sudo cat /etc/shadow'],
  done: '계정 : 해시 : 최종변경일 : 최소 : 최대 : 경고 : 비활성 : 만료일 : 예약. <code>$6$</code>는 SHA-512, 그다음 <code>$</code>까지가 Salt예요. (2022·2024·2026 기출)',
  check: ev => ev.uid === 0 && READERS.includes(ev.cmd) && /\/etc\/shadow\b/.test(ev.line) && ev.status === 0 },
{ id: 'm04', title: '패스워드 사용 기간 정보 보기', goal: 'anthony 계정의 패스워드 에이징 정보를 보고 shadow의 숫자와 맞춰 보세요.', cmds: ['sudo chage -l anthony', 'sudo grep anthony /etc/shadow'],
  done: 'shadow 4~8번 필드가 차례로 최소 1일, 최대 90일, 경고 7일, 비활성 5일, 계정 만료일이에요. <code>sudo chage -M 60 anthony</code>로 바꾼 뒤 다시 확인해 보세요.',
  check: ev => ev.cmd === 'chage' && ev.args.includes('-l') && ev.args.includes('anthony') && ev.status === 0 },
{ id: 'm05', title: 'passwd 명령의 SetUID 확인', goal: '<code>/usr/bin/passwd</code>의 권한을 자세히 보세요.', cmds: ['ls -l /usr/bin/passwd'],
  done: '<code>-rwsr-xr-x</code>: 소유자 실행 자리의 s가 SetUID(4755)예요. 일반 사용자가 실행해도 root 권한으로 /etc/shadow를 고칠 수 있어요. (2023·2026 기출)',
  check: ev => ev.cmd === 'ls' && hasFlag(ev.args, 'l') && ev.args.includes('/usr/bin/passwd') && ev.status === 0 },
{ id: 'm06', title: 'SetUID 파일 모두 찾기', goal: '시스템 전체에서 SetUID가 걸린 파일을 찾아보세요. 권한 오류가 거슬리면 끝에 <code>2>/dev/null</code>을 붙여요.', cmds: ['find / -perm -4000 -type f 2>/dev/null', 'sudo find / -perm -4000 -type f'],
  done: 'root 소유 SetUID 파일은 권한 상승 통로가 될 수 있어서 주기적으로 점검하고, 필요 없으면 <code>chmod u-s</code>로 없애요. <code>-perm -2000</code>이면 SetGID를 찾아요.',
  check: ev => ev.cmd === 'find' && /-perm\s+[-/]?(4000|u=s)/.test(ev.line) && ev.out.includes('/usr/bin/passwd') },
{ id: 'm07', title: '특수 권한을 숫자로 설정', goal: '<code>lab/run.sh</code>에 4755를 주고 결과를 확인하세요.', cmds: ['chmod 4755 lab/run.sh', 'ls -l lab/run.sh'],
  done: '맨 앞자리 4=SetUID, 2=SetGID, 1=Sticky. <code>chmod 2755</code> → -rwxr-sr-x, <code>chmod 4644</code> → -rwSr--r--(대문자 S = 실행 권한 없음)도 해 보세요.',
  check: (ev, sh) => ev.cmd === 'ls' && /-rwsr-xr-x/.test(ev.out) && /run\.sh/.test(ev.out) && (sh.peek('/home/student/lab/run.sh') || {}).mode === 0o4755 },
{ id: 'm08', title: 'Sticky Bit가 막아 주는 것', goal: '<code>/tmp</code>의 권한을 보고, anthony가 만든 <code>/tmp/report.txt</code>를 지워 보세요.', cmds: ['ls -ld /tmp', 'ls -l /tmp', 'rm /tmp/report.txt'],
  done: '<code>drwxrwxrwt</code>: 기타 사용자 실행 자리의 t가 Sticky Bit(1777)예요. 누구나 파일을 만들 수 있지만 남의 파일은 지울 수 없어요. (2022·2025 기출)',
  check: ev => ev.cmd === 'rm' && ev.uid !== 0 && /Operation not permitted/.test(ev.err) },
{ id: 'm09', title: 'chmod 1111을 디렉터리에', goal: '<code>lab/box</code> 디렉터리에 1111을 주고 <code>ls -ld</code>로 확인하세요.', cmds: ['chmod 1111 lab/box', 'ls -ld lab/box'],
  done: '2025년 문 20 그대로예요. 1(Sticky) + 111(--x--x--x) → <code>d--x--x--t</code>.',
  check: (ev, sh) => ev.cmd === 'ls' && /d--x--x--t/.test(ev.out) && (sh.peek('/home/student/lab/box') || {}).mode === 0o1111 },
{ id: 'm10', title: 'umask로 기본 권한 바꾸기', goal: 'umask를 027로 바꾼 뒤 새 파일을 만들고 권한을 확인하세요.', cmds: ['umask', 'umask 027', 'touch secret.txt', 'ls -l secret.txt'],
  done: '파일 기본 666 − 027 → 640(<code>-rw-r-----</code>), 디렉터리는 777 − 027 → 750. 2023년 기출은 umask 022 → 644였어요.',
  check: (ev, sh) => { const lc = sh.flags.lastCreated; return !!lc && lc.umask === 0o027 && ev.cmd === 'ls' && ev.out.includes('-rw-r-----') && ev.out.includes(lc.path.split('/').pop()); } },
{ id: 'm11', title: '따옴표에 따른 echo 결과', goal: '아래 세 명령을 <b>모두</b> 실행해서 결과를 비교하세요.', cmds: ['echo "$SHELL"', "echo '$SHELL'", 'echo \\$SHELL'],
  done: '큰따옴표는 변수를 치환해 /bin/bash, 작은따옴표는 그대로 $SHELL, 역슬래시는 $의 의미를 없애 $SHELL. (2021 기출)',
  check: (ev, sh, st) => { if (ev.cmd === 'echo') { const l = ev.line.trim(); if (/^echo\s+"\$SHELL"$/.test(l)) st.a = 1; if (/^echo\s+'\$SHELL'$/.test(l)) st.b = 1; if (/^echo\s+\\\$SHELL$/.test(l)) st.c = 1; } return !!(st.a && st.b && st.c); } },
{ id: 'm12', title: '로그인 기록 3종 비교', goal: '<code>last</code>, <code>lastb</code>, <code>lastlog</code>를 모두 실행하세요. lastb는 root 권한이 필요해요.', cmds: ['last', 'sudo lastb', 'lastlog'],
  done: 'last = wtmp(로그인·로그아웃·재부팅), lastb = btmp(실패, root만), lastlog = 계정별 최근 로그인, who·w = utmp(지금 로그인 중). (2023·2026 기출)',
  check: (ev, sh, st) => { if (ev.status === 0) { if (ev.cmd === 'last') st.a = 1; if (ev.cmd === 'lastb') st.b = 1; if (ev.cmd === 'lastlog') st.c = 1; } return !!(st.a && st.b && st.c); } },
{ id: 'm13', title: '예약 작업 확인', goal: 'student 계정에 등록된 cron 작업을 확인하세요.', cmds: ['crontab -l', 'cat /etc/crontab'],
  done: '필드는 분 시 일 월 요일 명령. <code>*/10 * * * *</code>는 10분마다, <code>30 2 * * 1</code>은 매주 월요일 02:30. (2023 기출)',
  check: ev => ev.cmd === 'crontab' && ev.args.includes('-l') && ev.status === 0 },
{ id: 'm14', title: '커널 부팅 메시지 보기', goal: '부팅 때 커널이 남긴 메시지를 앞부분만 보세요.', cmds: ['dmesg | head', 'dmesg | grep -i sda'],
  done: '커널 링 버퍼 메시지(부팅·장치 인식)는 dmesg로 봐요. (2025 기출)',
  check: ev => ev.cmd === 'dmesg' && ev.status === 0 },
{ id: 'm15', title: 'i-node 번호 확인', goal: '<code>/etc/passwd</code>의 i-node 번호와 정보를 확인하세요.', cmds: ['ls -i /etc/passwd', 'stat /etc/passwd'],
  done: 'i-node에는 권한·소유자·크기·시간·링크 수·블록 주소가 있고, 파일 이름은 디렉터리 엔트리에 있어요. (2024 기출)',
  check: ev => ev.status === 0 && ((ev.cmd === 'ls' && hasFlag(ev.args, 'i')) || ev.cmd === 'stat') },
{ id: 'm16', title: '소유자 없는 파일 찾기', goal: '삭제된 계정의 UID로 남아 있는 파일을 찾아보세요.', cmds: ['find / -nouser 2>/dev/null', 'ls -l /tmp'],
  done: '<code>/tmp/old_backup.tar</code>의 소유자가 이름 대신 숫자(1005)로 보여요. 새 계정이 같은 UID를 받으면 이 파일의 주인이 되므로 삭제하거나 chown으로 정리해요. (2026 기출)',
  check: ev => ev.cmd === 'find' && /-no(user|group)/.test(ev.line) && ev.out.includes('/tmp/old_backup.tar') }
],
sections: [
{ id: 'l1', title: '실습 터미널 사용법', html: `
<p>위의 터미널은 브라우저 안에서 동작하는 <b>연습용 리눅스</b>예요. 실제 컴퓨터에는 아무 영향이 없으니 마음껏 지우고 바꿔 보세요. ${H.ex("'20~'26")}</p>
${H.ul([
  '처음에는 일반 사용자 <b>student</b>로 로그인되어 있어요. root 권한이 필요하면 명령 앞에 <code>sudo</code>를 붙이거나 <code>su -</code>로 root가 된 뒤 <code>exit</code>로 돌아와요. 실습이라 비밀번호는 묻지 않아요.',
  '<code>help</code>로 쓸 수 있는 명령을 보고, ↑·↓ 키로 이전 명령을, Tab 키로 이름 자동 완성을 써요.',
  '미션 카드의 명령어를 누르면 입력창에 채워져요. Enter를 눌러 실행하세요.',
  '파일을 망가뜨렸다면 터미널 오른쪽 위의 <b>초기화</b>를 누르면 처음 상태로 돌아가요. 완료한 미션 기록은 남아요.',
  '시험에 자주 나오는 파일 이름(/var/log/secure, messages 등)을 기준으로 꾸몄어요. 실제 배포판마다 위치가 조금 달라요.'
])}
` },
{ id: 'l2', title: '꼭 손에 익힐 명령어', html: `
${H.t(['명령', '확인할 것', '기출'], [
  ['<code>cat /etc/passwd</code>', '7개 필드, x의 의미, UID 0', "'21 '25"],
  ['<code>sudo cat /etc/shadow</code>', '9개 필드, $6$(SHA-512)와 Salt', "'22 '24 '26"],
  ['<code>sudo chage -l anthony</code>', 'shadow 4~8번 필드와의 대응', "'26"],
  ['<code>ls -l</code> · <code>ls -ld</code> · <code>ls -i</code>', '권한 문자열, 디렉터리 자체, i-node 번호', "'20 '24"],
  ['<code>chmod 4755</code> · <code>chmod 1111</code> · <code>chmod u+s</code>', '특수 권한 표시(s, S, t, T)', "'22 '25 '26"],
  ['<code>umask</code> · <code>umask 027</code>', '새 파일·디렉터리 권한', "'23"],
  ['<code>find / -perm -4000</code> · <code>find / -nouser</code>', 'SetUID 파일, 소유자 없는 파일', "'26"],
  ['<code>last</code> · <code>sudo lastb</code> · <code>lastlog</code> · <code>who</code>', 'wtmp · btmp · lastlog · utmp', "'23 '26"],
  ['<code>crontab -l</code> · <code>cat /etc/crontab</code>', '분 시 일 월 요일', "'23"],
  ['<code>dmesg | head</code>', '커널 부팅 메시지', "'25"],
  ['<code>echo "$SHELL"</code> 외 2가지', '따옴표에 따른 치환', "'21"],
  ['<code>env</code> · <code>echo $PATH</code>', '환경 변수', "'24"]
])}
` },
{ id: 'l3', title: '출력 읽는 법', html: `
<h3>ls -l 한 줄</h3>
${H.code('-rwsr-xr-x  1 root root 64152 Apr  9  2024 /usr/bin/passwd', 'ls -l /usr/bin/passwd')}
${H.t(['칸', '값', '의미'], [
  ['1', '-rwsr-xr-x', '종류(-)와 권한. 소유자 실행 자리의 s = SetUID'],
  ['2', '1', '하드 링크 수 (디렉터리는 하위 디렉터리 수 + 2)'],
  ['3 · 4', 'root root', '소유자 · 소유 그룹 (계정이 삭제되면 숫자로 보임)'],
  ['5', '64152', '크기(바이트)'],
  ['6', 'Apr  9  2024', '수정 시간 (6개월이 넘으면 시각 대신 연도)'],
  ['7', '/usr/bin/passwd', '이름']
])}
<h3>chage -l 과 shadow 필드</h3>
${H.t(['chage -l 출력', 'shadow 필드'], [
  ['Last password change', '3번째 최종 변경일'],
  ['Minimum number of days between password change', '4번째 최소 사용 기간'],
  ['Maximum number of days between password change', '5번째 최대 사용 기간'],
  ['Number of days of warning before password expires', '6번째 경고 기간'],
  ['Password inactive', '만료일 + 7번째 비활성 기간'],
  ['Account expires', '8번째 계정 만료일'],
  ['Password expires', '최종 변경일 + 최대 사용 기간']
])}
` }
],
quiz: [
{ q: `다음 결과를 보고 일반 사용자가 이 파일을 실행할 때의 설명으로 옳은 것은?`, code: `$ ls -l /usr/bin/passwd\n-rwsr-xr-x 1 root root 64152 Apr  9  2024 /usr/bin/passwd`, o: [`실행하는 동안 파일 소유자인 root의 권한을 가진다.`, `실행하는 동안 root 그룹의 권한을 가진다.`, `소유자 외에는 실행할 수 없다.`, `실행한 뒤에도 계속 root 권한이 유지된다.`], a: 0, e: `SetUID는 실행하는 동안만 파일 소유자(root)의 권한을 줘요. 그룹 권한은 SetGID예요.` },
{ q: `umask 027 상태에서 다음을 실행했을 때 결과로 옳은 것은?`, code: `$ mkdir dir1\n$ touch f1`, o: [`dir1: drwxr-x--- / f1: -rw-r-----`, `dir1: drwxr-xr-x / f1: -rw-r--r--`, `dir1: drwx------ / f1: -rw-------`, `dir1: drwxr-x--- / f1: -rwxr-x---`], a: 0, e: `디렉터리 777−027=750, 파일 666−027=640이에요. 파일은 실행 권한으로 시작하지 않아요.` },
{ q: `<code>chmod 2755 report.sh</code>를 실행한 뒤의 권한은?`, o: [`<code>-rwsr-xr-x</code>`, `<code>-rwxr-sr-x</code>`, `<code>-rwxr-xr-t</code>`, `<code>-rwxr-Sr-x</code>`], a: 1, e: `2는 SetGID라서 그룹 실행 자리에 s가 붙어요. 그룹에 x가 있으니 소문자예요.` },
{ q: `권한이 <code>drwxrwxrwx</code>인 공유 디렉터리 /share에 <code>chmod o+t /share</code>를 실행한 뒤의 권한과 효과로 옳은 것은?`, o: [`drwxrwxrwt, 다른 사용자의 파일을 지울 수 없게 된다.`, `drwxrwxrwt, 소유자의 권한으로 실행된다.`, `drwsrwxrwx, 다른 사용자의 파일을 지울 수 없게 된다.`, `drwxrwsrwx, 새 파일이 디렉터리의 그룹을 물려받는다.`], a: 0, e: `o+t는 Sticky Bit를 걸어 기타 실행 자리에 t가 표시되고, 남의 파일 삭제를 막아요.` },
{ q: `chage -l 출력의 "Number of days of warning before password expires : 7"은 /etc/shadow의 몇 번째 필드인가?`, o: [`4번째`, `5번째`, `6번째`, `7번째`], a: 2, e: `계정(1) 해시(2) 최종변경(3) 최소(4) 최대(5) 경고(6) 비활성(7) 만료일(8) 순서예요.` },
{ q: `<code>find / -perm -4000 -user root -type f</code>의 의미로 옳은 것은?`, o: [`root 소유이면서 SetUID가 설정된 일반 파일을 찾는다.`, `권한이 정확히 4000인 root의 디렉터리를 찾는다.`, `root가 실행할 수 없는 파일을 찾는다.`, `Sticky Bit가 설정된 root 소유 파일을 찾는다.`], a: 0, e: `-perm -4000은 SetUID 비트가 포함된 것, -user root는 소유자, -type f는 일반 파일이에요.` },
{ q: `<code>find / -nouser -o -nogroup</code>으로 찾는 파일과 그 위험으로 옳은 것은?`, o: [`소유자나 그룹이 없는 파일 — 같은 UID를 받은 새 계정이 소유권을 얻을 수 있다.`, `권한이 777인 파일 — 누구나 수정할 수 있다.`, `SetUID 파일 — 권한 상승에 쓰일 수 있다.`, `숨김 파일 — 백도어일 수 있다.`], a: 0, e: `삭제된 계정의 UID로 남은 파일이에요. 삭제하거나 chown으로 정리해요.`, t: `2026 기출 응용` },
{ q: `셸 변수 SHELL에 /bin/bash가 저장되어 있을 때 명령과 출력이 바르게 짝지어진 것만을 모두 고르면?`, box: [`ㄱ. echo "$SHELL" → /bin/bash`, `ㄴ. echo '$SHELL' → /bin/bash`, `ㄷ. echo \\$SHELL → $SHELL`, `ㄹ. echo SHELL → SHELL`], o: [`ㄱ, ㄴ`, `ㄱ, ㄷ`, `ㄴ, ㄹ`, `ㄱ, ㄷ, ㄹ`], a: 3, e: `작은따옴표 안에서는 $가 치환되지 않아 $SHELL이 그대로 나와요.`, t: `2021 기출 응용` },
{ q: `일반 사용자가 <code>lastb</code>를 실행했더니 권한 오류가 났다. 로그인 실패 기록을 보려면 어떻게 해야 하는가?`, o: [`root 권한으로 lastb를 실행한다.`, `last 명령으로 대신 확인한다.`, `cat /var/log/btmp로 읽는다.`, `who 명령으로 확인한다.`], a: 0, e: `/var/log/btmp는 root만 읽을 수 있는 바이너리 파일이라 sudo lastb로 확인해요. last는 wtmp, who는 utmp를 읽어요.` },
{ q: `<code>ls -li</code> 출력의 맨 앞 열에 나오는 숫자는?`, o: [`i-node 번호`, `하드 링크 수`, `파일 크기`, `UID`], a: 0, e: `-i 옵션은 i-node 번호를 함께 보여 줘요.` },
{ q: `crontab에 <code>*/10 * * * * /usr/local/bin/check.sh</code>를 등록했을 때 실행 주기는?`, o: [`매시 10분`, `10분마다`, `매일 10시`, `매월 10일`], a: 1, e: `분 필드의 */10은 10분 간격이라는 뜻이에요.` },
{ q: `다음 결과에 대한 설명으로 옳지 않은 것은?`, code: `-rw-r-x--x 2 root staff 4096 Nov 30 09:00 data`, o: [`권한을 숫자로 나타내면 651이다.`, `하드 링크 수는 2이다.`, `소유 그룹은 staff이다.`, `파일 크기는 2바이트이다.`], a: 3, e: `두 번째 칸 2는 링크 수이고, 크기는 4096바이트예요.` }
]
});

/* ───────────────────────── ④ 기본서 미출제 단원 ───────────────────────── */
ISEC.modules.push({
id: 'new', no: '④', title: '기본서에 있지만 아직 안 나온 단원', short: '미출제 단원',
lead: '2026년의 SET처럼, 정보보호 기본서에 늘 있지만 7년 동안 이 과목에 나오지 않은 주제들이에요. 25문항으로 늘어나는 2027년에는 이런 단원에서 한두 문항이 나올 수 있어요. 각 단원 끝의 "나온다면"이 예상 출제 포인트예요.',
sections: [
{ id: 'n1', title: '데이터베이스 보안 심화', html: `
${H.t(['위협', '설명'], [
  ['[[집성]] (aggregation)', '낮은 등급의 정보를 여러 개 모아 높은 등급의 정보를 알아냄 (부대별 식량 주문량을 합쳐 병력 규모 추정)'],
  ['[[추론]] (inference)', '공개된 정보나 통계 결과로 비공개 정보를 유추']
])}
${H.t(['대책', '설명'], [
  ['[[다중 인스턴스화]] (polyinstantiation)', '같은 키 값에 대해 보안 등급별로 다른 레코드를 둬서 추론을 막음'],
  ['셀 억제 · 노이즈 추가', '통계 질의 결과 일부를 숨기거나 값을 조금 바꿈'],
  ['뷰 · 접근 통제 · 감사', '필요한 데이터만 보여 주고 조회를 기록']
])}
${H.t(['DB 암호화 방식', '특징'], [
  ['API 방식', '애플리케이션에서 암·복호화 → 애플리케이션 수정 필요'],
  ['플러그인 방식', 'DB 서버에 설치한 암호 모듈을 쿼리에서 호출'],
  ['[[TDE]] (투명한 데이터 암호화)', 'DBMS 커널이 저장할 때 자동으로 암호화 → 애플리케이션 수정 없음'],
  ['파일 암호화', '운영체제 수준에서 DB 파일 자체를 암호화']
])}
${H.pt('나온다면: 집성과 추론의 구분, 다중 인스턴스화의 목적, TDE의 특징')}
` },
{ id: 'n2', title: 'SSH', html: `
<p>SSH는 Telnet, rlogin, FTP처럼 평문으로 오가는 원격 접속을 암호화한 프로토콜로 TCP [[22]]번을 써요.</p>
${H.t(['구성 프로토콜', '하는 일'], [
  ['[[전송 계층 프로토콜]]', '서버 인증, 키 교환, 암호화, 무결성'],
  ['[[사용자 인증 프로토콜]]', '패스워드 또는 공개키로 사용자 인증'],
  ['[[연결 프로토콜]]', '하나의 연결 안에 여러 채널을 만들고 포트 포워딩(터널링) 제공']
])}
<p>공개키 인증: <code>ssh-keygen</code>으로 키 쌍을 만들고 공개키를 서버의 <code>~/.ssh/authorized_keys</code>에 넣어요.</p>
${H.code('PermitRootLogin no          # root 직접 로그인 금지\nPasswordAuthentication no   # 패스워드 대신 공개키만\nMaxAuthTries 3              # 인증 시도 횟수 제한\nAllowUsers student          # 접속 허용 사용자', '/etc/ssh/sshd_config')}
${H.pt('나온다면: SSH 3계층 구성(TLS의 하트비트·레코드 프로토콜과 섞어서), sshd_config 보안 설정')}
` },
{ id: 'n3', title: 'DNS 보안', html: `
${H.t(['공격', '설명'], [
  ['DNS 스푸핑', '진짜보다 먼저 위조된 DNS 응답을 보내 가짜 사이트로 유도'],
  ['[[DNS 캐시 포이즈닝]]', 'DNS 캐시 서버에 위조 레코드를 저장시켜 많은 사용자를 한꺼번에 속임'],
  ['파밍과 hosts 변조', 'PC의 hosts 파일을 바꿔 정상 주소를 가짜 IP로 연결'],
  ['DNS 증폭 DDoS', '작은 질의로 큰 응답을 피해자에게 쏟아지게 함'],
  ['존 전송 정보 노출', '존 전체 정보를 아무에게나 넘겨줌 → allow-transfer로 제한']
])}
<p>[[DNSSEC]]은 DNS 응답에 <b>전자서명</b>을 붙여 <b>출처 인증과 무결성</b>을 보장해요(RRSIG, DNSKEY, DS 레코드). 하지만 질의 내용을 숨기는 <b>기밀성은 제공하지 않고</b>, DDoS도 막지 못해요.</p>
${H.pt('나온다면: DNSSEC이 제공하지 않는 것(기밀성), 캐시 포이즈닝과 파밍의 구분')}
` },
{ id: 'n4', title: '패스워드 크래킹과 대응', html: `
${H.t(['공격', '설명'], [
  ['사전 공격', '자주 쓰는 단어 목록으로 대입'],
  ['무차별 대입 (brute force)', '가능한 모든 조합을 대입'],
  ['[[레인보우 테이블]]', '미리 계산해 둔 해시 체인 표로 빠르게 역추적 → [[Salt]]를 쓰면 무력화'],
  ['온라인 대입', '로그인 화면에 직접 대입 (Hydra) → 계정 잠금으로 대응']
])}
<p>도구: John the Ripper, Hashcat(오프라인), Hydra(온라인). 대응: Salt + 느린 해시 함수(bcrypt, scrypt, Argon2, PBKDF2), 계정 잠금(pam_faillock), 패스워드 복잡도, 다중 요소 인증.</p>
${H.pt('나온다면: 레인보우 테이블을 무력화하는 것(Salt), 크래킹 도구 이름')}
` },
{ id: 'n5', title: '정보 수집 (풋프린팅 · 스캐닝)', html: `
${H.t(['도구·기법', '알아내는 것'], [
  ['whois', '도메인 등록자, 등록 기관, 네임서버'],
  ['nslookup · dig', 'DNS 레코드 (A, MX, NS, TXT)'],
  ['traceroute', '목적지까지의 네트워크 경로'],
  ['[[Shodan]]', '인터넷에 연결된 기기·서비스를 배너 정보로 검색하는 검색 엔진'],
  ['구글 해킹', 'site:, filetype:, intitle:, inurl: (7장)'],
  ['배너 그래빙', '서비스가 응답에 드러내는 버전 정보 → ServerTokens Prod로 줄임']
])}
${H.t(['스캔', '열린 포트', '닫힌 포트'], [
  ['TCP connect (Open)', 'SYN/ACK → 연결 완성', 'RST/ACK'],
  ['SYN (Half-open)', 'SYN/ACK → RST로 끊음', 'RST/ACK'],
  ['FIN · NULL · Xmas (Stealth)', '[[응답 없음]]', '[[RST]]']
])}
${H.pt('나온다면: Shodan, 스텔스 스캔에서 열린 포트의 반응(무응답)')}
` },
{ id: 'n6', title: '가상화와 컨테이너 보안', html: `
${H.t(['구분', '설명', '예'], [
  ['[[Type 1 하이퍼바이저]] (베어메탈)', '호스트 OS 없이 하드웨어 위에서 바로 실행', 'VMware ESXi, Xen, Hyper-V'],
  ['Type 2 하이퍼바이저 (호스트형)', '호스트 OS 위에서 프로그램처럼 실행', 'VirtualBox, VMware Workstation']
])}
<p>가상 머신 안에서 하이퍼바이저나 호스트로 빠져나가는 공격을 <b>VM 탈출</b>이라고 해요.</p>
<p>컨테이너(Docker)는 호스트의 커널을 함께 쓰면서 <b>네임스페이스</b>로 격리하고 <b>cgroups</b>로 자원을 제한해요. 가볍지만 격리 수준은 가상 머신보다 낮아요.</p>
${H.t(['위험', '권고'], [
  ['<code>--privileged</code> 옵션', '호스트 장치에 거의 모두 접근 가능 → [[쓰지 않기]]'],
  ['컨테이너 안 root 실행', '일반 사용자로 실행'],
  ['취약한 이미지', '최소 이미지, 이미지 취약점 스캔, 신뢰할 수 있는 저장소'],
  ['쓰기 가능한 파일 시스템', '읽기 전용 파일 시스템, 비밀값은 이미지에 넣지 않기']
])}
${H.pt('나온다면: Type 1과 Type 2 구분, 컨테이너 보안 권고에서 틀린 것(--privileged)')}
` },
{ id: 'n7', title: '제로 트러스트와 공급망 보안', html: `
<p><b>제로 트러스트</b>는 "아무것도 신뢰하지 말고 항상 검증하라"는 원칙이에요. 내부망에 있다는 이유만으로 믿지 않아요(NIST SP 800-207, 국내 제로트러스트 가이드라인).</p>
${H.ul([
  '모든 접근 요청마다 사용자·기기·상황을 검증 (지속적 인증)',
  '[[최소 권한]] 부여, 마이크로 세그멘테이션으로 네트워크를 잘게 분리',
  '모든 활동을 기록·모니터링'
])}
<p><b>공급망 공격</b>은 개발·빌드·배포 과정이나 오픈소스 의존성을 노려요(SolarWinds, Log4Shell — CVE-2021-44228, Log4j의 원격 코드 실행). 대응으로 [[SBOM]](소프트웨어 자재 명세서: 구성 요소·버전·라이선스 목록)을 관리해 취약한 컴포넌트를 빨리 찾고, 서명된 업데이트와 빌드 무결성을 확인해요. OWASP Top 10 2025의 A03(⑤에서 다룸)과 이어져요.</p>
${H.pt('나온다면: 제로 트러스트 원칙이 아닌 것("내부 사용자는 신뢰"), SBOM의 정의')}
` },
{ id: 'n8', title: 'FIDO와 패스키', html: `
<p>[[FIDO]]는 패스워드 없이 <b>공개키 암호</b>로 인증하는 표준이에요.</p>
${H.steps([
  '등록: 사용자 기기가 사이트마다 키 쌍을 만들고 <b>공개키만 서버에 등록</b>',
  '인증: 서버가 보낸 challenge에 기기가 개인키로 서명 → 서버가 공개키로 검증',
  '생체 정보와 개인키는 <b>기기 밖으로 나가지 않음</b> (서버에 저장하지 않음)'
])}
${H.ul([
  'FIDO UAF: 생체 인식 등으로 패스워드 없이 인증 / FIDO U2F: 보안 키로 2단계 인증',
  'FIDO2 = W3C [[WebAuthn]] + CTAP',
  '패스키: 여러 기기에 동기화할 수 있는 FIDO 자격 증명',
  '키가 사이트 도메인에 묶여 있어 가짜 사이트에서는 동작하지 않음 → 피싱 저항성'
])}
${H.pt('나온다면: FIDO 설명 중 틀린 것("생체 정보를 서버에 저장해 비교")')}
` },
{ id: 'n9', title: 'TLS 1.3과 HTTPS 강화', html: `
${H.t(['TLS 1.3의 변화 (RFC 8446, 2018)', '설명'], [
  ['핸드셰이크 단축', '1-RTT, 다시 접속할 때 0-RTT(재전송 공격에 주의)'],
  ['[[RSA 키 교환 제거]]', '(EC)DHE만 사용 → 전방향 안전성(PFS)이 기본'],
  ['취약한 알고리즘 제거', 'RC4, 3DES, MD5, SHA-1 기반 암호 스위트 제거 → AEAD(AES-GCM, ChaCha20-Poly1305)만'],
  ['핸드셰이크 암호화', '서버 인증서까지 암호화해서 전송'],
  ['기능 정리', '압축과 재협상 기능 제거']
])}
<p>HSTS는 브라우저가 그 사이트에 HTTPS로만 접속하도록 강제하고, 인증서 투명성(CT)은 발급된 인증서를 공개 로그에 기록해 잘못 발급된 인증서를 찾아내요.</p>
${H.pt('나온다면: TLS 1.3의 변화가 아닌 것("RSA 키 교환을 기본으로 사용")')}
` },
{ id: 'n10', title: 'systemd 저널과 최신 로그', html: `
<p>최신 리눅스는 systemd-journald가 로그를 바이너리로 모아 저장하고 <code>journalctl</code>로 봐요(rsyslog와 함께 쓰는 경우가 많아요).</p>
${H.t(['명령', '보는 것'], [
  ['<code>journalctl -b</code>', '[[이번 부팅]] 이후 로그'],
  ['<code>journalctl -u sshd</code>', '특정 서비스(유닛) 로그'],
  ['<code>journalctl -f</code>', '실시간으로 따라가기'],
  ['<code>journalctl -p err</code>', 'err 이상 우선순위만'],
  ['<code>journalctl --since "2026-11-30"</code>', '특정 시점 이후']
])}
<p>로그를 지키려면 원격 로그 서버로 보내고(침입자가 지워도 사본이 남음), 로그 파일 권한을 제한하고, 해시 체인 같은 위·변조 방지 기능을 써요.</p>
${H.pt('나온다면: journalctl 옵션, 원격 로그 서버의 목적')}
` },
{ id: 'n11', title: 'AI 서비스 보안 (출제 가능성 낮음)', html: `
<p>OWASP는 웹 Top 10과 별도로 LLM 애플리케이션 Top 10을 발표하고 있어요. 1위는 [[프롬프트 인젝션]]이에요.</p>
${H.t(['위협', '설명'], [
  ['프롬프트 인젝션', '입력(직접)이나 모델이 읽는 문서·웹페이지(간접)에 지시를 숨겨 모델이 원래 지시를 무시하게 만듦'],
  ['민감 정보 노출', '학습 데이터나 대화 속 개인정보·비밀이 응답에 섞여 나옴'],
  ['데이터·모델 오염 (포이즈닝)', '학습 데이터에 악성 데이터를 섞어 모델의 판단을 왜곡'],
  ['과도한 권한', '모델에 연결된 도구·API 권한이 너무 넓어서 오작동이 큰 피해로 이어짐']
])}
${H.pt('나온다면: 프롬프트 인젝션의 정의 정도. 출제가 몇 년씩 늦게 따라오는 과목이라 비중은 낮게 두세요.')}
` }
],
quiz: [
{ q: `낮은 등급의 정보를 여러 개 모아 높은 등급의 정보를 알아내는 데이터베이스 보안 위협은?`, o: [`집성(aggregation)`, `추론(inference)`, `다중 인스턴스화`, `셀 억제`], a: 0, e: `모아서(집계해서) 알아내는 것이 집성이에요. 추론은 공개된 정보로 비공개 정보를 유추하는 것이에요.` },
{ q: `DBMS 커널이 데이터를 저장할 때 자동으로 암호화해 애플리케이션을 수정할 필요가 없는 DB 암호화 방식은?`, o: [`API 방식`, `플러그인 방식`, `TDE 방식`, `파일 암호화 방식`], a: 2, e: `TDE(Transparent Data Encryption)는 애플리케이션 입장에서 투명하게 동작해요.` },
{ q: `SSH를 구성하는 프로토콜이 아닌 것은?`, o: [`전송 계층 프로토콜`, `사용자 인증 프로토콜`, `연결 프로토콜`, `하트비트 프로토콜`], a: 3, e: `하트비트는 TLS의 프로토콜이에요.` },
{ q: `sshd_config에서 root 계정의 직접 로그인을 막는 설정은?`, o: [`PermitRootLogin no`, `PasswordAuthentication yes`, `AllowUsers root`, `MaxAuthTries 10`], a: 0, e: `PermitRootLogin no로 root 원격 로그인을 막고, 일반 계정으로 접속한 뒤 su나 sudo를 써요.` },
{ q: `DNSSEC이 제공하지 않는 것은?`, o: [`DNS 응답의 출처 인증`, `DNS 데이터의 무결성`, `DNS 질의 내용의 기밀성`, `위조된 응답의 탐지`], a: 2, e: `DNSSEC은 전자서명으로 출처와 무결성을 보장할 뿐 내용을 암호화하지 않아요.` },
{ q: `미리 계산한 해시 체인 표를 이용하는 레인보우 테이블 공격을 무력화하는 방법은?`, o: [`Salt 사용`, `패스워드 최대 사용 기간 단축`, `로그인 배너 표시`, `ServerTokens Prod 설정`], a: 0, e: `Salt가 사용자마다 달라 같은 패스워드도 해시가 달라지므로 미리 만든 표가 쓸모없어져요.` },
{ q: `인터넷에 연결된 기기와 서비스를 배너 정보로 검색할 수 있는 검색 엔진은?`, o: [`Shodan`, `Snort`, `Nessus`, `Tripwire`], a: 0, e: `Shodan은 열린 포트와 서비스 배너를 수집해 검색해 줘요.` },
{ q: `FIN·NULL·Xmas 같은 스텔스 스캔에서 열린 포트의 반응은?`, o: [`SYN/ACK 응답`, `RST 응답`, `응답 없음`, `ICMP Echo Reply`], a: 2, e: `열린 포트는 이런 비정상 패킷을 무시해 응답이 없고, 닫힌 포트는 RST로 응답해요.` },
{ q: `호스트 운영체제 없이 하드웨어 위에서 바로 실행되는 하이퍼바이저는?`, o: [`Type 1 (베어메탈)`, `Type 2 (호스트형)`, `컨테이너 엔진`, `에뮬레이터`], a: 0, e: `ESXi, Xen, Hyper-V 같은 Type 1이에요. VirtualBox는 Type 2예요.` },
{ q: `컨테이너 보안 권고로 옳지 않은 것은?`, o: [`최소한의 구성 요소만 담은 이미지를 쓴다.`, `컨테이너는 일반 사용자 권한으로 실행한다.`, `이미지의 취약점을 스캔한다.`, `호스트 장치 접근이 편하도록 --privileged 옵션으로 실행한다.`], a: 3, e: `--privileged는 호스트에 대한 거의 모든 접근을 열어 줘서 탈출 위험이 커요.` },
{ q: `제로 트러스트 원칙에 해당하지 않는 것은?`, o: [`모든 접근 요청을 검증한다.`, `최소 권한을 부여한다.`, `네트워크를 잘게 나눠 접근을 통제한다.`, `내부망에 접속한 사용자는 신뢰하고 추가 검증을 생략한다.`], a: 3, e: `제로 트러스트는 위치(내부망)만으로 신뢰하지 않아요.` },
{ q: `소프트웨어를 구성하는 컴포넌트와 버전, 라이선스를 목록으로 정리해 취약한 구성 요소를 빠르게 찾게 해 주는 것은?`, o: [`SBOM`, `CVSS`, `SIEM`, `DLP`], a: 0, e: `SBOM(Software Bill of Materials)이에요. Log4Shell 같은 사고 때 영향 범위를 빨리 파악할 수 있어요.` },
{ q: `FIDO 인증에 대한 설명으로 옳지 않은 것은?`, o: [`등록할 때 기기가 만든 공개키만 서버에 저장한다.`, `인증할 때 기기는 서버가 보낸 challenge에 개인키로 서명한다.`, `생체 정보를 서버에 저장해 두었다가 비교한다.`, `키가 도메인에 묶여 있어 피싱에 강하다.`], a: 2, e: `생체 정보와 개인키는 기기 안에만 있고 서버로 보내지 않아요.` },
{ q: `TLS 1.3의 변화로 옳지 않은 것은?`, o: [`핸드셰이크를 1-RTT로 줄였다.`, `RSA 키 교환 방식을 기본으로 사용한다.`, `RC4, 3DES 같은 취약한 알고리즘을 제거했다.`, `서버 인증서도 암호화해서 보낸다.`], a: 1, e: `TLS 1.3은 RSA 키 교환을 없애고 (EC)DHE만 써서 전방향 안전성을 기본으로 해요.` },
{ q: `systemd 저널에서 이번 부팅 이후의 로그만 보는 명령은?`, o: [`journalctl -b`, `journalctl -f`, `journalctl -u`, `dmesg -c`], a: 0, e: `-b(boot)가 이번 부팅, -f는 실시간 따라가기, -u는 특정 서비스예요.` }
]
});

/* ───────────────────────── ⑤ OWASP 비교 ───────────────────────── */
ISEC.modules.push({
id: 'owasp', no: '⑤', title: 'OWASP Top 10: 2017 · 2021 · 2025 비교', short: 'OWASP 비교',
lead: '이 과목은 OWASP 개정판을 2~4년 늦게 반영해 왔어요(2017년판은 2021·2023년에, 2021년판은 2025년에 출제). 2027년에는 2021년판과 2025년판을 함께 알아야 안전해요. 2025년판 목록은 OWASP 공식 페이지 기준이에요.',
sections: [
{ id: 'o1', title: 'OWASP와 Top 10', html: `
<p>[[OWASP]](Open Worldwide Application Security Project)는 웹 애플리케이션 보안을 연구하는 비영리 단체예요. OWASP Top 10은 가장 심각한 웹 애플리케이션 보안 <b>위험</b> 10가지를 정리한 인식 제고용 문서로, 보안 기준이나 점검표로 쓰라고 만든 것은 아니에요. 2003년 이후 2004·2007·2010·2013·2017·2021·2025년에 개정됐어요.</p>
${H.t(['연도', '이 과목의 출제'], [
  ['2017년판', '2021년 문 16(Broken Access Control), 2023년 문 13(Injection)'],
  ['2021년판', '2025년 문 10(SSRF)'],
  ['2025년판', '아직 출제 없음 → 2027년 후보']
])}
` },
{ id: 'o2', title: '세 판 한눈에 비교', html: `
${H.t(['순위', '2017', '2021', '2025'], [
  ['1', 'Injection', 'Broken Access Control', '[[Broken Access Control]] (SSRF 통합)'],
  ['2', 'Broken Authentication', 'Cryptographic Failures', '[[Security Misconfiguration]]'],
  ['3', 'Sensitive Data Exposure', 'Injection', '[[Software Supply Chain Failures]] (신규)'],
  ['4', 'XML External Entities (XXE)', 'Insecure Design', 'Cryptographic Failures'],
  ['5', 'Broken Access Control', 'Security Misconfiguration', '[[Injection]]'],
  ['6', 'Security Misconfiguration', 'Vulnerable and Outdated Components', 'Insecure Design'],
  ['7', 'Cross-Site Scripting (XSS)', 'Identification and Authentication Failures', '[[Authentication Failures]]'],
  ['8', 'Insecure Deserialization', 'Software and Data Integrity Failures', 'Software or Data Integrity Failures'],
  ['9', 'Using Components with Known Vulnerabilities', 'Security Logging and Monitoring Failures', '[[Security Logging & Alerting Failures]]'],
  ['10', 'Insufficient Logging & Monitoring', 'Server-Side Request Forgery (SSRF)', '[[Mishandling of Exceptional Conditions]] (신규)']
])}
` },
{ id: 'o3', title: '2017 → 2021 무엇이 바뀌었나', html: `
${H.t(['2017', '2021에서'], [
  ['A7 XSS', '[[A03 Injection]]에 통합'],
  ['A4 XXE', '[[A05 Security Misconfiguration]]에 통합'],
  ['A8 Insecure Deserialization', 'A08 Software and Data Integrity Failures에 통합'],
  ['A3 Sensitive Data Exposure', 'A02 Cryptographic Failures (증상 대신 원인 중심 이름)'],
  ['A2 Broken Authentication', 'A07 Identification and Authentication Failures'],
  ['A9 Using Components with Known Vulnerabilities', 'A06 Vulnerable and Outdated Components'],
  ['A10 Insufficient Logging & Monitoring', 'A09 Security Logging and Monitoring Failures'],
  ['(없음)', '신규: [[A04 Insecure Design]], [[A08 Software and Data Integrity Failures]], [[A10 SSRF]]']
])}
<p>Broken Access Control은 5위에서 1위로 올랐고, Injection은 1위에서 3위로 내려갔어요.</p>
` },
{ id: 'o4', title: '2021 → 2025 무엇이 바뀌었나', html: `
${H.t(['변화', '내용'], [
  ['신규 2개', '[[A03 Software Supply Chain Failures]], [[A10 Mishandling of Exceptional Conditions]]'],
  ['통합', '2021년 A10 [[SSRF]]가 [[A01 Broken Access Control]]에 합쳐짐'],
  ['확대', '2021년 A06 Vulnerable and Outdated Components가 A03으로 넓어짐 → 의존성, 빌드 시스템, 배포 인프라 등 소프트웨어 생태계 전반의 침해'],
  ['순위 상승', 'Security Misconfiguration 5위 → [[2위]]'],
  ['순위 하락', 'Cryptographic Failures 2위 → 4위, [[Injection 3위 → 5위]](처음으로 Top 3 밖), Insecure Design 4위 → 6위'],
  ['이름 변경', 'A07 Identification and Authentication Failures → [[Authentication Failures]]<br>A09 Security Logging and Monitoring Failures → Security Logging & [[Alerting]] Failures (경보가 실제 대응으로 이어져야 한다는 점 강조)<br>A08 "and" → "or"'],
  ['유지', 'A01, A07, A08, A09는 순위 그대로']
])}
${H.trap('"2025년판에서 SSRF는 독립 항목이다", "Injection은 여전히 1위다", "XSS는 독립 항목이다" → 모두 틀린 문장이에요.')}
` },
{ id: 'o5', title: '항목별 한 줄 정리 (2025 기준)', html: `
${H.t(['항목', '한 줄 정의', '예'], [
  ['A01 Broken Access Control', '권한 검증이 빠져 허용되지 않은 기능·데이터에 접근', 'URL의 사용자 번호만 바꿔 남의 정보 열람(IDOR), 관리자 페이지 접근, SSRF'],
  ['A02 Security Misconfiguration', '보안 설정이 잘못되거나 기본값 그대로', '기본 계정, 디렉터리 인덱싱, 상세 에러 노출, 불필요한 기능, XXE'],
  ['A03 Software Supply Chain Failures', '의존성·빌드·배포 과정에서의 침해', '취약하거나 악성인 라이브러리, 빌드 서버 침해 (Log4Shell, SolarWinds)'],
  ['A04 Cryptographic Failures', '암호를 쓰지 않거나 잘못 씀', '평문 전송, MD5·SHA-1, 하드코딩된 키'],
  ['A05 Injection', '신뢰할 수 없는 데이터가 명령이나 쿼리로 해석됨', 'SQL·OS 명령·LDAP 인젝션, XSS'],
  ['A06 Insecure Design', '설계 단계에서 보안을 고려하지 않음', '위협 모델링 없음, 비즈니스 로직 결함'],
  ['A07 Authentication Failures', '인증·세션 관리 결함', '무차별 대입 허용, 약한 패스워드, 세션 만료 없음'],
  ['A08 Software or Data Integrity Failures', '무결성을 검증하지 않은 코드·데이터를 신뢰', '서명 없는 업데이트, 안전하지 않은 역직렬화'],
  ['A09 Security Logging & Alerting Failures', '로그와 경보가 부족해 침해를 알아채지 못함', '로그인 실패 미기록, 경보 없음'],
  ['A10 Mishandling of Exceptional Conditions', '오류·예외 같은 비정상 상황을 잘못 처리', '예외 처리 누락, 실패하면 오히려 허용(fail-open), 에러로 정보 노출']
])}
` }
],
quiz: [
{ q: `OWASP Top 10 2017의 1위 항목은?`, o: [`Broken Access Control`, `Injection`, `Cross-Site Scripting`, `Broken Authentication`], a: 1, e: `2017년판 A1은 Injection이고, 2021년부터 Broken Access Control이 1위예요.`, t: `2023 기출 응용` },
{ q: `OWASP Top 10 2021에 새로 추가된 항목이 아닌 것은?`, o: [`Insecure Design`, `Server-Side Request Forgery`, `Software and Data Integrity Failures`, `Injection`], a: 3, e: `Injection은 2017년판에도 있던 항목이에요.` },
{ q: `OWASP Top 10 2021에서 XSS가 통합된 항목은?`, o: [`Injection`, `Security Misconfiguration`, `Broken Access Control`, `Insecure Design`], a: 0, e: `XSS는 브라우저에서 해석되는 일종의 인젝션으로 보고 Injection에 묶였어요.` },
{ q: `OWASP Top 10 2021에서 XML External Entities(XXE)가 통합된 항목은?`, o: [`Injection`, `Security Misconfiguration`, `Cryptographic Failures`, `Vulnerable and Outdated Components`], a: 1, e: `XXE는 XML 파서의 위험한 기본 설정 문제로 보고 Security Misconfiguration에 묶였어요.` },
{ q: `OWASP Top 10 2025에 새로 추가된 항목만을 모두 고르면?`, box: [`ㄱ. Software Supply Chain Failures`, `ㄴ. Mishandling of Exceptional Conditions`, `ㄷ. Server-Side Request Forgery`, `ㄹ. Insecure Design`], o: [`ㄱ, ㄴ`, `ㄱ, ㄷ`, `ㄴ, ㄹ`, `ㄷ, ㄹ`], a: 0, e: `SSRF는 2021년 신규였고 2025년에는 Broken Access Control에 통합됐어요. Insecure Design은 2021년 신규예요.` },
{ q: `OWASP Top 10 2025에서 SSRF는 어떻게 되었는가?`, o: [`1위로 올라섰다.`, `Broken Access Control에 통합되었다.`, `Injection에 통합되었다.`, `Top 10에서 완전히 빠지고 다른 목록으로 옮겨졌다.`], a: 1, e: `SSRF는 접근통제 우회 문제로 보고 A01 Broken Access Control에 합쳐졌어요.` },
{ q: `OWASP Top 10 2025의 1위 항목은?`, o: [`Security Misconfiguration`, `Injection`, `Broken Access Control`, `Software Supply Chain Failures`], a: 2, e: `Broken Access Control이 2021년에 이어 1위를 지켰어요.` },
{ q: `OWASP Top 10 2025에서 5위에서 2위로 오른 항목은?`, o: [`Security Misconfiguration`, `Cryptographic Failures`, `Insecure Design`, `Authentication Failures`], a: 0, e: `Security Misconfiguration이 2위로 올랐어요.` },
{ q: `OWASP Top 10 2025에 대한 설명으로 옳지 않은 것은?`, o: [`Injection은 처음으로 Top 3 밖인 5위가 되었다.`, `A03은 2021년의 Vulnerable and Outdated Components를 확대한 항목이다.`, `A09는 Security Logging & Alerting Failures로 이름이 바뀌었다.`, `Injection은 여전히 1위를 유지했다.`], a: 3, e: `Injection은 2017년 1위, 2021년 3위, 2025년 5위로 내려왔어요.` },
{ q: `OWASP Top 10 2025의 A03 Software Supply Chain Failures가 확대한 2021년판 항목은?`, o: [`Vulnerable and Outdated Components`, `Insecure Design`, `Security Logging and Monitoring Failures`, `Cryptographic Failures`], a: 0, e: `취약한 컴포넌트 문제를 의존성, 빌드, 배포 인프라 등 공급망 전체로 넓혔어요.` },
{ q: `"인증된 사용자가 수행할 수 있는 것에 대한 제한이 제대로 적용되지 않아, 다른 사용자의 계정에 접근하거나 민감한 파일을 보고 데이터를 수정할 수 있다"에 해당하는 OWASP 항목은?`, o: [`Broken Authentication`, `Broken Access Control`, `Insufficient Logging & Monitoring`, `Sensitive Data Exposure`], a: 1, e: `권한 검증 실패는 Broken Access Control이에요. 인증 자체의 결함은 Broken Authentication이에요.`, t: `2021 기출` },
{ q: `예외 처리 누락, 실패 시 오히려 접근을 허용하는(fail-open) 동작처럼 비정상 상황을 잘못 처리하는 문제를 다루는 OWASP 2025 신규 항목은?`, o: [`Insecure Design`, `Security Misconfiguration`, `Mishandling of Exceptional Conditions`, `Software or Data Integrity Failures`], a: 2, e: `2025년 A10 Mishandling of Exceptional Conditions예요.` }
]
});
}
