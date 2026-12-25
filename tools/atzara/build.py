"""Atzara in pixel grandi, per il gioco: ritaglia le viste disegnate, toglie le braccia dai fianchi, e
ricompone ogni fotogramma con braccia, gonna, scarpe e velo che si muovono.
Uso: python3 tools/atzara/build.py   (servono numpy e Pillow) -> src/assets/atzara.png, jana.png, atzara.json"""
import json, math, os, sys
import numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'../../src/assets')
JANA=False
BASE=Image.open(os.path.join(HERE,'base.png')).convert('RGBA')
def low(a):
    h,w=a.shape[0]//2,a.shape[1]//2
    b=a[:h*2,:w*2].reshape(h,2,w,2,4).transpose(0,2,1,3,4).reshape(h,w,4,4)
    al=b[...,3:]>0; n=al.sum(2)
    c=(b[...,:3]*al).sum(2)/np.maximum(n,1)
    # tieni il pixel del blocco piu' vicino alla media: niente colori impastati
    d=((b[...,:3]-c[:,:,None])**2).sum(-1)+(~al[...,0])*1e9
    i=d.argmin(2); p=np.take_along_axis(b[...,:3],i[:,:,None,None],2)[:,:,0]
    o=np.zeros((h,w,4),np.uint8); o[...,:3]=(p*.6+c*.4); o[...,3]=np.where(n[...,0]>=2,255,0); o[o[...,3]==0]=0
    return o
N=24; W,H=144,150; OX,OY=40,34          # tela del fotogramma e margine
GROUND=140                              # riga delle suole
REACH=15                                # mezzo passo
INK=(22,14,26)
C=lambda *c:np.array(c,np.uint8)
def rows(img,spans,fill):
    for y,(a,b) in spans.items():
        img[y,:a]=0; img[y,b+1:]=0
        for x in range(a,b+1):
            if img[y,x,3]==0: img[y,x]=(*fill,255)
def lerp_spans(keys):
    o={}
    for (y0,a0,b0),(y1,a1,b1) in zip(keys,keys[1:]):
        for y in range(y0,y1+1):
            k=(y-y0)/(y1-y0); o[y]=(round(a0+(a1-a0)*k),round(b0+(b1-b0)*k))
    return o
DK=(20,20,28)

# --- Jana: capelli d'argento, occhi d'ambra, veste color notte e oro
TOPS=[(0,0),(128,0),(256,0),(384,0),(0,216),(128,216),(256,216),(384,216),(0,432)]
# le ciocche: da dove scendono (x0, x1, y), dove arrivano, e quante sono
LOCKS=[(35,45,50,28,41,112,10),(70,81,52,72,88,112,12),(170,182,48,162,176,112,11),(199,206,53,204,214,110,8),(292,313,48,284,306,114,16),(424,458,46,418,452,116,24),(32,82,260,26,86,332,36),(160,212,260,156,214,332,38),(300,340,260,298,342,332,30),(438,468,262,444,474,330,20),(36,57,480,28,50,542,16)]
EYES=[(50,35),(60,35),(191,36),(203,36),(328,34),(427,250),(73,467)]
SILVER=[(236,240,255),(198,206,232),(164,172,206)]
def dye(a,row=None):
    """Cambia i colori sul posto; row e' l'altezza nel disegno, per riconoscere i capelli."""
    v=a[...,:3].astype(float); r,g,b=v[...,0],v[...,1],v[...,2]; light=(r*.3+g*.59+b*.11)/255; high=v.max(-1)
    row=np.full(r.shape,100) if row is None else row
    mix=lambda c,k:v+(np.array(c)-v)*k
    L3=light[...,None]; gold=np.stack([np.where(light<.35,70+light*520,252),np.where(light<.38,44+light*430,214),40+light*150],-1)
    o=np.select([((row<48)&(light<.24)&(r<g*1.5+14))[...,None],((high<78)&(row>56))[...,None],((r>120)&(g<70)&(b<60))[...,None],((g>r*1.12)&(g>b*1.15))[...,None]],
        [mix((150,158,190),.8),np.stack([r*.6+34,g*.6+30,b*.9+66],-1),mix((255,190,90),.28),gold],mix((255,240,205),.16))
    m=a[...,3]>0; a[m,:3]=np.clip(o,0,255)[m].astype(a.dtype); return a
