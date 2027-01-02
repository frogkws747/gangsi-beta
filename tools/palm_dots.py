#!/usr/bin/env python3
"""
여래신장의 손바닥 굽기: 손 모형을 부처님 손 자세(손가락은 곧게 모으고 엄지는 손바닥 쪽으로 살짝)로 놓고 하늘에서 떨어지는 손등 셋 · 바닥에 남는 손바닥 자국 · 이단이 내지르는 손 여덟 방향의 지도를 만듦 → assets/pixel/palm.webp
- 쓰는 법: python3 palm_dots.py 손모형.glb 나갈폴더   (numpy · PIL)
- 손 모형: WebXR Input Profiles 의 generic-hand 오른손 (MIT License, Copyright (c) 2019 Amazon). 모형 파일은 저장소에 넣지 않음
- 그림이 아니라 지도임. 위 줄 = (빛나는 선, 기운이 도는 각도, 기운이 도는 깊이), 아래 줄 = (덮인 정도, 떨어져 온 길로 끌리는 불꼬리: 오른쪽 위, 왼쪽 위). 색과 움직임은 hunt_palm.js 가 박자에 맞춰 입힘
"""
import sys
import json,struct,numpy as np
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride'); d=np.dtype(t); 
        if s and s!=d.itemsize*c: return np.array([np.frombuffer(B,d,c,o+k*s) for k in range(a['count'])])
        return np.frombuffer(B,d,a['count']*c,o).reshape(a['count'],c).copy()
    m=j['meshes'][0]['primitives'][0]; A=m['attributes']; sk=j['skins'][0]
    V=acc(A['POSITION']).astype(float); J=acc(A['JOINTS_0']).astype(int); Wt=acc(A['WEIGHTS_0']).astype(float); F=acc(m['indices']).reshape(-1,3).astype(int)
    IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float); return j,V,J,Wt/Wt.sum(1,keepdims=True),F,IB,sk['joints']
def rot(ax,deg):
    a=np.array(ax,float); a/=np.linalg.norm(a); t=np.radians(deg); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def posed(glb,R):  # R: {마디 이름: [(축, 각도), ...]}  마디와 그 아래를 함께 돌림
    j,V,J,Wt,F,IB,jt=load(glb); N=[j['nodes'][i]['name'] for i in jt]; P=np.array([np.linalg.inv(m)[:3,3] for m in IB]); ch=['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
    M=[np.eye(4) for _ in N]; Q=P.copy()
    for fg in ('thumb','index-finger','middle-finger','ring-finger','pinky-finger'):
        T=np.eye(4)
        for c in ch:
            n=fg+'-'+c
            if n not in N: continue
            i=N.index(n); p=T[:3,:3]@P[i]+T[:3,3]; Q[i]=p
            for ax,d in R.get(n,[]):
                r=np.eye(4); r[:3,:3]=rot(ax,d); r[:3,3]=p-r[:3,:3]@p; T=r@T
            M[i]=T.copy()
    M=np.array(M); H=np.c_[V,np.ones(len(V))]; out=np.einsum('vk,vkab,vb->va',Wt,M[J],H)[:,:3]
    return out,F,dict(zip(N,Q)),(J,Wt,N)
def normals(V,F):
    # 같은 자리의 점은 하나로 묶어 매끈하게
    u,inv=np.unique(np.round(V,6),axis=0,return_inverse=True); inv=inv.ravel(); f=inv[F]; n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); a=np.zeros_like(u)
    for k in range(3): np.add.at(a,f[:,k],n)
    a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-12; return a[inv]
