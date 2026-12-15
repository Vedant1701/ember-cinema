"""Check the media itself, not just HTTP status or page metadata."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess, json, sys, time
originals = "--originals" in sys.argv
if originals: sys.argv.remove("--originals")
media=json.loads(Path('data/media.json').read_text())
def check(task):
    name,kind,url=task
    time.sleep(.9)
    vtt=kind.startswith('cc-')
    result=subprocess.run(['curl','--proto','=https','-fsS','--max-time','30','--range','0-2047','--max-filesize','400000',url],capture_output=True)
    ok=(result.stdout.startswith(b'WEBVTT') if vtt else result.stdout.startswith(bytes.fromhex('1a45dfa3'))) and not result.returncode
    print(name,kind,'OK' if ok else 'FAIL',result.stderr[:95].decode(),flush=True)
    return ok
if __name__=='__main__':
    tasks=[]
    for key,episodes in media.items():
        if sys.argv[1:] and key not in sys.argv[1:]: continue
        for i,ep in enumerate(episodes):
            for url in ep['streams']:
                if ('transcoded/' not in url) != originals: continue
                tasks.append((key+str(i),'original' if originals else url.split('.')[-3],url))
            if originals: continue
            for lang,url in ep['tracks'].items():
                tasks.append((key+str(i),'cc-'+lang,url))
    with ThreadPoolExecutor(2) as pool: results=list(pool.map(check,tasks))
    print(sum(results),'of',len(results),'passed')
    sys.exit(not all(results))