def reborn(base):
    a=base.astype(float)
    for tx,ty in TOPS:
        t=a[ty:ty+216,tx:tx+128]; dye(t,np.repeat(np.arange(216)[:,None],128,1))
    for x0,x1,y0,x2,x3,y1,n in LOCKS:
        for i in range(n):
            k=i/(n-1); p0=x0+(x1-x0)*k; p1=x2+(x3-x2)*k; top=y0+(i*5)%6; low_=int(y1-(i*7)%17+abs(k-.5)*10)
            for y in range(top,low_+1):
                t=(y-top)/(low_-top); x=int(math.floor(p0+(p1-p0)*t**.8+math.sin(t*4+p0*.12)*2.2+.5)); c=(255,224,150) if t>.93 else SILVER[i%3]
                a[y,x]=(*c,255)
                if t<.8: a[y,x+1]=(*[q*.88 for q in c],255)
    for x,y in EYES: a[y:y+2,x:x+2]=(255,176,46,255)
    return a

# --- le viste senza braccia, e quelle intere con le mani sui fianchi
def load():
    global L,F,B,S,SE,NE
    a=np.asarray(BASE).astype(float)
    if JANA: a=reborn(a)
    cut=lambda u,v:a[v:v+216,u:u+128]
    L={k:low(v) for k,v in {'south':cut(0,0),'north':cut(0,216),'east':cut(256,0),'bare':cut(0,432),'se':cut(128,0),'ne':cut(384,0)}.items()}
    DK=(66,62,100) if JANA else (20,20,28)
    F=L['south'].copy()
    F[49:54,31:39]=F[49:54,23:31]                       # fascia verde al posto della mano
    F[49:54,20:23]=F[49:54,24:27]
    F[54:56,30:40]=F[54:56,23:33]; F[54:56,17:23]=F[54:56,24:30]
    F[56:58,36:44]=(*DK,255); F[56,38:41]=F[62,38:41]; F[57,38:41]=F[62,38:41]
    rows(F,lerp_spans([(28,18,42),(31,18,42),(36,19,41),(48,21,38),(53,21,38),(55,19,40),(58,17,44)]),DK)
    F[25:29,16:24][F[25:29,16:24].sum(-1)==0]=0
    B=L['north'].copy(); B[:24,45:]=0; B[8:24,45]=0
    rows(B,lerp_spans([(30,16,42),(36,17,41),(47,19,40),(53,19,40),(55,17,42),(58,15,44)]),DK)
    S=L['bare'].copy()
    S[39:51,44:]=0; S[50:54,42:]=0; S[54:58,45:]=0
    for y in range(47,56): S[y,:20]=0


    SE=L['se'].copy(); SE[9:14,:21]=0
    SE[49:54,22:28]=SE[49:54,28:34]; SE[49:54,40:43]=SE[49:54,36:39]
    SE[54:57,22:46]=SE[54:57,33:34]; SE[55,24:44:3]=SE[55,35]
    rows(SE,lerp_spans([(28,20,43),(36,22,43),(48,23,41),(53,22,42),(55,20,45),(58,18,46)]),DK)
    NE=L['ne'].copy(); NE[:8,41:]=0; NE[:7]=0
    for y in range(29,56):                      # la schiena della vista da dietro, un po' piu' stretta
        keep=NE[y].copy(); NE[y]=0
        for x in range(20,41): NE[y,x]=B[y,min(41,18+int((x-20)*1.05))]
        if y<34: 
            for x in range(33,38):
                if keep[x,3] and keep[x,:3].min()>120: NE[y,x]=keep[x]
        if 33<=y<48: NE[y,40:44]=keep[40:44]
    rows(NE,lerp_spans([(29,21,40),(33,20,42),(47,21,41),(53,21,40),(55,19,42),(58,16,44)]),DK)
def puts(dst,src,dx,dy):
    ys,xs=np.nonzero(src[...,3]); Y,X=ys+dy,xs+dx
    k=(Y>=0)&(Y<H)&(X>=0)&(X<W); dst[Y[k],X[k]]=src[ys[k],xs[k]]
def outline(a,c=INK):
    m=a[...,3]>0; p=np.pad(m,1); n=(p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2])&~m; a[n]=(*c,255); return a

