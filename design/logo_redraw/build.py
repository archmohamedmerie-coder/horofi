# يبني logo.svg من original.jpeg.
# كل شكل: زوايا مقروءة بالعين من الأصل مكبَّراً + أقل عدد من منحنيات Bezier (متصلة المماس) تلائم الحافة بينها بالمربعات الصغرى.
# الإطار والشريط والسنّ هندسية بالكامل.
import cv2,numpy as np,os,sys
from skimage import measure
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE))
im=cv2.imread(os.path.join(HERE,'original.jpeg')).astype(np.float32);B,G,R=im[...,0],im[...,1],im[...,2]
RED,GREEN,BLACK='#D00000','#0B6936','#111111'
ink=np.minimum(np.minimum(R,G),B); ink=np.where((R>200)&(R-G>25)&(R-G<150),255,ink)   # الهالة الوردية ليست حبراً
T=np.linspace(0,1,40); BB=np.c_[(1-T)**3,3*T*(1-T)**2,3*T*T*(1-T),T**3]; log=[]

def contour(field,box,near,lvl=128,blur=.6):
    x0,y0,x1,y1=box; f=np.full((y1-y0+2,x1-x0+2),255,np.float32); f[1:-1,1:-1]=cv2.GaussianBlur(field[y0:y1,x0:x1],(0,0),blur)
    best=None
    for c in measure.find_contours(f,lvl):
        if len(c)<12: continue
        p=c[:-1,::-1]+[x0-1,y0-1]; e=np.hypot(*(p-near).T).min()
        if best is None or e<best[0]: best=(e,p)
    q=np.vstack([best[1],best[1][:1]]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    t=np.linspace(0,s[-1],int(s[-1]*2),endpoint=False); return np.c_[np.interp(t,s,q[:,0]),np.interp(t,s,q[:,1])]

def solve(data,a,b,m,closed=False):
    """m منحنيات من a إلى b (ثابتتان) أو مغلقة؛ العقد الداخلية متصلة المماس"""
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(data,axis=0).T))]; at=lambda u:np.array([np.interp(u*L[-1],L,data[:,0]),np.interp(u*L[-1],L,data[:,1])])
    ks=range(m) if closed else range(1,m); h=max(L[-1]/m/3,.5); x=[]
    for k in ks:
        u=k/m; t=(at((u+.03)%1)-at((u-.03)%1)) if closed else at(u+.03)-at(u-.03); x+=[*at(u),np.arctan2(t[1],t[0]),h,h]
    if not closed: x+=[*at(1/m/3),*at(1-1/m/3)]
    x=np.array(x,float)
    def ctrl(x):
        nd=[]; n=m if closed else m-1
        for i in range(n):
            X,Y,th,h1,h2=x[5*i:5*i+5]; p=np.array([X,Y]); d=np.array([np.cos(th),np.sin(th)]); nd.append((p-d*abs(h1),p,p+d*abs(h2)))
        if closed: return [[nd[i][1],nd[i][2],nd[(i+1)%m][0],nd[(i+1)%m][1]] for i in range(m)]
        nd=[(None,a,x[-4:-2])]+nd+[(x[-2:],b,None)]; return [[nd[i][1],nd[i][2],nd[i+1][0],nd[i+1][1]] for i in range(m)]
    def res(x):
        c=np.vstack([BB@np.array(s) for s in ctrl(x)]); t=cKDTree(c); e,i=t.query(data)
        i=np.clip(i,1,len(c)-2); v=c[i+1]-c[i-1]; v/=np.hypot(*v.T)[:,None]+1e-9; w=data-c[i]; r=w[:,0]*v[:,1]-w[:,1]*v[:,0]
        hs=np.concatenate([[np.hypot(*(s[1]-s[0])),np.hypot(*(s[3]-s[2]))] for s in ctrl(x)]); ch=np.repeat([np.hypot(*(s[3]-s[0])) for s in ctrl(x)],2)
        return np.r_[r,.08*(hs-ch/3),2*np.maximum(0,.18*ch-hs),2*np.maximum(0,hs-.75*ch)]                                      # تنظيم خفيف لأطوال المقابض
    s=least_squares(res,x,max_nfev=60,loss='soft_l1',f_scale=1.); r=np.abs(res(s.x)[:len(data)]); return ctrl(s.x),np.quantile(r,.97),r.max()
