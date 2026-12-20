import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
src=np.array(Image.open('../variants/variant1.png').convert('RGB'))
H,W=src.shape[:2]
P=[(78,1140),(82,1094),(94,1060),(102,1004),(110,976),(128,946),(176,950),(198,975),(204,995),(262,962),(276,972),(228,1022),(258,1030),(302,1036),(346,1066),(372,1106),(388,1140),(388,1400),(62,1400)]
liza=[(x/2,y/2+60) for x,y in P]
m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
d.rectangle((28,96,195,640),fill=255); d.polygon(liza,fill=0)
mask=np.array(m).astype(np.float32)/255
col=np.array(src[200:400,60:180].reshape(-1,3).mean(0)) if False else None
door=Image.new('RGB',(W,H),(0,0,0)); dd=ImageDraw.Draw(door)
base=(178,120,62)
for y in range(96,641):
    k=(y-96)/545; c=tuple(int(v*(1-0.15*k)) for v in base); dd.line((28,y,195,y),fill=c)
dd.rectangle((44,140,98,600),outline=(105,62,28),width=2,fill=(166,110,56))
dd.rectangle((120,128,186,600),outline=(105,62,28),width=2,fill=(170,114,58))
dd.line((195,96,195,640),fill=(70,40,18),width=2)
door=np.array(door).astype(np.float32)
mb=cv2.GaussianBlur(mask,(0,0),0.8)[...,None]
em=door*mb+src*(1-mb)
Image.fromarray(em.astype(np.uint8)).save('empty.png')
def up(a,n):
    im=Image.fromarray(a.astype(np.uint8)).resize((W*2,H*2),Image.LANCZOS)
    im=im.filter(ImageFilter.UnsharpMask(2,60,2)); im.save(n)
up(src,'m_full.png'); up(em,'m_empty.png')
Image.fromarray(em.astype(np.uint8)).crop((0,60,300,700)).resize((600,1280)).save('/tmp/claude-0/s/310509396446/emptychk.png')
