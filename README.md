# Cofre.AI (Otimiza.AI)

App de controle financeiro pessoal. Produção: https://otimizaai-b0ed2.web.app/

- `public/`: app em produção (`index.html`, `app.js`, `style.css`) (Firebase Auth + Firestore, documento `userData/{uid}`).
- `legacy/finn-v1.html`: versão antiga de arquivo único (localStorage), mantida só como histórico.

## Publicar
```bash
npm i -g firebase-tools   # uma vez
firebase login            # uma vez
firebase deploy --only hosting
```
Só a pasta `public/` é publicada. O deploy de hosting só troca os arquivos do site. Não mexe no Firestore (seus dados).

## Changelog — dez/2026
- **Proteção contra perda de dados:** se a leitura da nuvem falhasse (rede instável), o app ficava vazio e o próximo lançamento apagava o histórico inteiro. Agora as gravações ficam bloqueadas até os dados carregarem, e aparece um aviso.
- **Sincronização em tempo real** (`onSnapshot`): celular e computador ficam iguais, e um aparelho desatualizado não sobrescreve lançamentos feitos no outro.
- Erros ao salvar aparecem na tela (antes falhavam em silêncio). A tela não trava esperando a rede.
- Datas em horário local (antes UTC: lançamentos após 22h em Noronha caíam no dia seguinte e quebravam o streak).
- Excluir uma receita vinculada a uma meta agora retira o valor da meta.
- Insights adicionado ao menu do celular (antes só dava para abrir no computador).
- Exportação: extrato em CSV (abre no Excel) e backup completo em JSON, em Perfil → Meus Dados.
- Escape de HTML em descrições, metas e perfil; proteção contra divisão por zero nas metas; score com a mesma regra na tela e no cálculo.

## v2 — dez/2026 (branch feat/v2-mobile)
- Interface nova, pensada primeiro para o celular: menu inferior (Início, Extrato, +, Análises, Mais) e menu lateral recolhível no desktop.
- Tudo é clicável: cards, categorias, lançamentos, metas, tarefas, conquistas e score abrem detalhes.
- Barra de saúde clicável: análise com Fato / Cálculo / Leitura / Recomendação.
- Análises: comparação com o mesmo período do mês anterior, projeção do mês (inclui fixos ainda não lançados), fixo × variável, dias da semana, maiores despesas, recomendações.
- Editar e duplicar lançamentos; ajuste e plano mensal das metas.
- Login: "Manter conectado", e-mail lembrado, "Esqueci a senha", tela de carregamento (sem piscar o login), instalável na tela inicial (PWA).
- Formato dos dados no Firestore inalterado.

## Jornada Cyberpunk — dez/2026 (branch feat/game)
- `public/gameEngine.js`: XP (+25/dia × combo até ×2, +100 aporte em meta, missões, meses, metas), ranks 1–10 (Recruta Financeiro → Magnata Cyber), HP mensal com dano por limite estourado e recarga semanal, efeitos (XP flutuante, glitch de dano, level up com impacto projetado). Tudo derivado dos lançamentos.
- `public/aiAdvisor.js`: IA tática local — missões diárias/semanais a partir do histórico (Modo Furtivo, Recarga de Escudo…), sugestão de limites pela média de até 3 meses, log do terminal (só no aparelho).
- `public/cyberpunk-hud.css`: tema do app inteiro (#05080f, ciano/magenta/verde ácido, chanfros, grade, HUD).
- Dado novo no Firestore: `userData/{uid}.budgets = { categoria: limiteMensal }`. XP/nível/HP/streak NÃO são gravados.

## Cofre Privé — dez/2026 (branch feat/prive)
- Dois modelos alternáveis em 1 clique (botão ◐ no topo e no login): Privé (private bank) e Cyberpunk. Escolha salva no aparelho.
- `public/prive.js` + `public/theme-prive.css`: patrimônio líquido, marcos até o destino final (padrão R$ 1 milhão investido), rota com simulação mês a mês (dívida → reserva → investimento com juros compostos), controle deslizante de aporte, Carta do dia, modo discreto (olho esconde valores).
- Dado novo no Firestore: `userData/{uid}.wealth` (dívida, reserva, investido, metas, taxa real, prazo).
- Testes: `SKIN=cyber|prive python3 tests/suite.py` (76 cada) e `python3 tests/prive_suite.py` (26).
