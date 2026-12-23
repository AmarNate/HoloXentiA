"""Writes tools/functions.md from the results of the last runs in tools/out: check.js, then every Python check that was run."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); V = re.search(r"version: '(.*?)'", open(H + '/../js/db.js').read())[1]
run = [l for l in open(H + '/out/suite/functions_run.md').read().split('\n') if l.startswith('|')]
o = ['# HXA %s · every function' % V, '', 'Made by tools/list_functions.py from the last runs. Do not write in it. Stand-in photos (tools/scripts/make_photos.py), 402 x 874, touch, software graphics.', '', '## Every control, used', ''] + run
n = {'PASS': sum('| PASS |' in l for l in run), 'FAIL': sum('| FAIL |' in l for l in run), 'HANDS': sum('NEEDS HIS HANDS' in l for l in run)}
names = {'retouch_check': 'Retouch: stamp, blemish fix, smooth, reshape, with real fingers', 'found_check': 'What the health check of 22 December and the cold review found', 'keep_check': 'Kept work: reload, full, refused, two tabs, unreadable', 't2_a05': 'One history: trials, looks, zoom, perspective, the save question', 'same_as_check': 'The same pictures as the build before'}
for f, t in names.items():
    p = f'{H}/out/evidence/{f}.json'
    if not os.path.exists(p): continue
    o += ['', '## ' + t, '', '| What is proven | Result |', '|---|---|']
    for name, good, proof in json.load(open(p)): o.append('| %s | %s |' % (name.replace('|', '\\|'), 'PASS' if good else 'FAIL')); n['PASS' if good else 'FAIL'] += 1
o += ['', '**%d pass, %d need his hands, %d fail.**' % (n['PASS'], n['HANDS'], n['FAIL']), '']
open(H + '/functions.md', 'w').write('\n'.join(o)); print(n)
