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

# peso alto: curso inteiro
stream('lt','legtrib', caps(0, range(1,17)), 1.12)
stream('la','aduaneira', caps(1), 1.12)
stream('dt','dt', caps(2, range(1,22)), 1.05)
stream('prev','dt', caps(3), 1.0)
# contabilidade: só ★★★ e ★★
pr = C[4]['pr']; u = [j for j,p in enumerate(pr) if p>=2]
stream('cont','contab', caps(4,u), 1.0); corta('contab',4,set(u))
# peso baixo: só o essencial
def sel(k, disc, i, u, ritmo=0.95):
    stream(k, disc, caps(i,u), ritmo); corta(disc,i,set(u))
sel('flu','fluencia',5,[6,7,8,9,10,11,14,20,21,25,1])   # conceitos, BD, SQL, análise, IA, Portaria 647, segurança
sel('rlm','rlm',7,[8,9,14,15,21,22,23])                 # porcentagem, juros, probabilidade, lógica
sel('adg','admgeral',11,[3,4,6,7,10,2])                 # planejamento, direção, motivação, cultura, teorias (TEC/FGV)
sel('adp','admgeral',12,[3,12])                         # governança, qualidade
stream('fin','admgeral', caps(13,[2]) + caps(14), 0.95); corta('admgeral',13,{2})
sel('ing','ingles',15,[7,2],0.95)                       # questões FGV + conectivos
stream('disc','discursiva', caps(16), 1.0)

LIBERA = {'Segurança da informação':dt.date(2026,12,31),'Política de IA':dt.date(2027,1,20)}
def liberado(nome, d): return all(d>=v for k,v in LIBERA.items() if nome.startswith(k))

# temas das matérias "só questões" (mais cobrados primeiro)
def nomes(i, ordem=None):
    ch=[c[0] for c in C[i]['ch'] if not c[0].startswith('Apresentação')]
    return ch
adm = nomes(10); adm = [adm[j] for j in (9,10,19,17,4,0,1,2,11,14,12,7,3,18)]
Q = [('port','Português', nomes(6)[::-1]), ('adm','Administrativo', adm),
     ('const','Constitucional', nomes(9)[1:]), ('rlm','Estatística', nomes(8)),
     ('port','Português', ['Compreensão e interpretação de textos','Concordância, regência e crase','Pontuação'])]

dias=[]; d=INI
while d<=FIM:
    if d.weekday()!=5: dias.append(d)
    d+=dt.timedelta(1)
peso = {4:0.7, 6:1.3}   # sexta mais curta, domingo mais longo
estudo, revisao = dias[:-RESERVA], dias[-RESERVA:]
pesos=[peso.get(x.weekday(),1.0) for x in estudo]

fila = {k:[[n,m,m] for n,m in s['itens']] for k,s in S.items()}   # nome, resto, total
tot = {k:sum(m for _,m in s['itens']) for k,s in S.items()}
feito = {k:0 for k in S}; parte={}
resto_total = sum(tot.values()); plano={}; qi=0; qt={}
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
        if n==0 and not itens: k='la'
        if n==0 and len(itens)==1: k='lt'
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
    qd,qn,temas=Q[qi%len(Q)]; qi+=1
    j=qt.get(qn,0); qt[qn]=j+1
    for i in itens:
        i['id']=f"{i['k']}|{i['cap']}|{i['p']}"; del i['k']
    plano[d.isoformat()]={'itens':itens,'q':{'disc':qd,'nome':qn,'tema':temas[j%len(temas)],'id':f'q|{d}'},
        'leit':round(usado),'ques':round(usado*(FATOR-1))}
rv=['Legislação Tributária','Legislação Aduaneira','Direito Tributário','Previdenciário + 1 treino de discursiva','Contabilidade','Simulado completo']
for d,t in zip(revisao,rv):
    plano[d.isoformat()]={'itens':[{'disc':'rev','cap':'Revisão final: '+t,'min':120,'p':1,'fim':True,'id':f'rev|{d}'}],'q':None,'leit':120,'ques':60}
sobra=[c[0] for k in fila for c in fila[k] if c[1]>0]
assert not sobra, sobra
json.dump({'fator':FATOR,'dias':plano,'bonus':bonus},open('plano.json','w'),ensure_ascii=False,separators=(',',':'))
tm=sum(tot.values())
print(len(dias),'dias;',len(estudo),'de conteúdo; mínimo',round(tm/60),'h leitura; bônus',round(sum(b['min'] for b in bonus)/60),'h;',round(tm*FATOR/60/sum(pesos),2),'h por dia normal')
for d in list(plano)[:6]:
    v=plano[d]; print(d, v['leit']+v['ques'], [(i['disc'],i['cap'][:28],i['min']) for i in v['itens']], v['q']['nome'], v['q']['tema'][:30])
c={}
for d,v in plano.items():
    for i in v['itens']: c[i['disc']]=d
print('última data por matéria',c)