def seg(data,a,b,tol,mx,closed=False):
    if not closed:
        D=np.hypot(*(b-a)); v=(b-a)/max(D,1e-6); w=data-a
        if D>1 and (len(data)<6 or np.abs(w[:,0]*v[1]-w[:,1]*v[0]).max()<.9): return [[a,b]]
    for m in range(4 if closed else 1,mx+1):
        c,q,e=solve(data,a,b,m,closed)
        if q<=tol: break
    log.append((m,round(float(q),2),round(float(e),2),tuple(np.round(a).astype(int)) if a is not None else 'o')); return c
def shape(box,near,corners,field=None,tol=.95,mx=7,trim=8,sig=4,**k):
    p=contour(ink if field is None else field,box,near,**k); n=len(p)
    g=np.c_[gaussian_filter1d(p[:,0],sig,mode='wrap'),gaussian_filter1d(p[:,1],sig,mode='wrap')]
    if not corners: return [seg(g[::2],None,None,tol,8,True)]
    C=[np.array(c[:2],float) for c in corners]; I=[]
    for c in C:
        e=np.hypot(*(p-c).T); assert e.min()<13,(c,p[e.argmin()]); I.append(int(e.argmin()))
    o=np.argsort(I); K=len(o); out=[]; E=[]
    for q in range(K):                                                     # بيانات كل مقطع بلا جوار الزاويتين
        i,j=I[o[q]],I[o[(q+1)%K]]; j+=n if j<=i else 0; cut=min(trim,(j-i)//4); E.append(g[np.arange(i+cut,j-cut+1)%n])
    def line(P): c=P.mean(0); return c,np.linalg.svd(P-c)[2][0]
    for q in range(K):                                                     # رأس الزاوية = تقاطع مماسّي المقطعين المتجاورين
        c=o[q]
        if len(corners[c])==3: C[c]=p[I[c]].copy() if corners[c][2]==0 else C[c]; continue
        A,b=E[q-1][-9:],E[q][:9]
        if min(len(A),len(b))<3: continue
        (c1,v1),(c2,v2)=line(A),line(b); M=np.c_[v1,-v2]
        if abs(np.linalg.det(M))<.35: continue
        X_=c1+v1*np.linalg.solve(M,c2-c1)[0]
        if np.hypot(*(X_-C[c]))<4.5: C[c]=X_
    for q in range(K):
        a,b=C[o[q]],C[o[(q+1)%K]]; e=E[q]; w=np.linspace(0,1,6)[1:-1,None]
        out.append(seg(np.vstack([a+(e[0]-a)*w,e,e[-1]+(b-e[-1])*w]),a,b,tol,mx))
    return out
f1=lambda v:('%.1f'%v)[:-2] if ('%.1f'%v).endswith('.0') else '%.1f'%v
xy=lambda q:f1(q[0])+' '+f1(q[1])
def d(segs,close=True,move=True):
    s=('M' if move else 'L')+xy(segs[0][0][0])
    for sg in segs:
        for c in sg: s+=('L'+xy(c[1])) if len(c)==2 else 'C'+' '.join(xy(q) for q in c[1:])
    return s+('Z' if close else '')
def run(segs,a,b):
    """المقاطع من الزاوية a إلى b باتجاه المحيط"""
    n=len(segs); st=lambda q:min(range(n),key=lambda i:np.hypot(*(segs[i][0][0]-np.array(q,float)))); i,j=st(a),st(b); r=[]
    while i!=j: r.append(segs[i]); i=(i+1)%n
    return r
rev=lambda g:[[c[::-1] for c in sg[::-1]] for sg in g[::-1]]
def way(segs,a,b,through):
    """المقاطع من a إلى b مروراً بنقطة، أياً كان اتجاه المحيط"""
    g,h=run(segs,a,b),rev(run(segs,b,a)); near=lambda q:min(np.hypot(*(BB@np.array(c)-through).T).min() if len(c)==4 else np.hypot(*(np.array(c)-through).T).min() for s in q for c in s)
    return g if near(g)<near(h) else h

# ---------- الحروف السوداء
haa=shape((175,395,505,580),(499,442),[(329.5,426),(319,459),(305,461),(418,457.5),(366.5,454.5),(499,442),(484.5,475.5),(282.5,461),(241,448),(199,454),(313.5,531),(319,548.5)],tol=1.3)
SHADDA='M396.3 377.3C391 383 386 385.2 381.2 385C372 384.6 367 376 366.8 364C366.8 357 370.5 353 374.8 353C378.2 353 379.2 356 379 360C378.8 365 380.6 368.3 384 368.3C387.8 368.3 389.3 365 389.3 359C389.3 351.5 392.5 347 396 347C399.3 347 400.4 349.5 400.6 353.5C400.9 359 402.3 362.6 405.4 362.6C409 362.6 409.6 358 409.5 351.5C409.4 343 412.5 338.2 417.3 338.2C421.8 338.2 423.8 342.5 423.9 351C424 362 423.2 375 414.5 377C409.5 378 401.5 377.6 396.3 377.3Z'
hur=shape((528,705,795,865),(788,751),[(789,750.5),(773.5,783.5),(708.5,764),(656,763),(609,712),(607,796),(625,808.5),(539,822),(533,837)],tol=1.3)
waw=shape((432,710,545,862),(442,822),[(508,808),(442.5,821.5),(435.5,837.5)],tol=.7); wawi=shape((432,710,545,862),(490,755),[(510,774)],sig=3)
damma=shape((652,632,722,700),(716,667),[(717,667.5),(709,680.5),(709,666),(683,675),(657,684)],sig=3,trim=3); dammai=shape((652,632,722,700),(691,656),[],sig=3)
hamza=shape((214,700,275,763),(240,723),[],sig=3)
KF=(160,632,436,815); CB,CT=(322,809,1),(322,773,1)
kf=shape(KF,(311,638),[(312,638),(276,657.5),(290.5,770),(188,742,1),(169.5,742,1),(300,799),CB,(343.5,773),(414,773),(432.7,773.5,1),(432.7,808,1),(378,801),CT,(310,770)],tol=.7)
fi=shape(KF,(377,745),[(358.5,763),(394.5,763.5,1)],sig=3); DOT='M378 651.5L399 674L380.3 694.7L357.3 674Z'
X=shape((335,538,442,647),(374,593),[(394,571.5),(374,592.5),(389.5,615),(408.5,590)])
HEAD=[[np.array(q,float) for q in c] for c in ([(343.5,773),(341,766),(340.8,757),(341.8,751)],[(341.8,751),(345,727),(362,708.3),(383,708.3)],[(383,708.3),(402,708.3),(415.3,733),(415.3,756)],[(415.3,756),(415.3,763),(414.6,768),(413.7,772.5)])]
i=max(range(len(kf)),key=lambda i:-min(c[-1][1] for c in kf[i])*(340<kf[i][0][0][0]<417 and 340<kf[i][-1][-1][0]<417)-9999*(not(340<kf[i][0][0][0]<417 and 340<kf[i][-1][-1][0]<417)))
fwd=kf[i][0][0][0]<380; a,b=kf[i][0][0],kf[i][-1][-1]; kf[i]=HEAD if fwd else rev([HEAD])[0]; kf[i][0][0],kf[i][-1][-1]=a,b      # قوس رأس الفاء بأربع عقد متناظرة
kaf=way(kf,CB[:2],CT[:2],(200,808)); fa=way(kf,CB[:2],CT[:2],(433,790))
fa_d=d(fa,False)+f'L320 {CT[1]}L320 {CB[1]}Z'                             # يمتد 2px تحت الكاف فلا يظهر خيط بينهما
# ---------- الصاد: القاع الأحمر تحت الرأس الأخضر، والحد بينهما خط نظيف
S=(505,398,770,570); J1,J2,NT,NR=(613,492.5),(640,496.5),(557,491),(588,466)
sad=shape(S,(621,429),[J1+(1,),J2+(1,),(642.5,462.5),(621,428.5),(599.5,464),NR+(1,),NT+(1,)])
sadi=shape(S,(700,445),[(661,467.5),(741,456)])
arm=way(sad,NT,J1,(590,496)); head=way(sad,J2,NR,(760,430))
sad_d=d(arm,False)+d(head,False,False)+'L570 470L559.5 484Z'+d(sadi)
rf=np.where(R-np.maximum(G,B)>40,np.minimum(G,B),255).astype(np.float32)
b1,b2=(620,506),(637.5,500); bowl=way(shape((505,440,648,572),(560,560),[b1+(1,),b2+(1,)],field=rf),b1,b2,(560,564)); bowl_d=d(bowl,False)+'L639 488L612.5 488Z'
# ---------- الريشة
z=lambda *a:[(590+x/3.4,5+y/3.4) for x,y in a]; FB=(585,5,1004,415)
vc=[(995.9,17.1,1)]+z((1075,107),(1000,183),(1022,127),(912,172),(859,241),(873,191),(738,262),(667,394),(684,292),(583,357),(549,448),(555,376),(437,468),(387,654),(398,502),(243,655),(236,834),(213,686),(97,845),(99,1022),(66,896),(75,1242))
vc[11]+=(1,); vc[14]+=(1,)
gf=np.clip(255-(G-R)*2.9,0,255).astype(np.float32); vane=shape(FB,(610,250),vc,field=gf,lvl=128,blur=.35,tol=.6,sig=2,trim=6)
dc=[(995.9,17.1,1)]+z((1325,120),(1242,146),(1311,137),(1250,210),(1086,265),(1217,245),(1105,353),(972,393),(1067,389),(912,525),(750,567),(880,560),(776,664),(680,692),(752,697),(666,799),(504,852),(644,832),(580,925),(371,1014),(552,966),(219,1201),(317,1215),(125,1258))+[(603.6,385,0),(621.8,385,0)]
df=np.clip(R+np.maximum(0,R-G-15)*1.5+np.maximum(0,G-R)*2.2,0,255).astype(np.float32); dark=shape(FB,(700,330),dc,field=df,lvl=140,blur=.35,tol=.6,sig=2,trim=6)
i=max(range(len(vane)),key=lambda i:np.hypot(*(vane[i][-1][-1]-vane[i][0][0])))
for c in vane[i]:
    for k in range(4): c[k]=c[k]+np.array([2.6,2.])*(0 if np.hypot(*(c[k]-np.array(vc[0][:2])))<9 else 1)          # يمتد تحت الأسود
i=min(range(len(dark)),key=lambda i:np.hypot(*(dark[i][0][0]-dark[i][-1][-1]-0))+(0 if min(np.hypot(*(dark[i][0][0]-np.array(e))) for e in [(603.6,385),(621.8,385)])<2 and min(np.hypot(*(dark[i][-1][-1]-np.array(e))) for e in [(603.6,385),(621.8,385)])<2 else 999))
dk=dark[i+1:]+dark[:i]; e=dk[-1][-1][-1]; dark_d=d(dk,False)+('L603.3 418.5L589.3 412Z' if e[0]>612 else 'L589.3 412L603.3 418.5Z')   # العنق يمتد تحت الطوق
# الخط الفاتح داخل النصل الأسود: قمة السطوع قرب مساره
g0=np.array([[890,74],[866.7,88.3],[830,113.3],[800,140.8],[766.7,173.3],[734,208],[699,258.3],[660,317],[627,373]],float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(g0,axis=0).T))]; u=np.linspace(0,L[-1],160)
gp=np.c_[np.interp(u,L,g0[:,0]),np.interp(u,L,g0[:,1])]; gp=np.c_[gaussian_filter1d(gp[:,0],6),gaussian_filter1d(gp[:,1],6)]; v=np.gradient(gp,axis=0); v/=np.hypot(*v.T)[:,None]; nn=np.c_[-v[:,1],v[:,0]]
lum=cv2.GaussianBlur(R+B-np.maximum(0,G-R)*8,(0,0),.5); off=np.arange(-3,3.1,.25); sm=np.array([[cv2.remap(lum,np.float32([[q[0]]]),np.float32([[q[1]]]),1)[0,0] for q in g_+n_*off[:,None]] for g_,n_ in zip(gp,nn)])
from scipy.ndimage import median_filter
o_=median_filter(off[sm.argmax(1)],25); lp=gp+nn*o_[:,None]; print('line offs',np.round(o_[::16],1)); line_d=d([seg(lp,lp[0],lp[-1],.6,4)],False)+'L627 372.5'
NIB=f'''<g stroke="{BLACK}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
<path fill="#A9A9A9" stroke="none" d="M584 419.6L558.5 454C559.3 468 558.6 479 555.6 491.3C564 482 573 474.5 586.5 468.7L599.8 427.8Z"/>
<path stroke="none" fill="#fff" d="M584.6 420.6L589.8 423L560 465.6L559.3 456.5Z"/>
<path stroke="none" fill="#747474" d="M597 426.8L599 427.8L586 468.2L579.5 471.6Z"/>
<path fill="none" d="M584 419.6L558.5 454C559.3 468 558.6 479 555.6 491.3C564 482 573 474.5 586.5 468.7L599.8 427.8M574.2 457L556 490.6"/>
<circle cx="576" cy="453.8" r="3.3" fill="#fff"/>
<rect x="581.6" y="414.5" width="26" height="9.6" rx="4.8" fill="#B4B4B4" transform="rotate(30 594.6 419.3)"/>
<path stroke="#fff" stroke-width="2" d="M587 412.8L585.6 416"/>
</g>'''
paths=dict(fa=(RED,fa_d+d(fi)+DOT),kaf=(BLACK,d(kaf)+d(hamza)),haa=(BLACK,d(haa)+SHADDA),hur=(BLACK,d(hur)+d(damma)+d(dammai)),
 waw=(BLACK,d(waw)+d(wawi)),x=(RED,d(X)),sad_bowl=(RED,bowl_d),sad_head=(GREEN,sad_d))
body='\n'.join(f'<path id="{k}" fill="{c}" fill-rule="evenodd" d="{v}"/>' for k,(c,v) in paths.items())
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1041" role="img" aria-label="صحّح حروفك">
<rect x="100" y="178" width="758" height="758" fill="#fff"/>
<path id="frame" fill="{RED}" fill-rule="evenodd" d="M68 146H890V968H68ZM110 188V926H848V188Z"/>
<rect id="bar" x="848" y="188" width="42" height="318" fill="{GREEN}"/>
{body}
<g id="feather">
<path fill="{GREEN}" d="{d(vane)}"/>
<path fill="{BLACK}" d="{dark_d}"/>
<path fill="none" stroke="#6B6B6B" stroke-width=".8" stroke-linecap="round" d="{line_d}"/>
{NIB}
</g>
</svg>'''
open(os.path.join(HERE,'logo.svg'),'w',encoding='utf-8').write(svg)
print(len(svg)/1024,'KB',svg.count('C'),'curves'); print('bad fits:',[l for l in log if l[1]>1.0])
