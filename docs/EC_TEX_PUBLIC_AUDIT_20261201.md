# Tex Ultra EC — auditoria pública e WhatsApp, 01/12/2026

Projeto exclusivo: VITALISMEN_EC. Origem solicitada: https://plusmen.shop/tex.
Inspeção HTTP, código público, estado do processo e consultas somente leitura ao
histórico. Não foi realizada compra, envio Dropi, disparo Meta ou reenvio a clientes.

## Site e VSL

- HTTP 200 no perfil móvel e no desktop. O desktop recebe a página informativa
  VerdeVibe; a experiência de vendas com VSL foi observada no HTML móvel.
- Player móvel: `6aafe87d665f0c5b457748ad`.
- Configuração pública do player: pitch/CTA em 2257 segundos (37:37), turbo 1,2×.
  Isso é configuração inspecionada, não uma sessão completa assistida.
- Botão `preco_89`: script público abre o número `553171862958` com
  `Hola, quiero el tratamiento Tex Ultra.` e a referência de atribuição válida
  quando disponível. Há tentativa de abrir o aplicativo e fallback para wa.me.
- O chat adicional se identifica como Tex Ultra Ecuador e solicita WhatsApp do
  Equador. O backend e o funil dependem de cidades, províncias e logística EC.

## WhatsApp e evidência dos prints

- Release observado inicialmente: V275, commit `94b1aab`, no Hostinger oficial.
- Health conectado e pronto, uma sessão. Transporte `baileys_text` (dispositivo
  vinculado). Esses sinais não comprovam entrega ou legibilidade.
- Flags Tex Ultra, camada inicial e respostas automáticas habilitadas.
- Contato do print 1, final 8914: produto Vit Power, modo humano. A mensagem nova
  `hola` tem `request_failed`, sem provider message ID. Não foi reenviada.
  O log registra `ec_channel_session_or_owner_mismatch` após marcador de conexão
  desconectada; portanto o transporte foi bloqueado antes de obter aceite.
- Contato do print 2, final 6876: modo humano. Mensagem nova aceita com ID do
  provedor, sem confirmação persistida de entrega/leitura. Não foi reenviada.
- Falha reproduzida nos logs: `ec_bot_core_mongo_write_blocked:messages.updateMany`
  nos callbacks de recibos. A V276 corrige o escopo dessa atualização somente.
- Erros criptográficos também existem, mas não foram atribuídos aos dois contatos
  sem correlação. O operador confirmou que a NOVA mensagem QA ao final 8637
  apareceu como `Aguardando mensagem`; portanto há falha real de legibilidade,
  além do problema de persistência de recibos.
- QA enviado uma única vez em 01/12: ID `3EB0304DADE2C3F7DA4ADD`, registro
  `manual_1796168327103_4fa5e6e3`. Não equivale a entrega validada.
- Após o operador abrir o aparelho principal, duas entradas novas `Ola` do QA
  chegaram legíveis ao painel às 23:54 UTC. Foi enviado um segundo texto distinto,
  `Validacion EC 02`, ID `3EB0CEFD01646CA3FC3183`; o operador confirmou que
  continuava aparecendo como mensagem aguardando.
- O operador confirmou que o segundo texto também ficou ilegível. Foi preservada
  a autenticação antiga e preparado novo pareamento da mesma conta. O servidor
  confirmou `connected`, `isReady=true`, `ownPhoneDigits=553171862958`. O texto
  novo `Validacion EC 03`, ID `3EB057286291A01B616816`, foi aceito e o operador
  confirmou que apareceu legível após o novo pareamento.
- Após publicação R2, `Validacion FINAL EC 04`, ID `3EB0CBD33EB7E75BA0E8B0`, ficou
  legível segundo o operador. Recibo real persistido: `ack=3`, `deliveryStatus=read`,
  `providerStatus=read`, `readAt=2026-12-02T00:24:33.079Z` (01/12, 21:24 em São Paulo).
  O mesmo resultado permaneceu em consulta nova. Nenhum recibo foi fabricado.
- A nova entrada `Ola`, ID `AC30BC0DB6EC59A6DD2DBF209CB5A003`, chegou após o
  pareamento às 00:21:38 UTC de 02/12 (01/12, 21:21 em São Paulo). A confirmação
  `TEX FINAL OK` foi recebida neste chat; não foi atribuída falsamente ao WhatsApp.

## Encaminhamento e atendimento humano

O código preserva a origem Tex Ultra. Na primeira entrada elegível, a camada
inicial prevê saudação, áudio, prova, frasco e oferta. Perguntas que interrompem
a sequência podem pausar a cadência e solicitar atendimento humano. Um contato
em controle manual de atendente não deve reiniciar o bot automaticamente.
A habilitação dessas rotas não substitui um teste ponta a ponta com mensagem
legível e resposta recebida. O QA está em modo manual após o envio controlado.

## México

O site atual não está pronto para apenas trocar o país do anúncio. Exige entrada
MX separada, telefone +52 e endereços mexicanos, oferta/moeda e logística locais,
estoque, atendimento e revisão da VSL. Não foi validada a documentação do produto.
Se classificado como suplemento, a COFEPRIS exige análise da publicidade e dos
requisitos de importação/comercialização; não se pode presumir aprovação da VSL
equatoriana no México.

Fontes primárias consultadas:
- https://faq.whatsapp.com/3398056720476987/?locale=en_US
- https://www.gob.mx/cofepris/acciones-y-programas/marco-juridico-para-suplementos-alimenticios
- https://www.gob.mx/public/tramites/detalleTramite.xhtml?homoclave=COFEPRIS-01-002

## Validação concluída e limites

1. V276 R2 ativa: commit `803b02431610e096aea85ab0470616b30c5f6a11`. Identidade real
   do PM2, symlink e processo conferida; health online, uma sessão conectada.
2. Nova autenticação pareada com o mesmo número oficial, com backup da anterior.
3. Texto novo legível confirmado pelo operador, entrada recebida no painel e
   recibo de leitura real persistido após consulta nova.
4. Site móvel, painel e health públicos responderam HTTP 200 após a manutenção.
   O painel foi recarregado, recuperou o login e voltou a mostrar conexão ativa
   e os contadores/histórico anteriores.

Não foi assistida uma sessão completa até o CTA de 37:37 nem realizada compra
comercial. A cadência inicial e os caminhos comerciais foram examinados em código
e testes; os contatos dos prints continuam sob controle humano. Mensagens antigas
com resultado incerto não foram reenviadas nem marcadas artificialmente como lidas.

Detalhes da publicação: `EC_LINKED_RECEIPT_V276_ACTIVATION_20261201.md`.

Sem dados de campanha e retenção, esta auditoria não demonstra que a queda das
vendas tenha sido causada por desgaste da VSL.
