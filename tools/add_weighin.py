#!/usr/bin/env python3
"""Add Scott's Sunday weigh-in to Grind 9.9 (Progress > Body).

The Room reads the Arboleaf screenshot and the tape-measure waist, then runs:

  python3 tools/add_weighin.py --date 2026-12-20 --weight 176.2 --fat 23.1 \
      --visceral 9 --muscle 128.4 --waist 37.5 [--dry-run]

It writes one entry to data/body.json in a local clone of
uscscott32-ai/crow-practice-data (--clone, default ../crow-practice-data), then
commits and pushes main. (Cloud sessions cannot write through the GitHub contents
API, so git is used.) It is the same file the phone app syncs. Rules:
  * Never overwrites Scott: if he already logged that date, only blank fields
    are filled, and any number that differs from his is reported, not changed.
  * Each entry has its own id and a "u" stamp, so the app's merge (by id, newest
    "u" wins) keeps both Scott's entries and the Room's.
  * Pulls first and retries the push on a conflict, so a phone save at the same
    moment cannot be lost.
"""
import argparse, json, os, subprocess, sys, time

REPO = 'uscscott32-ai/crow-practice-data'
PATH = 'data/body.json'
FIELDS = [('w', 'weight'), ('bf', 'fat'), ('vf', 'visceral'), ('mm', 'muscle'), ('waist', 'waist')]


def git(clone, *args):
    r = subprocess.run(['git', '-C', clone] + list(args), capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def read(clone):
    code, out = git(clone, 'pull', '-q', '--ff-only', 'origin', 'main')
    if code != 0:
        sys.exit('Pull failed: ' + out)
    with open(os.path.join(clone, PATH), encoding='utf-8') as f:
        return json.load(f)


def apply(data, date, vals):
    body = data.setdefault('body', [])
    now = int(time.time() * 1000)
    live = [e for e in body if not e.get('del') and e.get('date') == date]
    notes = []
    if live:
        e = max(live, key=lambda x: x.get('u', 0))
        filled = []
        for k, v in vals.items():
            if e.get(k) is None:
                e[k] = v; filled.append(k)
            elif e[k] != v:
                notes.append(f'{k}: app has {e[k]}, screenshot says {v} (kept {e[k]})')
        if not filled:
            return False, notes + [f'{date} already logged; nothing to add']
        e['u'] = now
        return True, notes + [f'filled blank fields on the {date} entry: {", ".join(filled)}']
    ids = {e.get('id') for e in body}
    nid = now
    while nid in ids:
        nid += 1
    e = {'id': nid, 'u': now, 'date': date, 'src': 'room'}
    for k, _ in FIELDS:
        e[k] = vals.get(k)
    body.append(e)
    body.sort(key=lambda x: x.get('id', 0))
    return True, notes + [f'added {date}']


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--date', required=True, help='YYYY-MM-DD, the weigh-in day')
    for k, name in FIELDS:
        p.add_argument('--' + name, type=float)
    p.add_argument('--dry-run', action='store_true')
    p.add_argument('--clone', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'crow-practice-data'))
    a = p.parse_args()
    vals = {k: getattr(a, name) for k, name in FIELDS if getattr(a, name) is not None}
    if not vals:
        sys.exit('No numbers given.')
    for attempt in range(4):
        data = read(a.clone)
        changed, notes = apply(data, a.date, vals)
        for n in notes:
            print(n)
        if not changed or a.dry_run:
            print('dry run, nothing written' if a.dry_run else 'nothing written')
            return
        with open(os.path.join(a.clone, PATH), 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=1, ensure_ascii=False)
        git(a.clone, 'commit', '-qm', f'Weigh-in {a.date} (from Arboleaf screenshot)', PATH)
        code, out = git(a.clone, 'push', '-q', 'origin', 'main')
        if code == 0:
            print('pushed to', REPO, PATH)
            return
        git(a.clone, 'reset', '-q', '--hard', 'origin/main')
        time.sleep(2 + attempt * 2)
    sys.exit('Gave up after 4 push conflicts; try again in a minute.')


if __name__ == '__main__':
    main()
