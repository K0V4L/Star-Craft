# Własna czcionka gry "Storm": jedna konstrukcja liter rysowana z pikseli w kilku wysokościach, żeby mniejszy napis miał gęstsze piksele, a nie był pomniejszonym obrazkiem.
# Wynik: data/font.png + js/font.js (panel lotu, mapy, tablice; wysokość dobiera `face` w js/hud.js) i trzy @font-face w pierwszym wierszu style.css.
# W CSS piksel litery ma 1 px tylko w rozmiarach: StormS 12 px, Storm 16 px, StormH 24 px (i ich wielokrotnościach).
import json,os,io,base64
from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Rysunek liter z parametrów: ta sama konstrukcja dla każdej wielkości, zawsze z pojedynczych pikseli.
# Piksel (x,y): y=0 leży tuż nad linią pisma. H wersaliki, X małe litery, D zejście pod linię, p grubość słupka, q grubość belki,
# W szerokość wersalików, w szerokość małych liter i cyfr, c ścięcie narożnika.
def face(H,X,D,p,q,W,w,c,c2=None):
    B=lambda x0,y0,x1,y1:{(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)}
    def rr(x0,y0,x1,y1,k='',sd='ltrb'): # ramka; k: ścięte narożniki a lewy górny, b prawy górny, c prawy dolny, d lewy dolny
        s=set()
        if 'l' in sd:s|=B(x0,y0,x0+p-1,y1)
        if 'r' in sd:s|=B(x1-p+1,y0,x1,y1)
        if 't' in sd:s|=B(x0,y1-q+1,x1,y1)
        if 'b' in sd:s|=B(x0,y0,x1,y0+q-1)
        for n,X0,Y0,dx,dy in(('a',x0,y1,1,-1),('b',x1,y1,-1,-1),('c',x1,y0,-1,1),('d',x0,y0,1,1)):
            if n in k:
                for i in range(c):
                    for j in range(c-i):s.discard((X0+i*dx,Y0+j*dy))
                for i in range(c):
                    for j in range(c-i-1):s.add((X0+(p+i)*dx,Y0+(q+j)*dy))
        return s
    def dg(xa,ya,xb,yb,p=p): # ukośnik: xa,xb to lewe kolumny
        s=set();n=yb-ya;pr=None
        for i in range(n+1):
            t=i/n if n else 0;x=int(xa+(xb-xa)*t+.5);s|=B(x,ya+i,x+p-1,ya+i)
            if pr is not None and abs(x-pr)>1:
                a,b=sorted((x,pr));m=(a+b)//2;s|=B(min(x,m),ya+i,max(x,m)+p-1,ya+i)|B(min(pr,m),ya+i-1,max(pr,m)+p-1,ya+i-1)
            pr=x
        return s
    odd=lambda v:v if (v-p)%2==0 else v-1
    M=(H-q)//2;m=(X-q)//2;st=max(2,H//4);sx=max(2,X//4+ (q>1));T=odd(W);tc=(T-p)//2;t5=odd(w);t5c=(t5-p)//2;G={}
    def esk(w,h,s,mid): # litera S
        a=rr(0,mid,w-1,h-1,'abd','ltb')|(B(w-p,h-s,w-1,h-1)&rr(0,mid,w-1,h-1,'b','tr'));b=rr(0,0,w-1,mid+q-1,'bcd','rtb')|(B(0,0,p-1,s-1)&rr(0,0,w-1,mid+q-1,'d','lb'));h2=w//2
        return {k for k in a if k[0]<h2 or k[1]>mid+q-1}|{k for k in b if k[0]>=h2 or k[1]<mid}
    def cee(w,h,s): r=rr(0,0,w-1,h-1,'abcd');return {k for k in r if not(k[0]>=w-p and s<=k[1]<=h-1-s)}
    def put(ch,wd,s): G[ch]=(wd,s)
    Ma=max(q+1,int(H*.34))
    put('A',W,rr(0,0,W-1,H-1,'ab','ltr')|B(0,Ma,W-1,Ma+q-1))
    top={k for k in rr(0,M,W-2,H-1,'bc')};put('B',W,(top|rr(0,0,W-1,M+q-1,'bc')))
    put('C',W,cee(W,H,st));put('D',W,rr(0,0,W-1,H-1,'bc'));E=B(0,0,p-1,H-1)|B(0,H-q,W-2,H-1);put('E',W-1,E|B(0,M,W-3,M+q-1)|B(0,0,W-2,q-1));put('F',W-1,E|B(0,M,W-3,M+q-1))
    put('G',W,{k for k in rr(0,0,W-1,H-1,'abcd') if not(k[0]>=W-p and M+q-1<k[1]<=H-1-st)}|B(W//2,M,W-1,M+q-1));put('H',W,B(0,0,p-1,H-1)|B(W-p,0,W-1,H-1)|B(0,M,W-1,M+q-1))
    put('I',p,B(0,0,p-1,H-1));put('J',w,rr(0,0,w-1,H-1,'cd','rb')|(B(0,0,p-1,st-1)&rr(0,0,w-1,H-1,'d','lb')))
    put('K',W,B(0,0,p-1,H-1)|dg(p,M,W-p,H-1)|dg(W-p,0,p,M+q-1)|B(p,M,p,M+q-1));put('L',W-1,B(0,0,p-1,H-1)|B(0,0,W-2,q-1))
    mw=odd(W+p+1);mc=(mw-p)//2;put('M',mw,B(0,0,p-1,H-1)|B(mw-p,0,mw-1,H-1)|dg(mc,M,0,H-1)|dg(mc,M,mw-p,H-1));put('N',W,B(0,0,p-1,H-1)|B(W-p,0,W-1,H-1)|dg(W-p,q,0,H-1-q))
    put('O',W,rr(0,0,W-1,H-1,'abcd'));put('P',W,B(0,0,p-1,H-1)|rr(0,M-(H>10),W-1,H-1,'bc'));put('Q',W,rr(0,0,W-1,H-1,'abcd')|dg(W-p,-q,W-p-st+1,st-1));put('R',W,B(0,0,p-1,H-1)|rr(0,M,W-1,H-1,'bc')|dg(W-p,0,W//2-p//2,M))
    put('S',W,esk(W,H,st,M));put('T',T,B(0,H-q,T-1,H-1)|B(tc,0,tc+p-1,H-1));put('U',W,rr(0,0,W-1,H-1,'cd','lrb'));V=dg(tc,0,0,H-1)|dg(tc,0,T-p,H-1);put('V',T,V)
    ww=odd(W+2*p);wc=(ww-p)//2;hw=max(1,p-1+(p<2));k1=(wc)//2;put('W',ww,dg(k1,0,0,H-1)|dg(k1,0,wc,H*2//3)|dg(ww-p-k1,0,wc,H*2//3)|dg(ww-p-k1,0,ww-p,H-1))
    put('X',W,dg(0,0,W-p,H-1)|dg(W-p,0,0,H-1));put('Y',T,dg(tc,M,0,H-1)|dg(tc,M,T-p,H-1)|B(tc,0,tc+p-1,M));put('Z',W,B(0,0,W-1,q-1)|B(0,H-q,W-1,H-1)|dg(0,q-1,W-p,H-q))
    # małe litery
    n=w-1
    bow=lambda k:rr(0,0,n,X-1,k)
    put('a',w,rr(0,0,n,X-1,'b','tr')-B(0,X-q,c-1,X-1)|{k for k in rr(0,0,n,m+q-1,'ad') if 1}|B(0+ (c>0),X-q,c,X-1)|B(0,X-1-q,p-1,X-1-q))
    put('b',w,B(0,0,p-1,H-1)|bow('bc'));put('c',w-1,cee(w-1,X,sx));put('d',w,B(w-p,0,n,H-1)|bow('ad'));put('e',w,{k for k in rr(0,0,n,X-1,'abcd') if not(k[0]>=w-p and sx<=k[1]<m)}|B(0,m,n,m+q-1))
    fw=max(p+3,w-2);put('f',fw,rr(p-1+(p<2),0,fw+p,H-1,'a','lt')&B(0,0,fw-1,H)|B(0,X-q,fw-1,X-1));put('g',w,bow('ad')|rr(0,-D,n,X-1,'cd','rb')-B(0,-D+1,p-1,X-1)|bow('ad'))
    put('h',w,B(0,0,p-1,H-1)|rr(0,0,n,X-1,'b','rt'));dot=B(0,min(H-q-(p>1),X+max(1,p-1)+ (p<2)),p-1,min(H-q-(p>1),X+max(1,p-1)+(p<2))+max(q,p-(p>2))-1);put('i',p,B(0,0,p-1,X-1)|dot)
    jw=p+2;put('j',jw,rr(-p,-D,jw-1,X-1,'c','rb')&B(0,-D,jw,X)|{(x+2,y) for x,y in dot});kw=w;put('k',kw,B(0,0,p-1,H-1)|dg(p,m,kw-p,X-1)|dg(kw-p,0,p,m+q-1)|B(p,m,p,m+q-1))
    put('l',p+(1 if p<3 else 2),B(0,q,p-1,H-1)|B(p-1,0,p+(0 if p<3 else 1),q-1)|(B(1,0,p,q-1) if p>1 else set()))
    lw=odd(w+p+2+(p>1));lc=(lw-p)//2;put('m',lw,rr(0,0,lw-1,X-1,'b','lrt')|B(lc,0,lc+p-1,X-1));put('n',w,rr(0,0,n,X-1,'b','lrt'));put('o',w,bow('abcd'));put('p',w,B(0,-D,p-1,X-1)|bow('bc'));put('q',w,B(w-p,-D,n,X-1)|bow('ad'))
    rw=w-2+(p>1)*0;put('r',rw,B(0,0,p-1,X-1)|rr(0,0,rw+p,X-1,'','t')&B(0,0,rw-1,X)|(B(p,X-1-q,p,X-1-q)));put('s',w-1+(p<2),esk(w-1+(p<2),X,sx,m));tw=fw;put('t',tw,rr(p-1+(p<2),0,tw+p,X+max(2,(H-X)*2//3)-1,'d','lb')&B(0,0,tw-1,H)|B(0,X-q,tw-1,X-1))
    put('u',w,rr(0,0,n,X-1,'d','lrb'));put('v',t5,dg(t5c,0,0,X-1)|dg(t5c,0,t5-p,X-1));k2=wc//2;put('w',ww,dg(k2,0,0,X-1)|dg(k2,0,wc,X*3//4)|dg(ww-p-k2,0,wc,X*3//4)|dg(ww-p-k2,0,ww-p,X-1));put('x',t5,dg(0,0,t5-p,X-1)|dg(t5-p,0,0,X-1))
    put('y',w,rr(0,0,n,X-1,'d','lrb')|(rr(0,-D,n,X-1,'cd','rb')-B(0,-D+1,p-1,X-1)));put('z',w-1,B(0,0,w-2,q-1)|B(0,X-q,w-2,X-1)|dg(0,q-1,w-1-p,X-q))
    # cyfry
    o=rr(0,0,n,H-1,'abcd');put('0',w,o);ow=p+2+(p>1);put('1',ow,B(ow-p,0,ow-1,H-1)|dg(0,H-1-(ow-p),ow-p,H-1,p))
    put('2',w,(rr(0,0,n,H-1,'ab','t')|B(w-p,M+1,n,H-1)&rr(0,0,n,H-1,'b','rt')|(B(0,H-st,p-1,H-1)&rr(0,0,n,H-1,'a','lt')))|dg(0,q-1,w-p,M+1)|B(0,0,n,q-1))
    t3=rr(0,M,n,H-1,'bc','trb')|rr(0,0,n,M+q-1,'bc','trb');cut=lambda s:{k for k in s if not(k[0]<c and (k[1]>=H-c+k[0] or k[1]<c-k[0]))}
    put('3',w,cut({k for k in t3 if not(k[0]<w//3 and M<=k[1]<M+q)}|B(0,0,p-1,st-1)|B(0,H-st,p-1,H-1)))
    fx=w-p-1;put('4',w,B(fx,0,fx+p-1,H-1)|B(0,Ma-1,n,Ma+q-2)|dg(0,Ma-1,fx,H-1));put('5',w,B(0,H-q,n-(p>1)*0,H-1)|B(0,M,p-1,H-1)|cut(rr(0,0,n,M+q-1,'bc','trb')|B(0,0,p-1,st-1)))
    put('6',w,{k for k in o if not(k[0]>=w-p and M+q-1<k[1]<=H-1-st)}|rr(0,0,n,M+q-1,'bcd'));put('7',w,B(0,H-q,n,H-1)|dg(max(1,w//2-p),0,w-p,H-q));e8=rr(0,M,n,H-1,'abcd')|rr(0,0,n,M+q-1,'abcd');put('8',w,e8);put('9',w,{k for k in o if not(k[0]<p and st<=k[1]<M)}|rr(0,M,n,H-1,'abd'))
    # znaki
    d=max(p,q);pt=B(0,0,d-1,d-1);up=lambda s,v,u=0:{(x+u,y+v) for x,y in s};put('.',d,pt);put(':',d,pt|up(pt,X-d-(X>6)));cm=B(0,0,d-1,d-1)|B(d-1-(d>1),-d,d-1-(d>1)+max(0,d-2),-1);put(',',d,cm);put(';',d,cm|up(pt,X-d-(X>6)));put('!',p,B(0,0,p-1,d-1)|B(0,d+max(1,d-1),p-1,H-1))
    qt=B(0,H-st-(p>1),p-1,H-1);put("'",p,qt);put('"',p*2+max(1,p-1)+ (p<2),qt|up(qt,0,p+max(1,p-1)+(p<2)));dw=max(3,w-3)+(p>2);put('-',dw,B(0,m,dw-1,m+q-1));put('–',w,B(0,m,n,m+q-1));put('−',w,B(0,M,n,M+q-1));put('—',W+3,B(0,m,W+2,m+q-1));put('_',w,B(0,-q,n,-1))
    pw=odd(w);pc=(pw-q)//2;r0=M-(pw-q)//2;put('+',pw if (pw-q)%2==0 else pw-1,B(0,M,(pw if (pw-q)%2==0 else pw-1)-1,M+q-1)|B(pc,r0,pc+q-1,r0+pw-1-((pw-q)%2)));put('=',w,B(0,M-1-(H>10)-(q>1),n,M+q-2-(H>10)-(q>1))|B(0,M+1+(H>10)+(q>1),n,M+q+(H>10)+(q>1)))
    sl=max(4,w-1);put('/',sl,dg(0,-(p>1),sl-p,H-1+(p>1)));put('\\',sl,dg(sl-p,0,0,H-1));bw=p+max(2,c);pr=rr(0,-D+1,bw+p,H-1,'ad','ltb')&B(0,-D,bw-1,H);put('(',bw,pr);put(')',bw,{(bw-1-x,y) for x,y in pr});br=rr(0,-D+1,bw-1,H-1,'','ltb');put('[',bw,br);put(']',bw,{(bw-1-x,y) for x,y in br})
    g=(X-1)//2;aw=p+g;gt=dg(g,m-g,0,m)|dg(0,m,g,m+g);put('<',aw,gt);put('‹',aw,gt);gr={(aw-1-x,y) for x,y in gt};put('>',aw,gr);put('›',aw,gr);put('|',p,B(0,-D,p-1,H-1));br2=(rr(1,-D+1,bw,H-1,'ad','ltb')|B(0,M,1,M+q-1));put('{',bw+1,br2);put('}',bw+1,{(bw-x,y) for x,y in br2})
    put('?',w,{k for k in G['2'][1] if k[1]>M+0}|dg(w//2-p//2,d+max(1,d-1),w-p,M+1)|{(x+w//2-p//2,y) for x,y in pt});ps=max(3,H//3);ring=rr(0,H-ps-(p>1),ps-1+(p>1),H-1,'','ltrb') if p<2 else rr(0,H-6-(p>2),5+(p>2),H-1,'abcd');rm=max(x for x,y in ring);put('°',rm+1,ring-B(p,H-1-rm+q+(p>q),rm-p,H-1-q-(p>q)))
    put('%',W+1,dg(1,0,W-p,H-1)|B(0,H-1-d-(p<2)*1,d-1+(p<2),H-1)|B(W-d+(p>1)*1,0,W,d-1+(p<2)));hx=dg(1,0,2,H-1,p);put('#',W+2,hx|up(hx,0,p+2)|B(0,H//3-1,W+(p<2),H//3+q-2)|B(0,H*2//3,W+(p<2),H*2//3+q-1));put('$',W,esk(W,H,st,M)|B((W-q)//2,-2,(W-q)//2+q-1,H+1));put('*',5+(p>1)*2,(lambda z:dg(0,H-z,z-p,H-1)|dg(z-p,H-z,0,H-1)|B((z-q)//2,H-z,(z-q)//2+q-1,H-1))(5+(p>1)*2))
    put('&',W+1,rr(1,M,W-3,H-1,'abcd')|rr(0,0,W-2,M+q-1,'ad','ltb')|dg(W+1-p,0,W//2-1,M+1)|dg(W-p-1,0,W+1-p,M));z=W+3;put('@',z,rr(0,-1,z-1,H-2,'abcd')-B(z-p,1,z-1,2)|rr(p+2,3,z-p-1,H-5,'abd'));put('^',2*max(2,g)+p-0,(lambda u:dg(0,H-1-u,u,H-1)|dg(2*u,H-1-u,u,H-1))(max(2,g)));put('`',p+1,dg(1,H-3,0,H-1));put('~',w+1,B(0,M,0+p-1,M+1)|B(1,M+2,w//2,M+1+q)|B(w//2,M+2-q,w-1,M+1)|B(w-p+1,M+1,w,M+2))
    u=(w-1)//2+ (p>1);xr=lambda u:{(i+j,M-u//2-(p>1)+i) for i in range(u) for j in range(p)}|{(u-1-i+j,M-u//2-(p>1)+i) for i in range(u) for j in range(p)};u=max(4,w-p)+(p<2);put('×',u+p-1,xr(u));put('·',d,up(pt,M-(d>1)));bu=B(0,0,d+1,d+1)-({(0,0),(d+1,0),(0,d+1),(d+1,d+1)} if p>1 else set());put('•',d+2,up(bu,m-1));put('…',d*3+4,pt|up(pt,0,d+2)|up(pt,0,2*d+4))
    lo=lambda s,v:up(s,v);ql=B(d-1-(d>1),0,d-1-(d>1)+max(0,d-2),d-1)|B(0,d,d-1,2*d-1);dbl=lambda s,v:up(s,v)|up(s,v,d+2);put('„',2*d+2,dbl(ql,-d));put('”',2*d+2,dbl(ql,H-2*d));q2={(d-1-x,2*d-1-y) for x,y in ql};put('“',2*d+2,dbl(q2,H-2*d))
    s2=face(*{12:(7,5,2,1,1,5,4,1),9:(5,4,1,1,1,4,3,1)}.get(H,(9,7,2,2,1,7,6,1)))['2'] if H>7 else (3,set());put('²',s2[0],up(s2[1],H-1-max([y for _,y in s2[1]] or [0])))
    aw=W+1;hd=max(2,(H-2)//4);al=B(1,M,aw-1,M+q-1)|dg(hd,M-hd+(q>1)*0,0,M,p)|dg(0,M+q-1,hd,M+q-1+hd,p);put('←',aw,al);put('→',aw,{(aw-1-x,y) for x,y in al});tw2=2*hd+p;va=B(hd,0,hd+p-1,H-1)|dg(0,H-1-hd,hd,H-1)|dg(2*hd,H-1-hd,hd,H-1);put('↑',tw2,va);put('↓',tw2,{(x,H-1-y) for x,y in va})
    # polskie znaki
    for C,b in zip('ĆŃÓŚŹćńóśź','CNOSZcnosz'):
        wd,s=G[b];h=H if b.isupper() else X;a=max(2,p+(p>1)*0);x=(wd-p)//2;put(C,wd,s|dg(x-(p>2),h+1,x+a-1-(p>2),h+a+(p>2)*0,p))
    for C,b in('ŻZ','żz'): wd,s=G[b];h=H if b.isupper() else X;x=(wd-d)//2;put(C,wd,s|up(pt,h+1,x))
    for C,b in('ĄA','ĘE','ąa','ęe'):
        wd,s=G[b];x=wd-p if b!='e' else wd-p-1;t=max(2,D-1);put(C,wd+(b in'Aa')*0,s|dg(x-1,-t+q-1,x,-1,p)|B(x-1,-t,x+p-1,-t+q-1))
    wd,s=G['L'];put('Ł',wd+1,up(s,0,1)|dg(0,M-1,p+1+(p>1),M+1+(p>1)+(p>2),p if p<2 else p-1));wd,s=G['l'];k=2+(p>1);put('ł',wd+1,up(s,0,1)|dg(0,M-1,p+1,M+1+(p>1),1 if p<3 else 2))
    return G
# wysokość wersalików: (H,X,D,p,q,W,w,c), odstęp między literami, spacja
SIZES={9:((9,7,2,1,1,6,5,1),2,4),11:((11,8,3,1,1,7,6,1),2,5),12:((12,9,3,2,1,8,7,2),2,5),14:((14,10,3,2,1,9,8,2),2,6),16:((16,12,4,2,2,11,9,2),3,7),18:((18,13,4,3,2,12,11,3),3,8),20:((20,15,5,3,2,14,12,3),3,9)}
F={h:face(*a) for h,(a,_,_) in SIZES.items()};out={};ims=[];Y=0
for h,(a,gap,sp) in SIZES.items():
    up,dn=h+7,a[2]+3;im=Image.new('RGBA',(4000,up+dn),(255,255,255,0));q={};x=2
    for c,(w,p) in sorted(F[h].items()):
        L=min([0]+[i for i,_ in p]);R=max([w-1]+[i for i,_ in p]);assert all(-dn<=j<up for _,j in p),(h,c)
        for i,j in p: im.putpixel((x+i-L,up-1-j),(255,)*4)
        q[c]=[x,w+gap,L,R-L+1];x+=R-L+3 # x w arkuszu, krok, przesunięcie, szerokość rysunku
    out[h]={'y':Y,'u':up,'h':up+dn,'g':gap,'sp':sp,'m':q};ims.append(im.crop((0,0,x,up+dn)));Y+=up+dn
a=Image.new('RGBA',(max(i.width for i in ims),Y),(255,255,255,0));y=0
for i in ims:a.paste(i,(0,y));y+=i.height
a.save(here+'/data/font.png',optimize=True)
open(here+'/js/font.js','w').write('// generowane przez art/font.py\nexport const FONT='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
# obrys pikseli jako zamknięte łamane (bez szwów między pikselami)
U=100
def outline(p):
    E={}
    for x,y in p:
        for a,b,n in(((x,y),(x,y+1),(x-1,y)),((x,y+1),(x+1,y+1),(x,y+1)),((x+1,y+1),(x+1,y),(x+1,y)),((x+1,y),(x,y),(x,y-1))):
            if n not in p: E.setdefault(a,[]).append(b)
    cs=[]
    while E:
        s=next(iter(E));c=[s];d=None;q=s
        while True:
            o=E[q]
            i=0
            if len(o)>1 and d: # styk po przekątnej: trzymaj się swojego piksela
                r=(d[1],-d[0]);i=next((j for j,b in enumerate(o) if (b[0]-q[0],b[1]-q[1])==r),0)
            b=o.pop(i)
            if not o: del E[q]
            nd=(b[0]-q[0],b[1]-q[1])
            if nd==d:c[-1]=b
            else:c.append(b)
            d=nd;q=b
            if q==s:break
        cs.append(c[:-1])
    return cs
def glyph(p):
    pen=TTGlyphPen(None)
    for c in outline(p):
        pen.moveTo((c[0][0]*U,c[0][1]*U));[pen.lineTo((x*U,y*U)) for x,y in c[1:]];pen.closePath()
    return pen.glyph()
def web(name,h):
    (H,X,D,p,q,W,w,c),gap,sp=SIZES[h];m=F[h];E=H*4//3;names={c:'u%04X'%ord(c) for c in m};box=glyph({(x,y) for x in range(W) for y in range(H) if x in(0,W-1) or y in(0,H-1)})
    fb=FontBuilder(E*U,isTTF=True);fb.setupGlyphOrder(['.notdef','space']+list(names.values()));fb.setupCharacterMap({32:'space',160:'space',**{ord(c):n for c,n in names.items()}})
    gl={'.notdef':box,'space':TTGlyphPen(None).glyph(),**{names[c]:glyph(p) for c,(w,p) in m.items()}};fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({'.notdef':((W+gap)*U,0),'space':(sp*U,0),**{names[c]:((w+gap)*U,gl[names[c]].xMin if m[c][1] else 0) for c,(w,p) in m.items()}})
    as_,de=(E+H)//2+1,(E-H)//2+1;fb.setupHorizontalHeader(ascent=as_*U,descent=-de*U);fb.setupNameTable({'familyName':name,'styleName':'Regular'});fb.setupOS2(sTypoAscender=as_*U,sTypoDescender=-de*U,usWinAscent=(H+7)*U,usWinDescent=(D+3)*U);fb.setupPost();fb.font.flavor='woff2';b=io.BytesIO();fb.save(b)
    return '@font-face{font-family:'+name+';src:url(data:font/woff2;base64,'+base64.b64encode(b.getvalue()).decode()+') format("woff2");font-display:block}'
c=open(here+'/style.css').read().split('\n',1)[1]
open(here+'/style.css','w').write(web('StormS',9)+web('Storm',12)+web('StormH',18)+'\n'+c)
if __name__=='__main__': # podgląd wszystkich wysokości
    b=Image.new('RGB',(640,800),(8,10,26));y=22
    for h,(a,gap,sp) in SIZES.items():
        for s in('Prędkość 1240 m/s  Cel: Baza Głusza, za 18 s','ĄĆĘŁŃÓŚŹŻ ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz 0123456789 °²@','Zażółć gęślą jaźń !?%&()+-=/:;„”<>×·•…←→↑↓'):
            x=4
            for ch in s:
                if ch==' ':x+=sp;continue
                w,p=F[h][ch]
                for i,j in p:
                    if 0<=x+i<640 and 0<=y-1-j<800:b.putpixel((x+i,y-1-j),(240,244,255))
                x+=w+gap
            y+=h+a[2]+6
    b.resize((1280,1600),0).save('/tmp/f.png')
