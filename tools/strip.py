import sys
from PIL import Image
# strip.py out.png id [suffixes...]  -> one row per id
out=sys.argv[1]; ids=sys.argv[2].split(','); sufs=sys.argv[3].split(',')
S='/home/user/coffee/test/shots/'
ims=[[Image.open(S+f'{i}-{s}.png') for s in sufs] for i in ids]
W,H=ims[0][0].size; k=0.62; w,h=int(W*k),int(H*k)
o=Image.new('RGB',(w*len(sufs),h*len(ids)),'white')
for r,row in enumerate(ims):
  for c,im in enumerate(row): o.paste(im.resize((w,h)),(c*w,r*h))
o.save(out)
