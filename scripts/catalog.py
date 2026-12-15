"""Import explicitly selected free releases from their Commons file pages.
Run from the project root. Review licensing and source changes before deploying."""
import concurrent.futures as jobs
from pathlib import Path
import html, json, re, subprocess, time, sys
from urllib.parse import quote, urlsplit

PAGES = json.loads(Path('data/pages.json').read_text())
OUTPUT = Path('data/media.json')
CACHE = Path('work/commons')
UA = 'EmberCinema/1.0 (open-film index; https://studio.blender.org/films/)'

def download(url):
    if urlsplit(url).hostname not in ('commons.wikimedia.org', 'upload.wikimedia.org'):
        raise ValueError('Source outside catalog')
    return subprocess.run(['curl','--user-agent',UA,'--max-time','30','--max-filesize','5000000',
        '--proto','=https','--fail','--silent','--show-error',url],
        check=True,capture_output=True).stdout

def scrape(item):
    key, i, file=item
    cache=CACHE / f'{key}-{i}.html'
    page='https://commons.wikimedia.org/wiki/File:'+quote(file,safe=',()')
    if not cache.exists() or '--refresh' in sys.argv or file.replace('_',' ') not in html.unescape(cache.read_text()).replace('_',' '):
        time.sleep(0.45)
        cache.write_bytes(download(page))
    doc=html.unescape(cache.read_text())
    duration=int(re.search(r'durationhint="(\d+)"',doc)[1])
    labels=re.findall(r'licensetpl_short"[^>]*>([^<]+)',doc)
    rights=list(dict.fromkeys(s.strip() for s in labels))
    video=doc.split("</video>",1)[0]
    sources=list(dict.fromkeys(re.findall(r'<source src="(https://upload\.wikimedia\.org/[^"]+\.webm)"',video)))
    original=re.search(r'<a href="(https://upload\.wikimedia\.org/[^"]+\.webm)(?:\?[^"]*)?" class="internal"',doc)
    # Prefer Wikimedia's playback renditions over high-bitrate archival masters.
    if original and not any('.480p.' in src for src in sources) and original[1] not in sources:
        sources.append(original[1])
    if not sources: raise ValueError('No WebM sources')
    tracks=dict((code,'https://commons.wikimedia.org'+src) for src,code in re.findall(r'<track src="(/w/api\.php\?action=timedtext[^"]+)"[^>]+srclang="([^"]+)"',video) if code.lower().split('-')[0] in ['en','hi','es','fr'])
    print(key,i,duration,rights,[s.split('.')[-3][-6:] for s in sources],list(tracks),flush=True)
    return {'page':page,'seconds':duration,'rights':rights,'streams':sources,'tracks':tracks}

def main():
    CACHE.mkdir(parents=True,exist_ok=True)
    items=[(key,i,file) for key,files in PAGES.items() for i,file in enumerate(files)]
    results={key:[None]*len(files) for key,files in PAGES.items()}
    with jobs.ThreadPoolExecutor(3) as pool:
        tasks={pool.submit(scrape,x):x for x in items}
        for future in jobs.as_completed(tasks):
            key,i,file=tasks[future]
            try: results[key][i]=future.result()
            except Exception as exc: print('ERROR:',key,i,exc,getattr(exc,'stderr',b''))
    draft=CACHE.parent/'candidate.json'
    draft.write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
    for k,episodes in results.items():
        for e in episodes:
            if not e or not any(re.fullmatch(r'CC BY(?:-SA)? (?:[234]\.0|2\.5)|Public domain|PD-[\w-]+',s) for s in e['rights']):
                sys.exit('Incomplete or unrecognized license on '+k+'. Existing catalog retained. Review work/candidate.json.')
    if '--accept' in sys.argv:
        draft.replace(OUTPUT)
    else: print('Review work/candidate.json, then re-run with --accept.')
if __name__=='__main__': main()