def raster(S,Zd,F,att,w,h):  # S 화면 자리, Zd 클수록 앞. 앞면 깊이 · 뒷면 깊이 · 값
    zf=np.full((h,w),-1e9); zb=np.full((h,w),1e9); A=np.zeros((h,w,att.shape[1]))
    for t in F:
        p=S[t]; x0,y0=np.maximum(np.floor(p.min(0)).astype(int),0); x1,y1=np.minimum(np.ceil(p.max(0)).astype(int)+1,(w,h))
        if x1<=x0 or y1<=y0: continue
        d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d; c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d; a=1-b-c; m=(a>=-1e-6)&(b>=-1e-6)&(c>=-1e-6)
        if not m.any(): continue
        z=a*Zd[t[0]]+b*Zd[t[1]]+c*Zd[t[2]]; sl=(slice(y0,y1),slice(x0,x1)); g=m&(z>zf[sl]); zf[sl][g]=z[g]; v=a[...,None]*att[t[0]]+b[...,None]*att[t[1]]+c[...,None]*att[t[2]]; A[sl][g]=v[g]; q=m&(z<zb[sl]); zb[sl][q]=z[q]
    return zf,zb,A
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
# 엄지는 밑마디를 곧게 세우고 끝 마디 하나만 직각으로 굽혀 손바닥 앞에 눕힘 (실제 손 사진을 보고 맞춤)
POSE={'thumb-metacarpal':[(Y,22),(X,-13)],'thumb-phalanx-proximal':[(X,-16)],'thumb-phalanx-distal':[(X,-90)],
 'index-finger-phalanx-proximal':[(X,-1)],'middle-finger-phalanx-proximal':[(X,1)],'ring-finger-phalanx-proximal':[(X,4)],'pinky-finger-phalanx-proximal':[(X,9)]}
def plump(V,F,sk): # 손가락을 도톰하게
    J,Wt,N=sk; n=normals(V,F); g=np.array([0 if 'metacarpal' in x or x=='wrist' else (.0021 if 'thumb' in x else .0030) for x in N]); g[N.index('thumb-metacarpal')]=.0014; g[N.index('thumb-phalanx-proximal')]=.0036; g[N.index('thumb-phalanx-distal')]=.0026; return V+n*((g[J]*Wt).sum(1)+.0008)[:,None]
from PIL import Image

def gb(a,r):
    k=np.exp(-np.arange(-int(3*r),int(3*r)+1)**2/(2*r*r)); k/=k.sum(); p=len(k)//2; b=np.pad(a,((p,p),(p,p)),'edge'); b=np.apply_along_axis(lambda m:np.convolve(m,k,'valid'),0,b); return np.apply_along_axis(lambda m:np.convolve(m,k,'valid'),1,b)
W0,H0,CX,CY=176,268,88,176  # 한 칸 크기와 손바닥 가운데 자리
SW=(104,148,52,97)
def turn(a,pitch): # a = 손바닥이 보는 쪽 (0 오른쪽 · 90 우리 쪽 · 270 저쪽=손등이 보임), pitch = 바닥으로 눕는 정도. 줄 = 화면 오른쪽 · 아래 · 우리 쪽
    a,t=np.radians(a),np.radians(pitch); X=np.array([-np.cos(a),0,np.sin(a)]); T=np.array([-np.sin(a),0,-np.cos(a)]); D=np.array([0,1.,0]); return np.stack([X,D*np.cos(t)-T*np.sin(t),T*np.cos(t)+D*np.sin(t)])
