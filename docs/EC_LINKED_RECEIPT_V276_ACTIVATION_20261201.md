# V276 R2 — ativação e prova WhatsApp, 01/12/2026 (São Paulo)

Projeto: VITALISMEN_EC oficial. Horários UTC de 02/12 ainda correspondem a 01/12
no horário do operador. Escopo: diagnóstico plusmen.shop/tex e reparo do canal
WhatsApp/recibos, preservando funis comerciais, pedidos e históricos.

## Fonte e autoridade

- Commit funcional ativo: `803b02431610e096aea85ab0470616b30c5f6a11`.
- Árvore: `92b961201e4c11cbf21f6095423fa66768ef5216`.
- Release: `/opt/vitalismen-automacao/releases/20261202T001500Z_production-20261202-803b024`.
- Antecessor preservado: V275, `94b1aabccff6c523fc12e34c61cd54c6f7f4dbe5`.
- Autoridade: `/var/lib/vitalismen-deploy/ec-linked-receipt-v276-r2/`.
- Engine/helper: `/usr/local/lib/vitalismen-deploy/ec-linked-receipt-v276-{sealed,profile}-r2.mjs`.
- Backup privado: `/opt/vitalismen-automacao/backups/ec-linked-receipt-v276-20261201T235000Z/`.

R1 foi somente candidata. O teste com Query lazy revelou a perda de contexto na
execução adiada; foi corrigida antes de publicar R2. R1 está `SUPERSEDED` e nunca
foi ativada. Nenhum guard histórico foi desabilitado ou teve hash trocado para
aceitar arquivo modificado. R2 é um novo sucessor selado de V275.

## Qualificação

As etapas 0–7 do `senior:check` concluíram na primeira execução, que atingiu o
limite de tempo durante o lote principal. As etapas restantes foram retomadas em
namespace de rede isolada e perfil fixture selado, todas com exit 0:

- Lote principal: 482 aprovados, 0 falhas.
- Lote final V140: 22 aprovados, 0 falhas.
- Demais guards da cadeia: aprovados.

Essa bateria ampla foi executada na candidata de compatibilidade R1. Para R2,
foram comparados os hashes de todo o payload: somente documentação, preload,
consulta de recibos e teste dirigido diferem. A fonte de conexão e os demais
arquivos comerciais são idênticos. A candidata FINAL R2 passou separadamente nos
12 testes dirigidos, incluindo execução lazy da consulta, e no guard de micro
camada de produtos, sob seu próprio preload selado e rede isolada.

Uma prova local adicional com a Query REAL do Mongoose, collection substituída
por sink guardado e nenhuma conexão ao banco, reproduziu a falha R1 e passou R2.
Não se afirma que o `senior:check` inteiro foi repetido no commit R2.

Provas/hash comparisons e resultados estão no diretório da autoridade R2;
`qualification-proof.json` identifica também a origem da bateria herdada.

## Reparo do vínculo e evidência real

A sessão antiga aceitava textos que o operador confirmou ilegíveis no QA. O
processo EC foi parado antes de preservar sua autenticação, um novo QR foi
gerado e o operador pareou a MESMA conta. O status confirmou:

- Canal público/conta: `553171862958`.
- Sessão técnica histórica: `5531971862958`.
- Estado conectado, pronto, uma sessão.

O operador confirmou que o teste 03 apareceu legível após esse pareamento. Uma
nova entrada `Ola` do QA foi registrada como mensagem recebida após o pareamento.
Depois de ativar R2, o teste 04 teve:

- Provider ID: `3EB0CBD33EB7E75BA0E8B0`.
- Registro: `manual_1796171070137_5fdab5f2`.
- `deliveryStatus=read`, `providerStatus=read`, `ack=3`.
- `readAt=2026-12-02T00:24:33.079Z`.
- Legibilidade confirmada pelo operador.
- Mesmo recibo presente em consulta posterior, sem alterar timestamps gerais.

`TEX FINAL OK` foi confirmado no chat do Codex. Não foi inventada uma mensagem
WhatsApp com esse conteúdo; a entrada real observada no canal foi `Ola`.

## Processo e persistência

`current`, `pm_cwd`, `pm_exec_path` e cwd real do PID foram conferidos no release
R2; PM2 online. Health local e público online, WhatsApp conectado. `pm2 save`
concluído. Site, painel e health públicos HTTP 200. O painel aberto foi
recarregado após o reinício, recuperou o login e os contadores/histórico.

A autenticação nova também foi copiada para backup. Rollback de código deve
preservar o vínculo novo; não restaurar automaticamente a autenticação antiga
que produziu mensagens ilegíveis. Nenhum cliente real recebeu teste ou reenvio.

## Limites

A prova valida o canal renovado e a persistência real de recibos no QA. Não
recupera automaticamente mensagens antigas, comprova compra ou demonstra a
causa comercial da queda de vendas. Não houve alteração de VSL, preço, CTA,
Meta/CAPI, Dropi ou campanha. A adaptação ao México continua como projeto próprio:
o contrato atual autoriza clientes EC e o QA, não telefones mexicanos +52.
