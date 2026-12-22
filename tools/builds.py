# Computes the recommended builds from attribute prices and writes public/app/builds.js. Run: python3 tools/builds.py
import json
# AP to raise an attribute TO value v, by price tier (Cheap, Low, High, Expensive)
B=[(60,1,1,1,2),(63,1,1,2,3),(66,1,2,3,4),(69,1,2,3,5),(74,2,3,4,6),(79,3,4,6,8),(84,3,5,7,10),(89,6,8,11,15),(92,8,11,15,20),(94,10,15,20,25),(95,15,20,25,30),(96,20,25,30,35),(97,25,30,35,40),(98,30,35,40,45),(99,35,40,45,50)]
def step(t,v):
    for b in B:
        if v<=b[0]: return b[1+'CLHE'.index(t)]
cost=lambda t,a,b:sum(step(t,v) for v in range(a+1,b+1))
T={
'Marauder':'Int E 70 96 364;Sta E 70 96 364;Agi E 70 95 329;Rea L 70 99 310;Acc E 75 95 297;Cro L 75 99 294;Con H 70 96 276;DA H 70 96 276;Sho E 65 92 274;Fin E 55 90 261;Dri E 70 92 249;Spr H 75 95 224;Pen L 65 96 216;Vol L 65 96 216;Str H 60 92 209;Vis H 60 92 209;Agg L 72 96 199;FK L 60 95 198;Bal H 65 92 197;Com H 65 92 197;Lpa H 65 92 197;Pow H 65 92 197;Cur L 75 96 189;Sli L 75 96 189;Lon H 60 90 179;Hea H 65 90 167;Jum L 60 92 148;Pos L 65 92 141;Stm C 75 96 136',
'Target':'Pow H 75 99 374;Fin E 72 96 352;Sho E 75 96 332;FK L 65 99 321;Hea L 75 99 294;Pen L 75 99 294;Rea L 75 99 294;Str L 75 99 294;Lon H 65 96 292;Spr E 65 92 274;Com H 72 96 268;Agi E 70 92 249;Dri E 70 92 249;Lpa H 50 92 219;Acc E 70 90 209;Vol L 72 96 199;Vis H 65 92 197;Cro H 50 90 189;Con H 70 92 181;Pos L 80 96 168;Int E 50 82 156;Stm L 60 92 148;Agg L 65 92 141;Jum C 75 96 136;Cur L 55 90 131;Bal L 75 92 114;DA H 50 82 105;Sta E 45 75 104;Sli H 40 75 70',
'Creator':'Agi E 72 99 487;Fin E 65 96 389;Sho E 75 96 332;Lon L 72 99 304;FK L 75 99 294;Pen L 75 99 294;Rea L 75 99 294;Vis L 75 99 294;Bal H 65 96 292;Spr E 65 92 274;Pos L 80 99 273;Com H 72 96 268;Pow H 72 96 268;Con H 75 96 254;Cro H 75 96 254;Dri H 75 96 254;Lpa H 75 96 254;Acc E 70 92 249;Sta E 65 90 234;Cur C 75 99 226;Vol L 72 96 199;Str H 65 92 197;Sli H 50 90 189;Int E 55 85 181;Agg L 55 92 153;Stm L 65 92 141;DA H 50 85 130;Hea H 50 85 130;Jum L 60 90 126',
'Spark':'Acc E 75 99 467;Fin E 65 96 389;Agi H 75 99 374;Cro H 75 99 374;Dri H 75 99 374;Sho E 75 96 332;FK L 65 99 321;Pen L 75 99 294;Rea L 75 99 294;Com H 72 96 268;Bal H 75 96 254;Con H 75 96 254;Spr H 75 95 224;Vol L 72 96 199;Lpa H 65 92 197;Lon H 65 92 197;Pow H 65 92 197;Cur L 75 96 189;Vis L 75 96 189;Int E 55 85 181;Pos L 80 96 168;Str H 65 90 167;Agg L 50 92 158;Stm L 65 92 141;DA H 50 85 130;Hea H 50 85 130;Sta E 55 80 126;Jum L 55 85 88;Sli H 45 75 65',
'Finisher':'Agi E 72 99 487;Fin H 75 99 374;Pow H 75 99 374;Dri E 70 96 364;Spr E 70 95 329;FK L 65 99 321;Lon H 60 96 304;Acc E 75 95 297;Com L 75 99 294;Pen L 75 99 294;Pos L 80 99 273;Bal H 75 96 254;Con H 75 96 254;Hea H 75 96 254;Sho E 70 92 249;Rea C 75 99 226;Vol C 75 99 226;Lpa H 50 92 219;Agg L 65 96 216;Cro H 55 92 214;Cur L 70 96 205;Vis H 65 92 197;Str H 70 92 181;Int E 60 85 171;Jum L 65 92 141;Stm L 65 92 141;DA H 55 85 125;Sta E 50 75 94;Sli H 40 75 70',
'Boss':'Sli H 75 99 374;Int E 75 96 332;Sta E 75 96 332;Rea L 60 99 328;Hea L 75 99 294;Str L 75 99 294;Pow H 70 96 276;Sho E 65 92 274;DA H 75 96 254;Agi E 65 90 234;Agg C 75 99 226;Jum C 75 99 226;Dri E 60 88 216;Acc E 70 90 209;Spr E 70 90 209;Con H 65 92 197;Com H 65 92 197;Cro H 45 90 194;Vis H 55 90 184;Lpa H 65 90 167;Fin E 45 82 166;Pen L 65 92 141;FK L 50 90 136;Stm L 70 92 130;Bal H 75 90 129;Lon H 60 85 120;Pos L 75 90 92;Vol L 60 80 55;Cur L 50 75 44',
'Recycler':'Com H 72 99 388;Int H 75 99 374;FK L 50 99 338;Sta E 75 96 332;Rea L 65 99 321;DA L 75 99 294;Con H 65 96 292;Lon H 65 96 292;Sho H 70 96 276;Pow H 70 96 276;Dri E 65 92 274;Fin E 55 90 261;Agi E 68 92 260;Lpa H 75 96 254;Vis H 75 96 254;Acc E 70 90 209;Spr E 70 90 209;Stm L 72 96 199;Str L 72 96 199;Cro H 65 92 197;Agg L 75 96 189;Hea H 60 90 179;Bal H 75 92 159;Sli H 75 92 159;Pen L 65 92 141;Cur L 65 90 119;Jum L 65 90 119;Vol L 65 90 119;Pos L 70 90 108',
'Maestro':'Dri E 65 96 389;Fin E 65 96 389;Agi H 75 99 374;Com H 75 99 374;Vis H 75 99 374;Sho E 75 96 332;Pen L 70 99 310;Con L 75 99 294;FK L 75 99 294;Lpa L 75 99 294;Bal H 70 96 276;Lon H 70 96 276;Pow H 70 96 276;Rea C 65 99 243;Spr E 65 90 234;Int E 75 92 217;Vol L 65 96 216;Acc E 70 90 209;Cur L 70 96 205;Sta E 72 90 197;Str H 65 92 197;Sli H 50 90 189;Pos L 80 96 168;DA H 65 90 167;Cro H 75 92 159;Agg L 65 92 141;Stm L 65 92 141;Hea H 50 85 130;Jum L 60 90 126',
'Progressor':'Sta E 75 99 467;Int E 75 96 332;Sho E 75 96 332;Rea L 65 99 321;DA L 75 99 294;Jum L 75 99 294;Str H 70 96 276;Dri E 65 92 274;Hea H 75 96 254;Sli H 75 96 254;Acc E 70 92 249;Agi E 70 92 249;Spr E 72 92 237;Cro H 50 92 219;Agg L 65 96 216;Con L 70 96 205;Pow H 65 92 197;Fin E 50 85 191;Com L 75 96 189;Lpa L 75 96 189;Bal H 70 92 181;Vis H 75 92 159;FK L 45 90 141;Pen L 65 92 141;Stm L 65 92 141;Lon H 50 85 130;Pos L 70 90 108;Cur L 50 85 93;Vol L 50 75 44',
'Shot Stopper':'Kic E 65 99 524;GPo E 75 99 467;Div H 75 99 374;Han H 75 99 374;Ref H 75 99 374;Str H 65 96 292;Agi E 50 90 271;Int E 65 90 234;Jum L 65 96 216;Sho H 65 92 197;Vis H 65 92 197;Com H 55 90 184;Spr E 55 85 181;Bal H 65 90 167;Lpa H 65 90 167;Acc H 75 92 159;Agg L 65 92 141;Rea C 75 96 136;Stm L 65 90 119;Con H 65 85 108'}
A={}
bad=[]
for k,s in T.items():
    A[k]={}
    for r in s.split(';'):
        n,t,a,b,c=r.split();a,b,c=int(a),int(b),int(c);A[k][n]=(t,a,b)
        if cost(t,a,b)!=c: bad.append((k,r,cost(t,a,b)))