RED=[(108,10,14),(158,18,14),(204,34,16),(232,70,34)]; GOLD=[(168,92,20),(226,150,48)]
LINEN=[(150,140,122),(204,196,166),(246,236,200)]; SKIN=[(170,88,34),(226,142,72)]
BLACK=[(16,16,24),(32,32,44)]; BLUE=[(18,48,104),(24,92,160)]
def arm(sh,el,ha,light=-1,dark=0,bow=1):
    """Braccio: manica rossa ricamata, fascia, fiocco blu, sbuffo di lino, mano."""
    a=np.zeros((H,W,4),np.uint8); sh,el,ha=[np.array(p,float)for p in(sh,el,ha)]
    lu,lf=np.linalg.norm(el-sh),np.linalg.norm(ha-el)
    du,df=(el-sh)/lu,(ha-el)/lf
    lo_=np.minimum(np.minimum(sh,el),ha)-10; hi_=np.maximum(np.maximum(sh,el),ha)+11
    box=lambda:(range(max(0,int(lo_[1])),min(H,int(hi_[1]))),range(max(0,int(lo_[0])),min(W,int(hi_[0]))))
    for y in box()[0]:
        for x in box()[1]:
            p=np.array([x,y],float)
            q=p-el; t=q@df; s=q[0]*df[1]-q[1]*df[0]
            col=None
            if -2<=t<=lf+4.5:
                k=t/lf
                w=5.0*math.sqrt(max(0,1-((k-.28)/.52)**2)) if k<.72 else 0
                if w>=abs(s)and w>0:
                    v=s*light/5; col=LINEN[2 if v>.05 else 1 if v>-.5 else 0]
                    if abs(s*light+1.5)<.6 and .1<k<.5: col=LINEN[0]
                if .68<k<.82 and abs(s)<2.9: col=LINEN[2] if s*light>0 else LINEN[1]
                if k>=.82:
                    hw=2.7 if t<lf+2 else 2.0
                    if abs(s)<hw: col=SKIN[1] if s*light>-.8 else SKIN[0]
            q=p-sh; t=q@du; s=q[0]*du[1]-q[1]*du[0]
            k=t/lu
            if k<=1.08:
                w=5.2 if k>0 else math.sqrt(max(0,27-t*t))
                if abs(s)<=w and t>-5:
                    v=s*light/5
                    if k>.80:
                        col=BLACK[1] if v>0 else BLACK[0]
                        if .86<k<1.02 and int(round(s))%3==0: col=RED[2] if int(round(s))%2 else BLUE[1]
                    else:
                        col=RED[3 if v>.62 else 2 if v>-.35 else 1 if v>-.75 else 0]
                        tip=.52+.12*(int(round(s))%2)+.04*abs(s)*.5
                        if k>tip: col=GOLD[1] if (int(round(s))+int(round(t)))%2 else GOLD[0] if v<0 else RED[3]
            if col is not None: a[y,x]=(*col,255)
    if bow:
        c=el-du*1.5+np.array([du[1],-du[0]])*bow*5
        for y in box()[0]:
            for x in box()[1]:
                d=abs(x-c[0])+abs(y-c[1])*.8
                if d<=2.8: a[y,x]=(*BLUE[1 if (x-c[0])+(y-c[1])<0.5 else 0],255)
    if dark: a[...,:3]=(a[...,:3]*(1-dark)+np.array([30,14,40])*dark*(a[...,3:]>0)).astype(np.uint8)
    if JANA: dye(a)
    return outline(a)

def shoe_side(x,y,ang,dark=0,hip=None,long=1):
    """Scarpa di lato: (x,y) e' il centro della suola; ang>0 alza la punta."""
    a=np.zeros((H,W,4),np.uint8); r=math.radians(ang); c,s=math.cos(r),math.sin(r)
    px=-4.5 if ang>0 else 5.0            # perno: tacco o punta
    ank=None
    def fwd(u,v): u-=px; return x+px+u*c+v*s, y-(u*s*1)+v*c if False else y-u*s+v*c
    ax,ay=fwd(-3,-4.5)
    if hip is not None:
        d=np.array([hip[0]-ax,hip[1]-ay]); l=np.linalg.norm(d); d/=l
        for Y in range(int(y)-34,min(H,int(y)+8)):
            for X in range(int(x)-24,int(x)+25):
                q=np.array([X-ax,Y-ay]); t=q@d; w=q[0]*d[1]-q[1]*d[0]
                if -1<=t<=l and abs(w)<=2.4: a[Y,X]=(*(LINEN[2] if w<.8 and w>-1.4 else LINEN[1]),255)
    for Y in range(int(y)-14,min(H,int(y)+9)):
        for X in range(int(x)-14,int(x)+15):
            dx,dy=(X-x)/long-px,Y-y
            u=dx*c-dy*s+px; v=dx*s+dy*c
            top=-4.6 if u<-1 else -4.6+(u+1)*.42
            if -5.6<=u<=6.6 and top<=v<=0.4:
                col=(38,30,36)
                if v<top+1.1: col=(84,70,74)
                if v>-.6: col=(12,8,14)
                if 0<=u<2.0 and v<-1.6: col=GOLD[1]
                a[Y,X]=(*col,255)
    if dark: a[...,:3]=(a[...,:3]*(1-dark)+np.array([24,14,36])*dark*(a[...,3:]>0)).astype(np.uint8)
    if JANA: dye(a)
    return outline(a)
