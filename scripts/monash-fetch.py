"""Cache the official public 2027 Handbook index and individual Handbook entries.
Run python3 scripts/monash-fetch.py /path/to/private-cache (Python 3.10+, httpx).
Keep the raw cache out of the repository. Use an empty cache for a fresh run.
"""
import argparse, concurrent.futures, json, random, re, threading, time
from pathlib import Path
import httpx

BASE = 'https://handbook.monash.edu'
YEAR = '2027'
SITE = 'monash-prod-pres'
state = threading.local()
lock = threading.Lock()
not_before = 0.0
cooldown = 0.


def read(path, payload=None, params=None):
    global not_before, cooldown
    if not hasattr(state, 'client'):
        state.client = httpx.Client(base_url=BASE, timeout=25,
                                   headers={'User-Agent': 'CourseMap-2027/1 (public handbook study planner)'})
    for attempt in range(5):
        while True:
            with lock:
                request_time = max(time.monotonic(), not_before)
                not_before = request_time + 1 / args.rate
            time.sleep(max(0, request_time - time.monotonic()))
            if time.monotonic() >= cooldown: break
        try:
            r = state.client.request('POST' if payload else 'GET', path, params=params, json=payload)
            if r.status_code in (403, 429):
                with lock:
                    cooldown = max(cooldown, time.monotonic() + int(r.headers.get('retry-after','90')))
                    not_before = cooldown
                print('Paused on',r.status_code,flush=True)
            elif r.status_code < 500:
                r.raise_for_status()
                return r.json()['data']
        except (httpx.TransportError, ValueError):
            pass
        time.sleep(2 ** attempt + random.random())
    raise RuntimeError('request failed')


def search(contenttype):
    rows = []
    while True:
        f = root / f'{contenttype}-{len(rows):04d}.json'
        if not f.exists():
            data = read('/api/search/search-academic-items',payload={
                'siteId':SITE, 'query':'', 'contenttype':contenttype,
                'searchFilters':[{'filterField':'implementationYear','filterValue':[YEAR],'isExactMatch':False}],
                'from':len(rows), 'size':100
            })
            f.write_text(json.dumps(data,ensure_ascii=False))
        data = json.loads(f.read_text())
        rows.extend(data['results'])
        if len(rows)>=data['total']: break
        assert data['results']
    assert len(rows)==data['total']
    print(contenttype, len(rows),'results',flush=True)
    return rows


def cache(path):
    code = path.split('/')[-1]
    try:
        assert re.fullmatch('[A-Za-z0-9-]+', code)
        dest = root / 'docs' / (code + '.json')
        if dest.exists():
            data = json.loads(dest.read_text())
        else:
            data = read('/api/content/academic-item-content', params={'siteId':SITE,'path':path})
        assert data['code'].strip().upper() == code.upper(), data.get('code')
        assert str(data['implementation_year']) == YEAR
        if not dest.exists():
            stage = dest.with_suffix('.tmp')
            stage.write_text(json.dumps(data,ensure_ascii=False))
            stage.replace(dest)
        return (path, 'ok')
    except Exception as exc:
        return (path, repr(exc)[:180])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--jobs', type=int, default=6)
    parser.add_argument('--rate', type=float, default=3.8, help='maximum requests per second')
    args = parser.parse_args()
    root = args.cache
    (root / 'docs').mkdir(parents=True,exist_ok=True)
    def priority(row):
        path=row['uri']
        if '/aos/' in path: return 0
        if '/FIT' in path or '/courses/' in path: return 1
        return 2 if 'Undergraduate' in row['lines'] else 3
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as ex:
        index = [r for group in ex.map(search,['aos','subject']) for r in group]
        index.append({'uri':'/2027/courses/C3002','code':'C3002'})
        paths = list(dict.fromkeys(row['uri'] for row in sorted(index,key=priority)))
        (root / 'index.json').write_text(json.dumps(index,ensure_ascii=False))
        print(len(paths),'distinct URLs',flush=True)
        t = time.monotonic()
        with (root / 'errors.tsv').open('w') as err:
            failures = 0
            for n,(path,status) in enumerate(ex.map(cache,paths),1):
                if status != 'ok':
                    print(path,status,sep='\t',file=err,flush=True)
                    failures += 1
                if n%100==0 or n==len(paths):
                    print(f'{n}/{len(paths)} {failures} failed, {time.monotonic()-t:.1f}s',flush=True)