print('table mismatches:',bad, 'checked',sum(len(v) for v in A.values()))

A['Shot Stopper']['DA']=('H',40,75)
REQ={'Chip Shot':'Rea75 Com80 Con80','Finesse Shot':'Vis80 Fin75 Cur80','Gamechanger':'Com80 Fin75 Cur80','Low Driven Shot':'Com80 Fin75 Pow80','Power Shot':'Fin80 Pow75 Lon80','Precision Header':'Jum80 Agg80 Hea75','Incisive Pass':'Vis75 Lpa80 Cur80','Inventive':'Com80 Lpa75 Cur80','Long Ball Pass':'Vis85 Lpa80','Pinged Pass':'Lpa85 Sho80','Tiki Taka':'Rea80 Con80 Sho75','Whipped Pass':'Cro80 Lpa75','First Touch':'Com80 Con75','Press Proven':'Str75 Com80 Con80','Rapid':'Acc75 Spr80 Dri80','Technical':'Bal80 Con75 Dri80','Trickster':'Acc80 Agi75 Dri80','Aerial Fortress':'Jum75 Hea75','Anticipate':'Bal80 DA75 Sta80','Block':'Agi80 Str75 Rea80','Intercept':'Agg80 Int80','Jockey':'Agi75 DA80 Sta80','Slide Tackle':'Agg80 Sli75','Bruiser':'Str75 Agg80 DA80','Enforcer':'Bal80 Str75 Con80','Quick Step':'Acc75 Spr80 Stm80','Relentless':'Agi80 Stm80','Cross Claimer':'Jum80 Str80 GPo75'}
import re
P=lambda s:{m[0]:int(m[1]) for m in re.findall(r'([A-Za-z]+)(\d+)',s)}
# id, archetype, cm, kg, plus, normal playstyles, specialization mins, extra mins, weights, stars bought at 55 / 70 [(label,ap)]
S=[
('gk1','Shot Stopper',193,86,'Far Reach|Deflector','1v1 Close Down|Footwork|Cross Claimer|Block','','Div90 Ref90 Han89 GPo89 Agi80 Jum84 Str80 Acc80 Kic70','Div9 Ref10 Han7 GPo10 Agi6 Rea7 Jum5 Str4 Acc4 Kic2 Sho2 Lpa2 Com2',[],[]),
('gk2','Shot Stopper',193,92,'Far Reach|Cross Claimer','Deflector|1v1 Close Down|Footwork|Block','Jum90 Han92 GPo90','Div84 Ref89 Agi80 Str84 Acc80','Div8 Ref10 Han5 GPo8 Agi6 Rea7 Jum4 Str5 Acc4 Agg2 Com2 Sho2 Lpa2 Kic1.5',[],[]),
('cb1','Boss',188,84,'Bruiser|Aerial Fortress','Anticipate|Intercept|Block|Jockey','','Spr84 Acc80 Sho75','DA10 Sta10 Int9 Str8 Agg8 Jum7 Hea8 Rea7 Spr9 Acc8 Agi5 Bal4 Sho7 Com6 Con4 Stm5 Lpa3 Sli3',[],[]),
('cb2','Progressor',188,84,'Long Ball Pass|Anticipate','Intercept|Pinged Pass|Jockey|Bruiser','','Spr84 Acc80','DA10 Sta9 Int9 Str8 Agg7 Jum5 Hea5 Rea7 Spr9 Acc8 Agi4 Bal3 Sho8 Com7 Con6 Lpa8 Vis5 Stm5 Dri1',[],[]),
('wb1','Marauder',180,70,'Quick Step|Whipped Pass','Rapid|Intercept|Anticipate|Jockey','','Acc89 Spr90 Cro84','Acc10 Spr10 Cro7 Stm8 Sta9 DA8 Int7 Agi6 Rea5 Con6 Dri6 Sho7 Lpa4 Bal4 Agg3 Com3 Vis2 Str2',[],[]),
('wb2','Marauder',183,75,'Quick Step|Bruiser','Whipped Pass|Intercept|Aerial Fortress|Relentless','Str92 Agg90 DA90','Sta84 Spr84 Acc80 Cro80','Acc9 Spr10 Sta9 Int8 Stm8 Jum6 Hea4 Rea6 Sho6 Con5 Cro5 Agi4 Com3 Bal2 Lpa2 DA5 Dri2',[],[]),
('dm1','Recycler',183,78,'Intercept|Press Proven','Anticipate|Jockey|Pinged Pass|Bruiser','','Sho84 Acc80 Spr80','Sho9 Int9 Sta8 DA9 Con7 Com7 Rea6 Stm8 Str7 Agg7 Vis7 Lpa7 Acc7 Spr7 Agi5 Bal3 Pow3 Dri3 Jum3 Lon2',[],[('sm4',23)]),
('dm2','Recycler',183,84,'Intercept|Anticipate','Press Proven|Bruiser|Jockey|Aerial Fortress','Int90 DA90 Sta92','Spr80 Acc80 Sho80 Str84','Str8 Agg8 Stm8 Spr8 Acc7 Sho8 Rea7 Con5 Com5 Jum6 Hea4 Vis4 Lpa4 Agi4 Bal2',[],[('sm4',23)]),
('cm1','Maestro',180,75,'Pinged Pass|Technical','Long Ball Pass|Incisive Pass|Tiki Taka|First Touch','Bal90 Vis92 Dri90','Sho84 Acc80 Spr75 Stm80','Sho9 Con8 Lpa7 Com7 Rea7 Stm8 Acc7 Spr7 Agi6 Cur4 Int5 Sta4 DA3 Agg3 Str3 Pow3 Fin2 Lon2',[],[('wf5',65)]),
('cm2','Recycler',183,75,'Intercept|Press Proven','Anticipate|Tiki Taka|Relentless|Pinged Pass','','Sho89 Acc84 Spr80 Agi80 Dri80','Sho9 Con9 Com7 Stm9 Acc8 Spr8 Dri6 Agi6 Rea7 Vis7 Lpa6 Str6 Pow5 Lon4 Sta6 DA5 Int5 Agg3 Fin2 Bal3',[],[('sm4',23)]),
('am1','Creator',173,66,'Incisive Pass|Inventive','First Touch|Tiki Taka|Technical|Pinged Pass','','Sho84 Acc84 Agi84 Spr75 Vis92 Dri89','Vis9 Sho9 Con9 Dri8 Agi8 Acc8 Spr7 Rea8 Lpa6 Cur6 Com7 Bal7 Stm6 Fin4 Pow4 Lon4 Cro1',[],[('sm5',65)]),
('am2','Creator',178,72,'Incisive Pass|Power Shot','Inventive|First Touch|Finesse Shot|Technical','Fin90 Pow92 Lon90','Acc80 Agi80 Spr75 Sho80','Con8 Dri7 Agi7 Acc8 Spr8 Rea8 Com8 Cur6 Vis6 Sho7 Bal6 Stm6 Lpa3 Pos3',[],[('wf5',65)]),
('wm1','Spark',175,71,'Trickster|Quick Step','Rapid|Technical|First Touch|Low Driven Shot','Agi92 Spr90 Acc90','Fin80 Dri86 Sho80','Acc8 Spr8 Dri9 Agi5 Fin8 Con8 Com7 Bal7 Rea6 Sho7 Vis6 Cur6 Pow6 Stm8 Cro5 Pos3',[('sm5',40)],[('wf5',65)]),
('wm2','Finisher',178,75,'Low Driven Shot|First Touch','Quick Step|Rapid|Finesse Shot|Incisive Pass','','Spr89 Acc89 Fin89 Agi80','Acc9 Spr9 Fin9 Dri7 Agi7 Con7 Com7 Rea7 Bal6 Cur6 Vis5 Sho6 Pow6 Stm7 Pos3 Lpa1',[('sm5',40)],[]),
('wm3','Target',183,80,'Precision Header|Rapid','Enforcer|Quick Step|First Touch|Low Driven Shot','Spr92 Str90 Agg90','Jum85 Acc84 Stm80 Hea80 Dri80','Acc10 Fin8 Hea7 Jum7 Stm7 Con7 Rea6 Com6 Dri5 Agi5 Bal4 Pow5 Sho5 Pos4 Vis2 Cro3',[],[]),
('wm4','Marauder',183,75,'Quick Step|Rapid','Whipped Pass|Technical|Relentless|Intercept','Spr92 Acc90 Dri90','Cro84 Agi80','Acc6 Spr6 Cro8 Stm9 Agi6 Con7 Rea6 Bal4 Sho7 Fin4 Sta5 DA3 Vis4 Pow3 Cur4 Str4 Com4 Lpa3 Int4 Agg3',[],[('sm5',65)]),
('st1','Finisher',177,73,'Low Driven Shot|Chip Shot','First Touch|Quick Step|Rapid|Finesse Shot','Con90 Com92 Rea90','Fin89 Acc84 Spr84 Agi80 Pow84','Fin10 Acc9 Spr9 Agi7 Dri7 Pow7 Bal6 Cur6 Pos5 Stm5 Sho4 Vis4 Str2 Rea4 Vol3 Con3 Com3',[('sm5',40)],[('wf5',85)]),
('st2','Target',183,82,'Precision Header|Enforcer','Low Driven Shot|Quick Step|First Touch|Press Proven','','Fin90 Spr84 Acc84 Jum89 Hea89 Agg80','Fin10 Hea8 Jum8 Str8 Acc8 Spr8 Con8 Rea8 Com7 Pow7 Bal5 Agi6 Agg5 Stm5 Pos5 Dri3 Sho5 Vol3 Vis1',[],[('wf5',105)]),
]
F=lambda v:1 if v<=84 else .92 if v<=89 else .8 if v<=92 else .45
out={}
for (i,arch,cm,kg,plus,norm,spec,ext,w,s55,s70) in S:
    a=A[arch];w={k:float(v) for k,v in re.findall(r'([A-Za-z]+)([\d.]+)',w)}
    cur={k:v[1] for k,v in a.items()};m={}
    pl=norm.split('|')
    ps=[P(REQ[x]) for x in pl if x in REQ]
    for d in ps+[P(spec),P(ext)]:
        for k,v in d.items():m[k]=max(m.get(k,0),v)
    spent=0
    for k,v in m.items():
        assert v<=a[k][2],(i,k,v,'cap',a[k][2])
        if v>cur[k]: spent+=cost(a[k][0],cur[k],v);cur[k]=v
    st=sum(x[1] for x in s55);need=spent+st
    r={'need':need}
    for lvl,B_ in((55,1419),(70,1869)):
        if lvl==70: st+=sum(x[1] for x in s70)
        left=B_-spent-st
        if left<0: print('OVER',i,lvl,left)
        while True:
            c=[(w[k]*F(cur[k]+1)/step(a[k][0],cur[k]+1),k) for k in w if k in a and cur[k]<a[k][2] and cur[k]<93 and step(a[k][0],cur[k]+1)<=left]
            if not c:break
            _,k=max(c);s=step(a[k][0],cur[k]+1);cur[k]+=1;spent+=s;left-=s
        total=sum(cost(a[k][0],a[k][1],v) for k,v in cur.items())+st
        assert total==spent+st<=B_
        for d in ps+[P(spec)]:
            assert all(cur[k]>=v for k,v in d.items())
        r[lvl]={'v':{k:v for k,v in cur.items() if v>a[k][1]},'ap':total,'all':dict(cur)}
    ag,sr,ac=(r[70]['all'][k] for k in('Agi','Str','Acc'))
    r['type']='Explosive' if cm<=182 and ag-sr>=10 and ac>=80 else 'Lengthy' if cm>=183 and sr-ag>=4 else 'Controlled'
    r.update(arch=arch,cm=cm,kg=kg,plus=plus.split('|'),norm=pl,spec=P(spec),s55=s55,s70=s70)
    out[i]=r

