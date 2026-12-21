"""Build player-only archives and an editable source archive from known files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import sys

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
WIN = DIST / 'Windows-x64'

def pack(name, contents):
    path = DIST / name
    with ZipFile(path, 'w', compression=ZIP_DEFLATED, compresslevel=6) as z:
        for arc, source in sorted(contents.items()):
            z.write(source, arc)
    with ZipFile(path) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == set(contents)
        for arc, source in contents.items():
            assert sha256(z.read(arc)).digest() == sha256(source.read_bytes()).digest()
    print(name, len(contents), 'files', path.stat().st_size, 'bytes')

def build():
    win_files = [
        'Hall04.exe', 'Hall04.exe.config', 'README.txt', 'Game/Hall04.html', 'LICENSE', 'NOTICE.txt',
        'Runtime/Microsoft.Web.WebView2.Core.dll',
        'Runtime/Microsoft.Web.WebView2.WinForms.dll',
        'Runtime/WebView2Loader.dll',
        'Runtime/Licenses/THREE-LICENSE.txt',
        'Runtime/Licenses/WebView2-LICENSE.txt',
        'Runtime/Licenses/WebView2-NOTICE.txt'
    ]
    assert (DIST/'Hall04.html').read_bytes() == (WIN/'Game/Hall04.html').read_bytes()
    pack('Hall04-Windows-x64.zip', {'Hall04/'+p:WIN/p for p in win_files})
    notices = {name:ROOT/name for name in ['LICENSE','NOTICE.txt','THREE-LICENSE.txt']}
    pack('Hall04-Web.zip', {'index.html':DIST/'Hall04.html', **notices})
    sources = ['README.md',*notices,'build.cjs','package.json','package-lock.json',
               '.gitignore','.gitattributes','art/cover.jpg',
               'tests/gaze.cjs','tests/rooms.cjs','tests/layout.cjs','tests/browser.cjs','tests/rules.test.js','tests/clearance.js',
               'art/watchroom-study.png','art/prompt.txt',
               'packaging/Hall04.cs','packaging/Hall04.exe.config','packaging/Play.txt',
               'packaging/app.manifest','packaging/icon.cjs','packaging/windows.ps1',
               'packaging/release.py','packaging/BUILD.md']
    for folder in ['assets','src']:
        sources.extend(p.relative_to(ROOT).as_posix() for p in (ROOT/folder).iterdir()
                       if p.suffix in ['.js','.html','.css','.webp','.glb'])
    pack('Hall04-Source.zip', {'Hall04/'+p:ROOT/p for p in sources})

if __name__ == '__main__':
    build()
