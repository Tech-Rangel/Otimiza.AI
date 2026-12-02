# Otimiza.AI

Controle financeiro pessoal em um único arquivo HTML (`index.html`; `Otimiza.html` é cópia idêntica).

## Onde ficam os dados
Somente no `localStorage` do navegador, nas chaves `finn_users`, `finn_session` e `finn_<email>_data`.
Use a página **Backup** para exportar/importar um `.json` regularmente.

## Changelog v1.1 (dez/2026)
- **Correção crítica:** erro de sintaxe em `renderTasks` (`${t.done?'done'}`) impedia o script principal de rodar.
- Bloco Firebase removido: nunca executava (imports sem import map, funções não importadas, app inicializado 2x).
- Datas em horário local (antes UTC: lançamentos após 22h em Noronha caíam no dia seguinte e quebravam o streak).
- Navegação inferior no mobile (antes, abaixo de 768px, só o Dashboard era acessível).
- Página Backup (exportar/importar JSON, com backup automático antes de importar).
- Botão "+ Aporte" nas metas (antes não havia como atualizar o valor guardado).
- Proteção: se os dados salvos estiverem ilegíveis, o app não grava por cima.
- Escape de HTML em descrições/nome de metas; senhas com acento não quebram mais o cadastro.
- Score: tela e cálculo usam a mesma regra para "Metas".

## Próximos passos sugeridos
- Sincronização em nuvem só com Firebase Auth + regras do Firestore por usuário (dados financeiros não podem ficar abertos por e-mail).
- Edição de transações; tarefas diárias que reiniciam a cada dia.
