"""Build the file:// review copy after xCut and xSound. No hosting required."""
import base64, html, json, re, shutil, sys
from pathlib import Path
from urllib.parse import quote
import cv2 as cv
from xCut import edits, films, ROOT, FPS

out=Path(sys.argv[1]).resolve()
src=ROOT/'Launch-two.md'
shutil.copyfile(src,out/'Briefs.md')
body=src.read_text().split('## Sound and footage')[0].strip()
sections=re.split(r'(?m)^## (?=\d\d )',body)[1:]
assert len(sections)==len(films)
def stamp(s):
    m,t,f=map(int,s.split(':'))
    return m*60+t+f/FPS
def urls(s):
    return re.sub(r'\[([^\]]+)\]\((https://[^)]+)\)',r'<a href="\2" target="_blank" rel="noopener">\1</a>',html.escape(s))
def b64(x):
    return base64.b64encode(x).decode('ascii')

data=[]
for letter,part,poster in zip(films,sections,[107,689,104]):
    details,public=part.split('### Post on X\n\n')
    headline,idea,note,grid=details.strip().split('\n\n',3)
    tweet,edit=public.split('### Edit notes\n')
    tweet='\n'.join(line.removeprefix('>').strip() for line in tweet.strip().splitlines())
    assert len(tweet)<=280
    rows=[]
    for line in grid.splitlines()[2:]:
        mark,desc=[col.strip() for col in line.strip('|').split('|')]
        rows.append(dict(sec=stamp(mark),text=desc,mark=mark))
    assert [r['sec'] for r in rows]==sorted(set(r['sec'] for r in rows))
    name=films[letter]
    length=edits[letter][-1][0]//FPS
    assert rows[0]['sec']==0 and rows[-1]['sec']<length
    sources=['Sound design/'+name+'.mp4','Private score/'+name+' - private.mp4']
    for file in sources: assert (out/file).is_file()
    vid=cv.VideoCapture(str(out/sources[0]))
    ok,initial=vid.read()
    assert ok
    start=cv.imencode('.jpg',cv.resize(initial,(1280,720),interpolation=cv.INTER_AREA),[cv.IMWRITE_JPEG_QUALITY,93])[1]
    vid.set(cv.CAP_PROP_POS_FRAMES,poster)
    ok,still=vid.read()
    assert ok
    vid.release()
    image=cv.imencode('.jpg',cv.resize(still,(544,306),interpolation=cv.INTER_AREA),[cv.IMWRITE_JPEG_QUALITY,91])[1]
    data.append(dict(title=headline[3:],number=headline[:2],idea=idea,note=note,rows=rows,post=tweet,
      edit=urls(edit.strip()),length=length,src=list(map(quote,sources)),cover='data:image/jpeg;base64,'+b64(start),
      thumb='data:image/jpeg;base64,'+b64(image)))
template=Path(__file__).with_name('review.html').read_text()
for face in ('sloped','web'):
    font=ROOT.parents[1]/'assets'/'fonts'/('bonum-'+face+'-regular.woff2')
    template=template.replace('{'+face+'}',b64(font.read_bytes()))
license_text=(ROOT.parents[1]/'assets'/'fonts'/'GUST-FONT-LICENSE.txt').read_text()
page=template.replace('/* data */null',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))
(out/'Watch.html').write_text(page+'\n<!-- '+license_text.replace('--','- -')+' -->\n')