def shoe_front(x,y,back,lift,dark):
    a=np.zeros((H,W,4),np.uint8); h=5 if not back else 4
    for Y in range(int(y)-16,min(H,int(y)+3)):
        for X in range(int(x)-8,int(x)+9):
            u,v=X-x,Y-y
            if abs(u)<=2.6 and -14<=v<=-h+1: a[Y,X]=(*(LINEN[2] if u<.5 else LINEN[1] if u<2 else LINEN[0]),255)
            w=4.3 if v>-2.5 else 3.6
            if abs(u)<=w and -h<=v<=0:
                col=(38,30,36)
                if v<=-h+1: col=(84,70,74)
                if v>-.6: col=(12,8,14)
                if not back and v==-3 and abs(u)<=1.6: col=GOLD[1]
                if back and lift>1.5: col=(70,48,38) if -h<v else (38,30,36)   # si vede la suola
                a[Y,X]=(*col,255)
    if dark: a[...,:3]=(a[...,:3]*(1-dark)+np.array([24,14,36])*dark*(a[...,3:]>0)).astype(np.uint8)
    return outline(a)

SK0,SK1=56,103
def skirt(src,L0,R0,lift,fold,k=.86,drop=0):
    """Gonna: ogni riga si allarga e si sposta; lift(u) alza l'orlo, fold(x,t) illumina la piega sul ginocchio."""
    out=np.zeros_like(src); h=src.shape[1]
    out=np.zeros((src.shape[0],W,4),np.uint8); full=(SK1-1-SK0)*k
    spans={}
    for y in range(SK0,SK1):
        xs=np.nonzero(src[y,:,3])[0]
        spans[y]=(xs[0],xs[-1]) if len(xs) else spans[y-1]
    # larghezza "piena" dove l'orlo curva
    wide=max(range(SK0,SK1),key=lambda y:spans[y][1]-spans[y][0])
    for Y in range(SK0+drop,SK1):
        t=(Y-SK0-drop)/(full-drop)
        if t>1.12: continue
        a,b=spans[min(wide,int(SK0+min(t,1)*(SK1-1-SK0)))]
        e=max(0,min(1,t))**1.4
        A,Z=a+L0*e,b+R0*e
        for X in range(W):
            x=X-OX
            u=(x-A)/(Z-A)
            if u<0 or u>1: continue
            sy=SK0+((Y-SK0-drop)*full/(full-drop)+lift(u)*max(0,min(1,t))**2)/k
            sx=a+u*(b-a); iy,ix=int(round(sy)),int(round(sx))
            if iy>=SK1 or not(0<=ix<src.shape[1]) or src[iy,ix,3]==0: continue
            c=src[iy,ix].copy(); f=fold(x,t)
            if f and c[:3].max()<75: c[:3]=np.clip(c[:3].astype(int)+ (np.array([13,14,17]) if f>0 else np.array([-9,-9,-7])),0,255)
            out[Y,X]=c
    return out
def lay(dst,src,dx,dy):
    s=src.copy(); 
    ys,xs=np.nonzero(s[...,3]); Y,X=ys+dy+OY,xs+dx; k=(Y>=0)&(Y<H)&(X>=0)&(X<W); dst[Y[k],X[k]]=s[ys[k],xs[k]]

def foot(ph):
    """ph in giri: 0 = tallone a terra davanti; mezzo giro a terra, mezzo in aria. -> (avanti, alzata, angolo)"""
    ph%=1
    if ph<.5:
        k=ph/.5; return REACH-2*REACH*k,0,(18*(1-k/.18) if k<.18 else -26*((k-.78)/.22) if k>.78 else 0)
    k=(ph-.5)/.5; e=k-math.sin(2*math.pi*k)/(2*math.pi)*.55
    return -REACH+2*REACH*e,5.2*math.sin(math.pi*k)**.8,-34*(1-k/.45) if k<.45 else 20*((k-.45)/.55)
def upper(src,cut=SK0):
    u=src.copy(); u[cut:]=0; return u
def cloth(u,col,shift):       # lembi del velo in ritardo
    o=u.copy()
    for x,dy in shift.items():
        c=u[:col(x),x].copy(); o[:col(x),x]=0
        n=len(c); ys=np.nonzero(c[:,3])[0]
        for y in ys:
            if 0<=y+dy<n: o[y+dy,x]=c[y]
    return o

