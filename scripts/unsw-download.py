#!/usr/bin/env python3
"""Cache UNSW's published 3779 selectors and 2027 undergraduate course facts.

Run with Python 3.10+ and curl. Cache is local only. A subsequent run resumes
missing course files. Index and programme snapshots are stable within a cache,
so choose a new cache directory to refresh the full snapshot.
"""
import argparse
import base64
import concurrent.futures
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import time
from urllib.parse import parse_qs, urlencode, urlsplit

SITE = 'https://www.handbook.unsw.edu.au'
SITE_ID = 'unsw-prod-pres'
YEAR = '2027'
stop = threading.Event()


def dump(path, data):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    temp.replace(path)


def query(action, data=None):
    command = ['curl', '--silent', '--show-error', '--compressed',
               '--connect-timeout', '10', '--max-time', '30', '-w', '\n%{http_code}']
    if data is not None:
        command.extend(['-H', 'Content-Type: application/json', '-d', json.dumps(data)])
    for attempt in range(4):
        if stop.is_set():
            raise RuntimeError('Fetch paused. Re-run later with the same --cache.')
        result = subprocess.run(command + [SITE + '/api/' + action], capture_output=True)
        body, _, code = result.stdout.rpartition(b'\n')
        if code in (b'403', b'429'):
            stop.set()
            raise RuntimeError('Service rate or access limit. Re-run later to resume.')
        if result.returncode == 0 and code == b'200':
            return json.loads(body)['data']
        if code.startswith(b'4'):
            break
        time.sleep(2 ** attempt)
    raise RuntimeError(f'Handbook request failed ({code!r}): {action}')


def item(path, cache):
    code = path.split('/')[-1]
    file = cache / (code + '.json')
    if file.exists():
        doc = json.loads(file.read_text(encoding='utf-8'))
    else:
        params = urlencode({'siteId': SITE_ID, 'path': path, 'siteYear': 'current'})
        doc = query('content/academic-item-content?' + params)
        if doc['code'] != code or str(doc['implementation_year']) != YEAR:
            raise ValueError(f'Unexpected code/year for {path}')
        dump(file, doc)
    if doc['study_level_single']['value'] != ('pgrd' if path.startswith('/postgraduate/') else 'ugrd'):
        raise ValueError(f'Not undergraduate: {path}')
    return doc


def rules(container):
    for group in container['container']:
        for rule in group['dynamic_relationship']:
            yield rule
        yield from rules(group)


def index(rule, cache):
    """Replay only the Handbook-generated filter from the official link."""
    encoded = parse_qs(urlsplit(rule['encodedURL']).query)['appliedFilters'][0]
    source = json.loads(base64.b64decode(encoded + '==='))
    if f'/{YEAR}/' not in source['sourceURL']:
        raise ValueError('Unexpected selector year')
    label = '-'.join(rule['description'].strip().split())
    file = cache / f'res-{label}.json'
    if file.exists():
        return json.loads(file.read_text(encoding='utf-8'))
    results = []
    while True:
        page = cache / (label + str(len(results)) + '.json')
        if page.exists():
            data = json.loads(page.read_text(encoding='utf-8'))
        else:
            data = query('search/search-academic-items', {
                'siteId': SITE_ID, 'query': '', 'from': len(results), 'size': 100,
                'contenttype': 'subject', 'esEncodedQuery': encoded, 'siteYear': 'current',
            })
            dump(page, data)
            time.sleep(7)
        results.extend(data['results'])
        if len(results) == data['total']:
            break
        if not data['results'] or len(results) > data['total']:
            raise RuntimeError(f'Inconsistent index for {label}')
    if len(results) != len({r['code'] for r in results}):
        raise ValueError(f'Duplicate course in {label}')
    dump(file, results)
    return results


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'unsw-3779')
    cli.add_argument('--workers', type=int, default=2, choices=(1, 2, 3, 4))
    args = cli.parse_args()
    keys, courses = args.cache / 'pub', args.cache / 'json'
    for path in (keys, courses):
        path.mkdir(parents=True, exist_ok=True)
    from unsw_disciplines import GROUPS
    areas = args.cache / 'areachecks'
    areas.mkdir(parents=True, exist_ok=True)
    for code in sorted({key for group in GROUPS.values() for key in group}):
        if not (areas / (code+'.json')).exists():
            time.sleep(3)
        item(f'/undergraduate/specialisations/{YEAR}/{code}', areas)
    for code in ('3779', 'COMPCH', 'COMPIH', 'COMPTH', 'COMPYH', 'MATHC2'):
        section = 'programs' if code == '3779' else 'specialisations'
        doc = item(f'/undergraduate/{section}/{YEAR}/{code}', keys)
        if code == 'COMPTH':
            # The five Director-approved exceptions link to postgraduate records.
            for group in doc['curriculumStructure']['container']:
                if group['title'] == 'Alternative Electives':
                    for row in group['relationship']:
                        item(row['academic_item_url'], courses)
        if code in ('3779', 'COMPCH'):
            for rule in rules(doc['curriculumStructure']):
                results = index(rule, keys)
                print(rule['description'], len(results), flush=True)
    items = json.loads((keys / 'res-any-course.json').read_text(encoding='utf-8'))
    missing = [r['uri'] for r in items if not (courses / (r['code'] + '.json')).exists()]
    print('Records remaining', len(missing), flush=True)

    def collect(uri):
        if not uri.startswith('/undergraduate/courses/' + YEAR + '/'):
            raise ValueError(uri)
        item(uri, courses)
        return uri

    with concurrent.futures.ThreadPoolExecutor(args.workers) as pool:
        for number, uri in enumerate(pool.map(collect, missing), start=1):
            if number % 100 == 0:
                print(number, uri, flush=True)


if __name__ == '__main__':
    main()
