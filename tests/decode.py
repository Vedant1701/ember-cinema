"""Smoke-test the default stream of every title and episode by decoding a frame."""
import json, subprocess, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
media=json.loads(Path('data/media.json').read_text())
def check(item):
    name,e=item
    url=next((s for s in e['streams'] if '.480p.' in s),e['streams'][-1])
    for n in [262143,1048575]:
        time.sleep(1.0)
        raw=subprocess.run(['curl','--proto','=https','-fsS','--max-time','45','--range',f'0-{n}','--max-filesize',str(n+1),url],capture_output=True)
        if raw.returncode: return False
        frame=subprocess.run(['ffmpeg','-v','error','-threads','1','-i','pipe:0','-frames:v','1','-f','framemd5','-'],input=raw.stdout,capture_output=True)
        if any(line.startswith(b'0,') for line in frame.stdout.splitlines()):
            print('OK',name,len(raw.stdout),flush=True)
            return True
    print('FAIL',name,raw.stderr[:140],frame.stderr[:140],flush=True)
    return False
if __name__=='__main__':
    items=[(key+str(i),e) for key,eps in media.items() for i,e in enumerate(eps)]
    with ThreadPoolExecutor(2) as pool: results=list(pool.map(check,items))
    print(sum(results),'of',len(results),'passed')
    raise SystemExit(not all(results))