rd=lambda v:int(math.floor(v+.5))
def shear(u,lean):
    """Il busto si piega a gradini di un pixel: resta nitido."""
    if not lean: return u
    o=np.zeros_like(u); k=math.tan(math.radians(lean))
    for y in range(u.shape[0]):
        d=rd(k*(SK0-y)) if y<SK0 else 0
        o[y]=np.roll(u[y],d,0)
    return o
def pad(src): o=np.zeros((src.shape[0],W,4),np.uint8); o[:,OX:OX+src.shape[1]]=src; return o
UP,FO=17,15
def limb(sx,sy,t,b,up=UP,fo=FO):
    t,b=math.radians(t),math.radians(b); e=(sx+up*math.sin(t),sy+up*math.cos(t)); return (sx,sy),e,(e[0]+fo*math.sin(b),e[1]+fo*math.cos(b))
def scarf(u,view,a,b):
    if view=='side': return cloth(u,lambda x:27,{**{x:a for x in range(21,25)},**{x:b for x in range(18,21)}})
    if view=='se': return cloth(u,lambda x:27,{**{x:a for x in range(17,20)},**{x:b for x in range(13,17)},**{x:a for x in range(45,49)}})
    if view=='ne': return cloth(u,lambda x:26,{x:a for x in range(18,23)})
    if view=='south': return cloth(u,lambda x:27,{x:a for x in (*range(15,19),*range(41,48))})
    return cloth(u,lambda x:26 if x<30 else 33,{x:a for x in (*range(15,21),*range(41,48))})
def blink(u,view):
    lid=u[20,{'south':30,'se':32,'side':36}[view]].copy(); lash=lid.copy(); lash[:3]=lash[:3]*.45
    for x0,x1 in {'south':[(24,26),(30,32)],'se':[(30,32),(36,38)],'side':[(35,37)]}[view]:
        u[16:18,x0:x1+1]=lid; u[18,x0:x1+1]=lash
    return u

HAND=None                                       # dov'e' la mano vicina, per la zirogna e il filo
def side(p,go=1,near=None,far=None,lean=0,crouch=0,head=0,wind=0,breath=0,bob=None,hips=False,shut=False,feet=None):
    """Di profilo, verso destra: cammina, sta ferma o combatte."""
    global HAND
    a=np.zeros((H,W,4),np.uint8); cx=30+OX
    if go: A,B_=foot(p),foot(p+.5); bob=rd(1.2*math.cos(4*math.pi*p-.5))
    else: A,B_=(feet or ((3,0,0),(-3,0,0))); bob=breath
    sw=math.cos(2*math.pi*p) if go else 0; fa=math.cos(2*math.pi*p-.25)
    dy=bob+crouch; s_=lambda x,y:(x+OX+rd(math.tan(math.radians(lean))*(SK0-y)),y+dy+OY-2+2)
    if near is None: f=-fa if go else .12; near=(27*f+1,27*f+13+9*max(0,f))
    if far is None: f=fa if go else .1; far=(27*f+1,27*f+13+9*max(0,f))
    if not hips: lay(a,arm(*limb(*s_(37,33),*far),light=1,dark=.38,bow=0),0,-OY)
    for (x,l,an),y,d in ((B_,3,.42),(A,1,0)): lay(a,shoe_side(cx+x,GROUND-y-l,an,d,(cx+x*.35,84+OY)),0,-OY)
    spread=abs(sw)*REACH/12 if go else abs(A[0]-B_[0])/30; lag=math.sin(4*math.pi*p-.9) if go else 0
    kn=[(q[0]*.5+4.5*(q[1]/5.2)) for q in (A,B_)]
    def fold(x,t):
        if t<.12 or t>.86: return 0
        k0=30+kn[0]*1.15*min(1,t*1.5)
        return 1 if abs(x-k0)<1.1+t else -1 if -3.5-t<x-k0<=-1.1-t else 0
    lay(a,skirt(S,-2-3.5*spread-lag-4*wind,-4+5.5*spread-lag-3*wind,lambda u:(1.6*u*(max(A[1],B_[1])/5.2)+1.2*(1-u)*spread+(.7*math.sin(u*7-4*math.pi*p) if go else 0)+abs(wind)*(1-u)*2),fold,drop=crouch),0,0)
    fl,f2=(rd(.8*math.cos(4*math.pi*p-1.7)),rd(1.4*math.cos(4*math.pi*p-2.2))) if go else (rd(-abs(wind)*1.5),rd(-abs(wind)*3))
    u=upper(L['east'] if hips else S,58)
    if shut: blink(u,'side')
    u=scarf(u,'side',fl,f2)
    if head: h=u[:27].copy(); u[:25]=0; u[:26][h[:26,:,3]>0]=0; m=np.roll(h,head,1); u[:27][m[...,3]>0]=m[m[...,3]>0]
    lay(a,shear(pad(u),lean),0,dy)
    if not hips:
        q=limb(*s_(23,33),*near); lay(a,arm(*q,light=1,bow=-1),0,-OY); b=math.radians(near[1]); HAND=(q[2][0]+2*math.sin(b)-cx,GROUND-q[2][1]-2*math.cos(b),near[1])
    return outline(a)
