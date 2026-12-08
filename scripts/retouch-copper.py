import cv2 as cv
import numpy as np
from PIL import Image
from pathlib import Path
p=Path('assets/memento/agrar/redesign')
im=np.array(Image.open(p/'kupfermine-v1-fund.webp').convert('RGBA'))
rgb=im[:,:,:3].copy()
h,w=rgb.shape[:2]
assert (w,h)==(1536,1024)
# The head, collar and handle are independent local masks, not a rectangular cover.
head=np.zeros((h,w),np.uint8)
cv.fillPoly(head,[np.array([(1101,606),(1113,589),(1140,574),(1176,559),(1210,553),(1245,554),(1253,545),(1273,546),(1293,555),(1296,565),(1289,575),(1320,587),(1351,611),(1375,634),(1395,663),(1384,666),(1357,646),(1323,631),(1291,621),(1271,617),(1253,622),(1225,605),(1230,587),(1201,585),(1170,589),(1139,597),(1110,611)])],255)
shaft=np.zeros_like(head)
cv.fillPoly(shaft,[np.array([(1232,596),(1275,609),(1255,662),(1235,718),(1214,770),(1193,826),(1183,850),(1146,840),(1153,816),(1175,758),(1192,711),(1210,662)])],255)
# Include the metal collar shadow and the narrow contact shadows on rock/rim.
cv.fillPoly(head,[np.array([(1219,586),(1265,584),(1304,601),(1301,633),(1279,634),(1251,626),(1227,625)])],255)
cv.fillPoly(head,[np.array([(1103,593),(1140,573),(1183,558),(1202,563),(1175,596),(1131,613),(1104,615)])],255)
mask=cv.bitwise_or(head,shaft)
mask=cv.dilate(mask,np.ones((7,7),np.uint8))
# Inpaint preserves the original rock boundaries and provides low-frequency colour.
base=cv.inpaint(rgb,mask,7,cv.INPAINT_TELEA).astype(np.float32)
yy,xx=np.indices((h,w),dtype=np.float32)
# Reintroduce the natural paper texture from nearby unaffected material.
blur=cv.GaussianBlur(rgb.astype(np.float32),(0,0),2.1)
detail=rgb.astype(np.float32)-blur
# Clone stone grain from the rock above the axe head, avoiding moss and copper.
sx=np.clip(xx,1142,1397).astype(np.float32)
sy=(yy-57).astype(np.float32)
grain=cv.remap(detail,sx,sy,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101)
base+=grain*.85
# Clone intact, similarly lit rock facets to hide residual contour at both ends.
def patch(poly,dx,dy,soft=3):
    global base
    m=np.zeros_like(mask)
    cv.fillPoly(m,[np.array(poly)],255)
    a=cv.GaussianBlur(m.astype(np.float32)/255,(0,0),soft)
    a*=np.clip((head.astype(np.float32)/255)+.0,0,1)
    src=cv.remap(rgb,(xx+dx).astype(np.float32),(yy+dy).astype(np.float32),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101).astype(np.float32)
    base=base*(1-a[:,:,None])+src*a[:,:,None]
patch([(1101,585),(1122,573),(1168,559),(1180,583),(1141,609),(1102,620)],48,-42,5)
patch([(1105,595),(1132,589),(1155,593),(1148,612),(1105,622)],260,-25,3)
patch([(1222,588),(1266,583),(1300,603),(1302,631),(1264,633),(1235,624)],85,-65,5)
# Mirror the opposite barrel face and compensate for the curved iron hoops.
# The horizontal mapping preserves each band's curvature; the central crossing
# is sourced from the nearer unobstructed stave with a small local y adjustment.
center=1236.
mirror=2*center-xx
near=np.where(yy<685,xx-55,np.where(yy<750,xx+55,mirror))
srcx=np.where(np.abs(mirror-xx)>47,mirror,near)
srcx=np.clip(srcx,1150,1320).astype(np.float32)
# Rings bow down in the centre of the barrel. Sample at corresponding height.
sag=lambda x: 17*np.sqrt(np.maximum(0,1-((x-center)/108.)**2))
srcy=(yy+sag(srcx)-sag(xx)).astype(np.float32)
clone=cv.remap(rgb,srcx,srcy,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101).astype(np.float32)
# Restrict barrel cloning to the visible wooden front, not the rock or foliage.
barrel=np.zeros_like(mask)
cv.fillPoly(barrel,[np.array([(1162,655),(1185,637),(1240,631),(1307,642),(1328,667),(1341,710),(1340,770),(1320,809),(1282,836),(1218,849),(1171,830),(1139,790),(1130,745),(1137,700)])],255)
# The top opening, upper rim and bottom foliage are reconstructed separately.
wood=np.minimum(shaft,barrel).astype(np.float32)/255
wood*=np.clip((yy-652)/12,0,1)*np.clip((828-yy)/12,0,1)
wood=cv.GaussianBlur(wood,(0,0),2)
base=base*(1-wood[:,:,None])+clone*wood[:,:,None]
# The open top is elliptical. Rebuild the interrupted rear rim and inner wood
# from the intact left half, preserving the original oval's vertical curvature.
rim=np.zeros_like(mask)
cv.fillPoly(rim,[np.array([(1223,625),(1266,622),(1275,646),(1261,668),(1211,667)])],255)
rim_alpha=cv.GaussianBlur(rim.astype(np.float32)/255,(0,0),3)
rx=(xx-52).astype(np.float32)
ry=(yy+7*np.sqrt(np.maximum(0,1-((rx-center)/91)**2))-7*np.sqrt(np.maximum(0,1-((xx-center)/91)**2))).astype(np.float32)
rim_clone=cv.remap(rgb,rx,ry,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101).astype(np.float32)
base=base*(1-rim_alpha[:,:,None])+rim_clone*rim_alpha[:,:,None]
# Foliage below the barrel: copy matching leaf texture rather than blur it.
leaf=cv.remap(rgb,(xx+52).astype(np.float32),(yy+13).astype(np.float32),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101).astype(np.float32)
lf=np.clip((yy-825)/18,0,1)*(shaft.astype(np.float32)/255)
lf=cv.GaussianBlur(lf,(0,0),2)
base=base*(1-lf[:,:,None])+leaf*lf[:,:,None]
# Blend only inside an expanded, feathered local mask; alpha is byte-identical.
alpha=cv.GaussianBlur(mask.astype(np.float32)/255,(0,0),1.5)
alpha[cv.dilate(mask,np.ones((11,11),np.uint8))==0]=0
out=im.copy()
out[:,:,:3]=np.clip(np.round(rgb*(1-alpha[:,:,None])+base*alpha[:,:,None]),0,255).astype(np.uint8)
assert np.array_equal(out[:,:,3],im[:,:,3])
assert np.array_equal(out[alpha==0],im[alpha==0])
Image.fromarray(out).save(p/'kupfermine-v1.webp',lossless=True,method=6,exact=True)
check=np.array(Image.open(p/'kupfermine-v1.webp').convert('RGBA'))
assert np.array_equal(check,out), 'WebP must preserve all RGBA pixels'
print('changed bounds',cv.boundingRect((np.any(out!=im,axis=2)*255).astype(np.uint8)))
