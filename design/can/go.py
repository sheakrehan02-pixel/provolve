import base64,io,sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
base=dict(color='#3aa655',dark='#0d4a3c',bands=['#f7c61c','#f0731a','#e2342b','#e2478c','#6a3fb0'])
D=dict(base,l=46,r=527,cy=172,ry=150,rxl=26,rxr=38,silver=36,band=10.5,note=[150,56,280,232],lines=[96.5,130.5,164.5,198.5,266],ribs=[.36,.72],rope=5,
 string=[[24,176],[6,214],[10,286],[40,346],[104,368],[176,352],[214,362],[206,392],[176,384],[190,356],[262,350],[330,368],[336,398],[262,410],[150,402],[60,414],[-20,404]],
 tape=[[158,61,-.72],[423,60,.7]],marks=[[[574,118],[583,108],[588,100]],[[577,170],[586,170],[596,168]],[[573,222],[582,231],[588,240]]])
M=dict(base,l=26,r=303,cy=196,ry=176,rxl=17,rxr=26,silver=19,band=5.6,note=[80,58,186,276],lines=[100.5,134.5,168.5,202.5,236.5,308],ribs=[.45],rope=4.6,
 string=[[12,200],[3,250],[6,330],[28,390],[74,408],[122,394],[146,402],[140,428],[116,422],[126,398],[166,392],[196,408],[192,432],[130,446],[60,440],[-16,450]],
 tape=[[87,63,-.72],[259,62,.7]],marks=[[[331,132],[337,124],[341,117]],[[333,194],[339,194],[345,192]],[[331,256],[337,264],[341,272]]])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(); g.add_script_tag(path='can.js')
    def save(u,n):
        im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); im.save(n+'.png'); im.save(n+'.webp',quality=86,method=6); print(n,im.size)
    save(g.evaluate('a=>can(600,424,a,2)',D),'can'); save(g.evaluate('a=>can(347,462,a,2.5)',M),'can-tall'); save(g.evaluate("()=>tag(150,56,'#f7c61c','#b3560c',2.5)"),'tag')
    for n,o in(('wide',D),('tall',M)): print(n,g.evaluate("s=>{const P=smooth(s);return 'M'+P.filter((_,i)=>i%7==0||i==P.length-1).map(p=>p.map(v=>Math.round(v)).join(' ')).join('L')}",o['string']))
    b.close()