def front(p,back,go=1,breath=0,hips=False,shut=False):
    src=B if back else F; a=np.zeros((H,W,4),np.uint8); m=(30 if back else 31)+OX; R=REACH
    bob=rd(1.2*math.cos(4*math.pi*p-.5)) if go else breath; sway=rd(1.3*math.sin(2*math.pi*p)) if go else 0
    q=[foot(p),foot(p+.5)] if go else [(0,0,0),(0,0,0)]; dirn=-1 if back else 1
    for j in sorted((0,1),key=lambda j:q[j][0]*dirn):
        f,l,_=q[j]; d=f*dirn/R
        lay(a,shoe_front(m+(6.5 if j==0 else -6.5)*(1-.18*(l/5.2)),GROUND-2+rd(1.6*d)-rd(l),l>1.5 if not back else True,l if (back or f<0) else 0,0 if d>-.3 else .25) if back or f<0 else shoe_front(m+(6.5 if j==0 else -6.5)*(1-.18*(l/5.2)),GROUND-2+rd(1.6*d)-rd(l),False,0,0),0,-OY)
    sw=math.cos(2*math.pi*p) if go else 0
    kx=[6.5+q[0][0]/R+1,-6.5]; amt=[q[j][1]/5.2+max(0,q[j][0]/R)*.6 for j in(0,1)]
    def fold(x,t):
        if t<.15 or t>.86: return 0
        for kk,am in zip(kx,amt):
            d=abs(x-(m-OX)-kk*min(1,t*1.6))-am*t*1.2
            if am>.45 and d<.8: return 1
            if am>.45 and d<2: return -1
        return 0
    s1=math.sin(2*math.pi*p-.7) if go else 0
    lay(a,skirt(src,2.8*s1-.6*abs(sw)+1,2.8*s1+.6*abs(sw)-1,lambda u:1.7*(u*amt[0]+(1-u)*amt[1])+(.6*math.sin(u*8-2*math.pi*p) if go else 0),fold),0,0)
    u=upper(L['north' if back else 'south'] if hips else src,58)
    if hips and back: u[:24,45:]=0
    if shut: blink(u,'south')
    lay(a,scarf(u,'north' if back else 'south',rd(1.1*math.cos(4*math.pi*p-1.9)) if go else 0,0),OX+sway,bob)
    f=math.cos(2*math.pi*p-.25) if go else 0
    if not hips:
        for sd in (-1,1):
            fw=-f*sd; nr=fw*dirn                # braccio opposto alla gamba
            x0={(-1,0):20,(1,0):41,(-1,1):18,(1,1):41}[(sd,int(back))]
            s=(x0+OX+sway,32+OY+bob); e=(s[0]+sd*(4.0-1.6*fw),s[1]+16.5-1.2*abs(fw))
            h=(e[0]-sd*(.6+4.2*max(0,fw)-1.6*max(0,-fw)),e[1]+14.5-(2.5 if nr>0 else 5.5)*abs(fw))
            lay(a,arm(s,e,h,light=-1,dark=.12 if nr<-.5 else 0,bow=sd),0,-OY)
    return outline(a)
