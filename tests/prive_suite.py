import json, copy, datetime
from playwright.sync_api import sync_playwright
mock=open('tests/fbmock.js').read(); chart=open('/home/claude/vendor/node_modules/chart.js/dist/chart.umd.js').read()
BASE=json.load(open('tests/seed.json'))['userData/u1']
R=[]; ERRS=[]
def ok(n,c,i=''): R.append(bool(c)); print(('OK   ' if c else 'FALHOU ')+n+(' — '+str(i) if i and not c else ''))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def mk(seed,extra={},vp=(390,844)):
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2)
        ctx.route('https://www.gstatic.com/**',lambda r:r.fulfill(body=mock if 'app-compat' in r.request.url else '',content_type='application/javascript'))
        ctx.route('https://cdn.jsdelivr.net/**',lambda r:r.fulfill(body=chart,content_type='application/javascript'))
        ctx.route('https://fonts.**/**',lambda r:r.fulfill(body='',content_type='text/css'))
        pg=ctx.new_page(); pg.on('pageerror',lambda e:ERRS.append(str(e))); pg.on('console',lambda m: ERRS.append(m.text) if m.type=='error' and 'vibrate' not in m.text and 'Error loading data' not in m.text else None); pg.on('dialog',lambda d:d.accept())
        pg.goto('file:///home/claude/otimiza.ai/public/index.html')
        pg.evaluate("([s,o])=>{localStorage.clear();localStorage.setItem('__seed',JSON.stringify(s));for(const k in o)localStorage.setItem(k,o[k])}",[seed,extra]); pg.reload(); pg.wait_for_timeout(1200)
        pg.evaluate("closeAllSheets()"); return ctx,pg
    seed={'userData/u1':copy.deepcopy(BASE)}
    ctx,pg=mk(seed)
    ok('Começa no Cyberpunk por padrão',not pg.evaluate("isPrive()"))
    pg.click('.topbar .skin-btn'); pg.wait_for_timeout(400)
    ok('1 clique: muda para Privé',pg.evaluate("isPrive()") and pg.is_visible('#prive-home') and not pg.is_visible('#game-player'))
    ok('Escolha lembrada no aparelho',pg.evaluate("localStorage.getItem('cofre-skin')")=='prive')
    ok('Mudar de tema não grava nada no banco',len(pg.evaluate('window.__writes'))==0)
    ok('Sem posição: convite para configurar',('Registre sua posição' in pg.inner_text('#prive-home')))
    pg.screenshot(path='/home/claude/shots/pv_0_vazio.png')
    pg.evaluate("openWealthSheet()"); pg.wait_for_timeout(300)
    pg.fill('#w-debt','3.300'); pg.fill('#w-reserve','15.780'); pg.fill('#w-invested','0'); pg.fill('#w-ft','1.000.000'); pg.fill('#w-rate','5'); pg.fill('#w-date','2040-12')
    pg.click('#sheet >> text=Salvar posição'); pg.wait_for_timeout(500)
    w=pg.evaluate('window.__writes')[-1]
    ok('Posição gravada (dívida 3.300 → 3300, destino 1.000.000)',w['wealth']['debt']==3300 and w['wealth']['finalTarget']==1000000 and w['wealth']['reserve']==15780)
    ok('Gravar posição preserva lançamentos, metas, limites e perfil',w['txs']==BASE['txs'] and w['goals']==BASE['goals'] and w['profile']==BASE['profile'])
    pg.wait_for_timeout(1200)
    ok('Patrimônio líquido = 15.780 − 3.300 = 12.480',pg.inner_text('#pv-net').strip()=='R$ 12.480',pg.inner_text('#pv-net'))
    ok('Próximo marco é Dívida zero',"Dívida zero" in pg.inner_text('.pv-hero'))
    ok('4 marcos na rota (até 1 milhão)',pg.locator('#prive-home .pv-mile').count()==4)
    pg.screenshot(path='/home/claude/shots/pv_1_inicio.png',full_page=True)
    # simulação
    r=pg.evaluate("(()=>{const w={...wealthDefaults(),debt:0,reserve:50000,invested:0,rate:0,reserveTarget:50000,investTarget:100000,finalTarget:1000000};return simulate(w,10000).final})()")
    ok('Simulação sem juros: 1 milhão a R$ 10 mil/mês = 100 meses',r==100,r)
    r2=pg.evaluate("(()=>{const w={...wealthDefaults(),debt:0,reserve:50000,invested:0,rate:6,finalTarget:1000000};return simulate(w,10000).final})()")
    ok('Com 6% a.a. chega antes (juros compostos)',r2<100,r2)
    r3=pg.evaluate("(()=>{const w={...wealthDefaults(),debt:1000,reserve:0,invested:0,rate:5};return simulate(w,500)})()")
    ok('Ordem: quita dívida (mês 2) antes da reserva',r3['debt']==2 and r3['reserve']>2,r3)
    ok('Ritmo negativo: sem previsão (não inventa data)',pg.evaluate("simulate({...wealthDefaults(),debt:100},-50).final")==None)
    n=pg.evaluate("(()=>{const w={...wealthDefaults(),debt:0,reserve:50000,invested:0,rate:0};return Math.round(neededFor(w,100))})()")
    ok('Aporte necessário: 1 milhão em 100 meses sem juros ≈ R$ 10 mil',abs(n-10000)<=5,n)
    # rota interativa
    pg.evaluate("navigateTo('rota')"); pg.wait_for_timeout(400)
    before=pg.inner_text('#rota-final')
    pg.evaluate("(()=>{const r=$('rota-range');r.value=1000;r.dispatchEvent(new Event('input'))})()"); pg.wait_for_timeout(200)
    after=pg.inner_text('#rota-final')
    ok('Deslizar o controle recalcula a chegada ao vivo',before!=after and ('mais cedo' in pg.inner_text('#rota-gain') or 'passa a ter data' in pg.inner_text('#rota-gain')),(before,after,pg.inner_text('#rota-gain')))
    pg.screenshot(path='/home/claude/shots/pv_2_rota.png',full_page=True)
    # carta
    pg.evaluate("navigateTo('dashboard')"); pg.wait_for_timeout(300); pg.click('.pv-letter'); pg.wait_for_timeout(300)
    t=pg.inner_text('#sheet-body')
    ok('Carta abre com posição, mudança, risco e decisão',all(k in t for k in ['POSIÇÃO','O QUE MUDOU','O RISCO','A DECISÃO DE HOJE']))
    pg.screenshot(path='/home/claude/shots/pv_3_carta.png'); pg.evaluate("closeAllSheets()")
    # privacidade
    pg.click('.topbar .eye-btn'); pg.wait_for_timeout(300)
    ok('Olho: esconde os valores',pg.evaluate("document.body.classList.contains('privacy') && getComputedStyle(document.getElementById('pv-net')).filter.includes('blur')"))
    pg.screenshot(path='/home/claude/shots/pv_4_discreto.png')
    pg.click('.topbar .eye-btn'); pg.wait_for_timeout(200); ok('Olho: mostra de novo',not pg.evaluate("document.body.classList.contains('privacy')"))
    # volta
    pg.click('.topbar .skin-btn'); pg.wait_for_timeout(300)
    ok('1 clique: volta ao Cyberpunk com o jogo',not pg.evaluate("isPrive()") and pg.is_visible('#game-player'))
    ok('Tela A meta também funciona no Cyberpunk',(pg.evaluate("navigateTo('rota')") or True) and pg.locator('#rota-range').count()==1)
    ctx.close()
    # carregar já em Privé, sem piscar
    ctx,pg=mk(seed,{'cofre-skin':'prive'})
    ok('Abre direto no Privé quando escolhido',pg.evaluate("document.body.classList.contains('theme-prive')"))
    ctx.close()
    ctx,pg=mk(seed,{'__out':'1'})
    pg.click('.login-skin',timeout=3000); pg.wait_for_timeout(300)
    ok('Login Cyberpunk: botão ◐ recebe o toque de verdade',pg.evaluate("isPrive()"))
    pg.click('.login-skin',timeout=3000); pg.wait_for_timeout(300)
    ok('Login Privé: botão ◐ recebe o toque de verdade',not pg.evaluate("isPrive()"))
    ctx.close()
    ctx,pg=mk(seed,{'cofre-skin':'prive','__out':'1'})
    ok('Login no Privé mostra a marca do cofre',pg.is_visible('.prive-mark') and not pg.is_visible('svg.holo'))
    pg.screenshot(path='/home/claude/shots/pv_5_login.png'); ctx.close()
    # documento com wealth inválido
    bad=copy.deepcopy(seed); bad['userData/u1']['wealth']=[1]
    ctx,pg=mk(bad,{'cofre-skin':'prive'}); ok('"wealth" inválido é ignorado sem quebrar',pg.evaluate("state.wealth")==None and pg.is_visible('#prive-home')); ctx.close()
    # falha de carga: não grava posição
    ctx,pg=mk(seed,{'cofre-skin':'prive','__fail':'1'}); pg.evaluate("openWealthSheet()"); pg.wait_for_timeout(200); pg.fill('#w-debt','1'); pg.click('#sheet >> text=Salvar posição'); pg.wait_for_timeout(200)
    ok('Falha ao carregar: posição NÃO é gravada',len(pg.evaluate('window.__writes'))==0); ctx.close()
    b.close()
ok('Nenhum erro de JavaScript',not ERRS,ERRS[:4])
print(f'RESULTADO PRIVÉ: {sum(R)}/{len(R)} OK')
