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


def tap(pattern, package=None):
    rx = re.compile(pattern, re.I)
    for t, b, p in dump():
        if rx.search(t) and (package is None or p == package):
            m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', b)
            if m:
                x = (int(m.group(1)) + int(m.group(3))) // 2
                y = (int(m.group(2)) + int(m.group(4))) // 2
                adb('shell', 'input', 'tap', str(x), str(y))
                print('tap ' + t[:40])
                time.sleep(2)
                return True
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
    """Pași adăugați de versiunile următoare."""


if __name__ == '__main__':
    main()
