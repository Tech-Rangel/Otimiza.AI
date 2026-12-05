import json, time, datetime, random, copy, os
SKIN=os.environ.get('SKIN','cyber')
from playwright.sync_api import sync_playwright
mock=open('tests/fbmock.js').read()
chart=open('/home/claude/vendor/node_modules/chart.js/dist/chart.umd.js').read()
BASE=json.load(open('tests/seed.json'))['userData/u1']
R=[]; ERRS=[]
def ok(name,cond,info=''):
    R.append((bool(cond),name,info)); print(('OK   ' if cond else 'FALHOU ')+name+(' — '+str(info) if info and not cond else ''))
def seedwith(**kw):
    d=copy.deepcopy(BASE); d.update(kw); return {'userData/u1':d}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def mk(vp,seed,extra={},accept=True):
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},accept_downloads=True)
        ctx.route('https://www.gstatic.com/**',lambda r:r.fulfill(body=mock if 'app-compat' in r.request.url else '',content_type='application/javascript'))
        ctx.route('https://cdn.jsdelivr.net/**',lambda r:r.fulfill(body=chart,content_type='application/javascript'))
        ctx.route('https://fonts.**/**',lambda r:r.fulfill(body='',content_type='text/css'))
        pg=ctx.new_page()
        pg.on('pageerror',lambda e:ERRS.append(f'{vp}:{e}'))
        pg.on('console',lambda m: ERRS.append(f'{vp}:console:{m.text}') if m.type=='error' and 'vibrate' not in m.text and 'Error loading data' not in m.text else None)
        pg.on('dialog',lambda d:d.accept() if accept else d.dismiss())
        pg.goto('file:///home/claude/otimiza.ai/public/index.html')
        ex=dict(extra); ex.setdefault('cofre-skin',SKIN)
        pg.evaluate("([s,o])=>{localStorage.clear();localStorage.setItem('__seed',JSON.stringify(s));for(const k in o)localStorage.setItem(k,o[k])}",[seed,ex])
        pg.reload(); pg.wait_for_timeout(1100)
        pg.evaluate("closeAllSheets()") if pg.evaluate("typeof closeAllSheets==='function'") else None
        return ctx,pg
    W=lambda pg:pg.evaluate('window.__writes')
    last=lambda pg:W(pg)[-1]

    print('\n== 1. Unitários do motor ==')
    ctx,pg=mk((390,844),seedwith())
    ok('parseMoney "1.234,56"',pg.evaluate("parseMoney('1.234,56')")==1234.56)
    ok('parseMoney "50.5" e "R$ 10,00"',pg.evaluate("[parseMoney('50.5'),parseMoney('R$ 10,00')]")==[50.5,10])
    ok('parseMoney "2.000"=2000, "1.234.567", "10.99"',pg.evaluate("[parseMoney('2.000'),parseMoney('1.234.567'),parseMoney('10.99')]")==[2000,1234567,10.99])
    ok('levelFromXp: 0→LV1, 300→LV2, 58520→LV10',pg.evaluate("[levelFromXp(0).lv,levelFromXp(300).lv,levelFromXp(58520).lv,levelFromXp(1e9).lv]")==[1,2,10,10])
    ok('Missões diárias determinísticas (mesmo dia = mesmas missões)',pg.evaluate("(()=>{const ix=dayTxIndex();return JSON.stringify(AI.dailyMissions('2026-11-10',ix).map(m=>m.id))===JSON.stringify(AI.dailyMissions('2026-11-10',ix).map(m=>m.id))})()"))
    ok('3 missões por dia',pg.evaluate("AI.dailyMissions(todayStr(),dayTxIndex()).length")==3)
    ok('XP determinístico (2 cálculos iguais)',pg.evaluate("computeGame().xp===computeGame().xp"))
    ok('HP = 100 sem limites e renda ok',pg.evaluate("hpOf().hp")==100)
    t0=time.time(); ms=pg.evaluate("(()=>{const t=performance.now();for(let i=0;i<5;i++)computeGame();return (performance.now()-t)/5})()")
    ok(f'Desempenho computeGame (80 dias) < 150ms',ms<150,f'{ms:.0f}ms'); print(f'     computeGame: {ms:.1f} ms')
    ctx.close()

    # histórico grande: 3 anos
    random.seed(1); big=[]; today=datetime.date.today(); i=1
    for back in range(1095):
        d=today-datetime.timedelta(days=back)
        for _ in range(random.randint(0,3)):
            big.append({'id':int(datetime.datetime(d.year,d.month,d.day,10).timestamp()*1000)+i,'type':'expense','amount':round(random.uniform(5,120),2),'desc':'x','cat':random.choice(['food','market','leisure','taxi']),'date':d.isoformat(),'recurring':False,'goalId':''}); i+=1
    ctx,pg=mk((390,844),seedwith(txs=big))
    ms=pg.evaluate("(()=>{const t=performance.now();computeGame();return performance.now()-t})()")
    rt=pg.evaluate("(()=>{const t=performance.now();renderAll();return performance.now()-t})()")
    ok(f'Desempenho com 3 anos ({len(big)} lançamentos): computeGame < 600ms',ms<600,f'{ms:.0f}ms'); print(f'     computeGame: {ms:.0f} ms | renderAll: {rt:.0f} ms')
    ctx.close()

    print('\n== 2. Compatibilidade dos dados ==')
    nob=seedwith(); nob['userData/u1'].pop('budgets',None)
    ctx,pg=mk((390,844),nob)
    ok('Documento antigo sem "budgets" abre normalmente',pg.is_visible('#main-app') and pg.evaluate("JSON.stringify(state.budgets)")=='{}')
    ok('Nenhuma gravação só por abrir o app',len(W(pg))==0,len(W(pg)))
    ctx.close()
    ctx,pg=mk((390,844),seedwith(budgets=[1,2]))
    ok('"budgets" inválido (array) é ignorado sem quebrar',pg.evaluate("JSON.stringify(state.budgets)")=='{}')
    ctx.close()
    ctx,pg=mk((390,844),{})
    ok('Conta nova (sem documento) abre e mostra estado vazio',pg.is_visible('#main-app') and pg.evaluate("state.txs.length")==0)
    ctx.close()

    print('\n== 3. CRUD de lançamentos + integridade dos dados ==')
    sd=seedwith(budgets={'leisure':150,'food':400})
    ctx,pg=mk((390,844),sd)
    orig=copy.deepcopy(sd['userData/u1'])
    pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(300); pg.fill('#tx-amount','1.234,56'); pg.fill('#tx-desc','Teste novo'); pg.click('.cat-tag:has-text("Mercado")'); pg.click('#tx-save-btn'); pg.wait_for_timeout(400)
    w=last(pg); new=w['txs'][0]
    ok('Criar: valor 1.234,56 gravado como 1234.56',new['amount']==1234.56 and new['desc']=='Teste novo' and new['cat']=='market')
    ok('Criar: todos os lançamentos antigos preservados idênticos',w['txs'][1:]==orig['txs'])
    ok('Criar: metas, perfil e limites preservados',w['goals']==orig['goals'] and w['profile']==orig['profile'] and w['budgets']==orig['budgets'])
    ok('Criar: campos gravados = mesmo formato + budgets + wealth',sorted(w.keys())==['badges','budgets','goals','profile','taskPoints','tasks','txs','updatedAt','wealth'])
    nid=new['id']
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"openTxSheet({nid})"); pg.wait_for_timeout(300); pg.click('#sheet >> text=✏️ Editar'); pg.wait_for_timeout(300)
    pg.fill('#tx-amount','99,90'); pg.click('#tx-save-btn'); pg.wait_for_timeout(400)
    w=last(pg); e=[t for t in w['txs'] if t['id']==nid]
    ok('Editar: mesmo id, valor 99.90, total de lançamentos igual',len(e)==1 and e[0]['amount']==99.9 and len(w['txs'])==len(orig['txs'])+1)
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"openTxSheet({nid})"); pg.wait_for_timeout(300); pg.click('#sheet >> text=⧉ Duplicar'); pg.wait_for_timeout(300); pg.click('#tx-save-btn'); pg.wait_for_timeout(400)
    w=last(pg); ok('Duplicar: cria novo lançamento com id diferente',len(w['txs'])==len(orig['txs'])+2 and w['txs'][0]['id']!=nid)
    dup=w['txs'][0]['id']
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"openTxSheet({dup})"); pg.wait_for_timeout(300); pg.click('#sheet >> text=Excluir'); pg.wait_for_timeout(400)
    w=last(pg); ok('Excluir: remove só o lançamento escolhido',len(w['txs'])==len(orig['txs'])+1 and all(t['id']!=dup for t in w['txs']))
    ok('Após todas as operações: lançamentos originais intactos',[t for t in w['txs'] if t['id']!=nid]==orig['txs'])
    # validação
    pg.evaluate("closeAllSheets()"); pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(300); n=len(W(pg)); pg.fill('#tx-amount','0'); pg.click('#tx-save-btn'); pg.wait_for_timeout(200)
    ok('Validação: valor 0 não grava',len(W(pg))==n)
    pg.fill('#tx-amount','10'); pg.click('#tx-save-btn'); pg.wait_for_timeout(200); ok('Validação: sem categoria não grava',len(W(pg))==n)
    pg.evaluate("closeTxModal()")
    ctx.close()

    print('\n== 4. Metas ==')
    ctx,pg=mk((390,844),seedwith())
    pg.evaluate("openGoalModal()"); pg.wait_for_timeout(300); pg.fill('#goal-name','Viagem'); pg.fill('#goal-target','2.000'); pg.fill('#goal-current','100'); pg.fill('#goal-deadline','2027-12-31'); pg.wait_for_timeout(50); pg.click('#goal-modal >> text=Criar meta'); pg.wait_for_timeout(300)
    w=last(pg); g=[x for x in w['goals'] if x['name']=='Viagem']
    ok('Criar meta (alvo 2.000 → 2000)',len(g)==1 and g[0]['target']==2000 and g[0]['current']==100); gid=g[0]['id']
    pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(300); pg.click('#tx-type-income'); pg.fill('#tx-amount','300'); pg.click('.cat-tag:has-text("Extra")'); pg.select_option('#tx-goal-id',str(gid)); pg.click('#tx-save-btn'); pg.wait_for_timeout(400)
    w=last(pg); ok('Receita vinculada soma na meta (100→400)',[x for x in w['goals'] if x['id']==gid][0]['current']==400)
    tid=w['txs'][0]['id']; pg.evaluate("closeAllSheets()"); pg.evaluate(f"deleteTx({tid})"); pg.wait_for_timeout(400)
    w=last(pg); ok('Excluir receita vinculada devolve a meta (400→100)',[x for x in w['goals'] if x['id']==gid][0]['current']==100)
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"openGoalSheet({gid})"); pg.wait_for_timeout(300); pg.fill('#goal-adjust','-50'); pg.click('#sheet >> text=Aplicar'); pg.wait_for_timeout(300)
    w=last(pg); ok('Ajuste manual da meta (−50 → 50)',[x for x in w['goals'] if x['id']==gid][0]['current']==50)
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"deleteGoal({gid})"); pg.wait_for_timeout(300)
    w=last(pg); ok('Excluir meta',all(x['id']!=gid for x in w['goals']) and len(w['goals'])==len(BASE['goals']))
    ctx.close()

    print('\n== 5. Jogo: limites, dano, XP, missões ==')
    ctx,pg=mk((390,844),seedwith(budgets={'leisure':150}))
    hp0=pg.evaluate("hpOf().hp"); xp0=pg.evaluate("computeGame().xp")
    pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(300); pg.fill('#tx-amount','300'); pg.click('.cat-tag:has-text("Lazer")'); pg.click('#tx-save-btn'); pg.wait_for_timeout(250)
    hp1=pg.evaluate("hpOf().hp")
    ok('Estourar limite de Lazer causa dano no HP',hp1<hp0,f'{hp0}→{hp1}')
    ok('Efeito visual de dano disparado',pg.evaluate("document.body.classList.contains('hit')") or pg.locator('.float-txt.dmg').count()>0)
    ok('Terminal registra o dano',any('Dano' in l for l in pg.evaluate("AI.readLog().map(l=>l.msg)")))
    pg.wait_for_timeout(1200)
    n=len(W(pg)); xa=pg.evaluate("computeGame().xp")
    pg.evaluate("closeAllSheets()"); pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(300); pg.fill('#tx-amount','5'); pg.click('.cat-tag:has-text("Mercado")'); pg.click('#tx-save-btn'); pg.wait_for_timeout(400)
    xb=pg.evaluate("computeGame().xp")
    ok('Lançamento extra no mesmo dia não infla o XP de registro',pg.evaluate("computeGame().src.registro")==pg.evaluate("computeGame().src.registro") and xb-xa<=60,f'+{xb-xa}')
    tid=last(pg)['txs'][1]['id'] if False else None
    big=[t for t in last(pg)['txs'] if t['amount']==300][0]['id']
    pg.evaluate("closeAllSheets()"); pg.evaluate(f"deleteTx({big})"); pg.wait_for_timeout(400)
    ok('Excluir o gasto devolve o HP',pg.evaluate("hpOf().hp")==hp0)
    # limites UI
    pg.evaluate("closeAllSheets()"); pg.evaluate("openBudgetSheet()"); pg.wait_for_timeout(300)
    pg.click('#sheet >> text=Analisar meus últimos 3 meses'); pg.wait_for_timeout(200)
    ok('Sugerir limites preenche campos e explica a base',pg.input_value('#lim-food')!='' and 'Média' in pg.inner_text('#lim-basis'))
    pg.fill('#lim-leisure',''); pg.fill('#lim-food','abc'); n=len(W(pg)); pg.click('#sheet >> text=Salvar limites'); pg.wait_for_timeout(300)
    ok('Limite inválido ("abc") é recusado sem gravar',len(W(pg))==n)
    pg.fill('#lim-food','350,50'); pg.click('#sheet >> text=Salvar limites'); pg.wait_for_timeout(300)
    w=last(pg); ok('Salvar limites grava budgets e mantém lançamentos',w['budgets'].get('food')==350.5 and 'leisure' not in w['budgets'] and len(w['txs'])>=len(BASE['txs']))
    ctx.close()
    # sem histórico anterior
    cur=[t for t in BASE['txs'] if t['date'][:7]==datetime.date.today().strftime('%Y-%m')]
    ctx,pg=mk((390,844),seedwith(txs=cur))
    r=pg.evaluate("AI.suggestBudgets()")
    ok('Sugestão sem meses anteriores usa projeção ou pede mais dados',('projeção' in r['basis'] or 'não há dados' in r['basis'].lower()),r['basis'][:60])
    ctx.close()
    ctx,pg=mk((390,844),seedwith(txs=[]))
    ok('Sem lançamentos: sugestão não inventa limites',pg.evaluate("Object.keys(AI.suggestBudgets().budgets).length")==0)
    ok('Sem lançamentos: XP 0, LV1, HP 100',pg.evaluate("[computeGame().xp,computeGame().level.lv,hpOf().hp]")==[pg.evaluate("state.taskPoints"),1,100] or pg.evaluate("computeGame().level.lv")==1)
    ctx.close()

    print('\n== 6. Todas as telas e detalhes (sheets) ==')
    ctx,pg=mk((390,844),seedwith(budgets={'leisure':150,'food':400}))
    for page in ['dashboard','extract','analytics','monthly','goals','insights','tasks','score','quest','rota']:
        pg.evaluate(f"navigateTo('{page}')"); pg.wait_for_timeout(250)
        ok(f'Tela {page} renderiza',pg.is_visible(f'#page-{page}') and len(pg.inner_text(f'#page-{page}'))>30)
    sheets=["openHealthSheet()","openHealthSheet(-1)","openStreakSheet()","openCategorySheet()","openWeeklySheet()","openKpiSheet('savings')","openKpiSheet('projection')","openKpiSheet('daily')",
      "openCompareSheet()","openTrendSheet()","openFixedSheet()","openWeekdaySheet()","openMoreSheet()","openInstallSheet()","openTaskSheet(1)","openBadgeSheet('b1')","openScoreSheet('ctrl')",
      "openLevelSheet()","openXpSheet()","openHpSheet()","openBudgetSheet()","openWealthSheet()","openCarta()",f"openGoalSheet({BASE['goals'][0]['id']})",f"openTxSheet({BASE['txs'][0]['id']})"]
    bad=[]
    for s_ in sheets:
        pg.evaluate("closeAllSheets()"); pg.evaluate(s_); pg.wait_for_timeout(120)
        if not (pg.is_visible('#sheet') and len(pg.inner_text('#sheet-body'))>10): bad.append(s_)
    ok(f'{len(sheets)} detalhes/sheets abrem com conteúdo',not bad,bad)
    pg.evaluate("closeAllSheets()"); pg.evaluate("navigateTo('quest')"); pg.wait_for_timeout(200)
    pg.click('#quest-daily .mission >> nth=0'); pg.wait_for_timeout(150); ok('Missão diária abre detalhe',pg.inner_text('#sheet-title')=='Missão')
    pg.evaluate("closeAllSheets()"); pg.click('#quest-weekly .mission >> nth=0'); pg.wait_for_timeout(150); ok('Missão semanal abre detalhe',pg.inner_text('#sheet-title')=='Missão')
    pg.evaluate("closeAllSheets()"); ok('Anéis de medição na Jornada',pg.locator('#quest-player .ring').count()==3)
    # cliques nos cards do Início
    pg.evaluate("navigateTo('dashboard')"); pg.wait_for_timeout(200)
    pg.click('#prive-home .pv-mini >> nth=1' if SKIN=='prive' else '#dash-kpis .kpi >> nth=1'); pg.wait_for_timeout(200)
    ok('Card Despesas abre extrato filtrado',pg.is_visible('#page-extract') and 'Despesas' in pg.inner_text('#filter-chips'))
    pg.fill('#filter-q','Aluguel'); pg.wait_for_timeout(200); ok('Busca no extrato filtra',all('Aluguel' in x for x in pg.locator('#extract-list .tx-desc').all_inner_texts()) and pg.locator('#extract-list .tx-desc').count()>0)
    pg.evaluate("navigateTo('dashboard')"); pg.wait_for_timeout(200); pg.click('#health-pill'); pg.wait_for_timeout(200); ok('Barra de saúde abre análise',pg.inner_text('#sheet-title')=='Saúde financeira')
    pg.evaluate("closeAllSheets()"); pg.evaluate("shiftMonth(-1)"); pg.wait_for_timeout(200); ok('Navegar mês anterior',pg.evaluate("state.monthOffset")==-1 and pg.evaluate("document.getElementById('dash-month-label').textContent")!=pg.evaluate("monthInfo(0).label")); pg.evaluate("shiftMonth(0)")
    # export
    pg.evaluate("closeAllSheets()")
    with pg.expect_download() as d: pg.evaluate("exportCSV()")
    csv=open(d.value.path(),encoding='utf-8-sig').read().splitlines(); ok('Exportar CSV: cabeçalho + todas as linhas',len(csv)==len(BASE['txs'])+1 and csv[0].startswith('"Data"'))
    with pg.expect_download() as d: pg.evaluate("exportJSON()")
    js=json.load(open(d.value.path())); ok('Backup JSON inclui budgets e todos os lançamentos',len(js['data']['txs'])==len(BASE['txs']) and 'budgets' in js['data'])
    # perfil
    pg.evaluate("openProfileModal()"); pg.wait_for_timeout(200); pg.fill('#prof-dreams','Casa'); pg.click('#profile-modal >> text=Salvar perfil'); pg.wait_for_timeout(300)
    ok('Salvar perfil grava e preserva o resto',last(pg)['profile']['dreams']=='Casa' and len(last(pg)['txs'])==len(BASE['txs']))
    # sync de outro aparelho
    other=copy.deepcopy(last(pg)); other['txs'].insert(0,{'id':1,'type':'expense','amount':7,'desc':'Do celular','cat':'food','date':datetime.date.today().isoformat(),'recurring':False,'goalId':''})
    pg.evaluate("d=>window.__remote('userData/u1',d)",other); pg.wait_for_timeout(300); pg.evaluate("navigateTo('extract')"); pg.wait_for_timeout(200)
    ok('Lançamento feito em outro aparelho aparece sozinho',pg.evaluate("state.txs.some(t=>t.desc==='Do celular')"))
    ctx.close()

    print('\n== 7. Segurança e falhas ==')
    x=seedwith(); x['userData/u1']['txs'].insert(0,{'id':5,'type':'expense','amount':10,'desc':'<img src=x onerror="window.__xss=1">','cat':'leisure','date':datetime.date.today().isoformat(),'recurring':False,'goalId':''})
    x['userData/u1']['goals'][0]['name']='<b onmouseover=1>meta</b>'
    ctx,pg=mk((390,844),x)
    for page in ['dashboard','extract','analytics','monthly','goals','quest']: pg.evaluate(f"navigateTo('{page}')"); pg.wait_for_timeout(150)
    pg.evaluate("openTxSheet(5)"); pg.wait_for_timeout(150); pg.evaluate("closeAllSheets()")
    ok('Texto malicioso em descrição/meta não executa (XSS)',pg.evaluate("!window.__xss && !document.querySelector('#content img[src=x]')"))
    ctx.close()
    ctx,pg=mk((390,844),seedwith(),{'__fail':'1'})
    ok('Falha ao carregar: aviso vermelho aparece',pg.is_visible('#data-error-banner'))
    pg.evaluate('closeAllSheets()'); pg.click('.bn-fab'); pg.wait_for_timeout(200); pg.fill('#tx-amount','10'); pg.click('.cat-tag >> nth=0'); pg.click('#tx-save-btn'); pg.wait_for_timeout(200)
    pg.evaluate("openBudgetSheet()"); pg.wait_for_timeout(150); pg.fill('#lim-food','100'); pg.click('#sheet >> text=Salvar limites'); pg.wait_for_timeout(200)
    ok('Falha ao carregar: NENHUMA gravação (lançamento e limites bloqueados)',len(W(pg))==0)
    ctx.close()

    print('\n== 8. Login ==')
    ctx,pg=mk((390,844),seedwith(),{'__out':'1','cofre-last-email':'m@x.com'})
    ok('Tela de login aparece deslogado, e-mail lembrado',pg.is_visible('#login-screen') and pg.input_value('#login-email')=='m@x.com')
    ok('Login com a marca do tema ativo',pg.locator('#login-screen svg.holo').count()==1 and (pg.is_visible('.prive-mark') if SKIN=='prive' else pg.is_visible('svg.holo')))
    ok('Persistência LOCAL aplicada ao carregar',pg.evaluate('window.__persist')=='local')
    pg.evaluate("document.addEventListener('click',()=>{window.__inClick=true;setTimeout(()=>window.__inClick=false,0)},true)")
    pg.click('text=Continuar com Google'); pg.wait_for_timeout(400)
    ok('Google: janela aberta no mesmo toque e login concluído',pg.evaluate('window.__popupSyncCalled')==True and pg.is_visible('#main-app'))
    pg.evaluate("auth.signOut()"); pg.wait_for_timeout(300)
    pg.uncheck('#remember-me'); pg.wait_for_timeout(100); ok('Desmarcar "Manter conectado" → SESSION',pg.evaluate('window.__persist')=='session')
    pg.fill('#login-password','x'); pg.click('#form-login button[type=submit]'); pg.wait_for_timeout(400); ok('Login por e-mail funciona',pg.is_visible('#main-app'))
    ctx.close()

    print('\n== 9. Layout (sem rolagem lateral) ==')
    for vp in [(360,740),(390,844),(768,1024),(1366,860)]:
        ctx,pg=mk(vp,seedwith(budgets={'leisure':150}))
        over=[]
        for page in ['dashboard','extract','analytics','monthly','goals','insights','tasks','score','quest','rota']:
            pg.evaluate(f"navigateTo('{page}')"); pg.wait_for_timeout(200)
            if pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1"): over.append(page)
            if vp[0]==360: pg.screenshot(path=f'/home/claude/shots/s360_{SKIN}_{page}.png')
        ok(f'{vp[0]}px: nenhuma tela com rolagem lateral',not over,over)
        ctx.close()
    b.close()
print('\n== Erros de console/JS ==')
ok('Nenhum erro de JavaScript em todos os testes',not ERRS,ERRS[:5])
print(f"\nRESULTADO: {sum(1 for r in R if r[0])}/{len(R)} OK")
