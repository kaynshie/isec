/* terminal.js — 리눅스 실습용 시뮬레이션 터미널 (브라우저 · Node 공용)
   실제 셸이 아니라, 시험에 나오는 파일과 명령만 흉내 낸 연습용 환경이에요.
   ISEC_TERM.Shell  : 가상 파일 시스템 + 명령 해석기 (DOM 없이 동작)
   ISEC_TERM.mount  : 화면에 터미널을 붙이는 함수 */
(function (root) {
'use strict';

const DAY = 86400000;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const p2 = n => (n < 10 ? '0' : '') + n;
const lp = (s, w) => { s = String(s); return s.length >= w ? s : ' '.repeat(w - s.length) + s; };
const rp = (s, w) => { s = String(s); return s.length >= w ? s : s + ' '.repeat(w - s.length); };
const T = (y, mo, d, h, mi, s) => new Date(y, mo - 1, d, h || 0, mi || 0, s || 0).getTime();
const C = (cls, txt) => '\u0001' + cls + '\u0002' + txt + '\u0003';
const stripC = s => String(s).replace(/\u0001\w+\u0002([^\u0003]*)\u0003/g, '$1');
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const blen = s => { try { return new TextEncoder().encode(s).length; } catch (e) { return unescape(encodeURIComponent(s)).length; } };
const MSG = { ENOENT: 'No such file or directory', EACCES: 'Permission denied', ENOTDIR: 'Not a directory', EISDIR: 'Is a directory', EEXIST: 'File exists', EPERM: 'Operation not permitted' };

class ShErr extends Error { constructor(m, code) { super(m); this.code = code == null ? 1 : code; } }
class FsErr extends Error { constructor(code) { super(MSG[code] || code); this.fs = code; } }

/* ── 계정 ── */
const USERS = [
  ['root', 0, 0, 'root', '/root', '/bin/bash'],
  ['daemon', 1, 1, 'daemon', '/usr/sbin', '/usr/sbin/nologin'],
  ['bin', 2, 2, 'bin', '/bin', '/usr/sbin/nologin'],
  ['sys', 3, 3, 'sys', '/dev', '/usr/sbin/nologin'],
  ['sync', 4, 65534, 'sync', '/bin', '/bin/sync'],
  ['games', 5, 60, 'games', '/usr/games', '/usr/sbin/nologin'],
  ['man', 6, 12, 'man', '/var/cache/man', '/usr/sbin/nologin'],
  ['lp', 7, 7, 'lp', '/var/spool/lpd', '/usr/sbin/nologin'],
  ['mail', 8, 8, 'mail', '/var/mail', '/usr/sbin/nologin'],
  ['www-data', 33, 33, 'www-data', '/var/www', '/usr/sbin/nologin'],
  ['sshd', 105, 65534, '', '/run/sshd', '/usr/sbin/nologin'],
  ['nobody', 65534, 65534, 'nobody', '/nonexistent', '/usr/sbin/nologin'],
  ['student', 1000, 1000, 'Student,,,', '/home/student', '/bin/bash'],
  ['anthony', 1001, 1001, 'Anthony Kim,,,', '/home/anthony', '/bin/bash']
].map(([name, uid, gid, gecos, home, shell]) => ({ name, uid, gid, gecos, home, shell }));

const GROUPS = [
  ['root', 0, []], ['daemon', 1, []], ['bin', 2, []], ['sys', 3, []], ['adm', 4, []], ['tty', 5, []],
  ['disk', 6, []], ['lp', 7, []], ['mail', 8, []], ['man', 12, []], ['sudo', 27, ['student']],
  ['www-data', 33, []], ['shadow', 42, []], ['utmp', 43, []], ['games', 60, []],
  ['users', 100, ['student', 'anthony']], ['crontab', 104, []], ['student', 1000, []],
  ['anthony', 1001, []], ['nogroup', 65534, []]
].map(([name, gid, mem]) => ({ name, gid, mem }));

const H6 = '$6$L9Qe8f3w$Yp4Zx1dKj0mR7vT2aB9cN5sF6gH3jL8qW1eR4tY7uI0oP2aS5dF8gH1jK4lZ7xC0vB3nM6ruKuT0';
const SHADOW0 = {
  root: [H6, 18365, 0, 99999, 7, '', ''],
  daemon: ['*', 19993, 0, 99999, 7, '', ''], bin: ['*', 19993, 0, 99999, 7, '', ''], sys: ['*', 19993, 0, 99999, 7, '', ''],
  sync: ['*', 19993, 0, 99999, 7, '', ''], games: ['*', 19993, 0, 99999, 7, '', ''], man: ['*', 19993, 0, 99999, 7, '', ''],
  lp: ['*', 19993, 0, 99999, 7, '', ''], mail: ['*', 19993, 0, 99999, 7, '', ''], 'www-data': ['*', 19993, 0, 99999, 7, '', ''],
  sshd: ['!', 19993, 0, 99999, 7, '', ''], nobody: ['*', 19993, 0, 99999, 7, '', ''],
  student: ['$6$kR2vXp9Q$Wq8Lm3Nz5Vb7Xc1Pd4Fs6Gh9Jk2Ly4Tr8Ue1Io3Pa5Sd7Fg9Hj2Kl4Zx6Cv8Bn0MqW3eR5tY', 20750, 0, 99999, 7, '', ''],
  anthony: ['$6$Tn5wHc1Z$Ab3Cd5Ef7Gh9Ij1Kl3Mn5Op7Qr9St1Uv3Wx5Yz7Ab9Cd1Ef3Gh5Ij7Kl9Mn1Op3Qr5St7Uv9Wx1', 20700, 1, 90, 7, 5, 21184]
};

/* ── 로그인 기록 (wtmp · btmp · lastlog · utmp) ── */
const WTMP = [
  ['student', 'pts/0', '192.168.0.15', 'Mon Nov 30 20:41   still logged in'],
  ['anthony', 'pts/1', '10.10.1.23', 'Mon Nov 30 13:02 - 15:47  (02:45)'],
  ['reboot', 'system boot', '6.8.0-49-generic', 'Mon Nov 30 08:58   still running'],
  ['root', 'tty1', '', 'Sun Nov 29 22:10 - 22:31  (00:21)'],
  ['student', 'pts/0', '192.168.0.15', 'Sun Nov 29 19:05 - 23:40  (04:35)'],
  ['reboot', 'system boot', '6.8.0-49-generic', 'Sun Nov 29 18:59 - 08:57  (13:58)']
];
const BTMP = [
  ['root', 'ssh:notty', '203.0.113.7', 'Mon Nov 30 03:12 - 03:12  (00:00)'],
  ['root', 'ssh:notty', '203.0.113.7', 'Mon Nov 30 03:12 - 03:12  (00:00)'],
  ['admin', 'ssh:notty', '203.0.113.7', 'Mon Nov 30 03:11 - 03:11  (00:00)'],
  ['test', 'ssh:notty', '198.51.100.24', 'Sun Nov 29 23:58 - 23:58  (00:00)'],
  ['student', 'pts/0', '192.168.0.15', 'Sun Nov 29 19:04 - 19:04  (00:00)']
];
const LASTLOG = {
  root: ['tty1', '', 'Sun Nov 29 22:10:03 +0900 2026'],
  student: ['pts/0', '192.168.0.15', 'Mon Nov 30 20:41:17 +0900 2026'],
  anthony: ['pts/1', '10.10.1.23', 'Mon Nov 30 13:02:51 +0900 2026']
};

const DMESG = [
  '[    0.000000] Linux version 6.8.0-49-generic (buildd@lcy02-amd64-103) (x86_64-linux-gnu-gcc-13 13.2.0) #49-Ubuntu SMP PREEMPT_DYNAMIC',
  '[    0.000000] Command line: BOOT_IMAGE=/boot/vmlinuz-6.8.0-49-generic root=UUID=3f1c0b6e ro quiet splash',
  '[    0.000000] BIOS-provided physical RAM map:',
  '[    0.004312] DMI: QEMU Standard PC (Q35 + ICH9, 2009), BIOS 1.16.3 04/01/2014',
  '[    0.125004] Memory: 3985104K/4193784K available',
  '[    0.402117] Spectre V2 : Mitigation: Enhanced / Automatic IBRS',
  '[    1.016845] SCSI subsystem initialized',
  '[    1.802233] sd 2:0:0:0: [sda] 41943040 512-byte logical blocks: (21.5 GB/20.0 GiB)',
  '[    1.810455]  sda: sda1 sda2',
  '[    1.904118] sd 3:0:0:0: [sdb] 20971520 512-byte logical blocks: (10.7 GB/10.0 GiB)',
  '[    1.911020]  sdb: sdb1',
  '[    2.401122] EXT4-fs (sda2): mounted filesystem with ordered data mode. Quota mode: none.',
  '[    3.882001] systemd[1]: systemd 255.4-1ubuntu8 running in system mode',
  '[    4.120334] e1000e 0000:00:02.0 enp0s2: NIC Link is Up 1000 Mbps Full Duplex',
  '[    5.901223] audit: type=1400 apparmor="STATUS" operation="profile_load" name="/usr/sbin/sshd"',
  '[    6.334509] EXT4-fs (sdb1): mounted filesystem with ordered data mode. Quota mode: none.'
].join('\n') + '\n';

const TXT = {
  logindefs: '# /etc/login.defs (일부) - 새 계정의 패스워드 정책 기본값\nPASS_MAX_DAYS   99999\nPASS_MIN_DAYS   0\nPASS_MIN_LEN    8\nPASS_WARN_AGE   7\nUID_MIN         1000\nUID_MAX         60000\nUMASK           022\nENCRYPT_METHOD  SHA512\n',
  crontab: '# /etc/crontab: system-wide crontab\nSHELL=/bin/sh\nPATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin\n\n# m  h  dom mon dow user  command\n17 *  *   *   *   root  cd / && run-parts --report /etc/cron.hourly\n25 6  *   *   *   root  run-parts --report /etc/cron.daily\n47 6  *   *   7   root  run-parts --report /etc/cron.weekly\n52 6  1   *   *   root  run-parts --report /etc/cron.monthly\n',
  fstab: '# <file system>   <mount point>  <type>  <options>          <dump> <pass>\nUUID=3f1c0b6e      /              ext4    errors=remount-ro  0      1\nUUID=7A2B-91C4     /boot/efi      vfat    umask=0077         0      1\n/dev/sdb1          /data          ext4    defaults,nosuid    0      2\n/swap.img          none           swap    sw                 0      0\n',
  hosts: '127.0.0.1     localhost\n127.0.1.1     security\n192.168.0.10  logserver\n',
  sudoers: 'Defaults  env_reset\nDefaults  secure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\nroot    ALL=(ALL:ALL) ALL\n%sudo   ALL=(ALL:ALL) ALL\n',
  securetty: '# root가 직접 로그인할 수 있는 터미널 목록\n# pts/* 항목이 없으면 Telnet으로 root 원격 로그인을 할 수 없어요\nconsole\ntty1\ntty2\n',
  rsyslog: '# /etc/rsyslog.conf (일부)\n*.info;mail.none;authpriv.none;cron.none   /var/log/messages\nauthpriv.*                                 /var/log/secure\nmail.*                                     -/var/log/maillog\ncron.*                                     /var/log/cron\n*.emerg                                    :omusrmsg:*\nlocal7.*                                   /var/log/boot.log\n#*.*  @192.168.0.10:514                    # 원격 로그 서버로 보내기\n',
  sshd: '# /etc/ssh/sshd_config (일부)\nPort 22\nPermitRootLogin no\nPasswordAuthentication yes\nPubkeyAuthentication yes\nMaxAuthTries 5\nClientAliveInterval 300\nX11Forwarding no\n',
  pamsu: 'auth       sufficient pam_rootok.so\n# 아래 줄의 주석을 풀면 sudo(wheel) 그룹만 su를 쓸 수 있어요\n# auth     required   pam_wheel.so\nauth       include    common-auth\n',
  grub: '# /boot/grub/grub.cfg (일부)\nset timeout=5\nmenuentry \'Ubuntu\' {\n  linux /boot/vmlinuz-6.8.0-49-generic root=UUID=3f1c0b6e ro quiet splash\n}\n',
  bashrc: '# ~/.bashrc\nexport HISTSIZE=1000\nalias ll=\'ls -l\'\numask 022\n',
  memo: '오늘 할 일\n- 미션 1~16 끝내기\n- shadow 9개 필드: 계정:해시:최종변경:최소:최대:경고:비활성:만료:예약\n- 2027년 시험은 과목당 25문항!\n',
  run: '#!/bin/bash\necho "Hello, $USER"\n',
  checkdisk: '#!/bin/bash\ndf -h / | tail -1 >> /home/student/lab/disk.log\n',
  backup: '#!/bin/bash\ntar czf /tmp/home_backup.tgz /home/student/lab\n',
  anthony: '회의록 초안 (anthony만 읽을 수 있음)\n',
  secret: 'root만 읽을 수 있는 파일이에요. sudo나 su - 로 읽었다면 성공!\n',
  report: 'anthony의 보고서. student는 이 파일을 지울 수 없어요(Sticky Bit).\n',
  stdio: '/* stdio.h (일부) — C 표준 입출력 헤더 */\n#ifndef _STDIO_H\n#define _STDIO_H 1\nextern int printf (const char *__restrict __format, ...);\nextern char *fgets (char *__restrict __s, int __n, FILE *__restrict __stream);\n#endif\n',
  secure: 'Nov 30 03:11:58 security sshd[1822]: Invalid user admin from 203.0.113.7 port 50118\nNov 30 03:11:58 security sshd[1822]: Failed password for invalid user admin from 203.0.113.7 port 50118 ssh2\nNov 30 03:12:01 security sshd[1825]: Failed password for root from 203.0.113.7 port 50122 ssh2\nNov 30 03:12:02 security sshd[1827]: Failed password for root from 203.0.113.7 port 50124 ssh2\nNov 30 13:02:51 security sshd[2210]: Accepted password for anthony from 10.10.1.23 port 51544 ssh2\nNov 30 20:41:17 security sshd[2738]: Accepted publickey for student from 192.168.0.15 port 52211 ssh2\nNov 30 20:52:04 security su[2802]: (to root) student on pts/0\n',
  messages: 'Nov 30 08:58:12 security kernel: Linux version 6.8.0-49-generic\nNov 30 08:58:20 security systemd[1]: Started OpenSSH server daemon.\nNov 30 08:58:21 security systemd[1]: Started Command Scheduler.\nNov 30 09:00:01 security CROND[1102]: (root) CMD (run-parts /etc/cron.hourly)\n',
  bootlog: '[  OK  ] Started Journal Service.\n[  OK  ] Mounted /boot/efi.\n[  OK  ] Started System Logging Service.\n[  OK  ] Started OpenSSH server daemon.\n[FAILED] Failed to start Apache HTTP Server.\n[  OK  ] Started Command Scheduler.\n',
  cronlog: 'Nov 30 21:00:01 security CROND[2890]: (student) CMD (/home/student/lab/check_disk.sh)\nNov 30 21:10:01 security CROND[2911]: (student) CMD (/home/student/lab/check_disk.sh)\n',
  cronStudent: '# m h  dom mon dow   command\n*/10 * * * * /home/student/lab/check_disk.sh\n30 2 * * 1 /home/student/lab/backup.sh\n',
  cronRoot: '# m h dom mon dow command\n0 3 * * * /usr/bin/find /tmp -type f -mtime +7 -delete\n'
};

const OLD = T(2024, 4, 9, 13, 22), ETC = T(2026, 9, 4, 10, 12), BOOT = T(2026, 11, 30, 8, 58), NOW0 = T(2026, 11, 30, 9, 0);
const B = { bin: true };
/* [경로, 종류, 모드, 소유자, 그룹, 옵션] */
const SPEC = [
  ['/', 'd', 0o755, 'root', 'root'],
  ['/bin', 'd', 0o755, 'root', 'root'],
  ['/bin/bash', 'f', 0o755, 'root', 'root', { size: 1446024, bin: true, m: OLD }],
  ['/bin/sh', 'f', 0o755, 'root', 'root', { size: 125688, bin: true, m: OLD }],
  ['/bin/ls', 'f', 0o755, 'root', 'root', { size: 142312, bin: true, m: OLD }],
  ['/bin/cat', 'f', 0o755, 'root', 'root', { size: 35280, bin: true, m: OLD }],
  ['/bin/su', 'f', 0o4755, 'root', 'root', { size: 55680, bin: true, m: OLD }],
  ['/bin/mount', 'f', 0o4755, 'root', 'root', { size: 51368, bin: true, m: OLD }],
  ['/bin/umount', 'f', 0o4755, 'root', 'root', { size: 35128, bin: true, m: OLD }],
  ['/boot', 'd', 0o755, 'root', 'root', { m: BOOT }],
  ['/boot/vmlinuz-6.8.0-49-generic', 'f', 0o600, 'root', 'root', { size: 14928264, bin: true, m: OLD }],
  ['/boot/grub', 'd', 0o755, 'root', 'root'],
  ['/boot/grub/grub.cfg', 'f', 0o444, 'root', 'root', { body: TXT.grub, m: OLD }],
  ['/dev', 'd', 0o755, 'root', 'root', { m: BOOT }],
  ['/dev/null', 'c', 0o666, 'root', 'root', { dev: [1, 3], m: BOOT }],
  ['/dev/tty', 'c', 0o666, 'root', 'tty', { dev: [5, 0], m: BOOT }],
  ['/dev/sda', 'b', 0o660, 'root', 'disk', { dev: [8, 0], m: BOOT }],
  ['/dev/sda1', 'b', 0o660, 'root', 'disk', { dev: [8, 1], m: BOOT }],
  ['/dev/sda2', 'b', 0o660, 'root', 'disk', { dev: [8, 2], m: BOOT }],
  ['/dev/sdb1', 'b', 0o660, 'root', 'disk', { dev: [8, 17], m: BOOT }],
  ['/data', 'd', 0o755, 'root', 'root'],
  ['/etc', 'd', 0o755, 'root', 'root', { m: ETC }],
  ['/etc/passwd', 'f', 0o644, 'root', 'root', { gen: 'passwd', m: ETC }],
  ['/etc/shadow', 'f', 0o640, 'root', 'shadow', { gen: 'shadow', m: ETC }],
  ['/etc/group', 'f', 0o644, 'root', 'root', { gen: 'group', m: ETC }],
  ['/etc/gshadow', 'f', 0o640, 'root', 'shadow', { gen: 'gshadow', m: ETC }],
  ['/etc/login.defs', 'f', 0o644, 'root', 'root', { body: TXT.logindefs, m: OLD }],
  ['/etc/crontab', 'f', 0o644, 'root', 'root', { body: TXT.crontab, m: OLD }],
  ['/etc/fstab', 'f', 0o644, 'root', 'root', { body: TXT.fstab, m: OLD }],
  ['/etc/hosts', 'f', 0o644, 'root', 'root', { body: TXT.hosts, m: OLD }],
  ['/etc/sudoers', 'f', 0o440, 'root', 'root', { body: TXT.sudoers, m: OLD }],
  ['/etc/securetty', 'f', 0o600, 'root', 'root', { body: TXT.securetty, m: OLD }],
  ['/etc/rsyslog.conf', 'f', 0o644, 'root', 'root', { body: TXT.rsyslog, m: OLD }],
  ['/etc/ssh', 'd', 0o755, 'root', 'root'],
  ['/etc/ssh/sshd_config', 'f', 0o644, 'root', 'root', { body: TXT.sshd, m: ETC }],
  ['/etc/pam.d', 'd', 0o755, 'root', 'root'],
  ['/etc/pam.d/su', 'f', 0o644, 'root', 'root', { body: TXT.pamsu, m: OLD }],
  ['/home', 'd', 0o755, 'root', 'root'],
  ['/home/student', 'd', 0o750, 'student', 'student'],
  ['/home/student/.bashrc', 'f', 0o644, 'student', 'student', { body: TXT.bashrc, m: ETC }],
  ['/home/student/memo.txt', 'f', 0o644, 'student', 'student', { body: TXT.memo }],
  ['/home/student/lab', 'd', 0o755, 'student', 'student'],
  ['/home/student/lab/run.sh', 'f', 0o755, 'student', 'student', { body: TXT.run }],
  ['/home/student/lab/check_disk.sh', 'f', 0o755, 'student', 'student', { body: TXT.checkdisk }],
  ['/home/student/lab/backup.sh', 'f', 0o700, 'student', 'student', { body: TXT.backup }],
  ['/home/student/lab/box', 'd', 0o755, 'student', 'student'],
  ['/home/anthony', 'd', 0o750, 'anthony', 'anthony'],
  ['/home/anthony/notes.txt', 'f', 0o600, 'anthony', 'anthony', { body: TXT.anthony }],
  ['/root', 'd', 0o700, 'root', 'root'],
  ['/root/.bashrc', 'f', 0o644, 'root', 'root', { body: '# ~/.bashrc\n', m: OLD }],
  ['/root/secret.txt', 'f', 0o600, 'root', 'root', { body: TXT.secret }],
  ['/tmp', 'd', 0o1777, 'root', 'root'],
  ['/tmp/report.txt', 'f', 0o644, 'anthony', 'anthony', { body: TXT.report, m: T(2026, 11, 30, 15, 40) }],
  ['/tmp/old_backup.tar', 'f', 0o644, 1005, 1005, { size: 20480, bin: true, m: T(2026, 3, 2, 11, 5) }],
  ['/usr', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/usr/bin', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/usr/bin/passwd', 'f', 0o4755, 'root', 'root', { size: 64152, bin: true, m: OLD }],
  ['/usr/bin/chage', 'f', 0o2755, 'root', 'shadow', { size: 72184, bin: true, m: OLD }],
  ['/usr/bin/expiry', 'f', 0o2755, 'root', 'shadow', { size: 31312, bin: true, m: OLD }],
  ['/usr/bin/sudo', 'f', 0o4755, 'root', 'root', { size: 277936, bin: true, m: OLD }],
  ['/usr/bin/chsh', 'f', 0o4755, 'root', 'root', { size: 44808, bin: true, m: OLD }],
  ['/usr/bin/chfn', 'f', 0o4755, 'root', 'root', { size: 72712, bin: true, m: OLD }],
  ['/usr/bin/gpasswd', 'f', 0o4755, 'root', 'root', { size: 76248, bin: true, m: OLD }],
  ['/usr/bin/newgrp', 'f', 0o4755, 'root', 'root', { size: 40496, bin: true, m: OLD }],
  ['/usr/bin/crontab', 'f', 0o2755, 'root', 'crontab', { size: 39568, bin: true, m: OLD }],
  ['/usr/bin/wall', 'f', 0o2755, 'root', 'tty', { size: 27008, bin: true, m: OLD }],
  ['/usr/bin/find', 'f', 0o755, 'root', 'root', { size: 282088, bin: true, m: OLD }],
  ['/usr/bin/grep', 'f', 0o755, 'root', 'root', { size: 186000, bin: true, m: OLD }],
  ['/usr/bin/vim', 'f', 0o755, 'root', 'root', { size: 3854768, bin: true, m: OLD }],
  ['/usr/include', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/usr/include/stdio.h', 'f', 0o644, 'root', 'root', { body: TXT.stdio, m: OLD }],
  ['/usr/sbin', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/usr/sbin/nologin', 'f', 0o755, 'root', 'root', { size: 14640, bin: true, m: OLD }],
  ['/usr/sbin/sshd', 'f', 0o755, 'root', 'root', { size: 921344, bin: true, m: OLD }],
  ['/var', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/var/log', 'd', 0o755, 'root', 'root'],
  ['/var/log/wtmp', 'f', 0o664, 'root', 'utmp', { size: 38400, bin: true, hint: 'last' }],
  ['/var/log/btmp', 'f', 0o660, 'root', 'utmp', { size: 7680, bin: true, hint: 'sudo lastb' }],
  ['/var/log/lastlog', 'f', 0o664, 'root', 'utmp', { size: 292292, bin: true, hint: 'lastlog' }],
  ['/var/log/secure', 'f', 0o600, 'root', 'root', { body: TXT.secure }],
  ['/var/log/messages', 'f', 0o600, 'root', 'root', { body: TXT.messages }],
  ['/var/log/boot.log', 'f', 0o600, 'root', 'root', { body: TXT.bootlog, m: BOOT }],
  ['/var/log/cron', 'f', 0o600, 'root', 'root', { body: TXT.cronlog }],
  ['/var/log/dmesg', 'f', 0o644, 'root', 'root', { body: DMESG, m: BOOT }],
  ['/var/run', 'd', 0o755, 'root', 'root', { m: BOOT }],
  ['/var/run/utmp', 'f', 0o664, 'root', 'utmp', { size: 1536, bin: true, hint: 'who 또는 w', m: T(2026, 11, 30, 20, 41) }],
  ['/var/spool', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/var/spool/cron', 'd', 0o755, 'root', 'root', { m: OLD }],
  ['/var/spool/cron/crontabs', 'd', 0o1730, 'root', 'crontab', { m: ETC }],
  ['/var/spool/cron/crontabs/student', 'f', 0o600, 'student', 'crontab', { body: TXT.cronStudent, m: ETC }],
  ['/var/spool/cron/crontabs/root', 'f', 0o600, 'root', 'crontab', { body: TXT.cronRoot, m: ETC }]
];

const CMD_PATH = ['/usr/local/sbin', '/usr/local/bin', '/usr/sbin', '/usr/bin', '/sbin', '/bin'];

function splitFlags(args) {
  const f = new Set(), rest = []; let end = false;
  for (const a of args) {
    if (!end && a === '--') { end = true; continue; }
    if (!end && /^-[A-Za-z]+$/.test(a)) { for (const c of a.slice(1)) f.add(c); } else rest.push(a);
  }
  return { f, rest };
}
const globRe = p => new RegExp('^' + p.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
const cmpName = (a, b) => { const x = a.replace(/^\.+/, '').toLowerCase(), y = b.replace(/^\.+/, '').toLowerCase(); return x < y ? -1 : x > y ? 1 : (a < b ? -1 : a > b ? 1 : 0); };
const baseName = p => p === '/' ? '/' : p.replace(/\/+$/, '').split('/').pop();
const dayStr = d => { const t = new Date(d * DAY); return MON[t.getUTCMonth()] + ' ' + p2(t.getUTCDate()) + ', ' + t.getUTCFullYear(); };
const mdyStr = d => { const t = new Date(d * DAY); return p2(t.getUTCMonth() + 1) + '/' + p2(t.getUTCDate()) + '/' + t.getUTCFullYear(); };

function modeStr(n) {
  const m = n.mode;
  const t = { f: '-', d: 'd', c: 'c', b: 'b', l: 'l' }[n.t];
  const tri = (r, w, x, sp, ch) => (m & r ? 'r' : '-') + (m & w ? 'w' : '-') + (m & sp ? (m & x ? ch : ch.toUpperCase()) : (m & x ? 'x' : '-'));
  return t + tri(0o400, 0o200, 0o100, 0o4000, 's') + tri(0o040, 0o020, 0o010, 0o2000, 's') + tri(0o004, 0o002, 0o001, 0o1000, 't');
}
function lsDate(ms, now) {
  const d = new Date(ms);
  const old = Math.abs(now - ms) > 182 * DAY;
  return MON[d.getMonth()] + ' ' + lp(d.getDate(), 2) + ' ' + (old ? ' ' + d.getFullYear() : p2(d.getHours()) + ':' + p2(d.getMinutes()));
}
function tzStr(d) {
  const off = -d.getTimezoneOffset();
  const s = off >= 0 ? '+' : '-', a = Math.abs(off);
  return s + p2(Math.floor(a / 60)) + p2(a % 60);
}
function isoStr(ms) {
  const d = new Date(ms);
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '.000000000 ' + tzStr(d);
}
function human(n) {
  if (n < 1024) return String(n);
  const u = ['K', 'M', 'G', 'T']; let i = -1; let v = n;
  do { v /= 1024; i++; } while (v >= 1024 && i < u.length - 1);
  return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u[i];
}

class Shell {
  constructor() { this.reset(); }

  reset() {
    this.ino = 131070;
    this.shadow = JSON.parse(JSON.stringify(SHADOW0));
    this.root = this.buildFS();
    this.sess = [{ user: 'student', uid: 1000, cwd: '/home/student', saved: null }];
    this.oldpwd = '';
    this.umask = 0o022;
    this.euid = null;
    this.vars = { HOME: '/home/student', USER: 'student', LOGNAME: 'student', SHELL: '/bin/bash', PATH: CMD_PATH.join(':'), TERM: 'xterm-256color', HOSTNAME: 'security', LANG: 'en_US.UTF-8', HISTSIZE: '1000', MAIL: '/var/mail/student' };
    this.exported = new Set(Object.keys(this.vars));
    this.hist = [];
    this.flags = {};
    this.lastStatus = 0;
    this.mounts = { '/dev/sda2': '/', '/dev/sda1': '/boot/efi', '/dev/sdb1': '/data' };
    this.sudoHinted = false;
    this.suHinted = false;
  }

  /* ── 파일 시스템 ── */
  buildFS() {
    let rootNode = null;
    for (const [path, t, mode, own, grp, o] of SPEC) {
      const opt = o || {};
      const uid = typeof own === 'number' ? own : this.user(own).uid;
      const gid = typeof grp === 'number' ? grp : this.group(grp).gid;
      const n = { t, mode, uid, gid, ino: ++this.ino, mtime: opt.m || NOW0 };
      if (t === 'd') n.kids = {};
      if (opt.body != null) n.body = opt.body;
      if (opt.gen) n.gen = opt.gen;
      if (opt.size != null) n.size = opt.size;
      if (opt.bin) n.bin = true;
      if (opt.hint) n.hint = opt.hint;
      if (opt.dev) n.dev = opt.dev;
      if (path === '/') { rootNode = n; continue; }
      const parent = this.peekFrom(rootNode, path.slice(0, path.lastIndexOf('/')) || '/');
      parent.kids[baseName(path)] = n;
    }
    return rootNode;
  }
  peekFrom(r, ap) {
    let n = r;
    for (const s of ap.split('/').filter(Boolean)) { if (!n || n.t !== 'd') return null; n = n.kids[s]; }
    return n || null;
  }
  peek(path) { return this.peekFrom(this.root, this.abs(path)); }

  content(n) {
    if (n.gen) return this.gen(n.gen);
    return n.body || '';
  }
  gen(k) {
    if (k === 'passwd') return USERS.map(u => [u.name, 'x', u.uid, u.gid, u.gecos, u.home, u.shell].join(':')).join('\n') + '\n';
    if (k === 'shadow') return USERS.map(u => { const s = this.shadow[u.name]; return [u.name].concat(s).concat(['']).join(':'); }).join('\n') + '\n';
    if (k === 'group') return GROUPS.map(g => [g.name, 'x', g.gid, g.mem.join(',')].join(':')).join('\n') + '\n';
    if (k === 'gshadow') return GROUPS.map(g => [g.name, g.name === 'sudo' ? '' : '*', '', g.mem.join(',')].join(':')).join('\n') + '\n';
    return '';
  }
  sizeOf(n) {
    if (n.t === 'd') return 4096;
    if (n.t === 'c' || n.t === 'b') return 0;
    if (n.bin && n.size != null) return n.size;
    return blen(this.content(n));
  }
  nlink(n) { return n.t === 'd' ? 2 + Object.values(n.kids).filter(k => k.t === 'd').length : 1; }

  abs(p) {
    if (p == null || p === '') return this.s.cwd;
    const parts = p.startsWith('/') ? [] : this.s.cwd.split('/').filter(Boolean);
    for (const seg of p.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop(); else parts.push(seg);
    }
    return '/' + parts.join('/');
  }
  walk(ap, cr) {
    cr = cr || this.cred();
    let n = this.root;
    for (const s of ap.split('/').filter(Boolean)) {
      if (n.t !== 'd') throw new FsErr('ENOTDIR');
      if (!this.can(n, cr, 1)) throw new FsErr('EACCES');
      const k = n.kids[s];
      if (!k) throw new FsErr('ENOENT');
      n = k;
    }
    return n;
  }
  parentOf(ap, cr) {
    const dir = ap.slice(0, ap.lastIndexOf('/')) || '/';
    const pn = this.walk(dir, cr);
    if (pn.t !== 'd') throw new FsErr('ENOTDIR');
    return [pn, baseName(ap)];
  }
  can(n, cr, bit) {
    if (cr.uid === 0) return bit === 1 && n.t !== 'd' ? (n.mode & 0o111) !== 0 : true;
    let sh = 0;
    if (n.uid === cr.uid) sh = 6; else if (cr.gids.includes(n.gid)) sh = 3;
    return ((n.mode >> sh) & bit) !== 0;
  }

  /* ── 계정 ── */
  user(name) { return USERS.find(u => u.name === name) || null; }
  userByUid(uid) { return USERS.find(u => u.uid === uid) || null; }
  group(name) { return GROUPS.find(g => g.name === name) || null; }
  groupByGid(gid) { return GROUPS.find(g => g.gid === gid) || null; }
  gidsOf(uid) {
    const u = this.userByUid(uid);
    if (!u) return [uid];
    const g = [u.gid];
    GROUPS.forEach(gr => { if (gr.mem.includes(u.name) && !g.includes(gr.gid)) g.push(gr.gid); });
    return g;
  }
  get s() { return this.sess[this.sess.length - 1]; }
  cred() { const uid = this.euid != null ? this.euid : this.s.uid; return { uid, gids: uid === 0 ? [0] : this.gidsOf(uid) }; }
  uname(uid) { const u = this.userByUid(uid); return u ? u.name : String(uid); }
  gname(gid) { const g = this.groupByGid(gid); return g ? g.name : String(gid); }
  pushSession(u, login) {
    const saved = Object.assign({}, this.vars);
    const cwd = login ? u.home : this.s.cwd;
    this.sess.push({ user: u.name, uid: u.uid, cwd, saved, oldpwd: this.oldpwd });
    Object.assign(this.vars, { HOME: u.home, USER: u.name, LOGNAME: u.name, MAIL: '/var/mail/' + u.name, SHELL: u.shell });
  }
  prompt() {
    const s = this.s, home = this.vars.HOME;
    let cwd = s.cwd;
    if (cwd === home) cwd = '~'; else if (home !== '/' && cwd.startsWith(home + '/')) cwd = '~' + cwd.slice(home.length);
    return { user: s.user + '@security', cwd, sym: s.uid === 0 ? '#' : '$' };
  }
  getVar(n) {
    if (n === 'PWD') return this.s.cwd;
    if (n === 'OLDPWD') return this.oldpwd;
    if (n === 'UID') return String(this.s.uid);
    if (n === 'HOSTNAME') return 'security';
    return this.vars[n] != null ? this.vars[n] : '';
  }

  /* ── 해석 ── */
  expandVar(line, i) {
    const j = i + 1;
    if (line[j] === '{') { const k = line.indexOf('}', j); if (k < 0) return { v: '$', i: i + 1 }; return { v: this.getVar(line.slice(j + 1, k)), i: k + 1 }; }
    if (line[j] === '?') return { v: String(this.lastStatus), i: j + 1 };
    if (line[j] === '$') return { v: '2741', i: j + 1 };
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(line.slice(j));
    if (!m) return { v: '$', i: i + 1 };
    return { v: this.getVar(m[0]), i: j + m[0].length };
  }
  tokenize(line) {
    const segs = [[]]; let cur = null; let i = 0; const L = line.length;
    const push = () => { if (cur !== null) { if (cur.v !== '' || cur.q) segs[segs.length - 1].push(cur); cur = null; } };
    const ensure = () => { if (cur === null) cur = { v: '', q: false, g: false }; };
    while (i < L) {
      const c = line[i];
      if (c === ' ' || c === '\t') { push(); i++; continue; }
      if (c === '|') { push(); segs.push([]); i++; continue; }
      if (c === ';' || c === '&') throw new Error('실습 터미널에서는 ; 와 & 를 지원하지 않아요. 명령을 하나씩 입력해 주세요.');
      if (c === "'") { ensure(); cur.q = true; const j = line.indexOf("'", i + 1); if (j < 0) throw new Error("unexpected EOF while looking for matching `''"); cur.v += line.slice(i + 1, j); i = j + 1; continue; }
      if (c === '"') {
        ensure(); cur.q = true; i++;
        while (i < L && line[i] !== '"') {
          const d = line[i];
          if (d === '\\' && i + 1 < L && '$"\\`'.includes(line[i + 1])) { cur.v += line[i + 1]; i += 2; continue; }
          if (d === '$') { const r = this.expandVar(line, i); cur.v += r.v; i = r.i; continue; }
          cur.v += d; i++;
        }
        if (i >= L) throw new Error('unexpected EOF while looking for matching `"\'');
        i++; continue;
      }
      if (c === '\\') { ensure(); cur.q = true; if (i + 1 < L) { cur.v += line[i + 1]; i += 2; } else i++; continue; }
      if (c === '$') { ensure(); const r = this.expandVar(line, i); cur.v += r.v; i = r.i; continue; }
      if (c === '~' && cur === null && (i + 1 === L || line[i + 1] === '/' || line[i + 1] === ' ')) { ensure(); cur.v += this.vars.HOME; i++; continue; }
      if (c === '2' && cur === null && line[i + 1] === '>') { push(); let op = '2>'; i += 2; if (line[i] === '>') { op = '2>>'; i++; } segs[segs.length - 1].push({ v: op, op: true }); continue; }
      if (c === '>') { push(); let op = '>'; i++; if (line[i] === '>') { op = '>>'; i++; } segs[segs.length - 1].push({ v: op, op: true }); continue; }
      ensure();
      if (c === '*' || c === '?') cur.g = true;
      cur.v += c; i++;
    }
    push();
    return segs;
  }
  glob(w) {
    if (!w.g) return [w.v];
    const ap = this.abs(w.v);
    const dir = ap.slice(0, ap.lastIndexOf('/')) || '/';
    const pat = baseName(ap);
    if (/[*?]/.test(dir)) return [w.v];
    let n;
    try { n = this.walk(dir); } catch (e) { return [w.v]; }
    if (n.t !== 'd' || !this.can(n, this.cred(), 4)) return [w.v];
    const re = globRe(pat);
    const prefix = w.v.includes('/') ? w.v.slice(0, w.v.lastIndexOf('/') + 1) : '';
    const hits = Object.keys(n.kids).filter(k => re.test(k) && (pat.startsWith('.') || !k.startsWith('.'))).sort(cmpName).map(k => prefix + k);
    return hits.length ? hits : [w.v];
  }
  setVar(k, v) { this.vars[k] = v; }

  run(line) {
    const L = String(line).trim();
    const ev = { line: L, cmd: '', args: [], uid: this.s.uid, status: 0, out: '', err: '' };
    const res = { lines: [], ev, clear: false };
    if (!L) return res;
    this.hist.push(L);
    let segs;
    try { segs = this.tokenize(L); } catch (e) {
      res.lines.push({ t: 'err', s: '-bash: ' + e.message }); ev.status = 2; ev.err = e.message; this.lastStatus = 2; return res;
    }
    let stdin = '', out = '', status = 0;
    const errs = [], errsAll = [], hints = [];
    for (let si = 0; si < segs.length; si++) {
      const seg = segs[si];
      const words = []; let redir = null, errNull = false, bad = false;
      for (let k = 0; k < seg.length; k++) {
        const w = seg[k];
        if (w.op) {
          const tgt = seg[k + 1]; k++;
          if (!tgt || tgt.op) { errs.push("-bash: syntax error near unexpected token `newline'"); bad = true; break; }
          if (w.v[0] === '2') errNull = true; else redir = { app: w.v === '>>', path: tgt.v };
        } else words.push.apply(words, this.glob(w));
      }
      if (bad) { status = 2; break; }
      if (!words.length) { if (redir) { const r = this.writeFile(redir.path, '', redir.app); if (r) errs.push(r); } continue; }
      if (words.every(w => /^[A-Za-z_][A-Za-z0-9_]*=/.test(w))) {
        words.forEach(w => { const i = w.indexOf('='); this.setVar(w.slice(0, i), w.slice(i + 1)); });
        status = 0; stdin = ''; continue;
      }
      let cmd = words[0], args = words.slice(1), sudo = false;
      if (cmd === 'll') { cmd = 'ls'; args = ['-l'].concat(args); }
      const io = { stdin, out: [], err: [], hint: [], clear: false };
      let st = 0;
      if (cmd === 'sudo') {
        const r = this.sudoPrep(args, io);
        if (r.stop) { st = r.status; cmd = r.cmd || 'sudo'; args = r.args || args; }
        else { sudo = true; cmd = r.cmd; args = r.args; }
        if (r.stop) {
          if (si === 0) { ev.cmd = cmd; ev.args = args.slice(); ev.status = st; ev.uid = r.uid != null ? r.uid : this.s.uid; }
          errs.push.apply(errs, io.err); errsAll.push.apply(errsAll, io.err); hints.push.apply(hints, io.hint);
          const o = io.out.join(''); stdin = stripC(o); if (si === segs.length - 1) out = o;
          status = st; continue;
        }
      }
      if (si === 0) { ev.cmd = cmd; ev.args = args.slice(); }
      const prev = this.euid;
      if (sudo) this.euid = 0;
      try { st = this.exec(cmd, args, io); }
      catch (e) {
        if (e instanceof ShErr) { if (e.message) io.err.push(e.message); st = e.code; }
        else if (e instanceof FsErr) { io.err.push(cmd + ': ' + e.message); st = 1; }
        else { io.err.push('오류: ' + e.message); st = 1; }
      }
      if (si === 0) ev.uid = this.euid != null ? this.euid : this.s.uid;
      this.euid = prev;
      let o = io.out.join('');
      if (si === 0) ev.out0 = stripC(o);
      if (redir) { if (sudo) this.euid = 0; const r = this.writeFile(redir.path, stripC(o), redir.app); this.euid = prev; if (r) io.err.push(r); o = ''; }
      stdin = stripC(o);
      if (si === segs.length - 1) out = o;
      if (!errNull) errs.push.apply(errs, io.err);
      errsAll.push.apply(errsAll, io.err);
      hints.push.apply(hints, io.hint);
      if (io.clear) res.clear = true;
      if (si === 0) ev.status = st;
      status = st;
    }
    ev.out = stripC(out); ev.err = errsAll.join('\n');
    errs.forEach(s => res.lines.push({ t: 'err', s }));
    if (out) res.lines.push({ t: 'out', s: out.replace(/\n$/, '') });
    hints.forEach(s => res.lines.push({ t: 'hint', s }));
    this.lastStatus = status;
    return res;
  }

  sudoPrep(args, io) {
    if (!args.length) { io.err.push('usage: sudo [-i | -l] command'); return { stop: true, status: 1 }; }
    const me = this.s;
    if (me.uid !== 0 && !this.gidsOf(me.uid).includes(27)) {
      io.err.push(me.user + ' is not in the sudoers file.  This incident will be reported.');
      return { stop: true, status: 1, cmd: args[0], args: args.slice(1) };
    }
    if (me.uid !== 0 && !this.sudoHinted) { io.hint.push('실습 환경이라 sudo 비밀번호 입력은 건너뛰어요.'); this.sudoHinted = true; }
    if (args[0] === '-l') { io.out.push('User ' + me.user + ' may run the following commands on security:\n    (ALL : ALL) ALL\n'); return { stop: true, status: 0 }; }
    if (args[0] === '-i') {
      this.pushSession(this.user('root'), true);
      return { stop: true, status: 0, cmd: 'su', args: ['-'], uid: 0 };
    }
    return { stop: false, cmd: args[0], args: args.slice(1) };
  }

  writeFile(path, data, append) {
    const ap = this.abs(path);
    if (ap === '/dev/null') return null;
    const cr = this.cred();
    try {
      let n = null;
      try { n = this.walk(ap, cr); } catch (e) { if (e.fs !== 'ENOENT') throw e; }
      if (n) {
        if (n.t === 'd') throw new FsErr('EISDIR');
        if (!this.can(n, cr, 2)) throw new FsErr('EACCES');
        if (n.gen) throw new FsErr('EACCES');
        n.body = append ? this.content(n) + data : data; delete n.bin; n.mtime = Date.now();
        return null;
      }
      const [pn, nm] = this.parentOf(ap, cr);
      if (!this.can(pn, cr, 2) || !this.can(pn, cr, 1)) throw new FsErr('EACCES');
      pn.kids[nm] = { t: 'f', mode: 0o666 & ~this.umask, uid: cr.uid, gid: cr.uid === 0 ? 0 : this.userByUid(cr.uid).gid, ino: ++this.ino, mtime: Date.now(), body: data };
      this.flags.lastCreated = { path: ap, umask: this.umask };
      return null;
    } catch (e) { return '-bash: ' + path + ': ' + e.message; }
  }

  readText(path, cmd) {
    const ap = this.abs(path), cr = this.cred();
    const n = this.walk(ap, cr);
    if (n.t === 'd') throw new FsErr('EISDIR');
    if (!this.can(n, cr, 4)) throw new FsErr('EACCES');
    if (n.bin) return { bin: true, n };
    return { text: this.content(n), n };
  }

  exec(cmd, args, io) {
    const fn = CMDS[cmd];
    if (fn) return fn.call(this, args, io) || 0;
    if (/^\.?\.?\//.test(cmd) || /\.sh$/.test(cmd)) { io.hint.push('실습 터미널에서는 스크립트를 실행하지 않아요. 대신 <b>cat</b>으로 내용을 보거나 <b>ls -l</b>로 권한을 확인해 보세요.'); return 126; }
    if (['vi', 'vim', 'nano', 'emacs'].includes(cmd)) { io.hint.push('실습 터미널에는 편집기가 없어요. 파일 내용은 <b>echo "내용" &gt; 파일</b>로 써 볼 수 있어요.'); return 1; }
    if (cmd === 'man') { io.hint.push('실습 터미널에는 man 페이지가 없어요. <b>help</b>로 쓸 수 있는 명령을 확인하세요.'); return 1; }
    io.err.push(cmd + ': command not found');
    io.hint.push('<b>help</b>를 입력하면 실습 터미널에서 쓸 수 있는 명령어 목록이 나와요.');
    return 127;
  }

  complete(line) {
    const m = /(\S*)$/.exec(line); const word = m[1]; const head = line.slice(0, line.length - word.length);
    const first = !head.trim() || /\|\s*$/.test(head) || /^\s*sudo\s+$/.test(head);
    let cands = [];
    if (first && !word.includes('/')) cands = Object.keys(CMDS).filter(c => c.startsWith(word)).sort();
    else {
      const slash = word.lastIndexOf('/');
      const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '';
      const base = slash >= 0 ? word.slice(slash + 1) : word;
      let n; try { n = this.walk(this.abs(dirPart || '.')); } catch (e) { return { line, list: [] }; }
      if (!n || n.t !== 'd' || !this.can(n, this.cred(), 4)) return { line, list: [] };
      cands = Object.keys(n.kids).filter(k => k.startsWith(base) && (base.startsWith('.') || !k.startsWith('.'))).sort(cmpName)
        .map(k => dirPart + k + (n.kids[k].t === 'd' ? '/' : ''));
    }
    if (!cands.length) return { line, list: [] };
    if (cands.length === 1) return { line: head + cands[0] + (cands[0].endsWith('/') ? '' : ' '), list: [] };
    let pre = cands[0];
    for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
    return { line: head + pre, list: cands.map(c => c.split('/').filter(Boolean).pop() + (c.endsWith('/') ? '/' : '')) };
  }
}

/* ── 명령어 ── */
const CMDS = {
  help(args, io) {
    io.out.push([
      '실습 터미널에서 쓸 수 있는 명령어 (동작을 단순화했어요)',
      '',
      '  파일       ls  cd  pwd  cat  head  tail  touch  mkdir  rm  stat  find  grep  wc  which',
      '  권한       chmod  chown  chgrp  umask  id  whoami  groups',
      '  계정       su  sudo  exit  passwd [-S|-l|-u]  chage -l | -m -M -W -I -E',
      '  로그       last  lastb  lastlog  who  w  dmesg  history',
      '  시스템     crontab -l  df  mount  umount  fsck  ps  uname  date  hostname  clear',
      '  셸         echo  env  printenv  export  unset   (파이프 |, 리다이렉션 > >> 2>/dev/null 지원)',
      ''
    ].join('\n') + '\n');
  },
  clear(args, io) { io.clear = true; },
  pwd(args, io) { io.out.push(this.s.cwd + '\n'); },
  cd(args, io) {
    let t = args[0];
    if (!t) t = this.vars.HOME;
    else if (t === '-') { t = this.oldpwd || this.s.cwd; io.out.push(t + '\n'); }
    const ap = this.abs(t), cr = this.cred();
    try {
      const n = this.walk(ap, cr);
      if (n.t !== 'd') throw new FsErr('ENOTDIR');
      if (!this.can(n, cr, 1)) throw new FsErr('EACCES');
    } catch (e) { throw new ShErr('-bash: cd: ' + (args[0] || t) + ': ' + e.message); }
    this.oldpwd = this.s.cwd; this.s.cwd = ap;
  },
  ls(args, io) {
    const { f, rest } = splitFlags(args);
    const L = f.has('l'), A = f.has('a'), D = f.has('d'), I = f.has('i'), Hh = f.has('h');
    const cr = this.cred(), now = Date.now();
    const targets = rest.length ? rest : ['.'];
    let st = 0; const files = [], dirs = [];
    for (const t of targets) {
      const ap = this.abs(t);
      try { const n = this.walk(ap, cr); if (n.t === 'd' && !D) dirs.push([t, ap, n]); else files.push({ name: t, n }); }
      catch (e) { io.err.push("ls: cannot access '" + t + "': " + e.message); st = 2; }
    }
    const blocks = [];
    if (files.length) blocks.push({ title: null, entries: files, total: false });
    for (const [t, ap, n] of dirs) {
      if (!this.can(n, cr, 4)) { io.err.push("ls: cannot open directory '" + t + "': Permission denied"); st = 2; continue; }
      let names = Object.keys(n.kids);
      if (!A) names = names.filter(x => !x.startsWith('.'));
      names.sort(cmpName);
      const entries = names.map(nm => ({ name: nm, n: n.kids[nm] }));
      if (A) { const par = this.peekFrom(this.root, ap.slice(0, ap.lastIndexOf('/')) || '/') || n; entries.unshift({ name: '.', n }, { name: '..', n: par }); }
      blocks.push({ title: (targets.length > 1 || files.length) ? t : null, entries, total: L });
    }
    const color = (name, n) => {
      if (n.t === 'd') { if ((n.mode & 0o1002) === 0o1002) return C('tw', name); if (n.mode & 0o002) return C('ow', name); return C('di', name); }
      if (n.t === 'c' || n.t === 'b') return C('cd', name);
      if (n.mode & 0o4000) return C('su', name);
      if (n.mode & 0o2000) return C('sg', name);
      if (n.mode & 0o111) return C('ex', name);
      return name;
    };
    const parts = [];
    blocks.forEach((b, bi) => {
      let s = '';
      if (b.title) s += b.title + ':\n';
      if (L) {
        const rows = b.entries.map(e => {
          const n = e.n;
          const size = (n.t === 'c' || n.t === 'b') ? n.dev[0] + ', ' + n.dev[1] : (Hh ? human(this.sizeOf(n)) : String(this.sizeOf(n)));
          return { ino: String(n.ino), mode: modeStr(n), nl: String(this.nlink(n)), u: this.uname(n.uid), g: this.gname(n.gid), size, date: lsDate(n.mtime, now), name: color(e.name, n) };
        });
        const w = k => rows.reduce((a, r) => Math.max(a, r[k].length), 0);
        const W = { ino: w('ino'), nl: w('nl'), u: w('u'), g: w('g'), size: w('size') };
        if (b.total) {
          const tot = b.entries.filter(e => e.name !== '.' && e.name !== '..').reduce((a, e) => a + (e.n.t === 'd' ? 4 : (e.n.t === 'f' ? Math.ceil(this.sizeOf(e.n) / 4096) * 4 : 0)), 0) + (A ? 8 : 0);
          s += 'total ' + tot + '\n';
        }
        s += rows.map(r => (I ? lp(r.ino, W.ino) + ' ' : '') + r.mode + ' ' + lp(r.nl, W.nl) + ' ' + rp(r.u, W.u) + ' ' + rp(r.g, W.g) + ' ' + lp(r.size, W.size) + ' ' + r.date + ' ' + r.name).join('\n') + (rows.length ? '\n' : '');
      } else if (b.entries.length) {
        s += b.entries.map(e => (I ? e.n.ino + ' ' : '') + color(e.name, e.n)).join('  ') + '\n';
      }
      parts.push(s);
    });
    io.out.push(parts.join('\n'));
    return st;
  },
  cat(args, io) {
    const { rest } = splitFlags(args);
    if (!rest.length) { io.out.push(io.stdin || ''); return 0; }
    let st = 0;
    for (const t of rest) {
      try {
        const ap = this.abs(t);
        const n0 = this.walk(ap, this.cred());
        if (n0.t === 'c' || n0.t === 'b') { if (ap !== '/dev/null') io.hint.push('장치 파일은 실습 터미널에서 읽지 않아요.'); continue; }
        const r = this.readText(t);
        if (r.bin) { io.hint.push(escH(t) + ' 은(는) 바이너리 파일이라 cat으로는 읽을 수 없어요.' + (r.n.hint ? ' <b>' + escH(r.n.hint) + '</b> 명령으로 확인하세요.' : '')); continue; }
        io.out.push(r.text);
      } catch (e) { io.err.push('cat: ' + t + ': ' + e.message); st = 1; }
    }
    return st;
  },
  less(args, io) { return CMDS.cat.call(this, args, io); },
  more(args, io) { return CMDS.cat.call(this, args, io); },
  head(args, io) { return headTail.call(this, args, io, true); },
  tail(args, io) { return headTail.call(this, args, io, false); },
  wc(args, io) {
    const { f, rest } = splitFlags(args);
    const count = s => ({ l: (s.match(/\n/g) || []).length, w: (s.trim() ? s.trim().split(/\s+/).length : 0), c: blen(s) });
    const pick = (c, name) => {
      const sel = ['l', 'w', 'c'].filter(k => f.has(k));
      const keys = sel.length ? sel : ['l', 'w', 'c'];
      const nums = keys.map(k => c[k]);
      if (keys.length === 1 && !name) return nums[0] + '\n';
      return nums.map(n => lp(n, keys.length === 1 ? 1 : 7)).join(' ') + (name ? ' ' + name : '') + '\n';
    };
    if (!rest.length) { io.out.push(pick(count(io.stdin || ''), '')); return 0; }
    let st = 0;
    for (const t of rest) {
      try { const r = this.readText(t); if (r.bin) { io.out.push(pick({ l: 0, w: 0, c: r.n.size }, t)); continue; } io.out.push(pick(count(r.text), t)); }
      catch (e) { io.err.push('wc: ' + t + ': ' + e.message); st = 1; }
    }
    return st;
  },
  grep(args, io) {
    const opts = new Set(), rest = [];
    for (const a of args) { if (/^-[ivnc]+$/.test(a)) for (const c of a.slice(1)) opts.add(c); else rest.push(a); }
    if (!rest.length) throw new ShErr('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
    const pat = rest[0], fl = opts.has('i') ? 'i' : '';
    let re;
    try { re = new RegExp(pat, fl); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), fl); }
    const files = rest.slice(1);
    let found = false, st = 0;
    const srcs = [];
    if (!files.length) srcs.push([null, io.stdin || '']);
    for (const t of files) {
      try { const r = this.readText(t); if (r.bin) { if (re.test('')) found = true; continue; } srcs.push([t, r.text]); }
      catch (e) { io.err.push('grep: ' + t + ': ' + e.message); st = 2; }
    }
    for (const [name, text] of srcs) {
      const lines = text.split('\n'); if (lines[lines.length - 1] === '') lines.pop();
      let cnt = 0;
      lines.forEach((ln, i) => {
        const hit = re.test(ln) !== opts.has('v');
        if (!hit) return;
        cnt++; found = true;
        if (!opts.has('c')) io.out.push((files.length > 1 ? name + ':' : '') + (opts.has('n') ? (i + 1) + ':' : '') + ln + '\n');
      });
      if (opts.has('c')) io.out.push((files.length > 1 ? name + ':' : '') + cnt + '\n');
    }
    return st || (found ? 0 : 1);
  },
  touch(args, io) {
    const { rest } = splitFlags(args);
    if (!rest.length) throw new ShErr('touch: missing file operand');
    const cr = this.cred(); let st = 0;
    for (const t of rest) {
      const ap = this.abs(t);
      try {
        let n = null;
        try { n = this.walk(ap, cr); } catch (e) { if (e.fs !== 'ENOENT') throw e; }
        if (n) { if (cr.uid !== 0 && n.uid !== cr.uid && !this.can(n, cr, 2)) throw new FsErr('EACCES'); n.mtime = Date.now(); continue; }
        const [pn, nm] = this.parentOf(ap, cr);
        if (!this.can(pn, cr, 2) || !this.can(pn, cr, 1)) throw new FsErr('EACCES');
        pn.kids[nm] = { t: 'f', mode: 0o666 & ~this.umask, uid: cr.uid, gid: cr.uid === 0 ? 0 : this.userByUid(cr.uid).gid, ino: ++this.ino, mtime: Date.now(), body: '' };
        this.flags.lastCreated = { path: ap, umask: this.umask };
      } catch (e) { io.err.push("touch: cannot touch '" + t + "': " + e.message); st = 1; }
    }
    return st;
  },
  mkdir(args, io) {
    const { f, rest } = splitFlags(args);
    if (!rest.length) throw new ShErr('mkdir: missing operand');
    const cr = this.cred(); let st = 0;
    for (const t of rest) {
      const ap = this.abs(t);
      const make = p => {
        let n = null;
        try { n = this.walk(p, cr); } catch (e) { if (e.fs !== 'ENOENT') throw e; }
        if (n) { if (f.has('p')) return; throw new FsErr('EEXIST'); }
        const [pn, nm] = this.parentOf(p, cr);
        if (!this.can(pn, cr, 2) || !this.can(pn, cr, 1)) throw new FsErr('EACCES');
        pn.kids[nm] = { t: 'd', mode: 0o777 & ~this.umask, uid: cr.uid, gid: cr.uid === 0 ? 0 : this.userByUid(cr.uid).gid, ino: ++this.ino, mtime: Date.now(), kids: {} };
      };
      try {
        if (f.has('p')) { const segs = ap.split('/').filter(Boolean); let p = ''; for (const s of segs) { p += '/' + s; make(p); } }
        else make(ap);
      } catch (e) { io.err.push("mkdir: cannot create directory '" + t + "': " + e.message); st = 1; }
    }
    return st;
  },
  rm(args, io) {
    const { f, rest } = splitFlags(args);
    if (!rest.length) throw new ShErr('rm: missing operand');
    const cr = this.cred(); let st = 0;
    for (const t of rest) {
      const ap = this.abs(t);
      try {
        if (ap === '/') { io.err.push("rm: it is dangerous to operate recursively on '/'"); st = 1; continue; }
        const n = this.walk(ap, cr);
        const [pn, nm] = this.parentOf(ap, cr);
        if (n.t === 'd' && !f.has('r') && !f.has('R')) throw new FsErr('EISDIR');
        if (!this.can(pn, cr, 2) || !this.can(pn, cr, 1)) throw new FsErr('EACCES');
        if ((pn.mode & 0o1000) && cr.uid !== 0 && cr.uid !== n.uid && cr.uid !== pn.uid) throw new FsErr('EPERM');
        delete pn.kids[nm];
      } catch (e) {
        if (f.has('f') && e.fs === 'ENOENT') continue;
        io.err.push("rm: cannot remove '" + t + "': " + e.message); st = 1;
      }
    }
    return st;
  },
  chmod(args, io) {
    // '-w' 같은 기호 모드를 옵션으로 오해하지 않도록 -R만 옵션으로 다룸
    const f = new Set(args.includes('-R') ? ['R'] : []);
    const raw = args.filter(a => a !== '-R');
    if (raw.length < 2) throw new ShErr(raw.length ? "chmod: missing operand after '" + raw[0] + "'" : 'chmod: missing operand');
    const spec = raw[0], targets = raw.slice(1);
    const cr = this.cred(); let st = 0;
    const apply = (n, t) => {
      if (cr.uid !== 0 && cr.uid !== n.uid) throw new FsErr('EPERM');
      n.mode = parseMode(spec, n.mode, n.t === 'd');
      if (f.has('R') && n.t === 'd') Object.keys(n.kids).forEach(k => apply(n.kids[k], t + '/' + k));
    };
    for (const t of targets) {
      try { apply(this.walk(this.abs(t), cr), t); }
      catch (e) {
        if (e.message === 'invalid mode') throw new ShErr("chmod: invalid mode: '" + spec + "'");
        if (e.fs === 'EPERM') io.err.push("chmod: changing permissions of '" + t + "': Operation not permitted");
        else io.err.push("chmod: cannot access '" + t + "': " + e.message);
        st = 1;
      }
    }
    return st;
  },
  chown(args, io) {
    const { f, rest } = splitFlags(args);
    if (rest.length < 2) throw new ShErr('chown: missing operand');
    const spec = rest[0];
    const [un, gn] = spec.includes(':') ? spec.split(':') : [spec, null];
    let uid = null, gid = null;
    if (un) { const u = this.user(un) || (/^\d+$/.test(un) ? { uid: +un, gid: +un } : null); if (!u) throw new ShErr("chown: invalid user: '" + spec + "'"); uid = u.uid; if (gn === '') gid = u.gid; }
    if (gn) { const g = this.group(gn) || (/^\d+$/.test(gn) ? { gid: +gn } : null); if (!g) throw new ShErr("chown: invalid group: '" + spec + "'"); gid = g.gid; }
    const cr = this.cred(); let st = 0;
    const apply = n => { if (uid != null) n.uid = uid; if (gid != null) n.gid = gid; if (f.has('R') && n.t === 'd') Object.values(n.kids).forEach(apply); };
    for (const t of rest.slice(1)) {
      try {
        const n = this.walk(this.abs(t), cr);
        if (cr.uid !== 0) throw new FsErr('EPERM');
        apply(n);
      } catch (e) {
        if (e.fs === 'EPERM') io.err.push("chown: changing ownership of '" + t + "': Operation not permitted");
        else io.err.push("chown: cannot access '" + t + "': " + e.message);
        st = 1;
      }
    }
    if (st && cr.uid !== 0) io.hint.push('소유자 변경(chown)은 root만 할 수 있어요. 앞에 <b>sudo</b>를 붙여 보세요.');
    return st;
  },
  chgrp(args, io) {
    const { f, rest } = splitFlags(args);
    if (rest.length < 2) throw new ShErr('chgrp: missing operand');
    const g = this.group(rest[0]);
    if (!g) throw new ShErr("chgrp: invalid group: '" + rest[0] + "'");
    const cr = this.cred(); let st = 0;
    const apply = n => { n.gid = g.gid; if (f.has('R') && n.t === 'd') Object.values(n.kids).forEach(apply); };
    for (const t of rest.slice(1)) {
      try {
        const n = this.walk(this.abs(t), cr);
        if (cr.uid !== 0 && !(n.uid === cr.uid && cr.gids.includes(g.gid))) throw new FsErr('EPERM');
        apply(n);
      } catch (e) {
        if (e.fs === 'EPERM') io.err.push("chgrp: changing group of '" + t + "': Operation not permitted");
        else io.err.push("chgrp: cannot access '" + t + "': " + e.message);
        st = 1;
      }
    }
    return st;
  },
  umask(args, io) {
    const { f, rest } = splitFlags(args);
    if (!rest.length) {
      if (f.has('S')) {
        const m = ~this.umask & 0o777;
        const part = sh => (m >> sh & 4 ? 'r' : '') + (m >> sh & 2 ? 'w' : '') + (m >> sh & 1 ? 'x' : '');
        io.out.push('u=' + part(6) + ',g=' + part(3) + ',o=' + part(0) + '\n');
      } else io.out.push(('000' + this.umask.toString(8)).slice(-4) + '\n');
      return 0;
    }
    if (!/^[0-7]{1,4}$/.test(rest[0])) throw new ShErr('-bash: umask: ' + rest[0] + ': octal number out of range');
    this.umask = parseInt(rest[0], 8) & 0o777;
    return 0;
  },
  id(args, io) {
    const cr = this.cred();
    const u = args[0] ? this.user(args[0]) : this.userByUid(cr.uid);
    if (!u) throw new ShErr("id: '" + args[0] + "': no such user");
    const gids = u.uid === 0 ? [0] : this.gidsOf(u.uid);
    io.out.push('uid=' + u.uid + '(' + u.name + ') gid=' + u.gid + '(' + this.gname(u.gid) + ') groups=' + gids.map(g => g + '(' + this.gname(g) + ')').join(',') + '\n');
  },
  whoami(args, io) { io.out.push(this.uname(this.cred().uid) + '\n'); },
  groups(args, io) {
    const u = args[0] ? this.user(args[0]) : this.userByUid(this.cred().uid);
    if (!u) throw new ShErr("groups: '" + args[0] + "': no such user");
    io.out.push((args[0] ? u.name + ' : ' : '') + (u.uid === 0 ? [0] : this.gidsOf(u.uid)).map(g => this.gname(g)).join(' ') + '\n');
  },
  su(args, io) {
    let login = false, target = 'root';
    for (const a of args) { if (a === '-' || a === '-l' || a === '--login') login = true; else if (!a.startsWith('-')) target = a; }
    const u = this.user(target);
    if (!u) throw new ShErr('su: user ' + target + ' does not exist or the user entry does not contain all the required fields');
    if (this.cred().uid !== 0 && !this.suHinted) { io.hint.push('실습 환경이라 비밀번호 입력은 건너뛰어요. 원래 계정으로 돌아가려면 <b>exit</b>를 입력하세요.'); this.suHinted = true; }
    if (/nologin|false/.test(u.shell)) throw new ShErr('This account is currently not available.');
    this.pushSession(u, login);
  },
  exit(args, io) {
    if (this.sess.length > 1) { const s = this.sess.pop(); this.vars = s.saved; this.oldpwd = s.oldpwd || ''; io.out.push('logout\n'); return 0; }
    io.hint.push('실습 터미널은 닫을 수 없어요. 처음 상태로 되돌리려면 오른쪽 위 <b>초기화</b>를 누르세요.');
  },
  logout(args, io) { return CMDS.exit.call(this, args, io); },
  echo(args, io) {
    let nl = true; const a = args.slice();
    while (a.length && /^-[neE]+$/.test(a[0])) { if (a[0].includes('n')) nl = false; a.shift(); }
    io.out.push(a.join(' ') + (nl ? '\n' : ''));
  },
  env(args, io) {
    const keys = Array.from(this.exported).filter(k => this.vars[k] != null);
    const lines = keys.map(k => k + '=' + this.vars[k]);
    lines.push('PWD=' + this.s.cwd);
    if (this.oldpwd) lines.push('OLDPWD=' + this.oldpwd);
    io.out.push(lines.join('\n') + '\n');
  },
  printenv(args, io) {
    if (!args.length) return CMDS.env.call(this, args, io);
    let st = 0;
    for (const k of args) { const v = k === 'PWD' ? this.s.cwd : (this.exported.has(k) ? this.vars[k] : null); if (v == null) st = 1; else io.out.push(v + '\n'); }
    return st;
  },
  export(args, io) {
    if (!args.length) { io.out.push(Array.from(this.exported).map(k => 'declare -x ' + k + '="' + (this.vars[k] || '') + '"').join('\n') + '\n'); return 0; }
    for (const a of args) { const i = a.indexOf('='); if (i > 0) { this.vars[a.slice(0, i)] = a.slice(i + 1); this.exported.add(a.slice(0, i)); } else this.exported.add(a); }
  },
  unset(args, io) { for (const k of args) { delete this.vars[k]; this.exported.delete(k); } },
  history(args, io) { io.out.push(this.hist.map((h, i) => lp(i + 1, 5) + '  ' + h).join('\n') + '\n'); },
  which(args, io) {
    let st = 0;
    for (const c of args) {
      const hit = CMD_PATH.map(d => d + '/' + c).find(p => { const n = this.peek(p); return n && n.t === 'f'; });
      if (hit) io.out.push(hit + '\n'); else st = 1;
    }
    return st;
  },
  find(args, io) {
    let i = 0; const paths = [];
    while (i < args.length && !/^[-!(]/.test(args[i])) paths.push(args[i++]);
    if (!paths.length) paths.push('.');
    const groups = [[]];
    for (; i < args.length; i++) {
      let a = args[i], neg = false;
      if (a === '-o' || a === '-or') { groups.push([]); continue; }
      if (a === '-a' || a === '-and' || a === '-print') continue;
      if (a === '!' || a === '-not') { neg = true; a = args[++i]; }
      let pred;
      const val = () => { const v = args[++i]; if (v == null) throw new ShErr("find: missing argument to `" + a + "'"); return v; };
      switch (a) {
        case '-name': { const re = globRe(val()); pred = (n, nm) => re.test(nm); break; }
        case '-iname': { const re = new RegExp(globRe(val()).source, 'i'); pred = (n, nm) => re.test(nm); break; }
        case '-type': { const t = val(); pred = n => n.t === t; break; }
        case '-perm': pred = permPred(val()); break;
        case '-user': { const v = val(); const u = this.user(v); const uid = u ? u.uid : +v; pred = n => n.uid === uid; break; }
        case '-group': { const v = val(); const g = this.group(v); const gid = g ? g.gid : +v; pred = n => n.gid === gid; break; }
        case '-nouser': pred = n => !this.userByUid(n.uid); break;
        case '-nogroup': pred = n => !this.groupByGid(n.gid); break;
        case '-mtime': case '-size': case '-maxdepth': val(); pred = () => true; io.hint.push(escH(a) + ' 조건은 실습 터미널에서 무시돼요.'); break;
        default: throw new ShErr("find: unknown predicate `" + a + "'");
      }
      if (neg) { const p = pred; pred = (n, nm) => !p(n, nm); }
      groups[groups.length - 1].push(pred);
    }
    const match = (n, nm) => groups.some(g => g.every(p => p(n, nm)));
    const cr = this.cred(); let st = 0;
    for (const p of paths) {
      const ap = this.abs(p);
      let root;
      try { root = this.walk(ap, cr); } catch (e) { io.err.push("find: '" + p + "': " + e.message); st = 1; continue; }
      const start = p.length > 1 ? p.replace(/\/+$/, '') : p;
      const visit = (n, path, name) => {
        if (match(n, name)) io.out.push(path + '\n');
        if (n.t !== 'd') return;
        if (!this.can(n, cr, 4) || !this.can(n, cr, 1)) { io.err.push("find: '" + path + "': Permission denied"); st = 1; return; }
        Object.keys(n.kids).sort(cmpName).forEach(k => visit(n.kids[k], (path === '/' ? '' : path) + '/' + k, k));
      };
      visit(root, start, baseName(ap));
    }
    return st;
  },
  stat(args, io) {
    if (!args.length) throw new ShErr('stat: missing operand');
    let st = 0;
    for (const t of args) {
      try {
        const n = this.walk(this.abs(t), this.cred());
        const kind = { f: n.body === '' ? 'regular empty file' : 'regular file', d: 'directory', c: 'character special file', b: 'block special file' }[n.t];
        const size = this.sizeOf(n);
        const m = ('000' + (n.mode & 0o7777).toString(8)).slice(-4);
        io.out.push(
          '  File: ' + t + '\n' +
          '  Size: ' + rp(size, 10) + '\tBlocks: ' + rp(n.t === 'f' ? Math.ceil(size / 4096) * 8 : (n.t === 'd' ? 8 : 0), 10) + ' IO Block: 4096   ' + kind + '\n' +
          'Device: 8,2\tInode: ' + rp(n.ino, 11) + ' Links: ' + this.nlink(n) + '\n' +
          'Access: (' + m + '/' + modeStr(n) + ')  Uid: (' + lp(n.uid, 5) + '/' + lp(this.uname(n.uid), 8) + ')   Gid: (' + lp(n.gid, 5) + '/' + lp(this.gname(n.gid), 8) + ')\n' +
          'Access: ' + isoStr(n.mtime) + '\nModify: ' + isoStr(n.mtime) + '\nChange: ' + isoStr(n.mtime) + '\n Birth: -\n');
      } catch (e) { io.err.push("stat: cannot statx '" + t + "': " + e.message); st = 1; }
    }
    return st;
  },
  last(args, io) {
    const who = args.find(a => !a.startsWith('-'));
    const rows = WTMP.filter(r => !who || r[0] === who);
    io.out.push(rows.map(r => rp(r[0], 8) + ' ' + rp(r[1], 12) + ' ' + rp(r[2], 16) + ' ' + r[3]).join('\n') + (rows.length ? '\n' : '') + '\nwtmp begins Sun Nov  1 09:12:44 2026\n');
  },
  lastb(args, io) {
    if (this.cred().uid !== 0) { io.hint.push('btmp는 root만 읽을 수 있어요. <b>sudo lastb</b>로 실행해 보세요.'); throw new ShErr('lastb: cannot open /var/log/btmp: Permission denied'); }
    io.out.push(BTMP.map(r => rp(r[0], 8) + ' ' + rp(r[1], 12) + ' ' + rp(r[2], 16) + ' ' + r[3]).join('\n') + '\n\nbtmp begins Sun Nov  1 11:20:05 2026\n');
  },
  lastlog(args, io) {
    let only = null;
    for (let i = 0; i < args.length; i++) if (args[i] === '-u') only = args[++i];
    const list = only ? USERS.filter(u => u.name === only) : USERS;
    if (only && !list.length) throw new ShErr('lastlog: Unknown user or range: ' + only);
    const head = rp('Username', 16) + ' ' + rp('Port', 8) + ' ' + rp('From', 16) + ' Latest';
    io.out.push([head].concat(list.map(u => { const r = LASTLOG[u.name]; return rp(u.name, 16) + ' ' + rp(r ? r[0] : '', 8) + ' ' + rp(r ? r[1] : '', 16) + ' ' + (r ? r[2] : '**Never logged in**'); })).join('\n') + '\n');
  },
  who(args, io) { io.out.push(rp('student', 8) + ' ' + rp('pts/0', 12) + ' 2026-11-30 20:41 (192.168.0.15)\n'); },
  w(args, io) {
    const d = new Date();
    const up = Math.max(0, Math.floor((d.getTime() - BOOT) / 60000));
    const upStr = up >= 1440 ? Math.floor(up / 1440) + ' days' : Math.floor(up / 60) + ':' + p2(up % 60);
    io.out.push(' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ' up ' + upStr + ',  1 user,  load average: 0.08, 0.03, 0.01\n' +
      'USER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n' +
      'student  pts/0    192.168.0.15     20:41    0.00s  0.05s  0.00s w\n');
  },
  chage(args, io) {
    let list = false, name = null; const sets = {};
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-l') list = true;
      else if (['-m', '-M', '-W', '-I', '-E', '-d'].includes(a)) { if (args[i + 1] == null) throw new ShErr("chage: option requires an argument -- '" + a[1] + "'"); sets[a] = args[++i]; }
      else if (a.startsWith('-')) throw new ShErr("chage: invalid option -- '" + a.replace(/^-+/, '') + "'");
      else name = a;
    }
    if (!name) throw new ShErr('Usage: chage [options] LOGIN');
    const u = this.user(name);
    if (!u) throw new ShErr("chage: user '" + name + "' does not exist in /etc/passwd");
    const cr = this.cred(), s = this.shadow[name];
    if (list) {
      if (cr.uid !== 0 && cr.uid !== u.uid) throw new ShErr('chage: Permission denied.');
      const [, last, min, max, warn, inact, exp] = s;
      const never = v => v === '' || v == null || v === -1;
      const pexp = (never(max) || max >= 99999) ? 'never' : dayStr(last + max);
      const pin = (pexp === 'never' || never(inact)) ? 'never' : dayStr(last + max + inact);
      const row = (k, v) => rp(k, 56) + ': ' + v;
      io.out.push([
        row('Last password change', last === 0 ? 'password must be changed' : dayStr(last)),
        row('Password expires', pexp),
        row('Password inactive', pin),
        row('Account expires', never(exp) ? 'never' : dayStr(exp)),
        row('Minimum number of days between password change', min),
        row('Maximum number of days between password change', max),
        row('Number of days of warning before password expires', warn)
      ].join('\n') + '\n');
      return 0;
    }
    if (!Object.keys(sets).length) throw new ShErr('chage: 실습 터미널에서는 -l 이나 -m -M -W -I -E -d 옵션과 함께 써 주세요.');
    if (cr.uid !== 0) throw new ShErr('chage: Permission denied.');
    const toDays = v => { if (v === '-1') return ''; if (/^\d+$/.test(v)) return +v; const t = Date.parse(v + 'T00:00:00Z'); if (isNaN(t)) throw new ShErr("chage: invalid date '" + v + "'"); return Math.round(t / DAY); };
    const num = (k, v) => { if (!/^-?\d+$/.test(v)) throw new ShErr('chage: invalid numeric argument \'' + v + '\''); return v === '-1' ? '' : +v; };
    if (sets['-m'] != null) s[2] = num('-m', sets['-m']);
    if (sets['-M'] != null) s[3] = num('-M', sets['-M']);
    if (sets['-W'] != null) s[4] = num('-W', sets['-W']);
    if (sets['-I'] != null) s[5] = num('-I', sets['-I']);
    if (sets['-E'] != null) s[6] = toDays(sets['-E']);
    if (sets['-d'] != null) s[1] = toDays(sets['-d']);
    io.hint.push('바뀐 값은 <b>sudo chage -l ' + escH(name) + '</b> 또는 <b>sudo grep ' + escH(name) + ' /etc/shadow</b>로 확인해 보세요.');
    return 0;
  },
  passwd(args, io) {
    const { f, rest } = splitFlags(args);
    const cr = this.cred();
    const name = rest[0] || this.uname(cr.uid);
    const u = this.user(name);
    if (!u) throw new ShErr("passwd: user '" + name + "' does not exist");
    const s = this.shadow[name];
    if (f.has('S')) {
      if (cr.uid !== 0 && cr.uid !== u.uid) throw new ShErr('passwd: Permission denied.');
      const stt = s[0].startsWith('!') || s[0] === '*' ? 'L' : (s[0] === '' ? 'NP' : 'P');
      io.out.push([name, stt, mdyStr(s[1]), s[2], s[3], s[4], s[5] === '' ? -1 : s[5]].join(' ') + '\n');
      return 0;
    }
    if (f.has('l') || f.has('u')) {
      if (cr.uid !== 0) throw new ShErr('passwd: Permission denied.');
      if (f.has('l') && !s[0].startsWith('!')) s[0] = '!' + s[0];
      if (f.has('u') && s[0].startsWith('!')) s[0] = s[0].slice(1);
      io.out.push('passwd: password expiry information changed.\n');
      io.hint.push(f.has('l') ? 'shadow의 해시 앞에 <b>!</b>가 붙어 로그인할 수 없게 됐어요. <b>sudo grep ' + escH(name) + ' /etc/shadow</b>로 확인해 보세요.' : '해시 앞의 ! 가 지워져 다시 로그인할 수 있어요.');
      return 0;
    }
    if (cr.uid !== 0 && u.uid !== cr.uid) throw new ShErr('passwd: You may not view or modify password information for ' + name + '.');
    io.out.push('Changing password for ' + name + '.\n');
    io.hint.push('실습 환경에서는 실제로 바꾸지 않아요. passwd는 <b>SetUID</b>(-rwsr-xr-x root) 덕분에 일반 사용자가 실행해도 root 권한으로 /etc/shadow를 고쳐요. <b>ls -l /usr/bin/passwd</b>로 확인해 보세요.');
    return 0;
  },
  crontab(args, io) {
    let user = null, list = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-u') user = args[++i];
      else if (a === '-l') list = true;
      else if (a === '-e' || a === '-r') { io.hint.push('실습 터미널에서는 crontab 편집(-e)과 삭제(-r)를 지원하지 않아요. <b>crontab -l</b>로 등록된 작업을 확인해 보세요.'); return 1; }
    }
    const cr = this.cred(), me = this.uname(cr.uid);
    if (user && user !== me && cr.uid !== 0) throw new ShErr('must be privileged to use -u');
    const who = user || me;
    if (!list) throw new ShErr('crontab: usage error: file name or - (for stdin) must be specified\nusage:\tcrontab [-u user] [ -e | -l | -r ]');
    const n = this.peek('/var/spool/cron/crontabs/' + who);
    if (!n) throw new ShErr('no crontab for ' + who);
    io.out.push(this.content(n));
  },
  dmesg(args, io) { io.out.push(DMESG); },
  df(args, io) {
    const { f } = splitFlags(args);
    const rows = f.has('h') ? [
      ['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'],
      ['tmpfs', '392M', '1.2M', '391M', '1%', '/run'],
      ['/dev/sda2', '20G', '6.1G', '13G', '33%', '/'],
      ['tmpfs', '2.0G', '0', '2.0G', '0%', '/dev/shm'],
      ['/dev/sda1', '512M', '6.1M', '506M', '2%', '/boot/efi'],
      ['/dev/sdb1', '9.8G', '24K', '9.3G', '1%', '/data']
    ] : [
      ['Filesystem', '1K-blocks', 'Used', 'Available', 'Use%', 'Mounted on'],
      ['tmpfs', '401112', '1220', '399892', '1%', '/run'],
      ['/dev/sda2', '20466256', '6352104', '13050064', '33%', '/'],
      ['tmpfs', '2005548', '0', '2005548', '0%', '/dev/shm'],
      ['/dev/sda1', '523248', '6220', '517028', '2%', '/boot/efi'],
      ['/dev/sdb1', '10218772', '24', '9678076', '1%', '/data']
    ];
    const vis = rows.filter((r, i) => i === 0 || r[0] !== '/dev/sdb1' || this.mounts['/dev/sdb1']);
    const W = [0, 1, 2, 3, 4].map(c => vis.reduce((a, r) => Math.max(a, r[c].length), 0));
    io.out.push(vis.map(r => rp(r[0], W[0]) + ' ' + lp(r[1], W[1]) + ' ' + lp(r[2], W[2]) + ' ' + lp(r[3], W[3]) + ' ' + lp(r[4], W[4]) + ' ' + r[5]).join('\n') + '\n');
  },
  mount(args, io) {
    if (args.length) throw new ShErr('mount: only root can do that (실습 터미널에서는 목록 보기만 지원해요)', 1);
    const type = { '/dev/sda2': 'ext4 (rw,relatime)', '/dev/sda1': 'vfat (rw,relatime,umask=0077)', '/dev/sdb1': 'ext4 (rw,nosuid,relatime)' };
    io.out.push(Object.keys(this.mounts).map(d => d + ' on ' + this.mounts[d] + ' type ' + type[d]).join('\n') + '\n');
  },
  umount(args, io) {
    if (!args.length) throw new ShErr('Usage: umount <directory|device>');
    if (this.cred().uid !== 0) throw new ShErr('umount: ' + args[0] + ': must be superuser to unmount.', 32);
    const dev = Object.keys(this.mounts).find(d => d === args[0] || this.mounts[d] === args[0]);
    if (!dev) throw new ShErr('umount: ' + args[0] + ': not mounted.', 32);
    if (this.mounts[dev] === '/' || this.mounts[dev] === '/boot/efi') throw new ShErr('umount: ' + this.mounts[dev] + ': target is busy.', 32);
    delete this.mounts[dev];
  },
  fsck(args, io) {
    const dev = args.find(a => !a.startsWith('-'));
    if (this.cred().uid !== 0) throw new ShErr('fsck from util-linux 2.39.3\nfsck.ext4: Permission denied while trying to open ' + (dev || '/dev/sda2') + '\nYou must have r/w access to the filesystem or be root', 8);
    io.out.push('fsck from util-linux 2.39.3\n');
    if (!dev) { io.hint.push('점검할 장치를 지정해요. 예: <b>fsck /dev/sdb1</b> (마운트를 해제한 상태여야 해요)'); return 0; }
    if (!/^\/dev\/sd[ab]\d$/.test(dev)) throw new ShErr('fsck.ext4: No such file or directory while trying to open ' + dev, 8);
    if (this.mounts[dev]) {
      io.out.push('e2fsck 1.47.0 (5-Feb-2023)\n' + dev + ' is mounted.\ne2fsck: Cannot continue, aborting.\n');
      io.hint.push('사용 중인(마운트된) 파일 시스템은 점검하면 안 돼요. <b>sudo umount /data</b>로 해제한 뒤 다시 실행해 보세요.');
      return 8;
    }
    io.out.push('e2fsck 1.47.0 (5-Feb-2023)\n' + dev + ': clean, 11/655360 files, 66753/2621440 blocks\n');
    return 0;
  },
  ps(args, io) {
    const all = args.some(a => /a|e/.test(a));
    if (!all) { io.out.push('    PID TTY          TIME CMD\n   2741 pts/0    00:00:00 bash\n   2903 pts/0    00:00:00 ps\n'); return 0; }
    io.out.push([
      'UID          PID    PPID  C STIME TTY          TIME CMD',
      'root           1       0  0 08:58 ?        00:00:02 /sbin/init splash',
      'root         412       1  0 08:58 ?        00:00:00 /usr/sbin/rsyslogd -n',
      'root         688       1  0 08:58 ?        00:00:00 /usr/sbin/cron -f',
      'root         702       1  0 08:58 ?        00:00:00 sshd: /usr/sbin/sshd -D',
      'root        2731     702  0 20:41 ?        00:00:00 sshd: student [priv]',
      'student     2741    2738  0 20:41 pts/0    00:00:00 -bash',
      'student     2903    2741  0 21:30 pts/0    00:00:00 ps -ef'
    ].join('\n') + '\n');
  },
  uname(args, io) {
    const a = args.join(' ');
    if (/-a/.test(a)) io.out.push('Linux security 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux\n');
    else if (/-r/.test(a)) io.out.push('6.8.0-49-generic\n');
    else if (/-n/.test(a)) io.out.push('security\n');
    else io.out.push('Linux\n');
  },
  hostname(args, io) { io.out.push('security\n'); },
  date(args, io) {
    const d = new Date();
    const tz = -d.getTimezoneOffset() === 540 ? 'KST' : 'UTC' + tzStr(d);
    io.out.push(WD[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + lp(d.getDate(), 2) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ' ' + tz + ' ' + d.getFullYear() + '\n');
  }
};

function headTail(args, io, head) {
  let n = 10; const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') n = parseInt(args[++i], 10);
    else if (/^-n\d+$/.test(a)) n = parseInt(a.slice(2), 10);
    else if (/^-\d+$/.test(a)) n = parseInt(a.slice(1), 10);
    else files.push(a);
  }
  if (isNaN(n)) throw new ShErr((head ? 'head' : 'tail') + ': invalid number of lines');
  const cut = s => { const l = s.split('\n'); if (l[l.length - 1] === '') l.pop(); const r = head ? l.slice(0, n) : l.slice(Math.max(0, l.length - n)); return r.length ? r.join('\n') + '\n' : ''; };
  if (!files.length) { io.out.push(cut(io.stdin || '')); return 0; }
  let st = 0;
  files.forEach((t, i) => {
    try {
      const r = this.readText(t);
      if (files.length > 1) io.out.push((i ? '\n' : '') + '==> ' + t + ' <==\n');
      if (r.bin) { io.hint.push(escH(t) + ' 은(는) 바이너리 파일이에요.'); return; }
      io.out.push(cut(r.text));
    } catch (e) { io.err.push((head ? 'head' : 'tail') + ": cannot open '" + t + "' for reading: " + e.message); st = 1; }
  });
  return st;
}

function parseMode(spec, cur, isDir) {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
  let mode = cur;
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(clause);
    if (!m) throw new Error('invalid mode');
    const who = m[1] || 'a', op = m[2], perms = m[3];
    const cls = { u: [0o400, 0o200, 0o100, 0o4000], g: [0o040, 0o020, 0o010, 0o2000], o: [0o004, 0o002, 0o001, 0] };
    const targets = who.includes('a') ? ['u', 'g', 'o'] : who.split('');
    let bits = 0, clear = 0;
    for (const w of targets) {
      const [r, wr, x, sp] = cls[w];
      clear |= r | wr | x | sp | (w === 'o' ? 0o1000 : 0);
      for (const p of perms) {
        if (p === 'r') bits |= r;
        else if (p === 'w') bits |= wr;
        else if (p === 'x') bits |= x;
        else if (p === 'X') { if (isDir || (cur & 0o111)) bits |= x; }
        else if (p === 's') bits |= sp;
      }
    }
    if (perms.includes('t')) bits |= 0o1000;
    if (op === '+') mode |= bits;
    else if (op === '-') mode &= ~bits;
    else mode = (mode & ~clear) | bits;
  }
  return mode;
}

function permPred(spec) {
  let kind = 'exact', s = spec;
  if (s[0] === '-') { kind = 'all'; s = s.slice(1); } else if (s[0] === '/' || s[0] === '+') { kind = 'any'; s = s.slice(1); }
  let m;
  if (/^[0-7]+$/.test(s)) m = parseInt(s, 8);
  else {
    m = 0;
    for (const clause of s.split(',')) {
      const r = /^([ugoa]*)[=+]([rwxst]*)$/.exec(clause);
      if (!r) throw new ShErr("find: invalid mode '" + spec + "'");
      const who = r[1] || 'a';
      const has = c => who.includes(c) || who.includes('a');
      for (const p of r[2]) {
        if (p === 's') { if (has('u')) m |= 0o4000; if (has('g')) m |= 0o2000; }
        else if (p === 't') m |= 0o1000;
        else { const b = { r: 4, w: 2, x: 1 }[p]; if (has('u')) m |= b << 6; if (has('g')) m |= b << 3; if (has('o')) m |= b; }
      }
    }
  }
  if (kind === 'all') return n => (n.mode & m) === m;
  if (kind === 'any') return n => (n.mode & m) !== 0;
  return n => (n.mode & 0o7777) === m;
}

/* ── 화면 ── */
function renderOut(s) {
  return escH(s).replace(/\u0001(\w+)\u0002([^\u0003]*)\u0003/g, '<span class="t-$1">$2</span>');
}
function mount(el, opts) {
  opts = opts || {};
  const sh = new Shell();
  el.classList.add('term');
  el.innerHTML =
    '<div class="term-bar"><span class="term-name">student@security · 실습 터미널</span>' +
    '<button type="button" class="term-reset">초기화</button></div>' +
    '<div class="term-out" role="log" aria-live="polite" aria-label="터미널 출력"></div>' +
    '<form class="term-in" autocomplete="off"><label class="term-ps" for="termInput"></label>' +
    '<input id="termInput" class="term-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="명령어 입력"></form>';
  const out = el.querySelector('.term-out'), form = el.querySelector('form'), input = el.querySelector('input'), ps = el.querySelector('.term-ps');
  const psHtml = () => { const p = sh.prompt(); return '<span class="t-user">' + escH(p.user) + '</span>:<span class="t-path">' + escH(p.cwd) + '</span>' + p.sym; };
  const print = (html, cls) => { const d = document.createElement('div'); d.className = 'tl ' + (cls || ''); d.innerHTML = html; out.appendChild(d); };
  const greet = () => {
    print('실습 터미널이에요. <b>help</b>로 명령어 목록을 볼 수 있어요.', 't-hint');
    print('지금은 일반 사용자 <b>student</b>예요. root 권한이 필요하면 명령 앞에 <b>sudo</b>를 붙이거나 <b>su -</b>를 쓰세요.', 't-hint');
  };
  const update = () => { ps.innerHTML = psHtml(); };
  let hi = 0;
  const exec = line => {
    print(psHtml() + ' ' + escH(line), 't-cmd');
    const r = sh.run(line);
    if (r.clear) out.innerHTML = '';
    r.lines.forEach(l => print(l.t === 'hint' ? l.s : renderOut(l.s), 't-' + l.t));
    update();
    out.scrollTop = out.scrollHeight;
    hi = sh.hist.length;
    if (opts.onCommand) opts.onCommand(r.ev, sh);
  };
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; exec(v); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; input.value = sh.hist[hi] || ''; } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < sh.hist.length) { hi++; input.value = sh.hist[hi] || ''; } }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const r = sh.complete(input.value);
      input.value = r.line;
      if (r.list.length) { print(psHtml() + ' ' + escH(input.value), 't-cmd'); print(renderOut(r.list.join('  ')), 't-out'); out.scrollTop = out.scrollHeight; }
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
  });
  out.addEventListener('mouseup', () => { if (!String(window.getSelection ? window.getSelection() : '')) input.focus({ preventScroll: true }); });
  el.querySelector('.term-reset').addEventListener('click', () => {
    sh.reset(); out.innerHTML = ''; greet(); update(); hi = 0;
    if (opts.onReset) opts.onReset();
    input.focus({ preventScroll: true });
  });
  greet(); update();
  return {
    sh, exec,
    fill(cmd) { input.value = cmd; input.focus({ preventScroll: true }); try { input.setSelectionRange(cmd.length, cmd.length); } catch (e) { /* 일부 브라우저 */ } }
  };
}

const API = { Shell, mount, stripC };
root.ISEC_TERM = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
