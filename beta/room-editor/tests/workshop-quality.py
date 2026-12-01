"""Audit catalog geometry, pivots, transfer size and all four decoded sprite views."""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = "global.window=global;require('./catalog');console.log(JSON.stringify(MindRoomKit.catalog.furniture))"
catalog = json.loads(subprocess.check_output(['node','-e',SCRIPT], cwd=ROOT))
collection = {k:v for k,v in catalog.items() if v.get('asset','').startswith('assets/workshop/')}
new = [k for k in collection if not k.startswith('floor-')]
floor = [k for k in collection if k.startswith('floor-')]
assert len(new)==20 and len(floor)==10, 'Incomplete collection'
assert len({s['label'] for s in collection.values()})==30, 'Duplicate palette labels'
expected=set()
total=0
for key,spec in collection.items():
    assert 0<spec['footprint']['w']<=3 and 0<spec['footprint']['h']<=2 and 0<spec['height']<=2, key
    assert spec['originY']==collection[new[0]]['originY'], f'{key}: inconsistent ground pivot'
    if key in floor:
        assert spec['blocksMovement']==(key in ('floor-rubble','floor-wood')), key
    else:
        assert spec['blocksMovement'] and spec['vaultable']==(spec['height']<=.80), key
    digests=set()
    for rotation in (0,90,180,270):
        path=ROOT/(spec['asset']+f'-{rotation}.'+spec['extension'])
        expected.add(path)
        with Image.open(path) as im:
            assert im.format=='WEBP' and im.mode=='RGBA' and im.size==(256,256), path
            mask=im.getchannel('A').point(lambda alpha: 255 if alpha>48 else 0)
            assert mask.getbbox(), f'{path}: empty'
            l,t,r,b=mask.getbbox()
            assert min(l,t,256-r,256-b)>=6, f'{path}: clipped silhouette'
            assert mask.histogram()[255]>=800 and r-l>=42 and b-t>=30, f'{path}: too small'
            assert ImageStat.Stat(im.convert('L'),mask).stddev[0]>=6, f'{path}: no tonal definition'
            digests.add(hashlib.sha256(im.tobytes()).digest())
        size=path.stat().st_size
        assert size<=24*1024, f'{path}: view exceeds transfer budget'
        total+=size
    assert len(digests)==4, f'{key}: duplicate rotation'
assert expected==set((ROOT/'assets/workshop').glob('*.webp')), 'Missing or orphaned art'
assert total<=1024*1024, 'Pack exceeds 1 MiB'
print(f'{len(collection)} catalog objects, {len(expected)} valid views, {total:,} bytes.')
