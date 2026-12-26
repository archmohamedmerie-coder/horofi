# تطابق الأشكال مع الأصل (IoU) لكل منطقة، وبُعد الحواف
import cv2,sys,numpy as np
n=cv2.resize(cv2.imread(sys.argv[1]+'/n3.png'),(1024,1041),interpolation=cv2.INTER_AREA).astype(int);o=cv2.imread('original.jpeg').astype(int)
def ink(i): b,g,r=i[...,0],i[...,1],i[...,2]; m=np.minimum(np.minimum(r,g),b); return (m<128)&~((r>200)&(r-g>25)&(r-g<150))
a,b=ink(o),ink(n)
for k,(x0,y0,x1,y1) in dict(word1=(175,335,505,580),x_mark=(335,538,442,647),word2=(155,632,800,865),sad=(505,398,775,572),feather=(590,8,1004,140),feather2=(595,192,835,415),all=(0,0,1024,1030)).items():
    A,B=a[y0:y1,x0:x1],b[y0:y1,x0:x1]; dA=cv2.distanceTransform((~A).astype(np.uint8),2,5); dB=cv2.distanceTransform((~B).astype(np.uint8),2,5)
    print(f'{k:9} IoU {(A&B).sum()/(A|B).sum():.3f}  extra<= {dA[B].max():.1f}px  missing<= {dB[A].max():.1f}px')