def quarter(p,back,go=1,breath=0,hips=False,shut=False):
    """Di tre quarti, verso destra: in basso (se) o in alto (ne)."""
    src=NE if back else SE; name='ne' if back else 'se'; a=np.zeros((H,W,4),np.uint8); m=30+OX; dirn=-1 if back else 1
    bob=rd(1.2*math.cos(4*math.pi*p-.5)) if go else breath
    A,B_=(foot(p),foot(p+.5)) if go else ((1,0,0),(-1,0,0))
    side_=5 if back else -5                     # da che parte sta il piede vicino
    fa=math.cos(2*math.pi*p-.25) if go else .1
    ends=[]
    for q,near in ((B_,0),(A,1)):
        x=m+q[0]*.74+(side_ if near else -side_); y=GROUND-(1 if near else 3.5)+dirn*q[0]*.10-q[1]; ends.append((y,x,q,near))
    for y,x,q,near in sorted(ends,key=lambda e:e[3]):
        lay(a,shoe_side(x,y,q[2]*.8,0 if near else .38,(m+q[0]*.3+(side_ if near else -side_)*.8,84+OY),.8),0,-OY)
    def pts(f,sx,out): return limb(sx+OX,32+OY+bob,21*f+1+out,21*f+9+7*max(0,f)-out*.3,UP-.8*abs(f),FO-1.2*abs(f)-(1.5*max(0,f) if back else 0))
    nx,fx=(33,23) if back else (21,41); no,fo_=(3,-7) if back else (-9,9)
    if not hips: 
        far=arm(*pts(fa,fx,fo_),light=1,dark=.3,bow=0)
        if back or fa<.2: lay(a,far,0,-OY)
    sw=math.cos(2*math.pi*p) if go else 0; kn=A[0]*.36+3*(A[1]/5.2); k2=B_[0]*.36+3*(B_[1]/5.2); lag=math.sin(4*math.pi*p-.9)*.5+math.sin(2*math.pi*p-.7)*1.1 if go else 0
    def fold(x,t):
        if t<.14 or t>.86: return 0
        for k0,o,q in ((kn,side_,A),(k2,-side_,B_)):
            if q[0]/REACH*.6+q[1]/5.2<.35: continue
            d=x-(m-OX)-(k0+o)*min(1,t*1.5)
            if abs(d)<.8+t: return 1
            if -3-t<d<=-.8-t: return -1
        return 0
    lay(a,skirt(src,-1.6*abs(sw)+lag,-1+2.2*abs(sw)+lag,lambda u:1.5*u*(max(A[1],B_[1])/5.2)+.9*(1-u)*abs(sw)+(.6*math.sin(u*7-4*math.pi*p) if go else 0),fold),0,0)
    u=upper(L[name] if hips else src,58)
    if hips and back: u[:7]=0
    if shut: blink(u,'se')
    lay(a,scarf(u,name,rd(.9*math.cos(4*math.pi*p-1.7)) if go else 0,rd(1.3*math.cos(4*math.pi*p-2.2)) if go else 0),OX,bob)
    if not hips:
        if not back and fa>=.2: lay(a,far,0,-OY)
        lay(a,arm(*pts(-fa,nx,no),light=1,bow=-1),0,-OY)
    return outline(a)

# ---- mosse di battaglia: istante in ms, e pose tra cui si passa con dolcezza ----
GUARD=dict(near=(6,38),far=(10,46),lean=0,crouch=1,head=0,wind=0)
def key(**k): return {**GUARD,**k}
CLIPS={
 # il braccio fa un giro intero: indietro, sopra la testa, avanti, di nuovo al fianco
 'slash':[(0,GUARD),(180,key(near=(-112,-168),far=(24,58),lean=-7,crouch=3,wind=-.6)),(270,key(near=(-222,-240),far=(-8,20),lean=7,crouch=1,head=1,wind=1)),(340,key(near=(-268,-286),far=(-20,4),lean=11,crouch=4,head=1,wind=1.5)),(460,key(near=(-274,-292),far=(-18,6),lean=9,crouch=3,head=1,wind=.6)),(720,key(near=(-354,-322)))],
 'thread':[(0,GUARD),(190,key(near=(-22,14),lean=-6,crouch=3,wind=-.6)),(330,key(near=(80,96),far=(-10,16),lean=7,crouch=1,head=1,wind=1.3)),(620,key(near=(78,92),far=(-6,20),lean=6,crouch=1,wind=.4)),(880,GUARD)],
 'cast':[(0,GUARD),(260,key(near=(16,92),far=(24,96),lean=3,crouch=4,head=1)),(520,key(near=(138,164),far=(146,170),lean=-3,crouch=0,wind=1)),(900,key(near=(141,167),far=(149,173),lean=-3,crouch=0,wind=.7)),(1200,GUARD)],
 'heal':[(0,GUARD),(420,key(near=(20,112),far=(26,106),lean=2,crouch=3,head=1)),(820,key(near=(20,108),far=(26,102),lean=2,crouch=2,head=1)),(1100,GUARD)],
 'hurt':[(0,GUARD),(80,key(near=(-26,24),far=(34,70),lean=-16,crouch=5,head=-2,wind=-1.8)),(440,GUARD)],
}
BEAT=40                                         # ms per fotogramma nelle mosse
def at(keys,t):
    for (t0,a),(t1,b) in zip(keys,keys[1:]):
        if t<=t1:
            k=(t-t0)/(t1-t0); k=k*k*(3-2*k); m=lambda x,y:x+(y-x)*k
            return {n:(tuple(m(x,y) for x,y in zip(a[n],b[n])) if isinstance(a[n],tuple) else m(a[n],b[n])) for n in a}
    return keys[-1][1]
