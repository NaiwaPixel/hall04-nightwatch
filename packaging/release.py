"""Build player-only archives and an editable source archive from known files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import json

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
    version = json.loads((ROOT/'package.json').read_text('utf-8'))['version']
    lock = json.loads((ROOT/'package-lock.json').read_text('utf-8'))
    if any(v != version for v in (lock['version'], lock['packages']['']['version'])):
        raise ValueError('Update the package-lock version before publishing')
    for path, expected in ((DIST/'Hall04.html','V '+version),
                           (WIN/'README.txt',version),
                           (ROOT/'packaging/Models.txt',version),
                           (ROOT/'packaging/app.manifest','version="'+version+'.0"'),
                           (ROOT/'packaging/Hall04.cs','AssemblyFileVersion("'+version+'.0")')):
        if expected not in path.read_text('utf-8'):
            raise ValueError('Stale version: '+str(path))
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
    pack('Hall04-Web.zip', {'index.html':DIST/'Hall04.html', 'README.txt':ROOT/'packaging/Play.txt', **notices})
    designs = ['art/naishu-design.png','art/naishu-design.txt',
               'art/family-hall04.png','art/family-hall04.txt']
    pack('Hall04-Models.zip', {**notices, **{p: ROOT/p for p in designs},
         **{p: DIST/p for p in ['Exhibits.html','Naishu-Review.html','Naishu.glb','Naidan.glb','Naiwa.glb']},
         'README.txt':ROOT/'packaging/Models.txt'})
    sources = ['README.md',*notices,'build.cjs','package.json','package-lock.json',
               *designs,'packaging/naidan.mjs','packaging/Models.txt','packaging/enamel.cjs',
               'tests/naishu.test.js','tests/compare.cjs','tests/signs.test.js',
               'tests/handover.test.js','tests/controller.mjs','tests/shift-trace.mjs',
               'tests/balance.mjs','tests/finale.cjs','tests/campaign.cjs','tests/recovery.cjs',
               'tests/visitors.cjs','tests/visitors-ai.test.js','tests/routes.mjs','tests/strategies.mjs','tests/exhibit.cjs','tests/eyes.test.js',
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
    hashes = []
    for suffix in ['Web','Windows-x64','Source','Models']:
        path = DIST / ('Hall04-' + suffix + '.zip')
        hashes.append(sha256(path.read_bytes()).hexdigest()+'  '+path.name+'\n')
    (DIST / 'SHA256SUMS.txt').write_bytes(''.join(hashes).encode('ascii'))

if __name__ == '__main__':
    build()
