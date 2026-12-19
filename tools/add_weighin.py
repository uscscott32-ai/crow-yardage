#!/usr/bin/env python3
"""Add Scott's Sunday weigh-in to Grind 9.9 (Progress > Body).

The Room reads the Arboleaf screenshot and the tape-measure waist, then runs:

  python3 tools/add_weighin.py --date 2026-12-20 --weight 176.2 --fat 23.1 \
      --visceral 9 --muscle 128.4 --waist 37.5 [--dry-run]

It writes one entry to data/body.json in uscscott32-ai/crow-practice-data through
the GitHub contents API (gh CLI), the same file the phone app syncs. Rules:
  * Never overwrites Scott: if he already logged that date, only blank fields
    are filled, and any number that differs from his is reported, not changed.
  * Each entry has its own id and a "u" stamp, so the app's merge (by id, newest
    "u" wins) keeps both Scott's entries and the Room's.
  * Uses the file's sha, so a phone save at the same moment cannot be lost;
    on a conflict it re-reads and tries again.
"""
import argparse, base64, json, subprocess, sys, time

REPO = 'uscscott32-ai/crow-practice-data'
PATH = 'data/body.json'
FIELDS = [('w', 'weight'), ('bf', 'fat'), ('vf', 'visceral'), ('mm', 'muscle'), ('waist', 'waist')]


def gh(args, data=None):
    r = subprocess.run(['gh', 'api'] + args, input=data, capture_output=True, text=True)
    return r.returncode, r.stdout, r.stderr


def read():
    code, out, err = gh([f'repos/{REPO}/contents/{PATH}'])
    if code != 0:
        if '404' in err or 'Not Found' in out:
            return {'kind': 'crow-body', 'v': 1, 'days': {}, 'lifts': [], 'tests': [], 'speed': [], 'body': [], 'speedOk': None, 'hcp': None}, None
        sys.exit('Read failed: ' + err + out)
    j = json.loads(out)
    return json.loads(base64.b64decode(j['content']).decode('utf-8')), j['sha']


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
    a = p.parse_args()
    vals = {k: getattr(a, name) for k, name in FIELDS if getattr(a, name) is not None}
    if not vals:
        sys.exit('No numbers given.')
    for attempt in range(4):
        data, sha = read()
        changed, notes = apply(data, a.date, vals)
        for n in notes:
            print(n)
        if not changed or a.dry_run:
            print('dry run, nothing written' if a.dry_run else 'nothing written')
            return
        payload = {'message': f'Weigh-in {a.date} (from Arboleaf screenshot)',
                   'content': base64.b64encode(json.dumps(data, indent=1, ensure_ascii=False).encode()).decode()}
        if sha:
            payload['sha'] = sha
        code, out, err = gh(['-X', 'PUT', f'repos/{REPO}/contents/{PATH}', '--input', '-'], json.dumps(payload))
        if code == 0:
            print('written to', REPO, PATH)
            return
        if '409' in err or '422' in err or 'does not match' in out:
            time.sleep(2 + attempt * 2)
            continue
        sys.exit('Write failed: ' + err + out)
    sys.exit('Gave up after 4 conflicts; try again in a minute.')


if __name__ == '__main__':
    main()