STANCE=((8,0,0),(-8,0,0))
def fight(o,breath=0): return side(0,0,near=o['near'],far=o['far'],lean=o['lean'],crouch=rd(o['crouch']),head=rd(o['head']),wind=o['wind'],breath=breath,feet=STANCE)

def frames():
    """Tutti i fotogrammi per nome, e dov'e' la mano in quelli di battaglia."""
    o,hands={},{}
    kinds={'right':lambda **k:side(k.pop('p',0),**k),'down':lambda **k:front(k.pop('p',0),False,**k),'up':lambda **k:front(k.pop('p',0),True,**k),'down-right':lambda **k:quarter(k.pop('p',0),False,**k),'up-right':lambda **k:quarter(k.pop('p',0),True,**k)}
    for n,f in kinds.items():
        for i in range(N): o[f'{n}-walk-{i}']=f(p=i/N)
        for i in (0,1): o[f'{n}-stand-{i}']=f(go=0,breath=i); o[f'{n}-hips-{i}']=f(go=0,breath=i,hips=True)
        if 'up' not in n: o[f'{n}-blink-0']=f(go=0,hips=True,shut=True)
    for i in range(12):                         # in guardia: respira
        w=math.sin(i/12*2*math.pi); o[f'guard-{i}']=fight({**GUARD,'near':(6+2*w,38+4*w),'far':(10+2*w,46+4*w)},breath=rd(.5-.6*w)); hands[f'guard-{i}']=HAND
    for n,k in CLIPS.items():
        for i in range(round(k[-1][0]/BEAT)+1): o[f'{n}-{i}']=fight(at(k,min(k[-1][0],i*BEAT))); hands[f'{n}-{i}']=HAND
    return o,hands

def pack(o,wide=1024):
    """Ritaglia, scarta i doppioni e impila. Ogni voce: u, v, larghezza, altezza, x e y dal centro dei piedi."""
    cx=30+OX; items=[]; seen={}; rects={}
    for n,f in o.items():
        ys,xs=np.nonzero(f[...,3]); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; c=f[y0:y1,x0:x1]; k=(c.shape,c.tobytes())
        if k not in seen: seen[k]=len(items); items.append(c)
        rects[n]=(seen[k],int(x0-cx),int(y0-GROUND))
    order=sorted(range(len(items)),key=lambda i:-items[i].shape[0]); spot={}; x=y=row=0
    for i in order:
        h,w=items[i].shape[:2]
        if x+w>wide: x=0; y+=row+1; row=0
        spot[i]=(x,y); x+=w+1; row=max(row,h)
    sheet=np.zeros((y+row,wide,4),np.uint8)
    for i,(u,v) in spot.items(): h,w=items[i].shape[:2]; sheet[v:v+h,u:u+w]=items[i]
    return sheet,{n:[*spot[i],items[i].shape[1],items[i].shape[0],x,y] for n,(i,x,y) in rects.items()}
def save(sheet,path,colors=63):
    m=sheet[...,3]>0; px=sheet[m][:,:3]; q=Image.fromarray(px[None]).quantize(colors,method=Image.MEDIANCUT,kmeans=3); pal=q.getpalette()[:colors*3]
    a=np.zeros(m.shape,np.uint8); P=np.array(pal).reshape(-1,3); u,inv=np.unique(px,axis=0,return_inverse=True); best=((u[:,None].astype(int)-P[None])**2).sum(-1).argmin(1)
    a[m]=best[inv.ravel()]+1; im=Image.fromarray(a,'P'); im.putpalette([255,0,255]+pal+[0]*(768-3-len(pal))); im.save(path,optimize=True,transparency=0); return P
def build(jana):
    global JANA
    JANA=jana; name='jana' if jana else 'atzara'; load(); o,hands=frames(); sheet,rects=pack(o); path=os.path.join(OUT,name+'.png'); save(sheet,path)
    if '-v' in sys.argv: import pickle; pickle.dump(o,open(f'/tmp/atz{int(jana)}.pkl','wb'))
    json.dump({'beat':BEAT,'walk':N,'frames':rects,'hands':{n:[round(v,1) for v in h] for n,h in hands.items()}},open(path[:-3]+'json','w'),separators=(',',':'))
    return name,sheet.shape,len(o),os.path.getsize(path)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(2) as pool: [print(*r) for r in pool.map(build,(False,True))]