X={
'gk1':['שוער קו','לקבוצה שסופגת הרבה בעיטות מקרוב. ריפלקסים, צלילה ומיקום קודם לכול.','הבילדים של Buffon ו-Alisson ב-Pro Clubs HQ, שניהם 6\'4"'],
'gk2':['שוער הרמות','יוצא לקרנות והרמות בעזרת Cross Claimer+. מתאים מול קבוצות שמשחקות גבוה.','התמחות Shot Stopper+'],
'cb1':['בלם ברזל','לבלמי הצד בשלישייה. מנצח מאבקי גוף ואוויר ועומד בספרינט.','Rüdiger ו-Vidić ב-Pro Clubs HQ, הותאם מ-6\'3" ל-6\'2"'],
'cb2':['ליברו בונה משחק','לבלם האמצעי שלנו. קורא מסירות, חותך ומוציא כדור ארוך מדויק.','Hierro ב-Pro Clubs HQ, 6\'2"'],
'wb1':['מגן מהיר','עולה ויורד כל המשחק, מרים לרחבה וחוזר לתקל.','Nuno Mendes ב-Pro Clubs HQ, 5\'11"'],
'wb2':['מגן חזק','סוגר את האגף בגוף ולא נדחף ליד הקו. פחות דריבל, יותר הגנה.','The Shadow ב-Pro Clubs HQ, 6\'0" עם התמחות Athlete'],
'dm1':['קשר אחורי מנהל','חותך כדורים ומוסר מהר קדימה. לקשר האחורי שמתחיל את המשחק.','Valverde ב-Pro Clubs HQ, 6\'0"'],
'dm2':['קשר אחורי הורס','נשאר לפני הבלמים ומשיג כדורים. מתאים כשהשותף שלו עולה.','התמחות Thief'],
'cm1':['קשר יוצר','מקבל בלחץ, מסתובב ומוסר לעומק. למי שהכדור עובר דרכו.','Two-Footed ב-Pro Clubs HQ, 5\'11" עם התמחות Maestro+'],
'cm2':['קשר לשני הצדדים','רץ מרחבה לרחבה, משיג כדור ומצטרף להתקפה.','Bellingham ב-Pro Clubs HQ, הותאם מ-6\'1" ל-6\'0"'],
'am1':['עושה משחק','קטן וזריז בין הקווים. מוסר את הכדור האחרון לחלוצים.','Vitinha ו-Pedri ב-Pro Clubs HQ, 5\'8"'],
'am2':['קשר עם בעיטה','מגיע לקשת הרחבה ובועט. למי שאוהב לסיים בעצמו.','התמחות Sniper'],
'wm1':['קיצוני דריבל','אחד על אחד, חיתוך פנימה וסיומת. הכי זריז מבין הארבעה.','Salah ב-Pro Clubs HQ, 5\'9" עם התמחות Spark+'],
'wm2':['קיצוני סיום','רץ לגב ההגנה ומסיים. מתנהג כמו חלוץ שני שמתחיל בקו.','Mbappé ב-Pro Clubs HQ, 5\'10"'],
'wm3':['קיצוני כוח','מהיר, חזק וטוב באוויר. יעד לכדורים ארוכים ולקורה הרחוקה.','הבילד ש-VPG פרסמו מ-ZeVagabond של Epsilon: Sprint 92, Strength 90, Jumping 85'],
'wm4':['קיצוני שחוזר להגן','ל-LM ו-RM במערך עם שלושה בלמים. עובר שחקן, מרים וסוגר אגף.','התמחות Speedster'],
'st1':['חלוץ סיום','רץ לעומק ומסיים מכל זווית. החלוץ הראשי.','התמחות Finisher+, בטווח הגובה התחרותי של pro11'],
'st2':['חלוץ מטרה','מחזיק כדור עם הגב לשער, מנצח באוויר ומשאיר לשותף.','Haaland ב-Pro Clubs HQ, הותאם מ-6\'5" ל-6\'0"'],
}
SP={'gk2':'Shot Stopper+','wb2':'Athlete','dm2':'Thief','cm1':'Maestro+','am2':'Sniper','wm1':'Spark+','wm3':'Runner','wm4':'Speedster','st1':'Finisher+'}
NOTE={'gk1':'את הדרישות של סגנונות השוער עוד לא פרסמו ל-FC 27. בדוק במשחק שהם נפתחו.','gk2':'את הדרישות של סגנונות השוער עוד לא פרסמו ל-FC 27. בדוק במשחק שהם נפתחו.','wm3':'Pro Clubs HQ רושמים ש-Runner נותן Rapid+, ו-pro11 רושמים Enforcer+. בדוק במסך ההתמחות לפני שאתה משקיע.'}
import os
J=[]
for i,r in out.items():
    a=A[r['arch']];n=X[i]
    J.append(dict(id=i,n=n[0],who=n[1],src=n[2],arch=r['arch'],cm=r['cm'],kg=r['kg'],type=r['type'],plus=r['plus'],ps=r['norm'],spec=SP.get(i,''),first=r['spec'],note=NOTE.get(i,''),
      stars={55:[x[0] for x in r['s55']],70:[x[0] for x in r['s55']+r['s70']]},ap={l:r[l]['ap'] for l in(55,70)},
      v={k:[a[k][1],r[55]['all'][k],r[70]['all'][k]] for k in a if r[70]['all'][k]>a[k][1]}))
open(os.path.join(os.path.dirname(__file__),'../public/app/builds.js'),'w').write('// Generated by tools/builds.py. Values: [start, level 55, level 70]\nconst BUILDS='+json.dumps(J,ensure_ascii=False,separators=(',',':')).replace('},{"id"','},\n{"id"')+';\n')
