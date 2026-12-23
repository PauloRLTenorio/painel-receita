#!/usr/bin/env python3
"""Gera plano.json: o que estudar em cada dia (22/12/2026 a 19/03/2027, sem sábado)."""
import json, datetime as dt

C = json.load(open('cursos.json'))
FATOR = 1.5          # 1h de leitura = +30 min de questões
RESERVA = 6          # últimos dias só para revisão e simulado
INI, FIM = dt.date(2026,12,22), dt.date(2027,3,19)

def caps(i, nums=None):
    ch = C[i]['ch']
    nums = range(len(ch)) if nums is None else nums
    return [(ch[j][0], ch[j][1]) for j in nums]
def fora(i, usados):
    return [(n,m) for j,(n,m,_) in enumerate(C[i]['ch']) if j not in usados and not n.startswith('Apresentação do')]

S = {}; bonus = []
def stream(k, disc, itens, ritmo=1.0): S[k] = {'disc':disc,'itens':itens,'ritmo':ritmo}
def corta(disc, i, usados): bonus.extend({'disc':disc,'cap':n,'min':m} for n,m in fora(i,usados))

# seleção vem de cursos.json (campo sel = capítulos do mínimo)
NOME={0:('lt','legtrib',1.12),1:('la','aduaneira',1.12),2:('dt','dt',1.05),3:('prev','dt',1.0),4:('cont','contab',1.0),
 5:('flu','fluencia',.95),6:('port','port',.95),7:('rlm','rlm',.95),8:('est','rlm',.95),9:('const','const',.95),10:('adm','adm',.95),
 11:('adg','admgeral',.95),12:('adp','admgeral',.95),13:('fin','admgeral',.95),14:('fin2','admgeral',.95),15:('ing','ingles',.95)}
# dias já entregues a ele: ficam como estão
FIXOS=json.load(open('congelado.json'))
JA={}
for i in [i for v in FIXOS.values() for i in v['itens']]:
    k,cap,_=i['id'].split('|'); JA[(k,cap)]=JA.get((k,cap),0)+i['min']
for n,(k,disc,r) in NOME.items():
    itens=[(nm,m-JA.get((k,nm),0)) for nm,m in caps(n,C[n]['sel'])]
    stream(k,disc,[x for x in itens if x[1]>0],r)
    bonus.extend({'disc':disc,'cap':nm,'min':m} for j,(nm,m,_) in enumerate(C[n]['ch']) if j not in C[n]['sel'] and not nm.startswith('Apresentação'))
stream('disc','discursiva', caps(16), 1.0)

LIBERA = {'Segurança da informação':dt.date(2026,12,31),'Política de IA':dt.date(2027,1,20)}
def liberado(nome, d): return all(d>=v for k,v in LIBERA.items() if nome.startswith(k))

dias=[]; d=dt.date.fromisoformat(max(FIXOS))+dt.timedelta(1)
while d<=FIM:
    if d.weekday()!=5: dias.append(d)
    d+=dt.timedelta(1)
peso = {4:0.7, 6:1.0}   # sexta mais curta; domingo igual, porque ganha a revisão cumulativa
estudo, revisao = dias[:-RESERVA], dias[-RESERVA:]
pesos=[peso.get(x.weekday(),1.0) for x in estudo]

fila = {k:[[n,m,m] for n,m in s['itens']] for k,s in S.items()}   # nome, resto, total
tot = {k:sum(m for _,m in s['itens']) for k,s in S.items()}
feito = {k:0 for k in S}; parte={}
resto_total = sum(tot.values()); plano=json.loads(json.dumps(FIXOS))
for v in FIXOS.values():
    for i in v['itens']: parte[(i['id'].split('|')[0],i['cap'])]=i['p']