def view(glb,az,pitch,scale,SS=4,persp=1.8,box=(W0,H0,CX,CY),gain=1.,under=False): # under = 바닥에 닿은 면 (손바닥 자국)
    W0,H0,CX,CY=box
    V,F,Q,sk=posed(glb,POSE); V=plump(V,F,sk); V[:,2]=.008+(V[:,2]-.008)*1.1; Q={k:v*[1,1,1.1]+[0,0,-.0008] for k,v in Q.items()}; n=normals(V,F); TW=(np.array(['thumb-phalanx' in q for q in sk[2]])[sk[0]]*sk[1]).sum(1); c=np.cos(np.radians(pitch)); R3=turn(az,pitch); o=np.array([-.01,.004,.008])
    T=lambda v,f=0:(v if f else v-o)@R3.T
    P=lambda q:(lambda r:r[:,:2]/(1-r[:,2]*persp)[:,None]*scale*SS+np.array([CX,CY])*SS)(T(np.atleast_2d(q)))
    v=T(V); W,H=W0*SS,H0*SS; zf,zb,A=raster(P(V),v[:,2]*(-1 if under else 1),F,np.c_[T(n,1),V,TW],W,H); on=zf>-1e8; z=np.where(on,zf,zf[on].min()-.05); nz=np.clip(np.abs(A[...,2]),0,1); x,y,zz=A[...,3],A[...,4],A[...,5]; fx=A[...,:3]@R3[:,0]; PM=np.clip((-fx-.05)/.3,0,1); BK=np.clip((fx-.05)/.3,0,1) # 손바닥 쪽 · 손등 쪽
    yy,xx=np.mgrid[:H,:W]; q=P(np.array([[-.005,.030,.012],[-.005,.050,.012]])); row=np.where(on[int(q[0,1])])[0]; X0,X1=row.min(),row.max(); yl=q[1,1]-((xx-(X0+X1)/2)/((X1-X0)/2))**2*.019*scale*SS*c
    k=.001*scale*SS; cov=np.clip((yl-yy)/(10*k),0,1)*on; heel=np.exp(-((yy-yl+6*k)/(3.5*k))**2)*on # 손바닥 끝은 둥글게 흩어짐
    e=np.zeros_like(z)
    for dx,dy in ((SS,0),(-SS,0),(0,SS),(0,-SS)): e=np.maximum(e,z-np.roll(z,(dy,dx),(0,1)))
    rim=np.clip(np.clip((1-nz),0,1)**1.9*1.2,0,1)*on; edge=np.clip((e-.004)/.008,0,1)*on; cr=np.zeros((H,W))
    for fg in ('index','middle','ring','pinky'): # 마디 금 (손바닥 쪽) · 손등 쪽은 주름 두 줄 · 주먹뼈 · 힘줄 · 손톱
        ks=[Q[fg+'-finger-'+k] for k in ('phalanx-proximal','phalanx-intermediate','phalanx-distal','tip')]
        for k,(a,b) in enumerate(((0,1),(1,2),(2,3))):
            ax=ks[b]-ks[a]; ax/=np.linalg.norm(ax); D=np.stack([x,y,zz],-1)-ks[a]-(ax*.021 if k==0 else 0); al=D@ax; la=np.linalg.norm(D-al[...,None]*ax,axis=-1); cr=np.maximum(cr,np.exp(-(al/.0013)**2)*np.clip((.0125-la)/.004,0,1)*(.62 if k else .5)*on*PM)
            if k: [cr:=np.maximum(cr,np.exp(-((al-q-((la/.011)**2*.0012))/.0009)**2)*np.clip((.0135-la)/.004,0,1)*g*on*BK) for q,g in (((-.0022,.5),(.0016,.62)) if k==1 else ((0,.45),))]
        m=Q[fg+'-finger-metacarpal']; D=np.stack([x,y,zz],-1); kn=D-ks[0]; d2=np.hypot(kn[...,1]+.001,kn[...,2]); cr=np.maximum(cr,np.exp(-((d2-.0085)/.0012)**2)*np.clip((-kn[...,1]+.001)/.006,0,1)*.55*on*BK)
        ax=ks[0]-m; ln=np.linalg.norm(ax); ax/=ln; al=(D-m)@ax/ln; la=np.hypot(*[(D-m-((D-m)@ax)[...,None]*ax)[...,q] for q in (1,2)]); cr=np.maximum(cr,np.exp(-(la/.0013)**2)*np.clip((al-.12)*2,0,1)*np.clip((.86-al)*8,0,1)*.36*on*BK)
        ax=ks[3]-ks[2]; ln=np.linalg.norm(ax); ax/=ln; al=((D-ks[2])@ax)/ln; sd=np.array([0,-ax[2],ax[1]]); sd/=np.linalg.norm(sd); nl=(np.abs((al-.72)/.36)**2.6+np.abs(((D-ks[2])@sd)/.0062)**2.6)**(1/2.6); cr=np.maximum(cr,np.exp(-((nl-1)/.13)**2)*.72*on*BK); 
    a,b=Q['thumb-phalanx-distal'],Q['thumb-tip']; ax=(b-a)/np.linalg.norm(b-a); cr=np.maximum(cr,np.exp(-(((np.stack([x,y,zz],-1)-a)@ax)/.0013)**2)*(A[...,6]>.6)*.6*np.maximum(PM,.0)) # 엄지 마디
    from PIL import ImageDraw
    for L,wd,pw in (([(-.016,-.022),(-.004,.004),(.018,.010),(.044,.004)],2.2,.8),([(-.016,-.021),(-.010,.002),(-.002,.020),(.012,.036)],1.9,.7),([(-.026,.000),(-.014,.008),(-.008,.026),(-.010,.045)],1.9,.7)): # 손금 셋
        im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); q=P(np.array([[-.02,a,b] for a,b in L])); t=np.linspace(0,1,40); C=sum([1,3,3,1][k]*((1-t)**(3-k)*t**k)[:,None]*q[k] for k in range(4))
        for a in range(39): d.line([tuple(C[a]),tuple(C[a+1])],fill=255,width=max(1,int(wd*SS*(.35+.65*np.sin(np.pi*min(1,a/38*1.1+.1))))))
        cr=np.maximum(cr,gb(np.asarray(im)/255.,SS*.4)*pw*on*PM*(1-edge)*(A[...,6]<.5))
    st=np.maximum.reduce([rim,edge*.95,cr,heel*.55])*on
    C=P([-.02,.012,.012])[0]; dx,dy=(xx-C[0])/SS,(yy-C[1])/SS/max(.6,c); R=np.hypot(dx,dy); ang=np.arctan2(dy,dx)
    D=lambda q:q.reshape(H0,SS,W0,SS).mean((1,3)); cv=D(cov); S=D(st*cov)/np.maximum(cv,1e-3); mid=lambda q:q[SS//2::SS,SS//2::SS]
    u=(mid(ang)/np.pi*64+29*np.log(mid(R)+6))%128; vv=np.minimum(mid(R)*1.5,255)
    if az>180 and not under: C=P([0,.085,.012])[0]; dx,dy=(xx-C[0])/SS,(yy-C[1])/SS; u=(mid(np.arctan2(dx,-dy))*scale*.11+64)%128; vv=np.minimum(mid(np.hypot(dx,dy))*.62,255) # 손등: 기운이 손목에서 손가락 결을 따라 흐름
    def tail(e): # 비스듬히 떨어지므로 꼬리도 온 길로 (e = 1 오른쪽 위 · -1 왼쪽 위)
        f=np.zeros((H0,W0)); r=np.zeros(W0)
        for a in range(H0-1,-1,-1): r=np.roll(r,e*(a%3==0)); r=np.maximum(np.where(cv[a]>.5,1,0),r-1/58.); r=np.maximum(r,.25*np.roll(r,1)+.5*r+.25*np.roll(r,-1)-.004); f[a]=r
        f=np.maximum(f,np.clip(gb((cv>.5)*1.,3.5)*1.5,0,1)*.62); f[cv>.5]=0; return f
    f,f2=(tail(1),tail(-1)) if W0>150 and not under else (cv*0,cv*0)
    B=lambda q:np.clip(np.round(q),0,255).astype('uint8'); return np.dstack([B(S*255*gain),B(u),B(vv)]),np.dstack([B(cv*255),B(f*255),B(f2*255)])
BIG=((4,815,False),(18,970,False),(34,1130,False),(34,1130,True)) # 하늘 · 떨어짐 · 짚음 (손등), 바닥 자국 (손바닥)
SIDE=(38,62,90,118,142,232,270,308) # 이단이 내지르는 손: 오른쪽부터 시계 방향 여덟. 옆으로 나갈 때도 손인 줄 알게 조금 돌려 놓음
def one(k): return view(sys.argv[1],270,BIG[k][0],BIG[k][1],under=BIG[k][2]) if k<4 else view(sys.argv[1],SIDE[k-4],4,620,box=SW,gain=1.2)
if __name__=='__main__':
    from multiprocessing import Pool
    o=Image.new('RGB',(SW[0]*8,H0*2+SW[1]*2))
    with Pool(4) as q: L=q.map(one,range(12),1)
    for k,(a,b) in enumerate(L):
        x,y,h=(k*W0,0,H0) if k<4 else ((k-4)*SW[0],H0*2,SW[1]); o.paste(Image.fromarray(a),(x,y)); o.paste(Image.fromarray(b),(x,y+h))
    o.save(sys.argv[2]+'/palm.webp',lossless=True,quality=100); print(o.size)
