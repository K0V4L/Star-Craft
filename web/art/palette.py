# Wspólna paleta 72 kolorów: rampy z przesunięciem barwy (cienie lekko ku granatowi, światła ku żółci).
import colorsys,json,sys
R=[(0,0,1),(.09,.16,1),(.615,.30,.96),(.10,.46,1),(.035,.78,1),(.115,.72,1.04),(.25,.62,.80),(.38,.52,.92),(.575,.62,1.02),(.635,.82,.98),(.92,.55,.98),(.05,.52,.94)]
P=[]
for h,s,v in R:
  for i in range(6):
    t=i/5;val=(.09+.89*t**.92)*v
    if s==0: hh,ss=.63,.24*(1-t)**1.2
    else:
      # skrót ku .72 w cieniu, ku .14 w świetle
      dd=((.64-h+.5)%1)-.5; dl=((.14-h+.5)%1)-.5
      hh=(h+dd*.07*(1-t)**2+dl*.16*t**2)%1; ss=s*(1.12-.62*t**2.2)
    P.append([round(255*min(1,c)) for c in colorsys.hsv_to_rgb(hh%1,min(1,ss),min(1,val))])
P.append([3,4,10])
if __name__=='__main__': open(sys.argv[1],'w').write('// generowane przez art/palette.py\nexport const PAL='+json.dumps(P)+';\n')