for n,d in enumerate(estudo):
    cap = resto_total*pesos[n]/sum(pesos[n:])
    itens=[]; usado=0
    while cap-usado>8:
        def prox(k):
            return next((c for c in fila[k] if c[1]>0 and liberado(c[0],d)), None)
        cand=[k for k in S if prox(k)]
        if not cand: break
        hoje={i['k'] for i in itens}
        novos=[k for k in cand if k not in hoje]
        if len(hoje)>=3 or not novos: novos=[k for k in cand if k in hoje] or cand
        chave=lambda k:(feito[k]/tot[k])/S[k]['ritmo']
        if not itens: novos=[k for k in cand if k in ('lt','la','dt')] or novos   # todo dia começa por peso alto
        k=min(novos,key=chave)
        c=prox(k)
        falta=cap-usado
        m=min(c[1], 75, max(falta,20))
        if c[1]-m<15: m=c[1]
        c[1]-=m; feito[k]+=m; usado+=m
        parte[(k,c[0])]=parte.get((k,c[0]),0)+1
        ja=next((i for i in itens if i['k']==k and i['cap']==c[0]),None)
        if ja: ja['min']+=round(m)
        else: itens.append({'k':k,'disc':S[k]['disc'],'cap':c[0],'min':round(m),'p':parte[(k,c[0])],'fim':c[1]<=0})
    resto_total-=usado
    for i in itens:
        i['id']=f"{i['k']}|{i['cap']}|{i['p']}"; del i['k']
    plano[d.isoformat()]={'itens':itens,'q':None,'leit':round(usado),'ques':round(usado*(FATOR-1))}
# revisões no jeito da Trilha: curta, 3 dias depois de fechar o capítulo (só peso 2) e cumulativa aos domingos
PESO2={'legtrib','aduaneira','dt','contab'}
TOTAL={(k,n):m for k,s in S.items() for n,m in s['itens']}
for (k,n),m in JA.items(): TOTAL[(k,n)]=TOTAL.get((k,n),0)+m
chave_estudo=[d.isoformat() for d in estudo]
def poe(dia,item):
    plano[dia]['itens'].append(item); plano[dia]['leit']+=item['min']
for dia in sorted(plano):
    for i in [x for x in plano[dia]['itens'] if x.get('fim') and not x.get('rev') and x['disc'] in PESO2]:
        k=i['id'].split('|')[0]
        alvo=(dt.date.fromisoformat(dia)+dt.timedelta(3)).isoformat()
        quando=next((x for x in chave_estudo if x>=alvo),None)
        if not quando: continue
        m=max(10,round(TOTAL.get((k,i['cap']),i['min'])*0.2/5)*5)
        poe(quando,{'disc':i['disc'],'cap':i['cap'],'min':m,'p':1,'fim':True,'rev':'curta','id':f"rv|{k}|{i['cap']}"})
roda=['legtrib','aduaneira','dt','contab']; n=0
for d in estudo:
    if d.weekday()==6:
        disc=roda[n%4]
        if not any(x['disc']==disc and x.get('fim') and d.isoformat()>k for k,v in plano.items() for x in v['itens']): disc=roda[(n+1)%2]
        poe(d.isoformat(),{'disc':disc,'cap':'Questões dos capítulos já estudados','min':45,'p':1,'fim':True,'rev':'cumulativa','id':f'rc|{d}'}); n+=1
rv=['Legislação Tributária','Legislação Aduaneira','Direito Tributário','Previdenciário + 1 treino de discursiva','Contabilidade','Simulado completo']
for d,t in zip(revisao,rv):
    plano[d.isoformat()]={'itens':[{'disc':'rev','cap':'Revisão final: '+t,'min':120,'p':1,'fim':True,'id':f'rev|{d}'}],'q':None,'leit':120,'ques':60}
sobra=[c[0] for k in fila for c in fila[k] if c[1]>0]
assert not sobra, sobra
json.dump({'fator':FATOR,'dias':plano,'bonus':bonus},open('plano.json','w'),ensure_ascii=False,separators=(',',':'))
tm=sum(tot.values())
print(len(dias)+1,'dias;',len(estudo),'de conteúdo; mínimo',round(tm/60),'h leitura; bônus',round(sum(b['min'] for b in bonus)/60),'h;',round(tm*FATOR/60/sum(pesos),2),'h por dia normal (sem revisões)')
rs=[i for v in plano.values() for i in v['itens'] if i.get('rev')]
print(len(rs),'revisões',round(sum(i['min'] for i in rs)/60,1),'h; dia médio total',round(sum(plano[d.isoformat()]['leit']+plano[d.isoformat()]['ques'] for d in estudo)/sum(pesos)/60,2))
for d in list(plano)[:6]:
    v=plano[d]; print(d, v['leit']+v['ques'], [(i['disc'],i['cap'][:28],i['min']) for i in v['itens']])
c={}
for d,v in plano.items():
    for i in v['itens']: c[i['disc']]=d
print('última data por matéria',c)
