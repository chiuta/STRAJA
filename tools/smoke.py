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
    fail('nu a apărut %r (%s). Pe ecran: %s' % (pattern, what, last[:900]))


def screen():
    m = re.search(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))
    return (int(m.group(1)), int(m.group(2))) if m else (1080, 1920)


def tap(pattern, package=None):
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
                if 0.12 * h < y < 0.80 * h:
                    adb('shell', 'input', 'tap', str(x), str(y))
                    print('tap ' + t[:40])
                    time.sleep(2)
                    return True
                break
        # derulăm spre element (sau în jos, dacă încă nu e în arbore)
        adb('shell', 'input', 'swipe', str(w // 2), str(int(h * 0.65)), str(w // 2), str(int(h * 0.35)), '400')
        time.sleep(1.5)
    fail('nu am găsit de atins: ' + pattern + ' | ' + texts()[:600])


def fail(msg):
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
    tap(r'^Apps$')
    wait_for(r'Apps with access', 20, 'fila Aplicații')
    tap(r'^Proof$')
    wait_for(r'Capture witness', 20, 'fila Dovezi')
    wait_for(r'Mutual guard', 10, 'Straja reciprocă')
    alive()
    extra()
    print('Test de fum reușit.')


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


if __name__ == '__main__':
    main()
