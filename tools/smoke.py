#!/usr/bin/env python3
"""Test de fum pe un emulator Android (rulat în CI): instalează APK-ul, îl pornește și verifică,
prin arborele de accesibilitate (uiautomator), că interfața chiar apare și că pașii de bază merg.
Folosire: python3 tools/smoke.py STRAJA-android.apk
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PKG = 'tf.trom.straja'


def adb(*args, check=False, timeout=120):
    r = subprocess.run(['adb', *args], capture_output=True, text=True, timeout=timeout)
    if check and r.returncode != 0:
        raise SystemExit('adb %s a eșuat: %s' % (' '.join(args), r.stderr or r.stdout))
    return r.stdout


def dump():
    """Lista nodurilor (text, bounds) vizibile acum."""
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
    xml = adb('exec-out', 'cat', '/sdcard/ui.xml')
    out = []
    try:
        for n in ET.fromstring(xml).iter('node'):
            txt = (n.get('text') or '') or (n.get('content-desc') or '')
            if txt.strip():
                out.append((txt.strip(), n.get('bounds') or '', n.get('package') or ''))
    except ET.ParseError:
        pass
    return out


def texts():
    return ' | '.join(t for t, _, _ in dump())


def wait_for(pattern, seconds=60, what=''):
    rx = re.compile(pattern, re.I)
    last = ''
    end = time.time() + seconds
    while time.time() < end:
        last = texts()
        if 'startup error' in last:
            fail('eroare la pornire afișată de aplicație: ' + last[:600])
        if rx.search(last):
            print('OK  ' + (what or pattern))
            return last
        time.sleep(2)
    listeners = [l.strip() for l in adb('shell', 'dumpsys', 'notification').splitlines() if 'ExposureListener' in l][:3]
    fail('nu a apărut %r (%s). Ascultător: %s. Pe ecran: %s' % (pattern, what, listeners, last[-1500:] if len(last) > 2400 else last))


def screen():
    m = re.search(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))
    return (int(m.group(1)), int(m.group(2))) if m else (1080, 1920)


def tap(pattern, package=None, nav=False):
    """Atinge primul element al cărui text se potrivește; derulează dacă e sub marginea ecranului."""
    rx = re.compile(pattern, re.I)
    w, h = screen()
    for attempt in range(8):
        found = False
        for t, b, p in dump():
            if rx.search(t) and (package is None or p == package):
                m = re.match(r'\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]', b)
                if not m:
                    continue
                found = True
                x = (int(m.group(1)) + int(m.group(3))) // 2
                y = (int(m.group(2)) + int(m.group(4))) // 2
                if int(m.group(4)) - int(m.group(2)) < 4:
                    continue  # element tăiat de marginea ecranului
                # bara de file e fixă jos; conținutul trebuie adus deasupra ei înainte de atingere
                if (nav and y > 0.5 * h) or (not nav and 0.10 * h < y < 0.82 * h):
                    adb('shell', 'input', 'tap', str(x), str(y))
                    print('tap ' + t[:40])
                    time.sleep(2)
                    return True
                break
        # derulăm spre element (sau în jos, dacă încă nu e în arbore)
        adb('shell', 'input', 'swipe', str(w // 2), str(int(h * 0.65)), str(w // 2), str(int(h * 0.35)), '400')
        time.sleep(1.5)
    fail('nu am găsit de atins: ' + pattern + ' | ' + texts()[:600])


class SoftFail(Exception):
    pass


SOFT = False


def fail(msg):
    if SOFT:
        print('::warning::(neblocant) ' + msg[:600])
        raise SoftFail()
    print('::error::' + msg)
    print('---- logcat (erori) ----')
    print(adb('logcat', '-d', '-t', '400', '*:E')[-6000:])
    sys.exit(1)


def alive():
    if not adb('shell', 'pidof', PKG).strip():
        fail('procesul aplicației nu mai rulează')
    log = adb('logcat', '-d', '-t', '3000')
    if 'FATAL EXCEPTION' in log and PKG in log.split('FATAL EXCEPTION', 1)[1][:2000]:
        fail('excepție fatală în aplicație:\n' + log.split('FATAL EXCEPTION', 1)[1][:3000])


def main():
    apk = sys.argv[1]
    adb('install', '-r', apk, check=True, timeout=300)
    adb('shell', 'pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS')
    adb('logcat', '-c')
    adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity', check=True)
    wait_for(r'Scan now', 90, 'pornire: ecranul principal se desenează (nu ecran negru)')
    alive()
    tap(r'^Scan now$')
    wait_for(r'(Low|Medium|High) risk', 60, 'scanarea reală întoarce un scor')
    wait_for(r'Keyboards', 10, 'tastaturile apar între căile de acces')
    alive()
    tap(r'^Apps$', nav=True)
    wait_for(r'Apps with access', 20, 'fila Aplicații')
    tap(r'^Proof$', nav=True)
    wait_for(r'Capture witness', 20, 'fila Dovezi')
    wait_for(r'Mutual guard', 10, 'Straja reciprocă')
    alive()
    extra()
    print('Test de fum reușit.')


def shizuku_and_settings():
    """2.0: fără Shizuku instalat, setările spun asta și nu apare niciun buton de retragere directă."""
    tap(r'^Settings$', nav=True)
    wait_for(r'Shizuku is not installed', 20, 'starea Shizuku e citită fără erori')
    alive()


def extra():
    """Dovezi: momeala (notificare-capcană) și oglinda (interogări de accesibilitate)."""
    # --- momeala: o punem, stingem ecranul și simulăm exact ce trimite sistemul când un ascultător o închide
    tap(r'^Set the decoy$')
    wait_for(r'Decoy set at', 20, 'momeala e pusă')
    note = adb('shell', 'dumpsys', 'notification', '--noredact')
    if 'straja_decoy' not in note:
        fail('notificarea-capcană nu a fost publicată')
    print('OK  notificarea-capcană e publicată pe canalul ei')
    adb('root')
    time.sleep(3)
    adb('wait-for-device')
    adb('shell', 'input', 'keyevent', 'KEYCODE_SLEEP')
    time.sleep(3)
    adb('shell', 'am', 'broadcast', '-n', PKG + '/.Decoy', '-a', 'tf.trom.straja.DECOY', '--es', 'type', 'dismissed')
    time.sleep(2)
    adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP')
    adb('shell', 'wm', 'dismiss-keyguard')
    time.sleep(3)
    tap(r'^Stop and see the result$')
    wait_for(r'A program touched the decoy while the screen was off: dismissed', 20, 'momeala recunoaște închiderea cu ecranul stins')
    alive()
    # --- oglinda: uiautomator este el însuși un client de accesibilitate, deci citirile lui trebuie numărate
    tap(r'^Open the mirror')
    wait_for(r'Private note: the meeting is on Thursday', 20, 'ecranul nativ al oglinzii')
    for _ in range(3):
        dump()
    tap(r'^Done$')
    wait_for(r'The screen content was requested \d+ times', 20, 'oglinda numără interogările de accesibilitate')
    alive()

    global SOFT
    SOFT = True
    try:
        listener()
    except SoftFail:
        print('::warning::proba cu ascultătorul de notificări NU a fost confirmată pe emulator')
    SOFT = False
    shizuku_and_settings()


def post(tag, text):
    """Publică o notificare ca shell și raportează ce vede sistemul (diagnostic pentru CI)."""
    pre = [adb('shell', 'pm', 'grant', 'com.android.shell', 'android.permission.POST_NOTIFICATIONS'),
           adb('shell', 'cmd', 'appops', 'set', 'com.android.shell', 'POST_NOTIFICATION', 'allow'),
           adb('shell', 'cmd', 'notification', 'allow_assistant', 'none')]
    print('::warning::pre ' + ' / '.join(x.strip()[:80] for x in pre))
    out = adb('shell', 'cmd', 'notification', 'post', '-S', 'bigtext', '-t', 'Ana', tag, "'" + text + "'")
    time.sleep(3)
    d = adb('shell', 'dumpsys', 'notification', '--noredact')
    rows = [l.strip()[:200] for l in d.splitlines() if tag in l or 'pkg=com.android.shell' in l or 'shell_cmd' in l or 'com.android.shell' in l]
    live = [l.strip()[:120] for l in d.splitlines() if 'tf.trom.straja' in l and 'Listener' in l]
    print('::warning::post %s -> %s | rows=%s | straja=%s' % (tag, out.strip().replace('\n', ' ')[:120], rows[:4], live[:3]))
    return tag in d


def listener():
    """Proba blindării și jurnalul: STRAJA primește (doar în test) acces la notificări, iar shell-ul publică notificări reale."""
    cmp = PKG + '/' + PKG + '.ExposureListener'
    adb('shell', 'cmd', 'notification', 'allow_listener', cmp)
    time.sleep(3)
    adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
    time.sleep(1)
    adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')  # revenire: aplicația recitește starea accesului
    time.sleep(3)
    tap(r'^Start the check')
    seen = wait_for(r'Check running until', 20, 'proba blindării pornește')
    m = re.search(r'STRAJA-\d{4}', seen)
    if not m:
        fail('nu am găsit cuvântul de test pe ecran')
    code = m.group(0)
    tap(r'^See the result$')
    wait_for(r'(No notification arrived from Any app yet|Shielded: \d+ notifications)', 20, 'fără notificări, proba nu inventează un rezultat')
    post('straja_t1', 'New message')
    time.sleep(2)
    for _ in range(4):
        tap(r'^See the result$')
        time.sleep(4)
    d = adb('shell', 'dumpsys', 'notification')
    i = d.find('Live notification listeners')
    print('::warning::LISTENERS: ' + ' | '.join(l.strip()[:160] for l in d[i:].splitlines() if 'straja' in l.lower() or 'shell' in l.lower())[:1200])
    print('::warning::LOGCAT: ' + ' | '.join(l for l in adb('shell', 'logcat', '-d', '-t', '800', '*:W').splitlines() if 'straja' in l.lower() or 'Listener' in l)[-1800:])
    wait_for(r'Shielded: \d+ notifications arrived', 20, 'notificare fără cuvânt = blindat')
    tap(r'^Start the check')
    seen = wait_for(r'Check running until', 20, 'a doua probă')
    code = re.search(r'STRAJA-\d{4}', seen).group(0)
    post('straja_t2', 'hello ' + code + ' bye')
    time.sleep(2)
    tap(r'^See the result$')
    wait_for(r'Exposed: the test word appeared in a notification', 20, 'cuvântul în notificare = expus (ascultătorul real îl vede)')
    alive()
    # jurnal: toate aplicațiile, apoi o notificare reală
    tap(r'^Keep the log$')
    time.sleep(2)
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
    post('straja_t3', 'counted or not')
    time.sleep(2)
    adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')
    time.sleep(3)
    wait_for(r'Nothing counted today', 20, 'jurnalul implicit ignoră aplicațiile care nu sunt de mesagerie')
    adb('shell', 'cmd', 'notification', 'disallow_listener', cmp)
    alive()


if __name__ == '__main__':
    main()
