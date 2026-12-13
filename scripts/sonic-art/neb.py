import numpy as np,cv2
rng=np.random.default_rng(11)
def fbm(h,w,c,o=7,st=1):
    r=np.zeros((h,w),np.float32);a=1
    for k in range(o):
        n=c*2**k; g=rng.random((max(2,int(n*h/w*st))+3,n+3)).astype(np.float32); r+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); a*=.55
    return (r-r.mean())/r.std()
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def neb(h,w,f,name,cx,cy):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); w1,w2=fbm(h,w,3),fbm(h,w,3); k=min(h,w)*.16
    def wp(n): return cv2.remap(n,xx+w1*k,yy+w2*k,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    a,b,d=wp(fbm(h,w,3)),wp(fbm(h,w,4)),wp(fbm(h,w,5)); rr=np.hypot((xx-cx*w)/w,(yy-cy*h)/h*.8)
    im=np.zeros((h,w,3),np.float32)+np.array([34,10,10.])
    core=np.exp(-(rr/.42)**2)
    for m,c,g in ((sm(a,-.3,1.8),(190,40,96),1.),(sm(b,.1,2),(190,60,210),.9),(sm(a*b,.2,2.5),(255,170,90),.5),(sm(-a+b,.6,2.6),(210,150,20),.75)): im+=m[...,None]*np.array(c)*g*(.3+core[...,None]*1.1)
    im*=(1-.75*sm(d,.3,1.9))[...,None]; ridge=np.exp(-((b)/.07)**2)*sm(a,0,1.5); im+=ridge[...,None]*np.array([255,180,255])*.35*(.3+core[...,None]); im+=np.exp(-(rr/.2)**2)[...,None]*np.array([160,90,200])*.45
    n=int(h*w/900)
    for _ in range(n):
        x,y=rng.integers(0,w),rng.integers(0,h); v=rng.random()**6; im[y,x]+=70+185*v
        if v>.55: s=int(2+v*5); cv2.circle(im,(int(x),int(y)),1,(255,240,235),-1); g=np.exp(-np.hypot(*np.mgrid[-s*3:s*3+1,-s*3:s*3+1])/s); y0,x0=y-s*3,x-s*3; 
    im=np.clip(im,0,255); cv2.imwrite(name,im.astype(np.uint8))
neb(676,1640,0,"neb_card.png",.3,.42); neb(1100,700,1,"neb_bg.png",.5,.3)
