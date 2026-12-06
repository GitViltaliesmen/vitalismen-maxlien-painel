# Arquivos oficiais e fonte de verdade

## Microcamada V40 — fila interna de relacionamento EC (2026-08-22)

- Contrato: `docs/EC_ENGAGEMENT_INTERNAL_BUCKET_FREEZE_V40_20260822.md`.
- Estado e memória únicos: `src/models/ContactState.js`.
- Classificador determinístico: `src/services/ecConversationBucketService.js`.
- Resposta local somente após inbound: `src/services/ecEngagementReplyService.js`.
- Entrada oficial Z-API: `src/routes/zapi.js`.
- API/painel oficial: `src/routes/whatsapp.js` e `public/qr.html`.
- Auditoria sem escrita: `scripts/audit-ec-engagement-readonly.mjs`.
- Guard: `scripts/guard-ec-engagement-v40.mjs`.
- Testes: `tests/ec-engagement-buckets-v40.test.mjs`.
- Não existe arquivo, processo, banco ou integração com o projeto externo de
  aquecimento; o rótulo `AQUECIMENTO` é apenas uma fila visual do painel oficial.
- Nenhuma migração em massa ou mensagem real faz parte da implementação/teste.

Regra geral: antes de mexer em qualquer fluxo, primeiro localizar, ler e confirmar o arquivo oficial. Copias temporarias servem apenas para comparar ou preparar patch, nunca como fonte final.

## Regra obrigatoria

1. Identificar o ambiente oficial do fluxo.
2. Ler o arquivo oficial atual.
3. Se estiver no VPS, fazer backup antes de substituir.
4. Aplicar alteracao pequena.
5. Validar no endpoint/URL oficial.
6. Registrar resultado.

## VPS

- Host: `root@maxlien.shop`
- Chave: `~/.ssh/vps_auditoria_codex`
- O VPS tem prioridade sobre qualquer copia local quando o assunto for site, VSL, checkout, painel online e arquivos em producao.

## Mapa atual

### VSL / checkout Equador

- URL oficial: `https://maxlien.shop/m/`
- QA com formulario aberto: `https://maxlien.shop/m/?showForm=1`
- Arquivo oficial no VPS: `/var/www/ec.maxlien.shop/m/index.html`
- JSON publico de mensagens CTA: `/var/www/ec.maxlien.shop/cta-vit-power-messages.json`
- Copia local de preparacao: `.codex-tmp/vps-vsl/maxlien-m-index.html`
- Ultimo backup conhecido antes do ajuste de mensagens CTA:
  - `/root/codex_deploy_backups/maxlien-m-index-before-cta-messages-20260506-030628.html`
- Ultimo ajuste oficial:
  - 2026-05-24: reduziu atrito da entrada WhatsApp da VSL. O campo `Nombre completo` continua sendo enviado quando preenchido, mas a pagina nao bloqueia mais visitantes que digitam apenas primeiro nome. Motivo: trafego novo estava parando antes de abrir WhatsApp apos a atualizacao do funil Vit Power 2026.
  - Backup feito no VPS antes do ajuste: `/root/codex_deploy_backups/maxlien-m-index-before-name-friction-20260524-*.html`
  - 2026-05-06: formulario recebeu `Punto de referencia`, quantidade ficou em `1/3/6`, e a mensagem WhatsApp passou a enviar `Punto de referencia`.
  - Backup feito no VPS antes do ajuste: `/root/codex_deploy_backups/maxlien-m-index-before-reference-field-20260506-*.html`
- Validacao obrigatoria:
  - `curl -sL 'https://maxlien.shop/m/?showForm=1'`
  - confirmar `INITIAL_CTA_MESSAGES`
  - confirmar `pickInitialCtaMessage() + "\\n\\n"` no `const msg`
  - confirmar `name="reference"` e `Punto de referencia:`

### Bot / automacao WhatsApp local

- Pasta local oficial: `/Users/greson/Documents/Vitalismen Automacao`
- Entrada do painel local: `http://127.0.0.1:3001/qr.html`
- Funil inicial e deteccao de CTA:
  - `src/services/initialFunnelTriggers.js`
  - `src/services/conversationEngine.js`
  - `src/services/agentRouter.js`
- Processo oficial congelado:
  - `docs/FUNIL_ATENDIMENTO_FECHAMENTO.md`
- Ritmo humano do funil:
  - `INITIAL_FUNNEL_AFTER_AUDIO_MIN_MS/MAX_MS`
  - `INITIAL_FUNNEL_AFTER_IMAGE_MIN_MS/MAX_MS`
  - `INITIAL_FUNNEL_BEFORE_PRICE_MIN_MS/MAX_MS`
- Audios aprovados EC:
  - `public/media/templates/EC/PERGUNTA_AGENCIA_DOMICILIO.ogg`
  - `public/media/templates/EC/ENDERECO_CIDADE_PROVINCIA_AGENCIA.ogg`
  - `public/media/templates/EC/Agradecimento_Agencia_01.ogg`
  - `public/media/templates/EC/BONUS_RETIRADA.ogg`
  - `public/media/templates/EC/CONFIRMACION_Y_REGALITO_ESPECIAL.ogg`
  - `public/media/templates/EC/Chegou_01.ogg`
  - `public/media/templates/EC/Chegou_02.ogg`
  - `public/media/templates/EC/Chegou_03.ogg`

### Dropi Equador

- Servico principal local:
  - `src/services/droppiEcuadorBrowserService.js`
  - `src/services/droppiEcuadorService.js`
  - `src/routes/shipments.js`
  - `public/qr.html`
- Estado validado: fluxo para em `dropi_payment_required` quando nao ha saldo.
- Nao refazer esse fluxo do zero.

### Painel integrado local

- Entrada oficial local: `http://127.0.0.1:3001/`
- Redireciona para: `/qr.html`
- Arquivo principal: `public/qr.html`
- Baseline EC integrada congelada em:
  - `docs/BASELINE_EC_INTEGRADA_2026-06-12.md`
  - `public/qr.html`
  - `public/leads-window.html`
- Ajuste operacional autorizado em 2026-07-26:
  - `public/leads-window.html` preserva o status atual do lead quando um pedido operacional antigo ainda estiver como `confirmed`;
  - estados `atendendo`, `pedido_enviado`, `entregue`, `finalizado`, `cancelado` e `devolvido` não podem voltar visualmente para `confirmado`;
  - pedidos efetivamente enviados permanecem acessíveis pelo filtro `pedido_enviado`;
  - ao receber confirmação de envio da Dropi, `public/leads-window.html` atualiza `_opsStatus` e notifica imediatamente o painel integrado com `vitalismen:lead-status-updated`;
  - a extensão local v0.11.4 consulta `/api/whatsapp/chats?country=EC&fast=1` a cada 3,5 segundos e reconhece `processing`/`submitted` como `pedido_enviado`, mantendo a ficha aberta alinhada sem recarregar a página;
  - teste de regressão: `tests/leads-window-status-merge.test.cjs`;
  - backup anterior no VPS: `/opt/vitalismen-automacao/backups/leads-window-before-status-view-20260727003734.html`.

### Extensao Chrome WhatsApp oficial

- Fonte oficial versionada:
  - `extensions/vitalismen-whatsapp-official`
- Copia local carregada sem compactacao no Chrome deste computador:
  - `C:\Users\Wolfe\Documents\SITES\MAXLIENSHOP_JULHO_2026\CARREGAR_ESTA_PASTA_FUNIL_FLUTUANTE_V051`
- Versao oficial em 2026-07-27: `0.11.5`.
- A fonte versionada e a copia carregada foram conferidas por SHA-256, excluindo apenas `node_modules`.
- O ajuste `0.11.5` libera o clique humano em `Enviar completo` sem o conflito do evento do elemento expansivel e valida novamente a conversa ativa antes de cada etapa.
- A extensao nunca deve enviar o funil automaticamente; o envio completo continua exigindo clique humano.
- `node_modules`, tokens, senhas, arquivos `.env` e diagnosticos locais nao fazem parte da fonte versionada.
- O deploy da aplicacao publica inclui esta fonte para auditoria e recuperacao, mas o Chrome executa a copia local carregada sem compactacao. Depois de atualizar a copia local, e obrigatorio clicar em `Atualizar` na extensao em `chrome://extensions`.
- Release local preparada em 2026-08-14: `0.13.5`, com padronização de nome/cidade/província e bloqueio de sugestões de agências fora de uma cidade confirmada.
- Registro técnico e rollback: `docs/EXTENSAO_PADRONIZACAO_DADOS_EC_20260814.md`.

## Como trabalhar com copia temporaria

### Microcamada V17 — 2026-08-17

- Fonte lida antes da alteracao: release `/opt/vitalismen-automacao/releases/20260817T022344Z_production-20260816-e0e2c54`, commit `e0e2c548be9aeecf076fc5b5ec2a1405f0e0e0e0`.
- Fonte Git oficial confirmada: branch `production` e tag `production-20260816-e0e2c54` no GitHub oficial.
- Arquivos oficiais da mudanca: `src/routes/whatsapp.js`, `src/routes/zapi.js`, `src/routes/observation.js`, `public/qr.html`, `src/services/ecuadorProductService.js`, `src/services/droppiEcuadorBrowserService.js`, `src/services/metaConversionsService.js`, `src/routes/orders.js` e `src/routes/leads.js`.
- Freeze/rollback: `docs/PRODUCTION_SECURITY_PRODUCT_INTEGRITY_FREEZE_V17_20260817.md`.
- Escopo: autenticar dados operacionais sensiveis e impedir fallback silencioso de produto; sem preco, funil, envio, scheduler, schema ou migracao de banco.
- A validacao de producao deve registrar aqui o novo release, tag, health e PM2 depois da ativacao.

### Microcamada V18 — 2026-08-17

- Evidencia real: Dropi aceitou manualmente Santa Elena/Santa Elena e Orellana/El Coca usando os dados persistidos pelo bot.
- Causas confirmadas: sessao vencida mascarada por token antigo em El Coca; correspondencia por sufixo escolheu `El Tambo Santa Elena` no envio automatico de Santa Elena.
- Arquivo oficial alterado: `src/services/droppiEcuadorBrowserService.js`.
- Teste sem envio externo: `tests/dropi-automatic-submit-regression.test.mjs`.
- Freeze/rollback: `docs/DROPI_AUTOMATIC_SUBMIT_RELIABILITY_FREEZE_V18_20260817.md`; o rollback funcional permanece no commit V17 `5b7f823670cad8a650af644d1f03f88c0708e85c` enquanto a V18 nao for ativada.
- Preservado: produto, precos, funil, autorizacao manual, deduplicacao, scheduler, WhatsApp, Meta/CAPI, schema e memoria de pedidos.
- A validacao de producao deve acrescentar release, tag, health, `pm_cwd` e `pm_exec_path` somente depois da ativacao real.

### Microcamada V19 — 2026-08-17

- Evidencia real: pedido `EC-MSWR401B-KNHS`, final `6060`, aceito pela Meta com `events_received: 1`; leads duplicados `3382` e `3383` possuem o mesmo `event_id` persistido como `sent`.
- Causa confirmada: a mesclagem por telefone vinculava o pedido operacional a somente uma linha e a API de flags ignorava `purchase_capi_lock`, produzindo o falso rotulo `Meta offline` na outra.
- Arquivos oficiais alterados: `src/routes/shipments.js` e `public/leads-window.html`.
- Teste sem envio externo: `tests/meta-purchase-panel-linkage.test.mjs`.
- Freeze/rollback: `docs/META_PURCHASE_PANEL_LINKAGE_FREEZE_V19_20260817.md`; rollback funcional no commit V18 `7fc27b43f0aacc1777f89a11d46353f862beda26` enquanto a V19 nao for ativada.
- Preservado: endpoint Meta/CAPI, `event_id`, `tracking.metaPurchaseSentAt`, payload, pixel, Dropi V18, produto, precos, funil, scheduler, WhatsApp, schema e memoria.
- A validacao de producao deve acrescentar release, tag, health, `pm_cwd`, `pm_exec_path` e conferencia visual do final `6060` somente depois da ativacao real.

### Microcamada V20 — 2026-08-17

- Origem: revisao final local dos commits V17 `5b7f823`, V18 `7fc27b4` e V19 `fe7d4ca`, sem alteracao desses commits historicos.
- Riscos corrigidos: estado operacional em criacao publica de pedido, resolucao permissiva de produto conflitante e rascunho promovido para `pending` sem produto EC explicito.
- Arquivo funcional alterado: `src/routes/orders.js`.
- Testes sem envio externo: `tests/review-v17-v19-p1.test.mjs`, `tests/order-public-product-integrity-v20.test.mjs` e a regressao preservada `tests/meta-purchase-panel-linkage.test.mjs`.
- Freeze/guard: `docs/ORDER_PUBLIC_PRODUCT_INTEGRITY_FREEZE_V20_20260817.md`, `docs/freeze/order-public-product-integrity-v20-20260817.json` e `scripts/guard-order-public-product-integrity-v20.mjs`.
- Estado: candidato validado, nao publicado; nenhuma branch remota, PR, producao, PM2 ou symlink foi alterado nesta preparacao.
- Preservado: V17, Dropi V18, painel Meta V19, produto/precos, funil, scheduler, WhatsApp, schema, memoria e autorizacao humana Dropi.
- A validacao de producao deve ser registrada somente depois de autorizacao separada e ativacao real.

### Microcamada V21 — 2026-08-17

- Fonte base: commit de producao `3b6adfb081f2391262e7b356d47473013e071cc7` em worktree isolado; producao nao foi alterada.
- Painel oficial alterado: `public/qr.html`; o backend V16 de contexto permanece versionado, mas o bloco tecnico nao e montado na ficha principal.
- Chamada oficial: `src/services/callAutoReplyPolicy.js`, `src/services/callAutoReplySafetyService.js`, `src/models/CallAutoReplyState.js`, `src/routes/zapi.js` e `src/whatsapp/connection.js`.
- Dropi oficial: `src/services/droppiEcuadorService.js` passa a usar `src/services/dropiDataNormalizationService.js` e o catalogo `src/services/servientregaEcuadorAgencyService.js` antes do formulario.
- Teste sem envio externo: `tests/panel-call-dropi-safety.test.mjs`.
- Freeze/guard: `docs/PANEL_CALL_DROPI_SAFETY_FREEZE_V21_20260817.md`, `docs/freeze/panel-call-dropi-safety-v21-20260817.json` e `scripts/guard-panel-call-dropi-safety-v21.mjs`.
- Estado: candidato local, nao publicado; resposta de chamada desligada por padrao; nenhuma mensagem, pedido Dropi, evento Meta, branch remota, PR, release, PM2 ou symlink foi alterado.
- Rollback funcional: retornar ao commit `3b6adfb081f2391262e7b356d47473013e071cc7`; nenhuma migracao destrutiva de banco e necessaria.

### Microcamada V22 — 2026-08-18

- Fonte base: commit ativo `46a81f5fe5f0dc89cc41353ae5eacefce08e82a5`, copiado para o worktree isolado `/home/codex/worktrees/vitalismen-tex-ultra-entry-unread-20260818`; producao nao foi alterada.
- Abertura Tex Ultra: `src/services/texUltraProductProfile.js`, `src/services/texUltraEntryGreetingService.js`, `src/services/texUltraInitialLayerService.js` e `src/services/texUltraFunnelService.js`.
- Leitura do painel: `src/services/panelReadStateService.js`, `src/routes/whatsapp.js` e `public/qr.html`.
- Testes sem envio: `tests/tex-ultra-entry-unread-v22.test.mjs`, `tests/whatsapp-chat-read-persistence-v22.test.mjs`, `scripts/test-tex-ultra-initial-cadence.mjs` e `scripts/test-tex-ultra-initial-concurrency.mjs`.
- Freeze/guard: `docs/TEX_ULTRA_ENTRY_UNREAD_FREEZE_V22_20260818.md`, `docs/freeze/tex-ultra-entry-unread-v22-20260818.json` e `scripts/guard-tex-ultra-entry-unread-v22.mjs`.
- Audio candidato: `public/media/templates/EC/CONHECER_NECESSIDADES_CLIENTES.ogg`; risco de ausencia de transcricao apresentado e conteudo ativo aprovado pelo operador em 2026-08-18.
- Estado: candidato local, nao publicado; nenhum envio, pedido Dropi, evento Meta, alteracao de banco oficial, PM2, `current`, servico ou producao.
- Rollback funcional: retornar ao commit `46a81f5fe5f0dc89cc41353ae5eacefce08e82a5`.

### Microcamada V23 — 2026-08-18

- Fonte base: candidato V22 no worktree isolado `/home/codex/worktrees/vitalismen-tex-ultra-entry-unread-20260818`; producao nao foi alterada.
- Identidade textual: `.env.example`, `src/services/agentProfiles.js`, `src/services/openaiService.js`, `src/services/aiRouter.js`, `src/services/vitPowerEvolvedWorkflow.js`, `src/services/adminBuyLaterFollowupService.js`, `src/services/shipmentMessageService.js`, `src/services/vitPowerAudioComplementService.js`, `src/services/nitrixProductProfile.js` e `public/qr.html`.
- Midia fail-closed: `src/services/audioService.js` exige `ELEVENLABS_VOICE_ID_ANA_LOPEZ`; audios Nitrix identificados com a persona anterior ficam fora de `src/services/audioTemplateService.js`, do painel e da extensao.
- Compatibilidade segura: `src/services/conversationEngine.js` reconhece apresentacoes antigas pela estrutura generica da mensagem, sem conservar o nome da persona desativada no runtime.
- Freeze/guard/teste: `docs/EC_ANA_IDENTITY_FREEZE_V23_20260818.md`, `docs/freeze/ec-ana-identity-v23-20260818.json`, `scripts/guard-ec-ana-identity-v23.mjs`, `scripts/audit-ec-ana-identity.mjs` e `tests/ec-ana-identity-v23.test.mjs`.
- Estado: candidato local aprovado para publicacao, ainda nao publicado; aceite da identidade Ana Lopez e da biblioteca ativa registrado em 2026-08-18; nenhum envio, pedido Dropi, evento Meta, banco oficial, PM2, `current`, servico ou producao foi alterado.
- Rollback funcional: retornar ao commit `46a81f5fe5f0dc89cc41353ae5eacefce08e82a5`.

### Microcamada V24 — 2026-08-18

- Fonte base: release ativa `20260818T042423Z_production-20260818-bb2d92f`, commit `bb2d92f65040fc678685358b626c2a4a8a5e9623`; desenvolvimento somente no worktree `/home/codex/worktrees/vitalismen-buy-later-reminder-20260818`.
- Painel e persistencia: `public/qr.html`, `public/leads-window.html`, `src/routes/whatsapp.js` e `src/models/ContactState.js` registram a data desejada e a agenda por produto.
- Lembrete: `src/services/adminBuyLaterFollowupService.js`, `src/services/schedulerService.js` e `src/services/buyLaterConfirmationService.js` preservam produto, nome, lock, comprovante de envio e resposta.
- Teste sem envio: `tests/buy-later-date-reminder-v24.test.mjs`.
- Freeze/guard: `docs/BUY_LATER_DATE_REMINDER_FREEZE_V24_20260818.md`, `docs/freeze/buy-later-date-reminder-v24-20260818.json` e `scripts/guard-buy-later-date-reminder-v24.mjs`.
- Estado: candidato local; nenhum cliente foi identificado ou agendado, nenhuma mensagem foi enviada e nenhum pedido, Dropi, Meta/CAPI, banco oficial, PM2, `current`, servico ou producao foi alterado.
- Rollback funcional: retornar ao commit `bb2d92f65040fc678685358b626c2a4a8a5e9623`; o novo subdocumento Mongo e aditivo e pode permanecer sem uso.

### Microcamada V25 — 2026-08-18

- Fonte base: branch local `codex/command-center-mvp-20260818`, commit `d8ea5f0efbc96a6b4c9fd536aae4b485e9c52743`; producao permanecia na release `20260818T042423Z_production-20260818-bb2d92f` durante a implementacao.
- Abertura: `src/services/texUltraEntryGreetingService.js` e `public/qr.html` preservam a frase aprovada e acrescentam somente o rodizio de um emoji discreto no inicio.
- Interrupcao: `src/services/texUltraInitialLayerService.js` conserva as duas verificacoes de entrada nova; `src/services/texUltraFunnelService.js` responde preco, quantidade e uso de modo deterministico e passa outras duvidas ao humano com a cadencia pausada.
- Minutagem preservada: 2–6s, +4–8s, +21–25s, +28–33s e +35–40s; total de 90–112s.
- Testes sem envio: `tests/tex-ultra-entry-interrupt-v25.test.mjs`, `tests/tex-ultra-entry-unread-v22.test.mjs`, `scripts/test-tex-ultra-initial-cadence.mjs` e `scripts/test-tex-ultra-initial-concurrency.mjs`.
- Freeze/guard: `docs/TEX_ULTRA_ENTRY_INTERRUPT_FREEZE_V25_20260818.md`, `docs/freeze/tex-ultra-entry-interrupt-v25-20260818.json` e `scripts/guard-tex-ultra-entry-interrupt-v25.mjs`.
- Estado: candidato local aprovado para publicacao controlada em 2026-08-18T14:12:47Z, exclusivamente para teste no telefone `5515998038637`; nenhum envio, pedido, Dropi, Meta/CAPI, banco oficial, PM2, `current`, servico ou producao havia sido alterado no momento da aprovacao.
- Rollback funcional: retornar ao commit `d8ea5f0efbc96a6b4c9fd536aae4b485e9c52743` enquanto a V25 nao for publicada.

### Microcamada V26 — 2026-08-18

- Base Git: `e268e61f6d18c4057bb3b01e4e30c0df0c3ae725`, com a V25 integrada na branch `production`; VPS ainda executando `20260818T042423Z_production-20260818-bb2d92f` durante o diagnostico.
- Evidencia: no QA `5515998038637`, a cadencia antiga respondeu a entrada inicial, mas `Hola, quiero el tratamiento.` nao exibiu resposta posterior.
- Causa: o roteador geral marcava `quiero` como compra, mas `src/services/texUltraFunnelService.js` nao possuia a rota forte correspondente; o fallback ainda podia ser barrado pelo antirrepeticao persistente do teste.
- Correcao: classificar compra forte, reconhecer quantidade contextual, perguntar `1, 2, 3 ou 6`, e passar pergunta livre ao humano mesmo depois da oferta.
- Teste: `tests/tex-ultra-strong-intent-v26.test.mjs`, sem transporte ou envio real.
- Freeze/guard: `docs/TEX_ULTRA_STRONG_INTENT_FREEZE_V26_20260818.md`, `docs/freeze/tex-ultra-strong-intent-v26-20260818.json` e `scripts/guard-tex-ultra-strong-intent-v26.mjs`.
- Estado: candidato local autorizado para publicacao controlada em 2026-08-18T14:38:20Z, exclusivamente para teste no telefone `5515998038637`; nenhum reset, envio, banco, PM2, `current`, servico ou producao havia sido alterado no momento da autorizacao.
- Rollback funcional: retornar ao commit `e268e61f6d18c4057bb3b01e4e30c0df0c3ae725`.

### Microcamada V27 — 2026-08-18

- Base Git: `23a395e9a4eec72450cee0608ba4bb32606fa53e`, merge oficial da V26; VPS ainda executando `20260818T042423Z_production-20260818-bb2d92f` durante a implementacao.
- Evidencia: a VSL envia `Hola, quiero el tratamiento.` junto com `Nombre`, `CIUDAD` e `PROVINCIA` em uma unica mensagem multilinha.
- Arquivo funcional alterado: `src/services/texUltraFunnelService.js`; a VSL e `src/routes/zapi.js` permanecem inalterados.
- Correcao: capturar os tres campos antes da cadencia, preencher somente lacunas e, depois da quantidade, pedir entrega sem repetir nome/cidade/provincia.
- Teste sem envio: `tests/tex-ultra-vsl-payload-v27.test.mjs` e regressoes V26/atribuicao VSL.
- Freeze/guard: `docs/TEX_ULTRA_VSL_PAYLOAD_FREEZE_V27_20260818.md`, `docs/freeze/tex-ultra-vsl-payload-v27-20260818.json` e `scripts/guard-tex-ultra-vsl-payload-v27.mjs`.
- Estado: candidato local; autorizacao V26 nao reutilizada. Nenhum reset, envio, pedido, Dropi, Meta/CAPI, banco, PM2, `current`, servico ou producao foi alterado.
- Rollback funcional: retornar ao commit `23a395e9a4eec72450cee0608ba4bb32606fa53e`.

### V28 — Customer Identity, Location & Delivery — 2026-08-18

- Base Git: commit local V27 `15b9857f7b6e33975af52a5f61f797cd7468e102`; branch `codex/customer-data-resolution-v28-20260818`.
- Motor canônico: `src/services/customerDataResolutionService.js`.
- Persistência: `src/models/ContactState.js` e `src/models/Order.js`.
- Gates: `src/services/texUltraFunnelService.js`, `src/routes/whatsapp.js` e `src/routes/orders.js`.
- UX oficial: `public/qr.html`, com modalidade, agência autorizada, score, estados e motivos de bloqueio.
- Fonte de localidades/agências: `src/data/agencia_LISTA.json`; nenhum serviço externo acionado.
- Testes sem envio: `tests/customer-data-resolution-v28.test.mjs` e `tests/customer-data-resolution-v28-integration.test.mjs` mais regressão V27/V26/painel/pedido.
- Freeze/guard: `docs/CUSTOMER_IDENTITY_LOCATION_DELIVERY_FREEZE_V28_20260818.md`, `docs/freeze/customer-data-resolution-v28-20260818.json` e `scripts/guard-customer-data-resolution-v28.mjs`.
- Estado: candidato local, não publicado e sem autorização de deploy. Nenhuma VSL, mensagem real, pedido real, Dropi, Meta/CAPI, banco oficial, PM2, `current`, serviço ou produção foi alterado.
- Rollback funcional: retornar ao commit `15b9857f7b6e33975af52a5f61f797cd7468e102`; schema aditivo pode permanecer sem uso.

Pode baixar arquivo oficial para `.codex-tmp/` apenas para preparar diff. Depois:

1. Validar a copia local.
2. Criar backup do arquivo oficial.
3. Subir a copia corrigida para o caminho oficial.
4. Validar em producao.

Se a tarefa envolver site online, sempre perguntar: "qual URL/caminho oficial?" quando isso nao estiver claro.

### Microcamada V30 — mídia inbound persistente e painel autenticado — 2026-08-21

- Base Git reconstruída: `production` em `b26bacdd6c72711a70834e69915285e677649f1a`; branch isolada `codex/media-durability-auth-20260821`.
- Produção lida antes da alteração: `/opt/vitalismen-automacao/current`, release funcional baseada em `b26bacd`; nenhum arquivo de produção foi substituído nesta preparação.
- Causa comprovada: `/api/whatsapp/media-proxy` está após `authMiddleware`, enquanto `<audio>` e `<img>` não enviavam Bearer; a chamada anônima retornava 401. O cache do proxy estava em `public/media/remote-cache` dentro do release.
- Captura e persistência: `src/services/inboundMediaStorageService.js`, `src/routes/zapi.js` e os campos aditivos de `src/models/Message.js`.
- Leitura autenticada e Range: `src/routes/whatsapp.js`, endpoint `/api/whatsapp/media/:messageId`.
- UX sem segredo na URL: `public/panel-intelligence/authenticated-media.js` e `public/qr.html`.
- Contrato outbound endurecido: `src/services/zapiClient.js` rejeita arquivo/MIME incompatível, data URL inválida e URL remota não HTTPS antes da chamada ao provider.
- Testes sem envio: `tests/inbound-media-storage.test.mjs`, `tests/panel-authenticated-media.test.mjs`, `tests/zapi-outbound-audio-contract.test.mjs` e regressões V29.
- Freeze/guard: `docs/MEDIA_DURABILITY_AUTH_FREEZE_V30_20260821.md`, `docs/freeze/media-durability-auth-v30-20260821.json` e `scripts/guard-media-durability-auth-v30.mjs`.
- Storage oficial quando ativado: `/opt/vitalismen-automacao/shared/media/inbound`; o runtime cria subdiretórios por data com nomes derivados de SHA-256, sem telefone ou token.
- Estado: PR rascunho #17 publicado; ativação controlada autorizada em `2026-08-21T18:00:25Z`, sem disparos em massa e com Z-API preservada até o WhatsApp Web estar pronto. No momento da autorização, nenhuma mensagem real, pedido, Dropi, Meta/CAPI, banco oficial, PM2, symlink ou serviço havia sido alterado.
- Rollback funcional: retornar a `b26bacdd6c72711a70834e69915285e677649f1a`; os campos Mongo aditivos podem permanecer sem uso.

### Microcamada V31 — áudio de uso Tex Ultra — 2026-08-21

- Base de produção lida antes da alteração: `/opt/vitalismen-automacao/releases/20260821T185008Z_production-20260821-7cd0238`; os quatro arquivos funcionais comparados tinham os mesmos hashes da cópia local.
- Áudio oficial fornecido pelo operador: `public/media/templates/EC/MODO_DE_USO_TEX_ULTRA.mp3`, SHA-256 `5bd4a1661f0ee3dee7b45cd146ba0b37d6776339f1835bda4613949d71a38a8a`, 28,24 segundos, mono, 44,1 kHz e 128 kbps.
- Nota de voz derivada: `public/media/templates/EC/MODO_DE_USO_TEX_ULTRA.ogg`, OGG/Opus 48 kHz mono, SHA-256 `c232e5fff4d9418698397e2aa736e56446fff211d62a2943ea53860d1a909d1d`.
- Seleção por produto: `src/services/texUltraProductProfile.js`, `src/services/audioTemplateService.js` e `src/services/shipmentMessageService.js`; Vit Power e Nitrix conservam seus próprios áudios.
- Pergunta de uso: `src/services/texUltraHowToUseAudioService.js` e `src/services/texUltraFunnelService.js`; uma chave `OutboundDedupe` compartilhada entre pergunta e retirada impede repetição automática.
- Testes sem envio: `tests/tex-ultra-how-to-use-audio-v31.test.mjs`, `tests/shipment-pickup-notification.test.mjs` e regressões do funil/pós-venda.
- Freeze/guard: `docs/TEX_ULTRA_HOW_TO_USE_AUDIO_FREEZE_V31_20260821.md`, `docs/freeze/tex-ultra-how-to-use-audio-v31-20260821.json` e `scripts/guard-tex-ultra-how-to-use-v31.mjs`.
- Ponto externo V30: o anexo local não substitui uma mídia inbound real; a prova final exige nova mídia enviada pelo WhatsApp de teste e validada como `READY` no storage/painel autenticado.
- Autorização: implementação e finalização operacional solicitadas pelo operador nesta tarefa em `2026-08-21T19:24:02Z`, sem disparos em massa.
- Rollback funcional: retornar à release `/opt/vitalismen-automacao/releases/20260821T185008Z_production-20260821-7cd0238`; o storage inbound compartilhado deve ser preservado.

### Microcamada V32 — telefone oficial e teste de mídia — 2026-08-21

- Base oficial lida antes da alteração: release ativa `/opt/vitalismen-automacao/releases/20260821T193942Z_production-20260821-03cee3a`, commit `03cee3af70538862a5424d4e3e4266577eab435c`.
- Número oficial confirmado pelo device Z-API e pela configuração do VPS: `5515991418416`.
- Telefone único de teste autorizado: `5515998038637`.
- Fontes públicas: `public/n/index.html`, `public/qr.html` e `src/routes/whatsapp.js`.
- Configuração versionada: `.env.example` e `docs/WHATSAPP_POOL_ATE_6_NUMEROS.md`.
- Scripts operacionais sem defaults desativados: `scripts/apply-historical-client-consolidation.mjs`, `scripts/audit-historical-client-consolidation.mjs`, `scripts/send-opt-in-rescue-bonus.mjs`, `scripts/reconcile-whatsapp-to-unified-panel.mjs` e `scripts/plan-2800-failover-rescue.mjs`.
- Freeze: `docs/OFFICIAL_WHATSAPP_PHONE_TEST_V32_20260821.md` e `docs/freeze/official-whatsapp-phone-test-v32-20260821.json`.
- Autorização: ajuste, deploy e canário individual de áudio/imagem solicitados pelo operador em `2026-08-21T22:05:22Z`; disparo em massa continua proibido.
- Rollback: retornar à release `/opt/vitalismen-automacao/releases/20260821T193942Z_production-20260821-03cee3a` e restaurar o backup do `.env` V32.

### Microcamada V33 — imagem autenticada no painel — 2026-08-21

- Produção lida antes da alteração: `/opt/vitalismen-automacao/releases/20260821T222100Z_production-20260821-4dbb541`.
- Evidência real: três imagens inbound JPEG em `READY`; endpoint autenticado HTTP 200/206; `<img>` com URL `blob:` bloqueado pela CSP pública.
- Causa: `src/index.js` autorizava `blob:` em `media-src`, mas não em `img-src`.
- Correção oficial: adicionar somente `blob:` à diretiva `img-src` do Helmet.
- Testes: `tests/panel-authenticated-media.test.mjs` e `tests/panel-image-csp-v33.test.mjs`.
- Freeze/guard: `docs/PANEL_IMAGE_CSP_BLOB_FREEZE_V33_20260821.md`, `docs/freeze/panel-image-csp-blob-v33-20260821.json` e `scripts/guard-panel-image-csp-v33.mjs`.
- Preservado: autenticação, endpoint, storage, áudio, Z-API, números, clientes, pedidos, Dropi, Meta/CAPI, funil e pós-venda.
- Rollback funcional: retornar à release V32 e preservar o storage compartilhado inbound.

### Microcamada V34 — Protocolo G abre Tex Ultra — 2026-08-22

- Base Git: `production` em `4bd6903a9f470fb075554670348743bf3e59735c`; branch isolada `codex/protocolo-g-tex-ultra-v34-20260821`.
- VSL externa oficial: `https://vilaliemen.shop/protocolo-g`; produto comercial Tex Ultra Ecuador e nome legado do asset Pixel Vit Power preservado.
- Resolução da origem: `src/routes/zapi.js` e `src/routes/whatsapp.js`.
- Separação entre origem e negociação atual: `src/services/vslProductAssignmentService.js`; a escolha manual por cliente não reescreve `vslProductKey`.
- Painel: `public/qr.html` não foi alterado; seletor dos três produtos e gate V28 de qualidade permanecem congelados.
- Testes sem envio: `tests/protocolo-g-tex-ultra-origin-v34.test.mjs`, regressões V28–V33 e guards oficiais.
- Freeze/guard: `docs/PROTOCOLO_G_TEX_ULTRA_ORIGIN_FREEZE_V34_20260822.md`, `docs/freeze/protocolo-g-tex-ultra-origin-v34-20260822.json` e `scripts/guard-protocolo-g-tex-ultra-v34.mjs`.
- No momento do candidato: nenhuma mensagem, pedido, Dropi, Meta/CAPI, escrita no banco oficial, PM2, symlink ou deploy do dashboard havia sido executado.
- Rollback funcional: retornar à release V33 `/opt/vitalismen-automacao/releases/20260821T225331Z_production-20260821-cb8f6fe` e preservar o storage compartilhado inbound.

### Microcamada V35 — ingredientes isolados por produto EC — 2026-08-22

- Serviço oficial: `src/services/ecProductIngredientsService.js`.
- Ponto de composição: `src/services/conversationEngine.js`, antes das
  barreiras isoladas de Tex Ultra e Nitrix e antes do funil Vit Power.
- Teste: `tests/ec-product-ingredients-v35.test.mjs`.
- Freeze/guard: `docs/EC_PRODUCT_INGREDIENTS_FAQ_FREEZE_V35_20260822.md`,
  `docs/freeze/ec-product-ingredients-v35-20260822.json` e
  `scripts/guard-ec-product-ingredients-v35.mjs`.
- Preservado: origem VSL, seleção manual, funis, preços, mídias, pedidos,
  Dropi, Meta/CAPI, transporte, scheduler e pós-venda.
- No momento do candidato V35: nenhuma mensagem, pedido, Dropi, Meta/CAPI,
  escrita no banco oficial, PM2, symlink ou deploy havia sido executado.
- Rollback funcional: retornar à release
  `/opt/vitalismen-automacao/releases/20260822T025119Z_production-20260822-eedf503`
  e preservar o storage compartilhado inbound.

### Microcamada V36 — lista consolidada de ingredientes EC — 2026-08-22

- Serviço oficial: `src/services/ecProductIngredientsService.js`.
- Respostas individuais V35 permanecem ativas e isoladas por produto.
- Novo gatilho: pedido de todos, comparação ou citação de pelo menos dois
  produtos em pergunta de ingredientes/comparação.
- Teste: `tests/ec-all-products-ingredients-v36.test.mjs`.
- Freeze/guard: `docs/EC_ALL_PRODUCTS_INGREDIENTS_FREEZE_V36_20260822.md`,
  `docs/freeze/ec-all-products-ingredients-v36-20260822.json` e
  `scripts/guard-ec-all-products-ingredients-v36.mjs`.
- Preservado: ficha/produto atual, origem VSL, seleção manual, funis, preços,
  mídias, pedidos, Dropi, Meta/CAPI, transporte, scheduler e pós-venda.
- No momento do candidato V36: nenhuma mensagem, pedido, Dropi, Meta/CAPI,
  escrita no banco oficial, PM2, symlink ou deploy havia sido executado.
- Rollback funcional: retornar à release V35
  `/opt/vitalismen-automacao/releases/20260822T033359Z_production-20260822-503c49d`
  e preservar o storage compartilhado inbound.

### Microcamada V37 — status Z-API após autenticação — 2026-08-22

- Painel oficial: `public/qr.html`.
- Evidência: instância `EQUADOR_8416` conectada e health Z-API saudável,
  enquanto a tela sem login mostrava `No token provided`.
- Causa: `checkStatus()` era executado antes de `bootstrapAuth()` e consultava
  a rota protegida sem Bearer.
- Correção: autenticar primeiro, não consultar status sem token, limpar o
  indicador no logout e traduzir `401/403` para sessão expirada.
- Teste: `tests/panel-zapi-auth-status-v37.test.mjs`.
- Freeze/guard: `docs/PANEL_ZAPI_AUTH_STATUS_FREEZE_V37_20260822.md`,
  `docs/freeze/panel-zapi-auth-status-v37-20260822.json` e
  `scripts/guard-panel-zapi-auth-status-v37.mjs`.
- Preservado: autenticação obrigatória da rota, número oficial, transporte,
  funis, preços, mídias, pedidos, Dropi, Meta/CAPI, scheduler e pós-venda.
- No momento do candidato V37: nenhuma mensagem, pedido, Dropi, Meta/CAPI,
  escrita no banco oficial, PM2, symlink ou deploy havia sido executado.
- Rollback funcional: retornar à release V36
  `/opt/vitalismen-automacao/releases/20260822T035923Z_production-20260822-1dbbbe5`
  e preservar o storage compartilhado inbound.

### Microcamada V38 — portabilidade do teste de caminho inbound — 2026-08-22

- Serviço preservado: `src/services/inboundMediaStorageService.js`, sem
  alteração em relação ao hash protegido pela V30.
- Teste corrigido: `tests/inbound-media-storage.test.mjs`.
- Teste da camada: `tests/inbound-media-path-portability-v38.test.mjs`.
- Freeze/guard: `docs/INBOUND_MEDIA_PATH_PORTABILITY_FREEZE_V38_20260822.md`,
  `docs/freeze/inbound-media-path-portability-v38-20260822.json` e
  `scripts/guard-inbound-media-path-portability-v38.mjs`.
- Escopo: expectativa de caminho nativa no Windows e contrato POSIX no Linux;
  nenhum teste é pulado.
- Preservado: comportamento da mídia inbound, painel, Z-API, funis, preços,
  pedidos, Dropi, Meta/CAPI, scheduler e pós-venda.
- Estado: ativação transacional autorizada em `2026-08-22T14:27:24Z`, sujeita a
  PR, tag oficial, staging, permit root de uso único e validações pós-ativação.
- No momento do candidato V38: nenhuma mensagem, pedido, Dropi, Meta/CAPI,
  escrita no banco oficial, PM2, symlink ou deploy havia sido executado.

### Microcamada V39 — produto direto, nome e anti-reenvio — 2026-08-22

- Serviço novo: `src/services/ecDirectProductInquiryService.js`.
- Composição oficial: `src/services/conversationEngine.js`, antes das barreiras
  isoladas de Tex Ultra/Nitrix e sem substituir o motor principal.
- Entrada/roteamento: `src/routes/zapi.js` e
  `src/services/agentRouter.js`; a consulta direta pode ser respondida mantendo
  o modo humano e sem apagar seleção manual divergente.
- Painel: `src/routes/whatsapp.js` e `public/qr.html`; nome de pedido/ficha/perfil
  aparece no cabeçalho e preenche a ficha, sem prévia de mensagem à esquerda.
- Pós-venda preservado e reforçado:
  `src/services/texUltraConfirmedPostSaleLayerService.js`, com consulta de
  histórico antes dos dois áudios já congelados.
- Teste: `tests/ec-direct-product-name-v39.test.mjs`.
- Freeze/guard:
  `docs/EC_DIRECT_PRODUCT_NAME_POSTSALE_FREEZE_V39_20260822.md`,
  `docs/freeze/ec-direct-product-name-postsale-v39-20260822.json` e
  `scripts/guard-ec-direct-product-name-postsale-v39.mjs`.
- Preço fora da VSL: normal primeiro; promoção somente após objeção explícita.
- Origem VSL, checkout, Dropi, Meta/CAPI, pixel, transporte, número, mídias,
  ordem dos funis e outros projetos permanecem preservados.
- Rollback funcional: release V38
  `/opt/vitalismen-automacao/releases/20260822T143218Z_production-20260822-dbc3cbd`.
- No momento do candidato V39: nenhuma mensagem, pedido, Dropi, Meta/CAPI,
  escrita no banco oficial, PM2, symlink ou deploy havia sido executado.

### Microcamada V45 — recompra após entrega EC — 2026-08-22

- Base oficial lida antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260822T195713Z_production-20260822-50b6a6c`,
  commit `50b6a6cb95493957fe8dc68cd9021a60270891e8`.
- Política determinística: `src/services/ecDeliveredRepurchaseService.js`.
- Projeção do histórico no painel: `src/routes/whatsapp.js` e `public/qr.html`.
- Criação autenticada do novo pedido: `src/routes/orders.js`.
- Sincronização do novo ciclo no lead único:
  `src/services/adminPanelStatusService.js`.
- Teste: `tests/ec-delivered-repurchase-v45.test.mjs`.
- Freeze/guard: `docs/EC_DELIVERED_REPURCHASE_FREEZE_V45_20260822.md`,
  `docs/freeze/ec-delivered-repurchase-v45-20260822.json` e
  `scripts/guard-ec-delivered-repurchase-v45.mjs`.
- Contrato: pedido entregue permanece histórico; nova confirmação cria
  `EC-RECOMPRA-*`; Dropi continua dependendo de autorização manual.
- A fila V44 continua separando `AQUECIMENTO` de `Novas`; intenção comercial e
  pedido novo permanecem prioritários.
- Rollback funcional: release V44 acima, preservando pedidos, Shipments, bancos
  e mídias compartilhadas.

### Microcamada V46 — preservação da recompra na ficha EC — 2026-08-22

- Base funcional: V45, release
  `/opt/vitalismen-automacao/releases/20260822T203010Z_production-20260822-a4cc06d`.
- Correção: `src/services/ecDeliveredRepurchaseService.js` e
  `src/routes/whatsapp.js` preservam a linhagem da ordem `EC-RECOMPRA-*` durante
  o salvamento da ficha.
- Teste: `tests/ec-repurchase-sync-preservation-v46.test.mjs`.
- Freeze/guard:
  `docs/EC_REPURCHASE_SYNC_PRESERVATION_FREEZE_V46_20260822.md`,
  `docs/freeze/ec-repurchase-sync-preservation-v46-20260822.json` e
  `scripts/guard-ec-repurchase-sync-preservation-v46.mjs`.
- Preservado: pedido e Purchase já criados, entrega histórica, Dropi manual,
  preços/produtos e exclusão de AQUECIMENTO da aba global `Novas`.

### Microcamada V47 — serialização SQLite da recompra EC — 2026-08-22

- Base funcional: V46, release
  `/opt/vitalismen-automacao/releases/20260822T204600Z_production-20260822-ee9bc9d`.
- Correção: `src/services/adminPanelStatusService.js` converte
  `repurchase_cycle` para inteiro `1/0` antes de montar o script Python.
- Teste: `tests/ec-repurchase-sqlite-serialization-v47.test.mjs`.
- Freeze/guard: `docs/EC_REPURCHASE_SQLITE_SERIALIZATION_FREEZE_V47_20260822.md`,
  `docs/freeze/ec-repurchase-sqlite-serialization-v47-20260822.json` e
  `scripts/guard-ec-repurchase-sqlite-serialization-v47.mjs`.
- Preservado: ordem/Purchase existentes, entrega histórica, Dropi manual e
  separação de AQUECIMENTO da aba `Novas`.

### Microcamada V49 — recuperação da indisponibilidade WhatsApp EC — 2026-08-23

- Base oficial lida antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260822T232706Z_production-20260822-cd61ae1`,
  commit `cd61ae1df2103c31790dde2b45d03be36f3de34f`.
- Diagnóstico externo: Z-API conectada para leitura/webhook, mas saídas bloqueadas
  por assinatura inativa; renovação manual permanece responsabilidade do operador.
- Health somente leitura: `src/routes/health.js`.
- Roteamento contextual: `src/services/ecConversationBucketService.js`.
- Teste: `tests/whatsapp-outage-recovery-v49.test.mjs`.
- Freeze/guard: `docs/WHATSAPP_OUTAGE_RECOVERY_FREEZE_V49_20260823.md`,
  `docs/freeze/whatsapp-outage-recovery-v49-20260823.json` e
  `scripts/guard-whatsapp-outage-recovery-v49.mjs`.
- Preservado: clientes reais sem canário/replay, pedido `3837` sem criação
  retroativa, Dropi/Meta sem reenvio, produtos, preços, VSLs, mídias, scheduler e
  número oficial.
- A primeira tentativa transacional da V49 marcou corretamente o health como
  `degraded`, mas o helper legado exigia o literal `online`; o rollback automático
  restaurou integralmente a V48. O contrato ajustado expõe a conexão Z-API como
  `online` sem retirar `ready=false`, `outboundBlocked=true` ou
  `zapi_subscription_inactive` do estado geral.
- Rollback funcional: release V48 acima, sem remover bancos ou mídias
  compartilhadas.

### Microcamada V50 — persistência da edição manual no painel EC — 2026-08-23

- Base oficial lida antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260823T231500Z_production-20260823-cbc845b`,
  commit `cbc845b977930d586626c993d965d3633e0b929f`.
- Painel oficial: `public/qr.html`.
- Política local e testável:
  `public/panel-intelligence/customer-edit-guard-v50.js`.
- Persistência do nome: rotas autenticadas em `src/routes/whatsapp.js` e lock
  humano preservado por `src/services/customerNameResolutionService.js`; ambos
  foram inspecionados e não alterados.
- Teste: `tests/panel-manual-edit-persistence-v50.test.mjs` e navegador real com
  API simulada, duas respostas fora de ordem e recarga periódica.
- Freeze/guard: `docs/PANEL_MANUAL_EDIT_PERSISTENCE_FREEZE_V50_20260823.md`,
  `docs/freeze/panel-manual-edit-persistence-v50-20260823.json` e
  `scripts/guard-panel-manual-edit-persistence-v50.mjs`.
- Preservado: nenhum cliente real editado no teste; nenhum envio WhatsApp,
  pedido, Dropi, Meta/CAPI, produto, preço, VSL, mídia ou scheduler alterado.
- Rollback funcional: release V49 acima, preservando bancos, mensagens e mídias
  compartilhados.

### Microcamada V51 — isolamento da ficha selecionada no painel EC — 2026-08-24

- Base oficial lida antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260823T235000Z_production-20260823-a17e519`,
  commit funcional `a17e51905c88c0d8bc2d605c7f3f837f2dd5b8d1`.
- Incidente auditado em modo somente leitura: o final `1150` recebeu
  temporariamente `Mira / Carchi / Mira Principal`, dados presentes na ficha do
  final `2490`; a operação já havia restaurado `Guayaquil / Guayas` antes desta
  implementação.
- Painel oficial: `public/qr.html`.
- Política local e testável:
  `public/panel-intelligence/customer-selection-guard-v51.js`.
- Testes: `tests/panel-customer-selection-isolation-v51.test.mjs` e
  `scripts/test-panel-customer-selection-browser-v51.mjs`, com troca simulada
  `2490 -> 1150`, resposta atrasada de Mira e verificação de autosave único.
- Freeze/guard:
  `docs/PANEL_CUSTOMER_SELECTION_ISOLATION_FREEZE_V51_20260824.md`,
  `docs/freeze/panel-customer-selection-isolation-v51-20260824.json` e
  `scripts/guard-panel-customer-selection-isolation-v51.mjs`.
- Preservado: auditoria de produção sem escrita; teste sem cliente real, envio
  WhatsApp, pedido, Dropi, Meta/CAPI, produto, preço, VSL, mídia ou scheduler.
- Rollback funcional: release V50 acima, preservando bancos, mensagens e mídias
  compartilhados.

### Microcamada V52 — persistência do áudio e mídia manual no painel EC — 2026-08-24

- Base oficial lida antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260824T001100Z_production-20260824-bab7bbb`,
  commit funcional `bab7bbbb8fab1d9a539a1df12097d7ba2953a735`.
- Arquivos oficiais alterados: `public/qr.html`, `src/routes/whatsapp.js` e
  `src/services/logisticsCommunicationV29.js`.
- Causa reproduzida: o atalho `/chegou|pickup|retir|agencia|ready/i` marcava
  `Agradecimento_Agencia_01` como áudio de retirada antecipada. A API bloqueava
  a tentativa e o painel removia imediatamente a bolha provisória.
- Auditoria do catálogo ativo: 51 áudios; somente `Chegou_01`, `Chegou_02` e
  `Chegou_03` são classificados como etapa de retirada. Nove falsos positivos
  comerciais deixam de ser bloqueados.
- Testes sem envio real:
  `tests/panel-funnel-media-confirmation-v52.test.mjs`, testes V29 de logística,
  `senior:check` e `scripts/audit-ec-product-micro-layer.mjs`.
- Freeze/guard: `docs/PANEL_MEDIA_PERSISTENCE_FREEZE_V52_20260824.md`,
  `docs/freeze/panel-media-persistence-v52-20260824.json` e
  `scripts/guard-panel-media-persistence-v52.mjs`.
- Preservado: nenhum cliente recebeu mídia de teste; não houve criação/alteração
  de pedido, Dropi, Meta/CAPI, produto, preço, VSL, scheduler ou número oficial.
- Rollback funcional: release V51 acima, preservando bancos, mensagens e mídias
  compartilhados.

### Microcamada V53 — saúde e recuperação segura do pós-venda EC — 2026-08-24

- Base oficial inspecionada antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260824T020500Z_production-20260824-1bf5013`.
- Fila de retirada e antispam:
  `src/models/Shipment.js`,
  `src/services/shipmentMessageService.js`,
  `src/services/postSalePickupReconciliationPolicy.js` e
  `src/services/schedulerService.js`.
- Fila imediata Tex Ultra:
  `src/services/texUltraConfirmedPostSaleLayerService.js`.
- Isolamento da recompra:
  `src/services/reengagementService.js`,
  `src/services/conversationEngine.js` e
  `src/services/shipmentMessageService.js`.
- Guard V39 atualizado para a fonte oficial de nome
  `resolveCustomerDisplayName`, sem alterar o painel.
- Testes: `tests/shipment-pickup-notification.test.mjs` e
  `tests/post-sale-health-v53.test.mjs`.
- Freeze/guard:
  `docs/POST_SALE_HEALTH_RECOVERY_FREEZE_V53_20260824.md`,
  `docs/freeze/post-sale-health-recovery-v53-20260824.json` e
  `scripts/guard-post-sale-health-v53.mjs`.
- Preservado: nenhum canário em cliente real, nenhum replay massivo, nenhuma
  autorização Dropi, nenhuma mudança de preço/produto/VSL/checkout/Meta/pixel.
- Rollback funcional: release V52 acima, preservando bancos, pedidos, Shipments,
  mensagens e mídias compartilhadas.

### Microcamada V54 — fechamento logístico Tex Ultra EC — 2026-08-24

- Base oficial inspecionada antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260824T025315Z_production-20260824-04b1e8e`;
  hashes de `texUltraFunnelService`, `customerDataResolutionService` e
  `servientregaEcuadorAgencyService` idênticos à cópia local.
- Arquivos funcionais: `src/services/texUltraFunnelService.js`,
  `src/services/customerDataResolutionService.js` e
  `src/services/servientregaEcuadorAgencyService.js`.
- Agência: frase do cliente preservada como evidência; nome, ID e endereço do
  pedido saem do catálogo oficial. Empate oferece seleção `A/B/C` e não cria ID.
- Domicílio: texto de modalidade não é aceito como endereço; referência continua
  exclusiva do modo domiciliar.
- Confirmação: correções rotuladas voltam ao motor determinístico e o resumo é
  reapresentado antes de aceitar `SI`.
- Reparo controlado: `scripts/repair-tex-ultra-agency-order-v54.mjs`, limitado a
  um `order-id` exato, confirmação literal e backup absoluto, sem envio externo.
- Testes: `tests/tex-ultra-delivery-closure-v54.test.mjs`, regressões V27/V28 e
  `tests/whatsapp-outage-recovery-v49.test.mjs` incluído no `senior:check`.
- Freeze/guard: `docs/TEX_ULTRA_DELIVERY_CLOSURE_FREEZE_V54_20260824.md`,
  `docs/freeze/tex-ultra-delivery-closure-v54-20260824.json` e
  `scripts/guard-tex-ultra-delivery-closure-v54.mjs`.
- Preservado: preços, produtos, VSL, checkout, Dropi bloqueado, Meta/CAPI, pixel,
  Z-API, número oficial, mídia, pós-venda e scheduler.
- Rollback funcional: release V53 acima e backup específico do pedido reparado.

### Microcamada V55 — persistência integral da ficha EC — 2026-08-24

- Base oficial inspecionada antes da alteração: release
  `/opt/vitalismen-automacao/releases/20260824T040419Z_production-20260824-8801624`,
  commit `c8bcfe9c805aee0568d79040b533c96502d11f82`.
- Painel oficial: `public/qr.html`; política testável no navegador:
  `public/panel-intelligence/customer-form-persistence-guard-v55.js`.
- API e materialização de agência: `src/routes/whatsapp.js` e
  `src/services/panelCustomerFormPersistenceService.js`.
- Varredura somente leitura: 199 pedidos e 856 estados EC. Encontrados dois
  pedidos de agência com endereço vazio (finais 4663 e 1150) e uma ficha antiga
  cujo telefone do rascunho divergia da conversa (5541/4364).
- Reparo controlado: `scripts/repair-panel-customer-form-v55.mjs`, limitado aos
  três registros exatos, com confirmação literal e backup absoluto.
- Teste: `tests/panel-customer-form-persistence-v55.test.mjs`, mais regressões
  V50, V51 e V54 no guard dedicado.
- Freeze/guard: `docs/PANEL_CUSTOMER_FORM_PERSISTENCE_FREEZE_V55_20260824.md`,
  `docs/freeze/panel-customer-form-persistence-v55-20260824.json` e
  `scripts/guard-panel-customer-form-persistence-v55.mjs`.
- Preservado: mensagens e pedido entregue histórico; nenhum WhatsApp, Meta/CAPI,
  Dropi, produto, preço, VSL, checkout, mídia, pós-venda ou scheduler alterado.
- Rollback funcional: release V54 acima e backup específico V55.

### Microcamada V56 — reparo residual exato da ficha EC — 2026-08-24

- Base oficial inspecionada: release
  `/opt/vitalismen-automacao/releases/20260824T043635Z_production-20260824-0642d0d`,
  commit `0642d0d7c8f1a7d1a406093bfdfe02a09df4e333`.
- Resultado de ativação V55:
  `docs/PANEL_CUSTOMER_FORM_PERSISTENCE_ACTIVATION_RESULT_V55_20260824.md`.
- Reparo controlado: `scripts/repair-panel-customer-residual-v56.mjs`, limitado
  a quatro pedidos de agência e aos estados exatos 5201/6060.
- Teste: `tests/panel-customer-residual-repair-v56.test.mjs`, mais a regressão
  V55 no guard dedicado.
- Freeze/guard: `docs/PANEL_CUSTOMER_RESIDUAL_REPAIR_FREEZE_V56_20260824.md`,
  `docs/freeze/panel-customer-residual-repair-v56-20260824.json` e
  `scripts/guard-panel-customer-residual-repair-v56.mjs`.
- Preservado: pedido enviado `EC-MSWR401B-KNHS`, mensagens, Meta/CAPI, Dropi,
  produtos, preços, VSL, checkout, mídia, pós-venda e scheduler.
- Rollback funcional: release V55 acima e backup específico V56.

### Microcamada V57 — alias local da ficha 5541 — 2026-08-24

- Base oficial inspecionada: release
  `/opt/vitalismen-automacao/releases/20260824T045200Z_production-20260824-e17aa9d`,
  commit `e17aa9d8c3e240beac7f6ddd9b5f116f9df63d00`.
- Resultado de ativacao V56:
  `docs/PANEL_CUSTOMER_RESIDUAL_REPAIR_ACTIVATION_RESULT_V56_20260824.md`.
- Reparo: `scripts/repair-panel-customer-alias-v57.mjs`, limitado ao alias
  `_id` `6a7de6b3f24ae26732b45816` e ao estado canonico V55 usado como fonte.
- Freeze/guard: `docs/PANEL_CUSTOMER_ALIAS_REPAIR_FREEZE_V57_20260824.md`,
  `docs/freeze/panel-customer-alias-repair-v57-20260824.json` e
  `scripts/guard-panel-customer-alias-repair-v57.mjs`.
- Preservado: pedidos, mensagens, Shipments, lead, Dropi, Meta/CAPI, produto,
  preco, funil, midia, pos-venda e scheduler.
- Rollback funcional: release V56 acima e backup especifico V57.

### Microcamada V58 — frasco e continuidade do B01 Tex Ultra — 2026-08-24

- Base oficial inspecionada: release
  `/opt/vitalismen-automacao/releases/20260824T045910Z_production-20260824-33e48fc`,
  commit `33e48fc82d480646993fe52abdb9a31bf071357d`.
- Painel oficial alterado: `public/qr.html`, somente nas referencias Tex Ultra
  do M01, do bloco `tex_ultra_inicio_completo` e na reconciliacao persistente
  das etapas manuais do mesmo bloco.
- Arquivo oficial preservado: `public/media/sales/ec/tex_ultra.png`, SHA-256
  `450122a3db3823d012770a20f25f311be66a564b8fb23d9d0d47f0207d3ce2f7`.
- Teste: `tests/panel-tex-ultra-bottle-block-v58.test.mjs`.
- Freeze/guard: `docs/PANEL_TEX_ULTRA_BOTTLE_BLOCK_FREEZE_V58_20260824.md`,
  `docs/freeze/panel-tex-ultra-bottle-block-v58-20260824.json` e
  `scripts/guard-panel-tex-ultra-bottle-block-v58.mjs`.
- Preservado: sequencia B01, tabela promocional oficial, demais produtos,
  Dropi, Meta/CAPI, Z-API, numero, memoria, scheduler e pos-venda.
- Rollback funcional: release V57 acima, preservando bancos, mensagens,
  pedidos e midias compartilhadas.

### Microcamada V59 — saneamento Baileys/libsignal/protobufjs — 2026-08-24

- Base oficial inspecionada: release
  `/opt/vitalismen-automacao/releases/20260824T123239Z_production-20260824-812fb25`,
  commit funcional `812fb25f0e585c0906cde47f4d4b1570511c3fda`.
- Arquivos de dependencia oficiais: `package.json` e `package-lock.json`.
- Baileys preservado em `6.7.24`; `libsignal` atualizado para a release oficial
  `6.0.0`, commit `bcea72df9ec34d9d9140ab30619cf479c7c144c7`.
- `protobufjs@6.8.8` removido; a cadeia inteira usa `protobufjs@7.6.5`.
- Teste sem transporte: `tests/baileys-libsignal-security-v59.test.mjs` carrega
  Baileys e libsignal sem criar socket, sessao ou mensagem.
- Freeze/guard: `docs/BAILEYS_LIBSIGNAL_SECURITY_FREEZE_V59_20260824.md`,
  `docs/freeze/baileys-libsignal-security-v59-20260824.json` e
  `scripts/guard-baileys-libsignal-security-v59.mjs`.
- Preservado: Z-API oficial, painel, numero, funis, produtos, precos, VSL,
  checkout, Dropi, Meta/CAPI, pixel, midias, pedidos, scheduler e pos-venda.
- Rollback funcional: release V58 acima, preservando bancos, mensagens,
  pedidos e midias compartilhadas.

### Microcamada V60 — entrega do bônus após retirada — 2026-08-24

- Base oficial inspecionada: release
  `/opt/vitalismen-automacao/releases/20260824T131742Z_production-20260824-c7061a1`,
  com os arquivos oficiais locais e remotos idênticos antes da alteração.
- Serviço oficial alterado: `src/services/shipmentMessageService.js`, somente
  para aplicar uma chave semântica própria ao texto do bônus por pedido/guia.
- Gatilho logístico preservado em
  `src/services/shipmentStatusDispatcherService.js`: `ENTREGADO` continua
  chamando `delivered_bonus` e `notifyPickupBonus`.
- Testes: `tests/pickup-bonus-delivery-v60.test.mjs` e
  `tests/shipment-pickup-notification.test.mjs`.
- Freeze/guard: `docs/PICKUP_BONUS_DELIVERY_FREEZE_V60_20260824.md`,
  `docs/freeze/pickup-bonus-delivery-v60-20260824.json` e
  `scripts/guard-pickup-bonus-delivery-v60.mjs`.
- Preservado: histórico, hash, lock, dedupe físico, bloqueio de áudio já
  entregue, produtos, preços, VSL, checkout, Dropi, Meta/CAPI, pixel, Z-API,
  número oficial e scheduler único.
- Rollback funcional: release V59 acima, preservando comprovantes, mensagens,
  pedidos, Shipments e deduplicação persistida.

### Microcamada V61 — atribuição Meta EC Protocolo G — 2026-08-24

- Base oficial inspecionada em modo somente leitura: release
  `/opt/vitalismen-automacao/releases/20260824T161720Z_production-20260824-bdffb62`,
  com os arquivos runtime locais e remotos idênticos antes da alteração.
- Contrato e roteamento: `src/services/metaProtocoloGAttributionService.js`.
- Recepção e persistência: `src/routes/whatsapp.js`,
  `src/models/VslVisit.js` e `src/models/MetaAttributionCorrelation.js`.
- Correlação e vínculo com pedido: `src/services/metaAttributionBridgeService.js`
  e `src/services/metaAttributionService.js`.
- Purchase e Dataset específico: `src/services/metaConversionsService.js` e
  `src/models/Order.js`.
- Observabilidade: `src/routes/funnelMetrics.js`,
  `src/services/funnelMetricsService.js` e `public/funnel-metrics.html`.
- Teste integrado sem efeito externo:
  `tests/meta-ec-protocolo-g-attribution-v61.test.mjs`.
- Último gate local: fixture oficial vendorado em
  `tests/fixtures/meta-ec-protocolo-g-maxlien-payload.json`, projeto-fonte
  `VILALIEMEN_PROTOCOLO_G_OFICIAL`, commit read-only
  `ad0ad71bda41e52cbfb4462527b2a38c31005718` e SHA-256
  `ce253997d309e5ab921f94506a119302d3bf12d5560aa1fdac8b5c9ee4b5afe8`.
- CI, testes e guards usam somente o fixture local; o projeto-fonte não é uma
  dependência de execução.
- Semântica congelada: `fbp` isolado não constitui atribuição nem renova TTL;
  `attributionCapturedAt` é auditoria opcional; campos publicitários expirados
  omitidos pelo Vilaliemen não são retidos ou reconstruídos; Purchase usa
  `https://vilaliemen.shop/protocolo-g` sem query string.
- Freeze/guard candidato:
  `docs/META_EC_PROTOCOLO_G_ATTRIBUTION_FREEZE_V61_20260824.md`,
  `docs/freeze/meta-ec-protocolo-g-attribution-v61-20260824.json` e
  `scripts/guard-meta-ec-protocolo-g-attribution-v61.mjs`.
- Estado: somente implementação e testes locais; deploy, PM2, `.env` de
  produção, Meta, WhatsApp e banco oficial não foram alterados.
- Preservado: Colômbia, Vilaliemen/VTurb, Teledone, Z-API, número e mensagens,
  `/n/`, checkout, pagamentos, Dropi, webhooks e automações.
- Rollback futuro: commit base
  `318bc5dce947722eb257776a233c110f52422421` ou release V60 ativa acima.

### Microcamada V62 — conversão e métricas do Protocolo G — 2026-08-26

- Base Vitalismen inspecionada: release
  `/opt/vitalismen-automacao/releases/20260825T030459Z_production-20260825-75ed74b`.
- Fonte VSL inspecionada diretamente em `/opt/cloaker`, sem Git local, antes
  da alteração.
- Arquivos Vitalismen autorizados: contrato, schema aditivo, endpoint de
  etapas, projeção/agregação de métricas e `public/funnel-metrics.html`.
- Arquivos VSL autorizados:
  `/opt/cloaker/routes/metaEcProtocoloGBridge.js`,
  `/opt/cloaker/private/vsl/protocolo-g.html` e
  `/opt/cloaker/public/assets/js/meta-ec-protocolo-g-bridge.js`.
- A CTA secundária aparece aos 12 minutos; a CTA final do VTurb permanece
  controlada pelo player e não foi editada.
- O painel separa Protocolo G de `EC geral` e expõe entrada, vídeo, 25%, 50%,
  CTA, formulário, WhatsApp, conversa atribuída, venda e Purchase.
- Etapas são observabilidade: não enviam Meta, não criam lead, não rodam
  vendedor e não enviam mensagem.
- Congelamento e rollback:
  `docs/PROTOCOLO_G_CONVERSION_FREEZE_V62_20260826.md`.
- Estado atual: implementação local validada; publicação e hashes de backup
  serão registrados no resultado de ativação depois da troca real.

### Microcamada V63 — leitura pós-correção por anúncio — 2026-08-26

- Fonte oficial Vitalismen: release V62 ativa
  `/opt/vitalismen-automacao/releases/20260826T051500Z_production-20260826-10dd893`.
- Corte de medição: `2026-08-26T05:13:18.000Z`.
- Projeção autenticada: `src/routes/funnelMetrics.js`.
- Agregação pós-corte por anúncio: `src/services/funnelMetricsService.js`.
- Interface: `public/funnel-metrics.html`.
- Freeze e guard:
  `docs/PROTOCOLO_G_AD_METRICS_FREEZE_V63_20260826.md`,
  `docs/freeze/protocolo-g-ad-metrics-v63-20260826.json` e
  `scripts/guard-protocolo-g-ad-metrics-v63.mjs`.
- Preservado integralmente: `/opt/cloaker`, VSL/VTurb, CTA, bridge, anúncios,
  Meta/CAPI, WhatsApp, pedidos, produto, preço, checkout e Dropi.
- Rollback: reativar a tag/release V62 `production-20260826-10dd893`.

### Microcamada candidata V64 — nome completo obrigatório na Dropi EC — 2026-08-26

- Base oficial inspecionada em modo somente leitura: release
  `/opt/vitalismen-automacao/releases/20260826T054900Z_production-20260826-cc85952`.
- Serviço canônico do payload: `src/services/droppiEcuadorService.js`.
- Gates autenticados de autorização, envio e preparo manual:
  `src/routes/shipments.js`.
- Teste/guard:
  `tests/dropi-customer-full-name-v64.test.mjs` e
  `scripts/guard-dropi-customer-full-name-v64.mjs`.
- Herança e manifesto:
  `src/services/dropiCustomerFullNameFreezeRuntimeGuardV64.js` e
  `docs/freeze/dropi-customer-full-name-v64-20260826.json`.
- Freeze e auditoria:
  `docs/DROPI_CUSTOMER_FULL_NAME_FREEZE_V64_20260826.md` e
  `docs/AUDITORIA_GARGALOS_POS_VENDA_EC_20260826.md`.
- Estado: somente código local e testes; sem deploy, Dropi, WhatsApp, Meta/CAPI,
  banco ou PM2 alterado.
- Preservado: produto, preço, checkout, VSL, agência, telefone, funil,
  scheduler, pós-venda, rastreio e pedidos já enviados.

## Candidata local V65 — 2026-08-26

Fonte oficial local: raiz marcada por `.vitalismen-official-root`. Baseline de
produção somente leitura:
`/opt/vitalismen-automacao/releases/20260826T054900Z_production-20260826-cc85952`.

Arquivos-fonte da correção:

- `src/services/panelCustomerReadModelService.js` — projeção canônica da ficha;
- `src/services/panelGlobalCustomerSearchService.js` — busca global read-only;
- `public/panel-intelligence/remote-chat-search-v65.js` — debounce/mesclagem;
- `src/services/dropiRejectedReviewResolutionService.js` — transição atômica;
- `src/services/postSaleNotificationDecisionService.js` — anti-repetição;
- `src/services/dropiShipmentReconciliationService.js` — matching fail-closed;
- `src/models/DropiSyncCycle.js` e
  `src/services/dropiSyncObservabilityService.js` — relatório por ciclo;
- `scripts/reconcile-post-sale-historical-v65.mjs` — DRY RUN histórico;
- `tests/post-sale-gargalos-v65.test.mjs` — regressão integral;
- `docs/POST_SALE_GARGALOS_FREEZE_V65_20260826.md` — contrato operacional;
- `docs/freeze/post-sale-gargalos-v65-20260826.json` — hashes da candidata.

Nenhum arquivo da VPS foi substituído, nenhum symlink ou PM2 foi alterado e
nenhuma mensagem/pedido real foi produzido.

## Candidata local V66 — 2026-08-26

Fonte oficial: branch local `codex/post-sale-safety-v66`, baseada na tag
V65 `production-20260826-1a3b9a5`. Produção contida em estado parado e symlink
de baseline `20260826T054900Z_production-20260826-cc85952`.

Arquivos oficiais da correção:

- `src/services/postSaleSafetyV66Service.js` — estágios, chave, gate e modos;
- `src/services/postSaleNotificationDecisionService.js` — decisão/lock/ledger;
- `src/services/guidePrintDispatcherService.js` — decisão antes da mídia;
- `src/services/shipmentMessageService.js` — barreira de texto/PDF/imagem;
- `src/services/schedulerService.js` e `src/index.js` — startup fail-closed;
- `src/services/droppiEcuadorBrowserService.js` — modos explícitos do sync;
- `src/models/OperationalSafetyState.js` — contrato persistente de versão;
- `scripts/reconcile-post-sale-safety-v66.mjs` — bridge REPORT_ONLY por padrão;
- `scripts/assert-post-sale-data-compatibility-v66.mjs` — bloqueio de target;
- `tests/post-sale-safety-v66.test.mjs` — 44 cenários permanentes, incluindo todas as bordas logísticas automáticas e a matriz explícita de rerun/restart/reconciliação/rollback;
- `docs/POST_SALE_SAFETY_FREEZE_V66_20260826.md` — contrato normativo;
- `docs/INCIDENTE_V65_REPLAY_E_STARTUP_20260826.md` — incidente auditável;
- `docs/POST_SALE_V66_COMPATIBILITY_MATRIX.md` — writer × runtime;
- `docs/POST_SALE_V66_OUTBOUND_INVENTORY.md` — caminhos e bypasses;
- `docs/freeze/post-sale-safety-v66-20260826.json` — hashes V66.

Estado: release candidate local em preparação. Bridge não executado, estado
persistente V66 não criado, mutações operacionais desabilitadas por padrão e
nenhuma alteração realizada no VPS.

## Candidata local V67 — cadeia canônica de guards — 2026-08-26

- Parent imutável: manifesto V66 com SHA-256
  `f00afd694d897bfc5d92da69c173bd834612319250b32909b578765b608d2cb9`.
- Runtime canônico:
  `src/services/runtimeGuardChainFreezeRuntimeGuardV67.js`.
- Contexto formal e escopado:
  `src/services/successorGuardContextService.js`.
- Guard estático e testes:
  `scripts/guard-runtime-chain-v67.mjs` e
  `tests/runtime-guard-chain-v67.test.mjs`.
- Freeze/manifest:
  `docs/GUARD_CHAIN_SEMANTICS_FREEZE_V67_20260826.md` e
  `docs/freeze/runtime-guard-chain-v67-20260826.json`.
- Helper-fonte auditado: `ops/vitalismen-stage`; o helper instalado não foi
  alterado e depende de autorização posterior.
- Produção de referência preservada:
  `/opt/vitalismen-automacao/releases/20260826T215201Z_production-20260826-c97c298`,
  runtime parado. Nenhum staging, deploy, permit, bridge, mensagem, Dropi ou
  mutação de banco foi executado pela V67.

## Candidata local V68 — segurança do helper de deploy — 2026-08-27

- Parent imutável: `runtime-guard-chain-v67-20260826`.
- Fonte oficial corrigida: `ops/vitalismen-stage`.
- Contrato estático compartilhado:
  `scripts/lib/deploy-helper-contract-v68.mjs`.
- Guard e runtime canônicos:
  `scripts/guard-deploy-helper-runtime-safety-v68.mjs` e
  `src/services/deployHelperRuntimeSafetyFreezeRuntimeGuardV68.js`.
- Harness sem rede/VPS:
  `tests/deploy-helper-runtime-safety-v68.test.mjs`.
- Freeze/manifest:
  `docs/DEPLOY_HELPER_RUNTIME_SAFETY_FREEZE_V68_20260827.md` e
  `docs/freeze/deploy-helper-runtime-safety-v68-20260827.json`.
- Compatibilidade de dados preservada em V66; nenhuma lógica comercial,
  mensagem, pedido, scheduler, bridge, Dropi APPLY, PM2, `/current` ou helper
  instalado é alterado por esta candidata local.

## Candidata local V69 — stage por ref remota exata — 2026-08-27

- Parent imutável: `deploy-helper-runtime-safety-v68-20260827`, manifesto
  SHA-256 `90c1c19433d5f5a2f358be4c0b7aead6f3d8e81615df8005ea62f9348a0dad1e`.
- Fonte oficial local: `ops/vitalismen-stage`; helper instalado na VPS não foi
  alterado.
- Contrato estático:
  `scripts/lib/deploy-stage-source-ref-contract-v69.mjs`.
- Guard e runtime canônicos:
  `scripts/guard-deploy-stage-source-ref-safety-v69.mjs` e
  `src/services/deployStageSourceRefSafetyFreezeRuntimeGuardV69.js`.
- Harness do caminho real `stage`:
  `tests/deploy-stage-source-ref-safety-v69.test.mjs`.
- Freeze/manifest:
  `docs/DEPLOY_STAGE_SOURCE_REF_SAFETY_FREEZE_V69_20260827.md` e
  `docs/freeze/deploy-stage-source-ref-safety-v69-20260827.json`.
- Fonte Git: full ref exata autorizada + COMMIT e TREE aprovados; checkout
  detached; `production` obrigatoriamente inalterada; tag de produção não é
  requisito para staging.
- Estado: candidata exclusivamente local, sem push, tag, merge, instalação,
  release VPS, alteração de `/current`, PM2, bridge, mensagem, Dropi ou mutação
  de produção. Compatibilidade de dados permanece V66.

## Registro V70 — publicação/attestation imutável (2026-08-27)

- Helper versionado: `ops/vitalismen-stage`.
- Contrato: `scripts/lib/deploy-publication-attestation-contract-v70.mjs`.
- Guard estático: `scripts/guard-deploy-publication-attestation-safety-v70.mjs`.
- Runtime canônico: `src/services/deployPublicationAttestationSafetyFreezeRuntimeGuardV70.js`.
- Manifesto: `docs/freeze/deploy-publication-attestation-safety-v70-20260827.json`.
- Freeze: `docs/DEPLOY_PUBLICATION_ATTESTATION_SAFETY_FREEZE_V70_20260827.md`.
- Teste: `tests/deploy-publication-attestation-safety-v70.test.mjs`.
- Cadeia: V70 → V69 → V68 → V67 → V66; compatibilidade de dados permanece 66.
- Estado desta alteração: somente local/versionado; sem push, tag real, instalação do
  helper, stage real, publicação real, ativação, mudança em `current` ou ação PM2.

## Registro V71 — strict read-only global (2026-08-27)

- Serviço/gate central: `src/services/strictReadOnlyObservationService.js`.
- Startup/HTTP: `src/index.js` e `src/config/db.js`.
- Superfícies Z-API/VSL/painel/health: `src/routes/zapi.js`,
  `src/routes/whatsapp.js`, `src/routes/auth.js` e `src/routes/health.js`.
- Defesas de outbound/dedupe/Shipment: `src/services/zapiClient.js`,
  `src/services/outboundDedupeService.js`,
  `src/services/droppiEcuadorBrowserService.js` e `src/whatsapp/send*.js`.
- Baseline oficial read-only:
  `scripts/audit-document-level-baseline-readonly.mjs` e
  `tests/document-level-baseline-readonly.test.mjs`.
- Guard estático/runtime:
  `scripts/guard-strict-read-only-observation-safety-v71.mjs` e
  `src/services/strictReadOnlyObservationSafetyFreezeRuntimeGuardV71.js`.
- Manifesto/freeze:
  `docs/freeze/strict-read-only-observation-safety-v71-20260827.json` e
  `docs/STRICT_READ_ONLY_OBSERVATION_SAFETY_FREEZE_V71_20260827.md`.
- Teste integrado: `tests/strict-read-only-observation-safety-v71.test.mjs`.
- Cadeia: V71 → V70 → V69 → V68 → V67 → V66 → ancestrais; data
  compatibility permanece 66.
- Estado: candidata somente local. V70 histórica byte-intact; produção,
  helper instalado, `/current`, PM2 e dados de produção não foram alterados.

## Registro V72 — alinhamento do helper à cadeia runtime V71 (2026-08-27)

- Freeze ID: `deploy-helper-v71-chain-alignment-safety-v72`.
- Parent byte-intact: manifesto V71 SHA-256
  `9321d038b53eaa5148c37fc6662d184a95e6b7fd8e623488b8f54a011df8de86`.
- Fonte oficial local do helper: `ops/vitalismen-stage`.
- Contrato/guard:
  `scripts/lib/deploy-helper-v71-chain-alignment-contract-v72.mjs` e
  `scripts/guard-deploy-helper-v71-chain-alignment-safety-v72.mjs`.
- Wrapper de freeze/deploy:
  `src/services/deployHelperV71ChainAlignmentSafetyFreezeGuardV72.js`; ele
  termina validando `npm run guard:runtime-chain-v71`.
- Testes:
  `tests/deploy-helper-v71-chain-alignment-v72.test.mjs` e harness sintético
  herdado de `tests/deploy-publication-attestation-safety-v70.test.mjs`.
- Freeze/manifest:
  `docs/DEPLOY_HELPER_V71_CHAIN_ALIGNMENT_SAFETY_FREEZE_V72_20260827.md` e
  `docs/freeze/deploy-helper-v71-chain-alignment-safety-v72-20260827.json`.
- Versões: `FREEZE_VERSION=72`, `DEPLOY_HELPER_CONTRACT_VERSION=72`,
  `RUNTIME_GUARD_CHAIN_VERSION=71`, `DATA_COMPATIBILITY_VERSION=66`.
- Estado: somente local; sem push, tag, instalação, VPS stage, publicação,
  permit, `/current`, PM2, mensagens, Dropi, bridge ou mutação de dados.

## Registro V73 — destinos Meta e parceria publicitária (2026-08-28)

- Serviço/fonte única:
  `src/services/metaDestinationRegistryService.js`.
- Integração CAPI preservada:
  `src/services/metaConversionsService.js`.
- Endpoint público redigido:
  `src/routes/health.js`, `GET /api/health/meta-destination`, pelo proxy Nginx
  oficial já existente de `/api/health/`.
- Resolvedor Browser sem Pixel fixo divergente:
  `public/n/index.html`.
- Helper operacional DRY RUN por padrão:
  `scripts/manage-meta-destinations-v73.mjs`.
- Configuração persistente oficial fora da release:
  `/opt/vitalismen-automacao/shared/config/meta-destinations.json`,
  `root:root 0600`.
- Segredos opcionais oficiais fora da release/Git:
  `/opt/vitalismen-automacao/shared/secrets/meta-destinations.json`,
  `root:root 0600`.
- Testes:
  `tests/meta-partner-destination-registry-v73.test.mjs`.
- Freeze, runbook e incidente:
  `docs/META_PARTNER_DESTINATION_REGISTRY_FREEZE_V73_20260828.md`,
  `docs/META_PARTNER_ACCOUNT_RUNBOOK_20260828.md` e
  `docs/INCIDENTE_502_RECOVERY_V72_20260828.md`.
- Dataset EC principal preservado no bootstrap: `1468946114265008`.
- Dataset Tex Ultra Protocolo G preservado: `2048099902484149`.
- Sem token no Git/frontend/API/log. Conta parceira usa compartilhamento do
  Dataset existente; troca real usa perfil inativo + ativação atômica.
- `plan-partner` deriva o perfil ativo e recusa perfil histórico; a ativação
  exige perfil ativo e Dataset novo esperados antes de qualquer `--apply`.
- Mutações do helper usam lock exclusivo e escrita atômica sincronizada;
  concorrência ou lock pendente falham fechados.
- Envelope operacional preservado: helper/freeze V72, runtime V71
  `STRICT_READ_ONLY`, data compatibility V66.

## Registro V74 — sucessor do FREEZE_LOCK_EC para destino Meta dinâmico (2026-08-28)

- Freeze histórico preservado sem edição: `FREEZE_LOCK_EC.json`, SHA-256
  `38fb689fe10e9d8d2794397ace313e0a71cbcf131691e7b87ac8b3aaa2be0603`.
- Contrato sucessor explícito: `FREEZE_LOCK_EC_V74.json`.
- Contrato executável:
  `scripts/lib/freeze-lock-ec-meta-dynamic-v74-contract.mjs`.
- Entrypoint histórico obrigatório, agora consciente da sucessão:
  `scripts/guard-freeze-lock-ec.mjs`.
- Guard estático/runtime:
  `scripts/guard-freeze-lock-ec-meta-dynamic-v74.mjs` e
  `src/services/freezeLockEcMetaDynamicFreezeRuntimeGuardV74.js`.
- Testes positivos, negativos, comportamentais e parse inline:
  `tests/freeze-lock-ec-meta-dynamic-v74.test.mjs`.
- Freeze/manifesto:
  `docs/FREEZE_LOCK_EC_META_DYNAMIC_V74_20260828.md` e
  `docs/freeze/freeze-lock-ec-meta-dynamic-v74-20260828.json`.
- Parent V73 imutável: commit
  `6c759973f2d4de3f49bf8157a5a449b8aba4e894`, tree
  `545089287546a4c51ad58cc93690014297a29a4c`, manifesto SHA-256
  `f3892d723313493b9a3ecd88cba0635e912d8c7a3a7fc954ff3cd8cbc9cdb836`.
- O helper oficial `ops/vitalismen-stage` permanece byte-intacto, SHA-256
  `47acfd910326d36fcdd779edebda42fb7ecd1c8faf83cd5a9faaef1c3110f631`.
- Sem alteração nos arquivos funcionais Meta V73. Sem push, tag, deploy,
  inicialização de registry, evento Meta ou mutação de produção nesta missão.

## Registro V75 — isolamento local de canário (2026-08-28)

- Fonte única do gate: `src/services/canaryIsolationV75Service.js`.
- Único destinatário candidato: QA `5515998038637`, por igualdade integral.
- Fronteiras: inbound Z-API/Baileys/VSL, outbound, provider, decisões pós-venda,
  consultas/loops de status, retirada, prova, bônus e carrier sweep.
- Dropi e Meta: bloqueio incondicional enquanto a V75 estiver aplicada.
- Origem oficial: `/n/` permanece exclusivamente Tex Ultra; metadado Nitrix
  legado conflitante é recusado, sem confundir `/nitrix` com `/n`.
- Guard/runtime/teste:
  `scripts/guard-canary-isolation-v75.mjs`,
  `src/services/canaryIsolationSafetyFreezeRuntimeGuardV75.js` e
  `tests/canary-isolation-v75.test.mjs`.
- Freeze/manifesto:
  `docs/CANARY_ISOLATION_SAFETY_FREEZE_V75_20260828.md` e
  `docs/freeze/canary-isolation-safety-v75-20260828.json`.
- Cadeia: V75 → V74 → V73 → V72 → V71; runtime guard 71 e dados 66
  preservados.
- Estado: somente a pasta local oficial; sem alteração de `.env`, VPS,
  `/current`, PM2, banco, provider, schedulers, mensagens, tráfego, push, tag,
  stage ou deploy.

## Registro V76 — semântica do health para bridge persistente V66 (2026-08-28)

- Freeze ID: `deploy-health-bridge-semantics-v76`.
- Causa corrigida: `bridgeComplete=true` comprova que a migração persistente A4
  terminou; não representa bridge operacional ligada.
- Helper versionado: `ops/vitalismen-stage`; o health agora exige também dados
  66 e runtime mínimo 66 antes de aceitar a candidata.
- Trava operacional preservada:
  `POST_SALE_V66_COMPATIBILITY_BRIDGE_READY=false`, mutações desligadas,
  autorizações vazias, zero schedulers e Dropi `REPORT_ONLY`.
- Contrato/guard/testes:
  `scripts/lib/deploy-health-bridge-semantics-contract-v76.mjs`,
  `scripts/guard-deploy-health-bridge-semantics-v76.mjs` e
  `tests/deploy-health-bridge-semantics-v76.test.mjs`.
- Runtime/freeze/manifesto:
  `src/services/deployHealthBridgeSemanticsSafetyFreezeRuntimeGuardV76.js`,
  `docs/DEPLOY_HEALTH_BRIDGE_SEMANTICS_FREEZE_V76_20260828.md` e
  `docs/freeze/deploy-health-bridge-semantics-v76-20260828.json`.
- `src/routes/health.js`, banco, bridge, providers, integrações e schedulers
  permanecem sem alteração.
- Cadeia: V76 → V75 → V74 → V73 → V72 → V71; runtime guard 71 e dados 66.
- Estado: candidata somente local; sem push, tag, stage, deploy, VPS, `/current`,
  PM2, `.env`, banco, mensagem, canário ou tráfego.

## Registro V77 — controle temporizado do canário QA (2026-08-28)

- Serviço runtime: `src/services/canaryControllerV77Service.js`.
- Contrato de perfil, attestation, overlay e permit:
  `scripts/lib/canary-controller-contract-v77.mjs`.
- Helper versionado e comandos futuros: `ops/vitalismen-stage`,
  `v77-canary-authorize`, `v77-canary-validate`, `v77-canary-activate` e
  `v77-canary-contain`.
- Único QA e cinco allowlists: `5515998038637`.
- Permit: uso único, máximo dez minutos; janela: máximo sessenta minutos;
  expiração: fail-closed em cada fronteira V75.
- Baseline imutável V76: release
  `20260828T210000Z_production-20260828-297324a`, commit
  `297324afa20ae5d59fbcb6080eae2e62c4841c8b`, tree
  `56a2b2cdc5c3062d1b90b7906bb48c705ab7d865` e tag
  `production-20260828-297324a`.
- Guard/runtime/testes: `scripts/guard-canary-controller-v77.mjs`,
  `src/services/canaryControllerSafetyFreezeRuntimeGuardV77.js` e
  `tests/canary-controller-v77.test.mjs`.
- Freeze/manifesto: `docs/CANARY_CONTROLLER_SAFETY_FREEZE_V77_20260828.md` e
  `docs/freeze/canary-controller-safety-v77-20260828.json`.
- Cadeia: V77 → V76 → V75 → V74 → V73 → V72 → V71; runtime guard 71 e dados
  66 preservados.
- Estado: microlayer somente local; sem commit, push, tag, stage, deploy, VPS,
  helper instalado, `/current`, PM2, `.env`, banco, provider, integração,
  scheduler, mensagem, canário ou tráfego.

## Registro V77H — hotfix de stdin do verificador PM2 (2026-08-29)

- Base V77 imutável: commit
  `5bedd9154c4ba0b69f0477e059473dcf7012d38a`, tree
  `681b6fd3249065e6b745eb346cbc5ff093185d1e`.
- Causa: pipe `pm2 jlist` competia com o heredoc de `node -` pelo mesmo stdin,
  podendo gerar `EPIPE` no produtor antes da leitura do JSON.
- Contrato corretivo:
  `scripts/lib/canary-controller-pm2-stdin-hotfix-v77h-contract.mjs`.
- Helper local candidato: `ops/vitalismen-stage`; o JavaScript e o JSON PM2
  ficam em canais separados e o stdin é lido integralmente até EOF.
- Proteção adicional sem expansão operacional: fingerprint dos processos PM2
  externos deve permanecer idêntico antes/depois do restart exclusivo do alvo.
- Guard/runtime/teste:
  `scripts/guard-canary-controller-pm2-stdin-hotfix-v77h.mjs`,
  `src/services/canaryControllerPm2StdinHotfixSafetyFreezeRuntimeGuardV77H.js`
  e `tests/canary-controller-pm2-stdin-hotfix-v77h.test.mjs`.
- Freeze/manifesto:
  `docs/CANARY_CONTROLLER_PM2_STDIN_HOTFIX_FREEZE_V77H_20260829.md` e
  `docs/freeze/canary-controller-pm2-stdin-hotfix-v77h-20260829.json`.
- V77 permanece como ancestral histórico; perfil, overlay, permit,
  attestation, health, expiração, ativação e contenção não mudam.
- Cadeia: V77H → V77 → V76 → V75 → V74 → V73 → V72 → V71; runtime guard 71
  e dados 66 preservados.
- Estado: candidata somente local; sem commit, push, tag, stage, deploy, VPS,
  helper instalado, `/current`, PM2, `.env`, banco, provider, integração,
  scheduler, mensagem, canário, bot ou tráfego.

## Registro V77H2 — reset da política de health do canário (2026-08-29)

- Base V77H imutável: commit
  `23c81c762d58108307860d53770805acbd0e0ba8`, tree
  `2c40ec813cf70bb200f7d12d6ebc31443b664f6d`.
- Causa: o PM2 preservava `SAFE_OBSERVATION_POLICY=STRICT_READ_ONLY` porque a
  chave não existia no overlay QA, produzindo falso negativo do health.
- Correção única: `scripts/lib/canary-controller-contract-v77.mjs` materializa
  `SAFE_OBSERVATION_POLICY=` para sobrescrever o valor herdado.
- Helper `ops/vitalismen-stage` preservado integralmente com SHA-256
  `ff3d9c5ac129a98902b12ecda443cf97876b32142561ad46c70f3540c87c5853`.
- Guard/runtime/teste:
  `scripts/guard-canary-controller-health-policy-reset-v77h2.mjs`,
  `src/services/canaryControllerHealthPolicyResetSafetyFreezeRuntimeGuardV77H2.js`
  e `tests/canary-controller-health-policy-reset-v77h2.test.mjs`.
- Freeze/manifesto:
  `docs/CANARY_CONTROLLER_HEALTH_POLICY_RESET_FREEZE_V77H2_20260829.md` e
  `docs/freeze/canary-controller-health-policy-reset-v77h2-20260829.json`.
- Cinco allowlists: somente QA `5515998038637`; Dropi APPLY, Meta, segundo
  destinatário e schedulers proibidos permanecem fail-closed.
- Cadeia: V77H2 → V77H → V77 → V76 → V75 → V74 → V73 → V72 → V71; runtime
  guard 71 e dados 66 preservados.
- Estado: candidata exclusivamente local; sem commit, push, tag, stage, deploy,
  VPS, helper instalado, `/current`, PM2, ambiente, banco, integração,
  mensagem, canário, bot ou tráfego.

## Registro V78 — núcleo seletivo e isolamento do runtime (2026-08-29)

- Base imutável V77H2: commit
  `193faa1c919a02c524deba3263bc174b24775700`, tree
  `124c6a0f46daf9f768014935a78bbba71c8f8d04`.
- Registro de artefatos mutáveis:
  `src/services/mutableRuntimeArtifactV78Service.js`; raiz oficial futura
  `/opt/vitalismen-automacao/shared/runtime`.
- Perfil e integração runtime:
  `src/services/ecBotCoreOperationalV78Service.js` e
  `src/services/ecBotCoreRuntimeIntegrationV78Service.js`.
- Helper operacional futuro: `ops/ec-bot-core-v78`; operações `plan`,
  `authorize`, `activate`, `status` e `contain`.
- Reset QA: `scripts/ec-qa-test-reset-v78.mjs` e
  `src/services/ecQaTestResetV78Service.js`; telefone literal único
  `5515998038637`, permit temporário e contenção idempotente.
- Origem VSL: `src/services/ecOfficialVslEntryV78Service.js`; assinatura exata
  de Tex Ultra, sem aceitar mensagem genérica nem forçar
  `publicVslLeadEntry=true`.
- Evidência sanitizada da origem pública:
  `docs/evidence/ec-official-vsl-origin-v78-20260829.json`; divergência atual de
  telefone/mensagem mantém o deploy V78 bloqueado.
- Guard/runtime/teste:
  `scripts/guard-ec-bot-core-structural-v78.mjs`,
  `src/services/ecBotCoreStructuralSafetyFreezeRuntimeGuardV78.js` e
  `tests/ec-bot-core-structural-v78.test.mjs`.
- Compatibilidade dos guards estáticos ancestrais: os verificadores V61–V63,
  V72, V73 e V76 aceitam um arquivo alterado somente quando o manifesto
  sucessor aplicável o declara como override e contém exatamente o hash atual;
  os hashes ancestrais continuam obrigatórios para todos os demais arquivos.
- Freeze/manifesto:
  `docs/EC_BOT_CORE_STRUCTURAL_SAFETY_FREEZE_V78_20260829.md` e
  `docs/freeze/ec-bot-core-structural-safety-v78-20260829.json`.
- Dataset preservado: `1468946114265008`, com igualdade Browser/CAPI exigida
  pelo perfil e pelo health.
- Cadeia: V78 → V77H2 → V77H → V77 → V76 → V75 → V74 → V73 → V72 → V71;
  runtime guard 71 e compatibilidade de dados 66.
- Estado: implementação e freeze exclusivamente locais; sem push, tag, stage,
  deploy, PM2, `.env`, banco, mensagem, evento Meta, Dropi APPLY, scheduler,
  cliente real ou tráfego. A ativação permanece fail-closed pela evidência VSL.
## V90 — Protocolo G para dashboard EC

- URL oficial preservada: `https://vilaliemen.shop/protocolo-g`.
- Destino oficial preservado: `5515991418416`.
- Contrato de origem: `src/services/ecOfficialVslEntryV78Service.js`.
- Separação persistência/automação QA:
  `src/services/ecBotCoreRuntimeIntegrationV78Service.js` e
  `src/routes/zapi.js`.
- Guard sucessor: `src/services/ecVslDashboardIngressFreezeRuntimeGuardV90.js`.
- Freeze: `docs/EC_VSL_DASHBOARD_INGRESS_FREEZE_V90_20260830.md`.
- Evidência: `docs/evidence/ec-vsl-dashboard-ingress-v90-attestation-20260830.json`.
- Páginas externas alteradas: não.
- Estado inicial: implementação local validada; publicação e ativação ainda
  dependem do fluxo oficial de release/permit.

## V99 — registro idempotente de recompra EC (2026-09-02)

- Incidente autorizado: lead EC `1503`; pedido entregue preservado
  `EC-DROPI-5756679`.
- Fonte de verdade do ciclo entregue/recompra:
  `src/services/ecDeliveredRepurchaseService.js`.
- Pontos oficiais corrigidos: `src/routes/shipments.js`, rota administrativa
  `stage-confirmed`, e `src/routes/whatsapp.js`, salvamento da ficha do contato.
- Contrato: criar/reusar somente `EC-RECOMPRA-*` ativo do mesmo ciclo, gravar
  `previousOrderId` e mover `currentNegotiationOrderId` para o pedido novo.
- Registro não cria Shipment, não autoriza Dropi e não envia à Dropi.
- Freeze/manifesto/guard:
  `docs/EC_REPURCHASE_REGISTRATION_FREEZE_V99_20260902.md`,
  `docs/freeze/ec-repurchase-registration-v99-20260902.json` e
  `scripts/guard-ec-repurchase-registration-v99.mjs`.
- Publicação, backup e validação oficial serão registrados em evidência
  operacional própria após o fluxo seguro de release.

## V130 — métricas Meta Ads somente leitura EC (2026-09-05)

- Serviço oficial: `src/services/metaAdsInsightsService.js`.
- Integração do dashboard: `src/routes/funnelMetrics.js` e
  `public/funnel-metrics.html`.
- Manifesto e guard: `docs/freeze/meta-ads-insights-v130.json` e
  `scripts/guard-meta-ads-insights-v130.mjs`.
- Release ativo:
  `/opt/vitalismen-automacao/releases/20260905T040931Z_production-20260905-ed4f832`.
- Conta oficial carregada no painel EC: `CA PY`, ID
  `26714145304913323`; `C02_COLOMBIA` permanece fora do runtime EC.
- Cache persistente:
  `/opt/vitalismen-automacao/shared/runtime/meta-ads-insights/ec.json`.
- HTML oficial do Nginx: `/var/www/ec.maxlien.shop/funnel-metrics.html`.
- Backup do HTML anterior:
  `/var/backups/vitalismen-funnel-metrics-v130/20260905T042748Z/funnel-metrics.html.before`.
- Tags: `production-20260905-ed4f832` e
  `freeze-v130-meta-ads-readonly-20260905`.
- Evidência operacional completa:
  `docs/META_ADS_INSIGHTS_V130_ACTIVATION_RESULT_20260905.md`.

## Registro V149 — recorte rápido do painel de métricas EC (2026-09-11)

- Interface oficial publicada: `/var/www/ec.maxlien.shop/funnel-metrics.html`.
- Fonte versionada: `public/funnel-metrics.html`, commit `f4e8cd4`.
- Alteração pontual: `Hoje` passou a ser o recorte inicial, foi adicionada a
  opção `Ontem e hoje`, e seleções sucessivas cancelam a consulta anterior.
- As opções de 3, 7, 14 e 30 dias e o intervalo manual foram preservados.
- Backup anterior:
  `/var/backups/vitalismen-funnel-metrics-v149/20260911T155224Z/funnel-metrics.html.before`.
- SHA-256 público validado:
  `9a10683f260257bef4adb2890b7bb039c34bafc46ae2fc6c95c7be13cbb1f2dc`.
- Release runtime e PM2 não foram alterados; funil, WhatsApp, Dropi, Meta/CAPI,
  banco e schedulers permaneceram intactos.
## Registro V144 — Purchase Meta após Dropi manual (2026-09-08)

- Base congelada: V143 `8cbc5b0ca427af9ab27aeaad085c2bd70d5ca668`.
- Emissão CAPI: `src/services/metaConversionsService.js`.
- Permissão operacional estreita: `src/services/ecManualDropiMetaPurchaseV144Service.js`
  e `src/services/canaryIsolationV75Service.js`.
- Gatilho canônico: `src/routes/shipments.js`, somente depois de sucesso Dropi novo
  dentro do submit autenticado.
- Persistência exibida no painel: `tracking.metaPurchaseEventId`,
  `tracking.metaPurchaseSentAt`, `tracking.metaPurchaseResponse` e
  `purchase_capi_lock` após `events_received > 0`.
- Pedidos históricos 3501, 3503 e 3504 foram auditados sem mutação e permanecem sem
  Purchase retroativo.
- Documento e freeze: `docs/EC_META_PURCHASE_AFTER_MANUAL_DROPI_V144_20260908.md` e
  `docs/freeze/ec-meta-purchase-after-manual-dropi-v144-20260908.json`.
- Estado desta camada: candidata local; produção continua na V143 até aprovação.

## Registro V158 — persistência confirmada do painel EC (2026-09-14)

- Base oficial preservada: V157 `d5f898d5fb59be87307aaa36bfb02f03c688704b`.
- Incidente: o aceite humano podia salvar `ContactState` e ainda retornar sucesso
  sem criar o `Order` e sem deixar a linha SQLite visível em `Confirmados`.
- Fontes oficiais corrigidas: `src/routes/whatsapp.js`,
  `src/routes/shipments.js`, `src/services/adminPanelStatusService.js`,
  `src/services/ecPanelStatusStateLayerV125Service.js`, `public/qr.html` e
  `public/leads-window.html`.
- Reparo unitário: `scripts/repair-ec-confirmed-order-v158.mjs`, sempre com
  snapshot root-only anterior à mutação e sem WhatsApp, Dropi ou Meta/CAPI.
- Freeze, manifesto e guard:
  `docs/EC_PANEL_CONFIRMED_PERSISTENCE_FREEZE_V158_20260914.md`,
  `docs/freeze/ec-panel-confirmed-persistence-v158-20260914.json` e
  `scripts/guard-panel-confirmed-persistence-v158.mjs`.
- Backup de produção anterior ao código:
  `/opt/vitalismen-automacao/backups/v158-confirmed-incident-prechange-20260914T031115Z`.
- Release, tag, ativação, reparo e validação pública são registrados no fechamento
  operacional após conclusão da cadeia oficial.

## Registro V159 — serialização Python da persistência confirmada (2026-09-14)

- Base publicada, não ativada: V158 `174c85c525bd2f803d81812118ca81fc4d988ce5`.
- Correção pontual: flags booleanos do payload Python passaram a inteiros `0/1`.
- Documento, manifesto e guard:
  `docs/EC_PANEL_CONFIRMED_PYTHON_SERIALIZATION_FREEZE_V159_20260914.md`,
  `docs/freeze/ec-panel-confirmed-python-serialization-v159-20260914.json` e
  `scripts/guard-panel-confirmed-python-serialization-v159.mjs`.
- A tentativa V158 criou o `Order` e falhou fechada antes do SQLite; o reparo
  V159 reutiliza esse pedido sem duplicação e sem efeitos externos.

## Registro V160 — envio manual da atendente nunca ignorado (2026-09-14)

- Base oficial: V159 `ea98fbee0fd77bf81f30c30add796b008adf1d2f`.
- Fontes oficiais corrigidas: `src/routes/whatsapp.js` e
  `src/services/postSaleManualPanelV147R6Service.js`.
- Contrato: texto, áudio ou mídia escolhidos pela atendente autenticada seguem
  o envio/persistência manual, sem bloqueio por status logístico.
- O caminho automático de `Chegou_01/02/03` preserva a exigência de
  `READY_FOR_PICKUP` verificado e usa o histórico humano aceito para dedupe.
- Freeze, manifesto, guard e testes:
  `docs/PANEL_MANUAL_ATTENDANT_NEVER_IGNORED_FREEZE_V160_20260914.md`,
  `docs/freeze/ec-panel-manual-attendant-v160-20260914.json`,
  `scripts/guard-panel-manual-attendant-v160.mjs` e
  `tests/panel-manual-attendant-never-ignored-v160.test.mjs`.
- Backup, release e validação operacional serão registrados no fechamento da
  publicação oficial, sem envio real de mensagem durante a validação.

## Registro V161 — desistência e Comprar depois no funil EC (2026-09-14)

- Base oficial: V160 `0902194ecd5454d0f720466c4bd2bc081cfd97a0`.
- Fonte funcional nova:
  `src/services/ecNegativeIntentBuyLaterV161Service.js`.
- Ponto de integração oficial: `src/services/conversationEngine.js`, antes de
  intenção positiva, quantidade, entrega, coleta e fallback rígido.
- Mutação limitada ao agente `vit_power_ec`; gates manuais de Tex Ultra e
  Nitrix preservados.
- Contrato: sem operação real, usar somente `cancelado` ou
  `comprar_depois`/`buy_later`; com qualquer `Order`/`Shipment`, falhar fechado
  para humano e preservar integralmente a operação.
- Freeze, manifesto, guard e teste:
  `docs/EC_NEGATIVE_INTENT_BUY_LATER_FREEZE_V161_20260914.md`,
  `docs/freeze/ec-negative-intent-buy-later-v161-20260914.json`,
  `scripts/guard-negative-intent-buy-later-v161.mjs` e
  `tests/negative-intent-buy-later-v161.test.mjs`.
- `ADMIN_BUY_LATER_FOLLOWUP_ENABLED` continua desligado por padrão. Nenhum
  WhatsApp real, Dropi, Meta/CAPI, Shipment, Order ou reparo do caso `0268` faz
  parte da validação V161.

## Registro V162 — ativação isolada de Comprar depois (2026-09-15)

- Base oficial: V161 `7618001e34dff3c8e556d75849e5fa842d5b1fd6`.
- Fonte funcional ajustada: `src/services/adminBuyLaterFollowupService.js`, com
  seleção canônica estrita, telefone EC, tentativa única, lock livre e modo de
  observação sanitizado.
- Executor oficial: `scripts/run-buy-later-followup-v162.mjs`, invocado somente
  por `ops/buy-later-followup-v162`, com batch 1 e ambiente mínimo Mongo/Z-API.
- Unidades oficiais exclusivas:
  `ops/systemd/vitalismen-buy-later-followup-v162.service` e
  `ops/systemd/vitalismen-buy-later-followup-v162.timer`.
- O timer verifica a cada 15 minutos; a agenda individual continua limitada a
  um envio pela combinação de `sentAt`, `failedAt`, lock, tentativa, dedupe e
  histórico.
- `ADMIN_BUY_LATER_FOLLOWUP_ENABLED=false` permanece no PM2 e no scheduler
  principal. V78, V114, V116, V141, Dropi, Meta/CAPI, Order, Shipment e mídia
  não são liberados por esta camada.
- Legados `status=buy_later` permanecem intocados, sem backfill ou envio.
- Documento, manifesto, guard e teste:
  `docs/BUY_LATER_OPERATIONAL_ACTIVATION_V162_20260915.md`,
  `docs/freeze/ec-buy-later-operational-v162-20260915.json`,
  `scripts/guard-buy-later-operational-v162.mjs` e
  `tests/buy-later-operational-v162.test.mjs`.

## Fila comercial e pendências do WhatsApp EC — 2026-12-05

### Revisão atual de Novos e Marcar como lidas

- O operador aprovou o congelamento da revisão publicada. A cópia íntegra do HTML e da configuração Nginx está em `/var/backups/vitalismen-painel-freeze-20261205.6Q2EFX/`, com `SHA256SUMS`. O manifesto `docs/freeze/ec-panel-triagem-v277-r7-approved-20261205.json` liga a cópia à tag `freeze-ec-painel-triagem-20261205`. A regra de escopo fica em `AGENTS.md`.
- O HTML público `v277-r7-fila-lidas` está em `/var/www/vitalismen-panel-lidas-v277-r7/qr.html`, com SHA-256 `8a1b9ec27375db60ebbb82a246044af523070e9e0876505105df985a9ddda29b`. A visão **Novos** usa a data do status operacional de atendimento do pedido para excluir entradas antigas anteriores ao fechamento. Uma entrada posterior ainda pode voltar a **Novos** enquanto aguarda resposta.
- **Marcar como lidas** fica no topo e usa a rota de leitura existente para as conversas comerciais com não lidas. As conversas de Aquecimento e QA ficam fora da ação. O filtro **Não lidas** usa apenas o contador de leitura da API. O backup imediatamente anterior fica em `/var/backups/vitalismen-painel-lidas.QlzSxJ/`. Para rollback, restaurar o vhost desse diretório, executar `nginx -t` e recarregar o Nginx.
- As 70 verificações direcionadas passaram. O teste Chromium com o arquivo servido em HTTPS confirmou a exclusão de devolvidos antigos, a exibição de um devolvido que escreveu depois do fechamento e a leitura em lote sem remover a espera de resposta em **Novos**. Nenhuma conversa real foi marcada durante os testes.

### Revisão de Novos e Pendentes

- O painel público passou a servir `v277-r7-fila-triagem` de `/var/www/vitalismen-panel-triagem-v277-r7/qr.html`, SHA-256 `ae5bbd8b33aeb8c6402180b75e6e0975a3b2087f0c0ffe0a980fcac987730af1`. **Novos** lista automaticamente conversas aguardando resposta. **Pendentes** usa as marcações explícitas do operador, salvas localmente no navegador. Uma conversa em ambas as condições aparece nos dois atalhos. O filtro **Não lidas** fica em **Filtros**.
- O backup da revisão imediatamente anterior está em `/var/backups/vitalismen-painel-triagem.8Akdnw/`. O rollback restaura `ec.maxlien.shop.clean.conf.before`, com validação e recarga do Nginx. Passaram 70 verificações direcionadas e o teste Chromium com o HTML servido em HTTPS, incluindo recarga, isolamento por operador e retirada da marcação manual. O health confirmou uma sessão WhatsApp ativa.

### Revisão anterior

- A versão `v277-r7-fila-pendentes` de `/qr.html` está em `/var/www/vitalismen-panel-pendentes-v277-r7/qr.html` no Hostinger. O vhost `/etc/nginx/sites-enabled/ec.maxlien.shop.clean.conf` serve o arquivo pelo bloco exato de `/qr.html`. SHA-256 `b2695c3661e3d9df1d9e08dce7699a4d30a51221e2db56fba14c73ac65e151e8`.
- A visão **Tudo** reúne as filas comerciais. **Pendentes** compara o horário da entrada com o da resposta, mesmo quando a leitura zera os contadores da API. O menu **Filtros** identifica a fila ativa. Testes e Aquecimento têm acesso separado. A lista exclui grupos, broadcasts e IDs LID sem telefone válido. O nome do operador de uma mensagem de saída pode ser substituído pelo nome comprovado da ficha ou pelo telefone. A origem Turkesterona usa o produto da VSL registrado na ficha.
- O backup `/var/backups/vitalismen-painel-pendentes.WHUizM/` contém a configuração anterior `ec.maxlien.shop.clean.conf.before` e o HTML anterior. Para voltar, restaurar essa configuração, testar com `nginx -t`, recarregar o Nginx e conferir o cabeçalho `v277-r7-fila-comercial` em HTTPS.
- O Nginx aprovou a configuração, e origem e HTTPS público serviram o mesmo hash. Passaram 70 testes direcionados, incluindo a simulação da lista no Chromium. O teste de tela passou também com os bytes baixados do HTTPS. O PM2 executava o release `dd69fc8` e o health confirmou uma sessão WhatsApp conectada. A suíte `senior:check` não concluiu no Windows por falta de módulo selado e, no VPS, parou na divergência preexistente de `.github/workflows/ec-panel-quality.yml`. A implantação foi do HTML estático.

## Turkesterone México — prévia publicada em 2026-12-05

- `https://plusmen.shop/turkesterona-mx/` usa `public/turkesterona-mx/index.html` e `lead-entry.js`. No Contabo, o vhost `/etc/nginx/sites-available/plusmen.shop` serve esses arquivos de `/var/www/plusmen-turkesterona-mx-v1/`. A imagem `turkesterone.png` é uma cópia da foto aprovada em `public/media/sales/ec/turkesterone.png`.
- A página usa o player mexicano `6b11b741e9f9000bd87b4d01`. O botão aparece aos **36:00**, conforme a decisão do operador. O fim do vídeo continua abrindo o formulário. A mensagem pré-preenchida leva os dados opcionais e a referência `TKMX-*` ao WhatsApp final 8416 quando o visitante toca em **Enviar**.
- O Nginx validou a configuração. Origem e HTTPS público serviram os arquivos esperados. O HTML público é o mesmo para desktop e Android. As simulações em desktop, Android e iPhone verificaram a liberação do formulário, os preços MXN e o destino da mensagem. `/tex`, `/turkesterona-ec/` e `/turkesterona-ec/anuncio/` mantiveram os hashes de origem. O painel EC confirmou uma sessão ativa no final 2958.
- A entrega real no 8416 está pendente. A página está em prévia para atendimento manual. O formulário prepara a mensagem no navegador, sem registro de pré-lead no painel, sessão MX ou eventos Meta.
- A cópia anterior do vhost está em `/var/backups/plusmen-turkesterona-mx.MJOw55/plusmen.shop.before`. Para retirar a prévia, reverter os quatro blocos exatos `/turkesterona-mx` e subcaminhos usando essa cópia de referência, validar com `nginx -t` e recarregar o Nginx.

### Seletor Equador e México no atendimento

- A revisão `v277-r7-fila-lidas-mx-switch-v1` serve o painel de `/var/www/vitalismen-panel-mx-switch-v1/qr.html`, SHA-256 `c3759629f9b57ea805de16786fa994f9767d409811dd25052d31261ea3f78dd2`. A adição de México no seletor abre `/mx-inbox/`. O HTML de origem congelado continua em `/var/www/vitalismen-panel-lidas-v277-r7/qr.html`.
- O serviço `vitalismen-mx-inbox.service` executa `/opt/vitalismen-mx-inbox/v1/mxInboxServer.js` no loopback `5068`, com usuário dinâmico, dependências separadas e dados em `/var/lib/vitalismen-mx-inbox/`. A API requer um usuário administrador autenticado. A sessão aceita exclusivamente a conta 8416. As novas entradas de números mexicanos e do QA autorizado vão para a fila MX. O conteúdo aparece apenas no centro da conversa.
- O QR de vínculo aparece na tela autenticada do México. Na publicação, o WhatsApp mexicano ainda aguardava vínculo. A resposta de texto pelo painel está limitada a QA. Sem confirmação do número, da entrada real e da resposta persistida, manter atendimento manual no celular e tráfego pago pendente. O serviço não importa conversas antigas, não envia mensagens automaticamente e não tem integração com pedidos, Dropi ou Meta.
- Foram validados os quatro testes direcionados, o seletor e a fila com dados simulados no Chromium, o bloqueio HTTP 401 sem autenticação ou com credencial inválida e o HTTPS público. O PM2 EC manteve o mesmo processo e release, com uma sessão conectada. O guard de produto EC passou no Hostinger. A suíte `senior:check` local parou por falta do módulo selado. No release EC ativo, a suíte parou na divergência preexistente de `.github/workflows/ec-panel-quality.yml`.
- O backup do Nginx está em `/var/backups/vitalismen-mx-switch.qYs31w/vhost.before`, junto do HTML anterior. Para retirar o MX, restaurar o vhost, validar com `nginx -t`, recarregar o Nginx e parar somente `vitalismen-mx-inbox.service`. Preservar o diretório de estado do México.

### Recuperação do vínculo México após encerramento

- A tela MX usa `/var/www/vitalismen-panel-mx-relink-v2/`. O serviço MX usa `/opt/vitalismen-mx-inbox/v2/mxInboxServer.js`, selecionado por `/etc/systemd/system/vitalismen-mx-inbox.service.d/relink-v2.conf`. O HTML Equador, o processo PM2 e a sessão EC permaneceram ativos com a mesma versão.
- A identidade 8416 havia sido gravada após o QR, mas a tentativa de recuperação da credencial anterior recebeu código 401. A revisão reconhece a identidade de dispositivo gravada no pareamento, trata a retomada exigida pelo provedor e publica **Gerar novo QR para o final 8416** quando o vínculo é encerrado. A ação exige administrador e arquiva apenas a sessão MX no diretório privado `device-retired`, preservando `messages.ndjson`.
- Passaram seis testes direcionados e a simulação de recuperação no Chromium. Por HTTPS, o JavaScript publicado coincidiu com o candidato e a operação de re-vínculo sem credencial retornou 401. O operador leu o novo QR e o runtime retomou após o código 515. Em 05/12, às 02:24:06 no horário de São Paulo, o servidor confirmou a sessão conectada ao final 8416. O teste de mensagem de QA continua pendente.
- Backup restrito em `/var/backups/vitalismen-mx-relink.tS1XvQ/`. O rollback restaura `vhost.before`, valida e recarrega o Nginx, desabilita o drop-in `relink-v2.conf` e reinicia somente o serviço MX. O estado do novo vínculo ativo e o histórico devem ser preservados.

### Checkout aos 36:00 e captura da fila México

- O JavaScript publicado em `/var/www/plusmen-turkesterona-mx-v1/lead-entry.js` está em `e822636bcfae26046c5443a1af4e529caa7b0f9589ec9958f4e0b558035f5c12` (SHA-256). O backup está em `/var/backups/plusmen-mx-36.yXw0Y1/lead-entry.js.before`. A troca foi restrita ao arquivo estático. O HTML do México, `/tex` e a Turkesterona EC seguiram com os mesmos hashes na origem.
- O serviço MX usa `/opt/vitalismen-mx-inbox/v3/mxInboxServer.js` e a interface está em `/var/www/vitalismen-panel-mx-ingress-v3/`. O drop-in instalado em `vitalismen-mx-inbox.service.d/relink-v2.conf` corresponde a `ops/systemd/vitalismen-mx-inbox-ingress-v3.conf`. O único teste brasileiro é o final 8637, fixo na fila MX com a marca **Teste autorizado**. O serviço reconhece esse mesmo número na representação legada do WhatsApp e aceita LID somente associado a um telefone permitido pelo próprio provedor. A sincronização aceita mensagens recentes de QA ou formulários MX com referência válida. Grupos, remetentes sem identidade e histórico antigo ficam fora da lista.
- O provedor resolveu a identidade do 8637 e o 8416 retomou a sessão com a revisão nova. Passaram oito testes direcionados e simulações com os arquivos HTTPS publicados para o checkout e o painel. Em 05/12 às 08:33:49 em São Paulo, o runtime persistiu uma única mensagem real do formulário do 8637, com referência `TKMX-*` e ID do provedor. A saída pelo painel segue restrita a QA.
- Backup restrito da revisão MX em `/var/backups/vitalismen-mx-ingress.QaKaCL/`. Para voltar, restaurar o `vhost.before` e o `unit.before`, validar e recarregar Nginx, recarregar os arquivos do systemd e reiniciar somente o serviço MX. Preservar o estado atual da sessão e `messages.ndjson`.

### Painel de atendimento e ficha México

- O painel de três colunas está em `/var/www/vitalismen-panel-mx-profile-v4/`, na rota `/mx-inbox/`. O runtime isolado fica em `/opt/vitalismen-mx-inbox/v4/`, com override registrado em `ops/systemd/vitalismen-mx-inbox-profile-v4.conf`. A página pública e o checkout aos 36:00 continuam servidos no Plusmen.
- A ficha segue os campos do checkout GIRA21X México conferidos com o print do operador. Após selecionar um contato verificado, preenche nome, município e estado a partir do lead TKMX e permite salvar e-mail, código postal com cinco dígitos, colônia, endereço, preferência de pagamento e apresentação. O telefone vem do WhatsApp. As opções de pagamento são campos da ficha. O operador pode salvar um rascunho incompleto e consultar a ficha depois.
- A abertura MX reaproveita a saudação do Equador com preços MXN, o áudio inicial e a prova social genérica. A foto usa o frasco publicado na VSL do México. O **Modo de uso** prepara no compositor o texto aprovado sobre seguir o rótulo do frasco. No QA, **Liberar auto QA** arma o robô somente para uma nova mensagem TKMX. Um estado persistido por etapa protege contra repetição e interrompe a sequência quando a tentativa fica incerta. O atendimento automático de clientes reais e as integrações de pedido, cobrança e logística estão fora desta publicação.
- A validação direcionada, a simulação Chromium, o HTTP 401 sem autenticação e as mídias por HTTPS passaram. Os dois canais permaneceram ativos, com o mesmo PM2 e HTML para Equador. O guard de produto EC e o `senior:check` legado no VPS passaram. O `senior:check` no Windows requer o módulo selado do VPS. A cadência foi simulada e ainda precisa de recibo em um teste novo no WhatsApp.
- Backup restrito em `/var/backups/vitalismen-mx-profile.bim3Al/`, com `vhost.before`, `unit.before` e cópias do vínculo e do jornal. O rollback restaura a configuração web e do serviço, valida Nginx e reinicia apenas o serviço MX. Preservar dados registrados depois do backup.

### Estilos do painel e prioridade Dropi México

- O vhost Hostinger `/etc/nginx/sites-enabled/ec.maxlien.shop.clean.conf` serve `/mx-inbox/` de `/var/www/vitalismen-panel-mx-dropi-v5/`. A rota permite `style-src 'self'` para o próprio `inbox.css`. Antes da correção o navegador bloqueava o CSS externo. O Chromium confirmou em HTTPS o estilo ativo, o layout em três colunas e a ficha responsiva. O HTML e o PM2 do Equador permaneceram iguais e o serviço MX permaneceu no v4, sem reinício.
- A área **Dropi México** na ficha usa `public/mx-inbox/dropi-products.json`. O código 32712 é o preferencial. O link do 53306 fica na ação **32712 esgotou**. O operador dispensou a conferência de estoque na ficha. Os atalhos abrem os produtos na Dropi para operação manual e não criam pedido. Na consulta autenticada da Dropi em 05/12 foram observadas 423 unidades do 32712 e 415 do 53306. Esses números são registro da consulta e não alimentam o painel.
- Backup do vhost antes da correção CSS em `/var/backups/vitalismen-mx-css.0UXfqZ/vhost.before`. Para voltar à interface anterior mantendo a correção de CSS, usar `/var/backups/vitalismen-mx-dropi.q8WRff/vhost.before`, validar com `nginx -t` e recarregar o Nginx.

### Cadastro manual no Atendimento México

- O botão **Adicionar** está ao lado da busca. A UI usa `/var/www/vitalismen-panel-mx-customer-v6/` e o runtime `/opt/vitalismen-mx-inbox/v6/`. `POST /api/mx-inbox/customers` requer administrador autenticado, valida o telefone mexicano e abre a ficha existente quando o número já consta na fila. O override do serviço está registrado em `ops/systemd/vitalismen-mx-inbox-customer-v6.conf`.
- A ficha manual não cria mensagem de entrada, pedido ou disparo. A referência de origem `TKEC-*` fica separada da eventual entrada `TKMX-*`. Boas-vindas, modo de uso e mídias estão disponíveis na ficha manual para revisão. A saída automática continua no QA já autorizado e depende de mensagem nova do checkout MX.
- Passaram 12 testes direcionados e a simulação Chromium de cadastro e modelos. A ficha real solicitada foi criada uma vez pelo painel autenticado e verificada após recarregar. A verificação no VPS confirmou origem EC e ausência de saída para a ficha criada. O endpoint de cadastro sem autenticação devolveu HTTP 401. A VSL do México continuou em HTTPS, com o checkout aos 36:00. O release e o processo PM2 do Equador permaneceram os mesmos.
- Backup restrito em `/var/backups/vitalismen-mx-customer.CqOBJH/`. Para rollback, restaurar `vhost.before` e `unit.before`, validar e recarregar o Nginx e reiniciar somente o serviço MX. Preservar o jornal atual, que contém fichas reais criadas depois do backup.

### Lista única e leitura persistida no México

- `/mx-inbox/` usa `/var/www/vitalismen-panel-mx-read-v7/` e o serviço MX opera em `/opt/vitalismen-mx-inbox/v7/`, com configuração em `ops/systemd/vitalismen-mx-inbox-read-v7.conf`. A navegação principal fica em duas colunas, com pesquisa e **Adicionar**. **Ficha** abre ou recolhe o cadastro lateral e **Funil** reúne os atalhos de atendimento.
- As conversas ficam na mesma lista, com o teste fixo e prioridade às mensagens não lidas. O contador conta entradas únicas do WhatsApp, sem considerar a criação manual de ficha. A leitura é persistida no jornal do México até o ID da última entrada exibida. A marcação não atinge mensagens recebidas depois desse ID e não envia recibo ao WhatsApp. A abertura da conversa não altera a ficha. O Equador segue com o mesmo processo, instalação e HTML.
- Passaram 14 testes direcionados, incluindo releitura, entradas fora de ordem e persistência após reabertura do jornal. Passaram as verificações de navegação e contador em Chromium com a UI publicada em HTTPS e dados simulados. A rota de leitura devolveu HTTP 401 sem sessão de administrador. O backup em `/var/backups/vitalismen-mx-read.5ipTG5/` contém o vhost e a unidade anteriores. Para rollback, restaurar `vhost.before` e `unit.before`, validar Nginx e reiniciar somente o serviço MX. Preservar o jornal atual.

### Compositor, abertura QA e código postal no México

- A revisão MX v8 usa `/var/www/vitalismen-panel-mx-composer-v8/` e `/opt/vitalismen-mx-inbox/v8/`. O HTML público em HTTPS tem SHA-256 `63f356e88a4cef37d1e032044209f55e3852dad46e3bfeebf74374749b728ab2`. O override corresponde a `ops/systemd/vitalismen-mx-inbox-composer-v8.conf`. O compositor aparece em ficha existente. No primeiro envio a cadastro manual sem entrada, o serviço valida o telefone mexicano no WhatsApp antes de transmitir. As mídias verificadas ficam em **Funil → Mídias** para seleção manual.
- O catálogo de Correos de México foi importado em 05/12/2026 por `scripts/import-mx-postal-catalog.mjs`, com 31.852 códigos, 158.567 registros e 32 entidades federativas. O arquivo `/opt/vitalismen-mx-inbox/v8/postal-catalog.json` tem SHA-256 `102f4f135fec71d25843eb6ecd9adfbb668b56ee174df6af42484bfe37f7d03d` e é consultado por código de cinco dígitos na API autenticada. A ficha sugere município ou alcaldía, estado e colonia. Rua, número e complemento são coletados na ficha.
- Passaram 14 testes direcionados e duas simulações Chromium. A simulação da página pública verificou o minuto 36, o número 8416, a associação da referência `TKMX-*` e a abertura única no bot. No painel autenticado em produção, foi verificado o compositor da ficha manual e o CEP `06000`. O teste controlado de abertura usou a entrada já registrada do 8637. Quatro itens foram aceitos pelo dispositivo e gravados com quatro IDs. A nova chamada retornou os mesmos resultados e o jornal provou ausência de reenvio. A aceitação registrada não representa recibo de entrega ao destinatário. O disparo automático por nova entrada segue restrito ao QA.
- O backup `/var/backups/vitalismen-mx-composer.hQbwUhf4/` contém `vhost.before` e `override.before`. Para reverter o MX, restaurar esses dois arquivos, validar Nginx, recarregar Nginx, executar `systemctl daemon-reload` e reiniciar somente `vitalismen-mx-inbox.service`. Preservar o jornal e a sessão MX ativos. O Equador continuou com o HTML anterior e o PM2 no release `20261205T015354Z_production-20261205-dd69fc8`. O guard de produção em `/root/wa_wpp` passou. A suíte selada no Windows parou por dependência externa indisponível e o guard EC de microcamada parou por falta de `axios` no diretório do release EC.
- Na ficha, **Pagar al recibir** registra a escolha de contraentrega e **Pagar con tarjeta** registra a preferência por cartão. A cobrança de cartão é uma etapa futura. O plano é testar um Stripe Payment Link em MXN para 1 frasco de Turkesterone a MXN 705,86, associar uma referência opaca da negociação via `client_reference_id` e confirmar o pagamento por evento Stripe autenticado antes de marcar a ficha como paga. A origem pública do lead continua sendo o envio do formulário pelo próprio usuário no WhatsApp. Abrir o WhatsApp e sair antes de **Enviar** ainda não produz entrada MX.

### Funil no rodapé e ficha automática no México

- A revisão MX v9 usa `/var/www/vitalismen-panel-mx-funnel-v9/` e `/opt/vitalismen-mx-inbox/v9/`. O HTML em HTTPS tem SHA-256 `451bf722c2203481322959f0c4cb06a333b05cbbb78faecc5d4b8d589c356b9e`. O override está em `ops/systemd/vitalismen-mx-inbox-funnel-v9.conf`. O botão **Funil** fica ao lado do compositor e a ficha abre ao selecionar o contato.
- A abertura usa o horário da entrada em `America/Mexico_City`. Na ausência de entrada, o modelo manual usa o horário atual. A sequência envia saudação com nome, um dos quatro testemunhos gerais, foto do frasco e oferta em MXN. O áudio universal fica na biblioteca. O jornal fixa a prova da abertura por contato e o atalho **Próximo testemunho** prepara a seguinte com base no histórico. O operador inicia a abertura completa nas conversas reais com entrada no México. A abertura automática segue no 8637.
- Passaram 15 testes direcionados e as simulações Chromium em 1200px e 390px. A prévia com os quatro itens, o rodapé e a ficha foram conferidos no painel autenticado publicado. A abertura v8 do 8637 foi reconhecida na produção, com zero novas saídas no jornal após o teste. As rotas de prévia e envio devolveram HTTP 401 sem sessão. O WhatsApp MX reconectou no 8416 e o Equador permaneceu conectado no release anterior.
- Backup em `/var/backups/vitalismen-mx-funnel.75xn8tCk/`. Para voltar à v8, restaurar `vhost.before` e `override.before`, validar e recarregar Nginx, recarregar as unidades do systemd e reiniciar somente `vitalismen-mx-inbox.service`. Preservar o jornal e a sessão atuais.

### Cadência e interrupção da abertura no México

- A revisão MX v10 roda em `/opt/vitalismen-mx-inbox/v10/`, serve o painel de `/var/www/vitalismen-panel-mx-cadence-v10/` e usa `ops/systemd/vitalismen-mx-inbox-cadence-v10.conf`. O HTML servido tem SHA-256 `3645a670a580642dae277ba3ae3241b9b8e6e78be3b74871d68ff2710c375e25`. O ambiente da unidade ativa confirmou `MX_AUTO_CHECKOUT_WELCOME=true`.
- Apenas a entrada nova e recente do checkout MX com referência `TKMX-*` inicia a abertura comercial em conversa elegível. O histórico, a sincronização e os cadastros manuais não iniciam essa automação. A saudação começa sem espera programada. A prova, a foto e os preços aguardam 15 segundos após a aceitação de cada etapa anterior. Uma nova entrada durante a abertura cancela os itens ainda não iniciados, atende uma pergunta comercial compatível com as regras e mantém as demais consultas visíveis para o operador. O registro da abertura interrompida impede retomar a sequência automaticamente.
- Os tempos reais do simulador com transporte injetado foram 6 ms, 15.016 ms, 30.027 ms e 45.034 ms. Uma pergunta simulada aos 4,1 s cancelou prova, foto e preço programado, com resposta de preço isolada. Passaram 17 testes direcionados, a simulação Chromium do controle de envio e o guard de produção EC. O QA final 8637 registrou entradas às 10:56:36 e 10:57:17 no horário de Brasília. A abertura anterior permaneceu protegida, sem novas saídas nesse teste. O México ficou conectado no 8416 e o processo PM2 do Equador seguiu no release anterior.
- Backup em `/var/backups/vitalismen-mx-cadence.qVkRZdRk/`. Restaurar `vhost.before` e `override.before` para voltar à v9, validar e recarregar Nginx, recarregar as unidades do systemd e reiniciar somente o serviço MX. Preservar o jornal e a sessão ativos.

### Prova de aprovação do funil México no 8637

- Em 05/12/2026, o operador aprovou a sequência inicial da revisão MX v11, fixada no commit `c79a20cb`, após a prova no 8637. A aprovação cobre a saudação personalizada, um testemunho em rodízio, a foto do frasco e a oferta com pergunta de quantidade, com pausa dos itens pendentes quando o cliente responde.
- A revisão MX v11 usa `/opt/vitalismen-mx-inbox/v11/`, `/var/www/vitalismen-panel-mx-qa-v11/` e `ops/systemd/vitalismen-mx-inbox-qa-v11.conf`. O HTML em HTTPS tem SHA-256 `84372077dc1eda58f1a9387aa1d2e18682db541f3834a3efe88ea13072bde4cc`. O botão **Enviar simulação ao 8637** requer administrador autenticado e uma entrada mexicana anterior do número autorizado. O gatilho é uma amostra local e o bot usa o mesmo fluxo cronometrado e o WhatsApp vinculado. O registro separado autoriza uma única prova real desta versão e preserva a trava das aberturas comuns.
- A prova de 05/12/2026 começou às 11:38:26, horário de Brasília. O WhatsApp aceitou saudação, testemunho 2, foto e oferta em 0,179 s, 15,959 s, 31,983 s e 47,143 s, com quatro IDs distintos. O painel registra **Simulação QA**. O resultado documenta aceite pelo WhatsApp. Entrega e leitura no aparelho são verificações do destinatário. Passaram 18 testes e a rota da prova retornou 401 sem sessão.
- Backup em `/var/backups/vitalismen-mx-qa.3CWsl1P0/`. Para voltar à v10, restaurar `vhost.before` e `override.before`, testar e recarregar Nginx, recarregar as unidades do systemd e reiniciar somente o MX. O jornal do teste e a sessão devem ser preservados.

### Exibição das provas sociais no histórico mexicano

- Na prova do 8637, o WhatsApp aceitou `social_02.jpeg` com ID do provedor. O painel anterior mostrava somente a legenda porque a exibição só reconhecia o arquivo da primeira prova. A v12 exibe as três outras imagens aceitas via API de administrador. O histórico original e a sequência de envio foram preservados.
- A revisão usa `/opt/vitalismen-mx-inbox/v12/`, `/var/www/vitalismen-panel-mx-proof-views-v12/` e `ops/systemd/vitalismen-mx-inbox-proof-views-v12.conf`. O HTML em HTTPS tem SHA-256 `3b073dea447e450033738e53cc287a71c77f8f1abe4b69c3aceb308a815b34b9`. O testemunho nº 2 aparece no registro original do 8637 em 05/12/2026 às 11:38:41. O teste Chromium decodificou as quatro imagens e a API privada retornou HTTP 401 sem sessão. Passaram 19 testes e o jornal confirmou ausência de reenvio do QA.
- Backup em `/var/backups/vitalismen-mx-proof-views.RJZ4XPM5/`. Para voltar à v11, restaurar `vhost.before` e `override.before`, validar e recarregar Nginx, recarregar as unidades do systemd e reiniciar somente o serviço MX. Preservar o jornal e a sessão ativos.

### Funil rápido horizontal e abertura manual no México

- A revisão MX v13 usa `/opt/vitalismen-mx-inbox/v13/`, `/var/www/vitalismen-panel-mx-quick-funnel-v13/` e `ops/systemd/vitalismen-mx-inbox-quick-funnel-v13.conf`. O HTML público tem SHA-256 `98f6668610807eeff56e24916bdb1effbf037a629d07f90348e892afc42e758f`. Os atalhos do botão **Funil** ocupam uma fileira rolável. A faixa **Funil rápido** fica abaixo do compositor com a cadência e o botão **Enviar abertura completa**.
- O operador inicia os quatro itens com um clique. O relógio da interface deriva do intervalo do serviço. O fluxo usa saudação imediata e 15 segundos após cada aceite para a prova, o frasco e a oferta. O botão usa o registro único de abertura por conversa, com interrupção por nova mensagem. Para cadastro manual sem mensagem recebida, o serviço verifica o número mexicano no WhatsApp antes de iniciar.
- Passaram 19 testes e a simulação Chromium do bloco em 1440px e 390px. A simulação de cadastro manual confirmou quatro etapas e a mesma resposta registrada após repetição. A interface em produção foi conferida na ficha manual sem acionar o envio. A rota respondeu 401 sem sessão. Backup em `/var/backups/vitalismen-mx-quick-funnel.w07WZEJt/`. Para voltar à v12, restaurar `vhost.before` e `override.before`, validar e recarregar Nginx, recarregar unidades do systemd e reiniciar somente o MX. Preservar o jornal e a sessão atuais.

### Funil completo e pedidos do México

- A revisão MX v14 usa `/opt/vitalismen-mx-inbox/v14/`, `/var/www/vitalismen-panel-mx-library-v14/` e `ops/systemd/vitalismen-mx-inbox-library-v14.conf`. O HTML em HTTPS tem SHA-256 `a3e9eb5270a41670e7f9036b6f8f1b77dedc960e99c444c9b598f5e6e3c5950c`. O botão **Funil completo** abre a biblioteca na coluna direita. Os 14 itens mexicanos têm busca, filtro, prévia de áudio e seleção em bloco. O intervalo vai de 5 a 90 segundos após o aceite da etapa anterior. Uma nova entrada interrompe as próximas etapas, com registro no jornal. O catálogo padrão do Equador é uma referência de leitura. O **Funil rápido** mantém a abertura na cadência aprovada.
- **Pedidos México** usa o registro independente do México. A ficha valida telefone mexicano, CEP, colônia, município, estado, endereço e quantidade, aplica o total da oferta em MXN e prepara contraentrega com o produto Dropi 32712. O 53306 fica como escolha manual de reserva. A fila oferece cópia dos dados e link oficial do produto para o cadastro manual na Dropi. A integração direta com a plataforma e a baixa de cartão não foram configuradas nesta revisão.
- Os 21 testes direcionados passaram. A simulação em Chromium validou a biblioteca, a prévia de áudio e o bloco manual em 1440px e 390px. No painel autenticado em produção, a biblioteca abriu na lateral e a simulação de pedido retornou CEP 06000, 3 frascos, MXN 1.588,43 e produto 32712. O teste não transmitiu pedido à Dropi. As APIs responderam 401 sem sessão. O WhatsApp MX final 8416 reconectou após o deploy. O hash do HTML e o release do Equador foram conferidos antes e depois.
- Backup operacional em `/var/backups/vitalismen-mx-library.S953UBFk/`. Para voltar à v13, restaurar `vhost.before` e `override.before`, rodar `nginx -t`, recarregar Nginx e as unidades do systemd e reiniciar somente `vitalismen-mx-inbox.service`. Preservar o jornal e a sessão ativos.

### Envio direto para a Dropi México em validação

- A revisão MX v15 usa `/opt/vitalismen-mx-inbox/v15/`, `/var/www/vitalismen-panel-mx-dropi-v15/` e `ops/systemd/vitalismen-mx-inbox-dropi-v15.conf`. O HTML em HTTPS tem SHA-256 `ddbf9c76c20a53f3ee71c85ba0f77732a2e5dee302f258ed5075db680c8466b1`.
- O transporte usa o [contrato oficial da API da Dropi México](https://api.dropi.mx/integrations/documentation), busca o identificador de cidade no estado correspondente e só registra aceite se receber `order_id` com resposta de sucesso. O bloqueio é gravado antes do POST. Uma resposta incerta exige conciliação pelo operador antes de repetir. O envio direto está limitado a 1 frasco. A chave `dropi-mx-key` deve ser fornecida ao serviço via credencial protegida do systemd. Sem ela o botão permanece desabilitado.
- Passaram 22 testes direcionados, incluindo o envio com resposta simulada, concorrência e resultado incerto. A amostra de Monterrey usa CEP 64000, 1 frasco a MXN 705,86 e o produto 32712. O ambiente de testes consultado retornou HTTP 503. A produção respondeu 401 à consulta sem chave. Não foi criado pedido na Dropi nem houve mudança na ficha do cliente. As novas rotas administrativas continuam autenticadas.
- Backup em `/var/backups/vitalismen-mx-dropi.9iL1dLj1/`. Para voltar à v14, restaurar `vhost.before` e `override.before`, validar e recarregar Nginx e reiniciar somente a unidade MX após recarregar o systemd. Preservar o jornal e a sessão ativos.

### Recuperação de sessão WhatsApp México após código 500

- Em 05/12/2026, no horário de Brasília, o serviço antigo registrou `401` às 02:22, recuperou automaticamente um `428` às 03:59 e classificou os códigos `500` das 04:49 e 14:10 como `logged_out`. Na versão Baileys 6.7.24 instalada, `500` também serve de código padrão para erros de stream sem motivo mapeado. Os logs antigos não registraram o motivo interno desses dois eventos. Após novo pareamento do operador, a v15 conectou às 15:22:06.
- A v16, commit `03fc8482`, executa `/opt/vitalismen-mx-inbox/v16/mxInboxServer.js` pelo drop-in `session-recovery-v16.conf`. Para a identidade verificada do final 8416, um `500` permite uma tentativa de recuperação da mesma sessão após 10 segundos. O intervalo mínimo entre tentativas desse código é de 15 minutos por processo. Durante o intervalo, uma repetição fica como desconectada, sem registrar logout. A v16 registra a classe da falha e a decisão de tentativa sem incluir a mensagem bruta da biblioteca. O `401` continua exigindo novo vínculo e os bloqueios `403`, `411` e `440` permanecem ativos.
- Passaram 22 testes focados MX no Windows, 10 testes do candidato no Hostinger e o `senior:check` de `/root/wa_wpp`. O `senior:check` no Windows não iniciou por falta do módulo selado do VPS. A v16 reconectou às 15:26:30 após reinício somente da unidade MX com a sessão existente. O painel autenticado exibiu `WhatsApp México conectado, final 8416` e a API sem sessão retornou 401. O processo EC permaneceu no release `dd69fc8` e o health confirmou uma sessão ativa. A resposta real a um novo código 500 fica para observação em uso.
- Backup operacional em `/var/backups/vitalismen-mx-session-v16.ranmNU1h/`. Para voltar à v15, retirar somente `/etc/systemd/system/vitalismen-mx-inbox.service.d/session-recovery-v16.conf`, executar `systemctl daemon-reload` e reiniciar somente `vitalismen-mx-inbox.service`. Manter o drop-in `relink-v2.conf`, o vínculo e o jornal na pasta de estado ativa.

### Seletor de país e aviso de conexão no painel México

- A publicação estática de `ac5fb6d9` usa `/var/www/vitalismen-panel-mx-connection-v17/`. A revisão anterior omitira `country-switch.js` na raiz servida em `/mx-inbox/`. O `/qr.html` carregava o script dessa rota e recebia 404, deixando o seletor mudar visualmente sem abrir a operação México. O script foi restaurado no novo diretório. Publicações futuras dessa rota devem incluir `public/mx-inbox/country-switch.js` e conferir HTTP 200 para o arquivo.
- O topo do painel MX destaca a desconexão do 8416 e mostra **Abrir Conexões**. A recuperação em andamento aparece separadamente. Quando o vínculo foi encerrado, a emissão do QR ocorre ao clicar em **Gerar novo QR para o final 8416** em **Conexões**. A consulta de status não inicia pareamento e o QR sai da interface quando a sessão conecta.
- O teste autenticado da URL pública selecionou México no Equador e abriu `/mx-inbox/` com a fila MX, a ficha de QA com código postal e ofertas em MXN, Pedidos México e status conectado do 8416. A troca inversa abriu `/qr.html`. Passaram 23 testes MX, incluindo a simulação de reconexão, desconexão, QR e retorno a conectado, e o teste de regressão da triagem EC. O Nginx validou; os hashes públicos coincidiram com a publicação, o `/qr.html` manteve seu hash e o serviço MX v16 manteve o processo durante a troca estática.
- Backup do vhost em `/var/backups/vitalismen-mx-panel-status.HsZMG7Gh/vhost.before`. Em rollback, restaurar somente o alias MX anterior e, para manter a navegação entre países, servir `country-switch.js` do commit aprovado na raiz MX. Validar com `nginx -t` antes de recarregar Nginx.

### Atualização e retorno ao painel do país

- A publicação estática `23ba5fe3` serve `/mx-inbox/` de `/var/www/vitalismen-panel-mx-navigation-v18/`. O botão **Atualizar** consulta os dados da página atual, e o recarregamento usa a URL da própria aba. O seletor México só sai da página quando o operador escolhe **Equador**.
- Diante de HTTP 401, o México oferece **Entrar para voltar ao México**, com destino ao login compartilhado `/qr.html?retorno=mx`. O `country-switch.js` verifica a sessão de administrador em `/api/auth/me` e retorna a `/mx-inbox/`. O parâmetro reconhece somente o destino fixo MX e nenhuma preferência global de país é gravada. O erro 403 informa a restrição de acesso.
- Passaram 24 testes MX e o teste da triagem EC. A simulação cobriu sessão expirada, retorno ao México e independência entre abas. No navegador autenticado, **Atualizar** e o recarregamento conservaram os dois países, e a rota com `retorno=mx` voltou ao painel mexicano. Os arquivos públicos corresponderam aos hashes instalados, `/qr.html` manteve o mesmo hash, o Nginx validou e o processo MX v16 conservou o PID `1858261`.
- Backup em `/var/backups/vitalismen-mx-country-refresh.eyd1zHoz/vhost.before`. Para rollback, restaurar o alias `/mx-inbox/` da v17, rodar `nginx -t` e recarregar Nginx.

### Revisão e simulação de pedidos México

- A revisão `6639fbbe` executa `/opt/vitalismen-mx-inbox/v17/mxInboxServer.js` pelo drop-in `z-order-review-v17.conf`. O alias `/mx-inbox/` aponta para `/var/www/vitalismen-panel-mx-order-review-v19/`. SHA-256 do HTML de origem `c94ab14ae82ed463fe037a4af73efeb467fee776decda6c295bba627c6880be2`. Os assets `orders.js` e `inbox.css` usam `v=19` e correspondem ao conteúdo servido em HTTPS.
- **Simular pedido Dropi** abre um formulário editável e valida a oferta e a localização com o mesmo catálogo da ficha. A simulação fica fora do jornal e da Dropi. Em produção, o CEP fictício `00000` foi rejeitado e `64000` com La Finca, Monterrey, Nuevo León passou para 1 frasco a MXN 705.86 e produto 32712.
- Para pedido real, salve a ficha, prepare o pedido, confira os dados e aprove a versão preparada. O envio revalida a ficha e exige a chave `dropi-mx-key`. Se a ficha mudou, prepare e aprove novamente. A chave segue ausente e o envio externo permanece bloqueado. A cobertura do transporte atual é de 1 frasco. O teste da revisão usou provedor simulado e não criou pedido externo.
- Passaram 28 testes de México e de regressão da triagem EC. O guard oficial do VPS passou. O HTTPS de Equador continuou com o mesmo conteúdo de origem e o PM2 permaneceu no release `dd69fc8`. O serviço mexicano voltou conectado ao final 8416 após a ativação.
- Backup em `/var/backups/vitalismen-mx-order-review.XzpRYhvl/`. Para rollback, restaurar `vhost.before`, validar e recarregar Nginx, retirar apenas `z-order-review-v17.conf`, executar `systemctl daemon-reload` e reiniciar somente `vitalismen-mx-inbox.service`. Preservar a sessão e o jornal ativos.

### Envio Dropi México pelo navegador autenticado

- `79be4bad` introduziu o envio mexicano pela interface Dropi, com as mesmas etapas de autorização do projeto. `b7bcfc74` executa `/opt/vitalismen-mx-inbox/v19/mxInboxServer.js` pelos drop-ins `zz-browser-v18.conf` e `zz-order-charge-v19.conf`. O alias aponta para `/var/www/vitalismen-panel-mx-browser-v21/`. HTML SHA-256 `8f27cb649c7871d9c800eb664792c729341c74b5893fd1fab04ad666a328581b`.
- O login usa exclusivamente a conta mexicana e Chromium headless reaproveitado em caminho dedicado. `ops/provision-mx-dropi-browser.ps1` oferece entrada mascarada e grava as credenciais criptografadas por SSH com `systemd-creds`. O serviço MX carrega pelo drop-in `zz-dropi-credentials.conf`. **Verificar sessão Dropi** autentica sem abrir pedido. A sessão fica no diretório de estado com modo 0600. Nenhuma credencial fica no Git.
- O navegador aceita o produto e o endereço da ficha aprovada, verifica a cobrança, registra a tentativa antes de confirmar e exige ID inequívoco para registrar o envio. Endereço de simulação impede confirmação. A autorização de MXN 705,00 quando o formulário exigir peso inteiro aplica-se somente à referência aprovada de 1 frasco do produto 32712 e aparece na revisão do pedido. O formulário oficial aceitou 705,00 no teste sem submissão.
- Passaram os testes do Chromium no VPS e os testes da revisão de pedidos. O painel do México respondeu em HTTPS com WhatsApp final 8416 conectado. A sessão Dropi ainda aguarda as credenciais mexicanas. A integração não criou pedido externo nesta publicação.
- Backups em `/var/backups/vitalismen-mx-dropi-browser.2A6axGDU/` e `/var/backups/vitalismen-mx-dropi-charge.7redyw2H/`. Para voltar à revisão v18, restaurar o `vhost.before` do segundo backup e retirar o drop-in `zz-order-charge-v19.conf`. Para v17, restaurar o `vhost.before` do primeiro backup e também retirar `zz-browser-v18.conf`. Validar Nginx, recarregar unidades e reiniciar somente o serviço MX, preservando o jornal e as sessões.

#### Resultado do vínculo em 2026-12-05

- As credenciais mexicanas foram instaladas por formulário local de uso único e carregadas pelo systemd a partir do armazenamento criptografado. A etapa de login da Dropi retornou HTTP 200 após o autenticador e a identidade retornada correspondeu à conta cadastrada.
- A candidata `0a6a7a45` passou em 33 testes locais e foi materializada em `/opt/vitalismen-mx-inbox/v20`, mas ficou fora de produção. A Dropi retornou HTTP 403 no preflight do Chromium headless do VPS, inclusive para o catálogo. O mesmo preflight com `curl` normal retornou 204 e com o agente original do Chromium headless reproduziu 403. A ativação exige acesso ao formulário da Dropi a partir do VPS. O serviço online permanece na v19. Nenhuma sessão automatizada foi marcada como válida e nenhum pedido foi criado no teste.
- No navegador normal, o produto mexicano 32712 abriu o formulário nativo **Crear Orden**. A ficha de teste permanece sem tentativa de envio. Backup dos marcadores de Equador e da candidata em `/var/backups/vitalismen-mx-dropi-login.0nG3C7oD/`.

### Caixa de entrada do Equador com Tudo e Não lidas — 2026-12-05

- O Hostinger serve `/qr.html` de `/var/www/vitalismen-panel-ec-inbox-v1/qr.html`. SHA-256 do arquivo local e do HTTPS público `73854457fe8511f66320edd08cd485224bf8368f23d15b30e2b9d9c557031c02`. O patch `ops/publications/ec-panel-inbox-v1.patch` reproduz esse HTML sobre a revisão pública anterior `c3759629f9b57ea805de16786fa994f9767d409811dd25052d31261ea3f78dd2`, que inclui as camadas estáticas de produção. `public/qr.html` contém a mesma correção no código versionado.
- **Tudo** mostra o histórico comercial, com não lidas primeiro e ordem pela última entrada em cada grupo. **Não lidas** conta conversas e cada linha mostra quantas mensagens faltam ler. A abertura tira a conversa da fila imediatamente e a API salva a leitura. Falha ao salvar devolve a conversa à fila. Uma mensagem nova traz o contato de volta. **Novos** e **Pendentes** continuam em **Filtros**.
- Passaram sete testes direcionados locais e o cenário Chromium com os bytes do HTTPS público, usando conversas e API simuladas. A verificação cobriu resposta atrasada da API, falha de persistência, recarga, nova entrada em contato antigo e ausência de texto de mensagens na lista. O guard oficial do VPS passou. O PM2 manteve o processo do release `dd69fc8`, o health confirmou uma sessão WhatsApp conectada e os hashes de México e `/tex` coincidiram antes e depois.
- Backup do HTML e do vhost em `/var/backups/vitalismen-ec-inbox.34ayqxkq/`, com checksums conferidos. Para rollback, restaurar `vhost.before` no vhost `ec.maxlien.shop.clean.conf`, rodar `nginx -t`, recarregar Nginx e verificar o SHA-256 público anterior.

### VSL da Turkesterone só em celular no Equador e no México — 2026-12-05

- O Contabo mantém os endereços `/turkesterona-ec/anuncio/` e `/turkesterona-mx/`. O celular monta o player VTurb. Computador e tablet exibem a página informativa da oferta local e abrem o formulário pelo botão de consulta. A apresentação usa a imagem, a identificação e o WhatsApp do mesmo produto divulgado no anúncio.
- O EC é gerado por `ops/publications/turkesterona-ec-layout/render-ad.mjs` e publicado em `/var/www/plusmen-turkesterona-ec/public/turkesterona-ec/anuncio.html`. SHA-256 `f19e569fce1f494a51902daad7e227008c44138338cf512d1648c2e506681795`. O MX usa `public/turkesterona-mx/index.html` e `lead-entry.js`, publicados em `/var/www/plusmen-turkesterona-mx-v1/`. SHA-256 `9eceec75c5b364e0f3d4244ae4562a31d136a45ebf4700df85bbd0cbe2d60cfc` e `dc0d8bfc32847a2e226c2d07d649c01fcf633fc22306344c2e0bef8bf32835ec`.
- Sete testes Chromium passaram com o HTML público e serviços simulados. Foram conferidos desktop, tablet, o CTA móvel aos 37:00 no EC e aos 36:00 no MX, o consentimento de medição e o destino WhatsApp de cada país. Desktop e tablet não solicitaram recursos VTurb. A origem manteve os mesmos hashes em `/tex` e `/turkesterona-ec/` nos dois perfis consultados.
- Backup em `/var/backups/plusmen-vsl-device.w847qwnp/`, com SHA-256 das origens. Para rollback, restaurar `ec-anuncio.html.before`, `mx-index.html.before` e `mx-lead-entry.js.before` para seus respectivos caminhos. A troca é estática e não exige recarregar o Nginx.

### Recuperação do WhatsApp México após o erro 405 — 2026-12-05

- A consulta de versão do Baileys 6.7.24 retornou 404 e o fallback `2.3000.1043857760` recebeu 405 na conexão. A consulta de versão do WhatsApp Web retornou `2.3000.1057574009`. A v22 consulta o WhatsApp Web primeiro, com timeout, e conserva o fallback do Baileys.
- O serviço `vitalismen-mx-inbox` usa `/opt/vitalismen-mx-inbox/v22-whatsapp-compat/mxInboxServer.js`, SHA-256 `164f0123c14a59f6e292767619439ae6eefcb5ba28a30ab33514abb391fe22e9`. O aparelho 8416 reconectou às 19:54:52 de São Paulo com o vínculo existente. Passaram 12 testes direcionados de conexão e caixa de entrada. A comprovação desta intervenção é da conexão. A entrega e a resposta de um lead novo exigem teste próprio.
- O drop-in publicado fica em `/etc/systemd/system/vitalismen-mx-inbox.service.d/zzzz-whatsapp-compat.conf`. O backup em `/var/backups/vitalismen-mx-whatsapp-compat.4w1Bqk51/` registra a origem e a configuração anterior. Para voltar à v21, arquivar esse drop-in fora do diretório de configuração, executar `systemctl daemon-reload` e reiniciar apenas `vitalismen-mx-inbox`. A v21 permanece no VPS.

### Recuperação e indicação de conexão do WhatsApp Equador — 2026-12-05

- O canal 2958 registrava recusas 405 com a mesma versão de fallback identificada no México. A revisão selada `a857f8b2` aplicou a consulta do WhatsApp Web antes do fallback, preservando o vínculo existente. O PM2 executa `/opt/vitalismen-automacao/releases/20261205T225755Z_production-20261205-a857f8b`. SHA-256 de `src/whatsapp/connection.js` `8b96b0858ea70c1c761a662e444ebe8ba69ce51fae7fd5257df704e5c2677f4b`.
- Passaram o guard de produto, 41 testes direcionados, 2 de mídia em isolamento e as 15 etapas de `senior:check` no servidor, com baterias de 43, 482 e 22 testes. A API de produção e o painel confirmaram uma sessão conectada às 20:24:54 de São Paulo. A recuperação manteve os aparelhos vinculados. Evidências e backup do release anterior em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r8-whatsapp/`.
- O painel EC mostra **Sessão ativa para receber e responder mensagens** com o vínculo conectado. O aviso de QR pertence aos estados de conexão pendente. A origem `/var/www/vitalismen-panel-ec-inbox-v1/qr.html` tem SHA-256 `1b6a375cb56b48942d535081a13df6c8f3851da9468f6cf8fd2015f22b8073b0`. O patch `ops/publications/ec-panel-connection-notice.patch` usa LF e pode ser aplicado ao HTML normalizado para LF. Restaurar CRLF para reproduzir os bytes de produção. O teste de triagem passou com o HTML oficial via HTTPS e a indicação conectada foi conferida no painel autenticado. Backup do HTML e vhost em `/var/backups/vitalismen-ec-panel-connection-notice.6MfJGLNR/`. O rollback consiste em repor `qr.html.before` atomicamente na origem.

### Prova de entrada Plusmen até o WhatsApp de cada país — 2026-12-05

- Nos dois destinos públicos, o navegador emulado como iPhone recebeu o evento `player:ready` e HTTP 200 para o script VTurb e `main.m3u8`. Os CTAs foram verificados com relógio simulado em 37:00 no EC e 36:00 no MX. Em cada rota, três carregamentos consecutivos em computador e três em tablet exibiram a página informativa com CTA disponível, sem requisições VTurb. Sete testes automatizados com o HTML publicado passaram.
- **Equador.** O formulário registrou o pré-lead `TKEC-972fdb32-ab23-4665-900c-7b22552d2d59` por HTTP 200. O envio efetivo do QA final 8637 para o 2958 chegou às 20:48 em São Paulo, com os três campos, e o backend vinculou mensagem e pré-lead. A abertura anterior deste contato já estava marcada como enviada, com `sentAt` de 04/12 às 15:16 em São Paulo. Nenhuma nova resposta ou evento Meta apareceu para essa referência.
- **México.** O envio do 8637 para o 8416 registrou `TKMX-b0916766-21e1-42ef-babb-c3706356bca3` no painel às 20:49 em São Paulo, com os três campos. A ficha de QA estava em atendimento manual. Após habilitar temporariamente o automático só para essa ficha, a nova entrada `TKMX-535e51d9-1f5a-4279-aed8-97359dc24921` foi gravada uma vez, às 20:54, sem nova saudação. O jornal já tinha boas-vindas aceitas para o 8637 e registro da simulação anterior com quatro saídas aceitas. O modo anterior foi restaurado. O primeiro cadastro MX hoje nasce da mensagem efetivamente enviada no WhatsApp.
- A prova desta rodada confirma o recebimento e a preservação dos campos das referências enviadas. A abertura automática de uma primeira conversa sem histórico foi exercitada em simulação. A prova de uma nova saudação de produção permanece pendente porque o número autorizado já tinha aberturas registradas nos dois países.

### Pré-cadastro e recuperação de entradas da VSL México — 2026-12-05

- A varredura encontrou oito eventos anteriores aguardando identidade do remetente. O log registra contagens, sem telefone, conteúdo ou referência, e as filas em memória pertenciam a processos anteriores. Uma mensagem confirmada no aparelho estava ausente do jornal. A referência TKMX foi anexada pelo painel à ficha recuperada, com as quatro saídas anteriormente aceitas pelo dispositivo. Nenhuma entrada histórica foi recriada como mensagem do provedor.
- O formulário agora grava o celular mexicano, os dados opcionais e a referência TKMX antes de abrir o WhatsApp. A ficha fica na lista como **VSL, aguardando WhatsApp** e a mesma referência pode ser submetida novamente sem duplicar o registro. Se o cadastro estiver indisponível, o link para enviar pelo WhatsApp continua disponível. Para um remetente temporariamente identificado só por LID, o cadastro fornece uma hipótese de telefone. O bot aceita o vínculo após confirmar o mesmo LID e telefone no WhatsApp. Uma mensagem recente verificada pode iniciar o fluxo inclusive se chegar pela sincronização, com o mesmo bloqueio de reenvio persistido.
- O serviço `/opt/vitalismen-mx-inbox/v23-vsl-lead/mxInboxServer.js` foi ativado com `zzzzz-vsl-lead-v23.conf`. SHA-256 `7bcf92a24fa377d07097bf1d7e9087e8f4a02f297ba0e2cd33f44d056934ffed`. Os arquivos `index.html` e `inbox.js` em `/var/www/vitalismen-panel-mx-meta-v22/` foram atualizados, com `inbox.js?v=19`. O WhatsApp 8416 reconectou na mesma sessão às 22:43:44 de São Paulo.
- O Contabo usa o vhost `zz-plusmen.shop` e os arquivos em `/var/www/plusmen-turkesterona-mx-v1/`, com o script `lead-entry.js?v=3`. O novo bloco `ops/publications/turkesterona-mx-lead-nginx.conf` usa o IP de origem oficial do backend e mantém SNI e verificação para `ec.maxlien.shop`. A mesma origem e profundidade de cadeia TLS foram aplicadas apenas a `/turkesterona-mx/measurement`, que havia retornado 504 ao tentar o upstream IPv6. As duas rotas passaram a responder 422 para requisição vazia da origem autorizada. O pré-cadastro retornou 403 para outra origem. Nenhuma dessas provas HTTP criou lead ou evento Meta.
- Passaram 36 testes MX e a jornada Chromium repetida com o HTML e o JavaScript publicados, usando WhatsApp, Dropi e Meta simulados. A jornada confirmou persistência anterior ao WhatsApp, abertura única do bot e oferta. A confirmação do primeiro novo lead real e da entrega da resposta no WhatsApp continua pendente. Os hashes públicos de `/tex` e das duas rotas EC foram conferidos, assim como o health e o caminho real do processo PM2 do Equador. O guard legado `/root/wa_wpp` passou. O `senior:check` no release EC herdado parou na verificação de `.github/workflows/ec-panel-quality.yml`, fora do escopo da publicação MX.
- Backup Plusmen em `/var/backups/plusmen-mx-entrada.aeEPXLLp/`, com inventário e validação dos vhosts. Backup MX em `/var/backups/vitalismen-mx-vsl-lead.lanHg0gi/`. Para rollback, restaurar primeiro `index.before`, `script.before` e `vhost.before` no Plusmen e executar `nginx -t` antes de recarregar. No Hostinger, restaurar `panel-index.before` e `panel-inbox.before`, arquivar o drop-in v23, executar `systemctl daemon-reload` e reiniciar somente `vitalismen-mx-inbox.service`. Preservar o jornal e o vínculo do aparelho.

### Recibos e retentativa de transporte WhatsApp EC e MX — 2026-12-05

- Os quatro envios comerciais afetados no México tinham ID de aceitação e nenhum recibo persistido. As mensagens apareciam no aparelho como **Aguardando mensagem**. O México v24 registra o ID e o destinatário antes do envio, acompanha os recibos do WhatsApp e recupera o envelope original de saída quando a biblioteca solicita. A busca no cache exige o mesmo ID, destinatário direto e sessão. A abertura ou bloco em andamento é interrompido diante de falha explícita do mesmo envio.
- O MX opera em `/opt/vitalismen-mx-inbox/v24-delivery/`, com `zzzzzz-delivery-v24.conf` e `inbox.js?v=20`. Backup em `/var/backups/vitalismen-mx-delivery.ZVSXiJhD/`. Para rollback, restaurar o HTML e o JavaScript do painel do backup, arquivar apenas o drop-in v24, executar `systemctl daemon-reload` e reiniciar o serviço MX. O dispositivo e o jornal são compartilhados com a v23 e devem ser preservados.
- O teste manual `MX-ENTREGA-V24-01` foi enviado uma única vez ao QA autorizado final 8637 às 23:09:11 de São Paulo. O painel autenticado exibiu **Entregue** e o recibo foi persistido para o ID do envio. Os quatro envios comerciais antigos aparecem com entrega não confirmada. Uma entrada comercial nova já havia vinculado o formulário e a mensagem recebida em aproximadamente dois segundos. As quatro etapas da abertura dessa entrada foram aceitas no transporte anterior à v24 e não têm recibo de entrega.
- A revisão Equador `c0bc50d4176d35ec7ba454c157a769d7c80ea142`, baseada no release ativo `a857f8b2`, passou em 15 testes de recibos, cache e deduplicação também no Linux, em ambiente sem rede. O helper oficial baixou e conferiu o commit e a árvore, mas recusou a identidade da candidata porque a autorizada no verificador genérico é `fe32da042617335d11b9fcde2e5dc0d4519c9915`. A candidata incompleta foi retirada pelo próprio helper. A publicação do Equador fica pendente da qualificação e autorização da revisão exata pelo processo selado. O serviço ativo segue acessível com uma sessão vinculada.
- Referências técnicas: [aviso de sincronização do WhatsApp](https://faq.whatsapp.com/3398056720476987/) e [FAQ de retentativa do Baileys](https://github.com/WhiskeySockets/docs/blob/main/faq.mdx). Aplicar o procedimento permanente em `AGENTS.md` para diferenciar aceitação, falha, entrega e leitura e evitar reenvio comercial diante de resultado incerto.

### Cadência WhatsApp e auditoria de entradas Turkesterone — 2026-12-05

- México v25 ativo em `/opt/vitalismen-mx-inbox/v25-turns/` com
  `zzzzzzz-turns-v25.conf`. Depois da publicação, o PID 2008049 executava do
  diretório v25 e o diário do systemd registrava `MX connection connected`.
  Backup em `/var/backups/vitalismen-mx-turns.JAaaI70L/`. Para voltar à v24,
  arquivar o drop-in v25, recarregar o systemd e reiniciar somente o serviço
  México. Preservar o vínculo e o jornal compartilhado.
- Passaram os 39 testes do México e a jornada Chromium usando o HTML e o
  JavaScript públicos. O envio externo foi simulado nessa jornada. A simulação
  de dez conversas registrou os inícios em 0, 2, 4, 6, 8, 10, 12, 14, 16 e
  18 segundos. A mesma conversa conserva as quatro etapas com 15 segundos
  entre tentativas. Na leitura após a publicação ainda não havia nova
  abertura comercial v25 para medir com recibo real.
- Em 24 horas do jornal México havia uma conversa comercial com formulário
  TKMX e recibo de uma resposta subsequente no mesmo contato. A abertura
  anterior iniciou em aproximadamente 1,7 segundo. O contato recuperado
  final 0825 continua no painel. A contagem cobre os registros disponíveis
  no servidor e não prova cobertura de conversas ausentes do jornal.
- Equador final 0808 recebeu o formulário às 23:33 de São Paulo. A
  correlação do formulário retornou `no_unique_exact_visit` com zero
  candidatos. O roteador enviou o contato para Revisar e não abriu o
  atendimento automático. Uma tentativa manual falhou e o registro posterior
  contém três respostas manuais lidas e uma entregue. A consulta das últimas
  24 horas encontrou dois contatos com o texto do formulário e marca de
  revisão. Ambos tinham recibo de uma saída posterior. Não houve disparo de
  recuperação.
- A candidata EC usa o formulário do WhatsApp verificado para escolher
  Turkesterone quando a ficha carece de produto e o pedido ativo não impõe
  outra rota. A correlação canônica com Meta continua exigindo o pré-cadastro.
  Foram aprovados 18 testes focados no Linux sem rede, o guard de produto e
  seis testes de checkout. O PM2 ainda executava o release ativo `a857f8b2`.
  O helper verificou o commit `8460fc76` e a árvore candidata, recusou a
  identidade no preload fixado em `fe32da0` e removeu o estágio incompleto.
  A validação da candidata cobre a rota automática e precisa de promoção
  com autoridade selada para esse commit e prova de produção.

### Painel EC sem fila Revisar para conversas — 2026-12-06

- `public/qr.html` apresenta a classificação histórica `review` em
  **Atendimento**. O contato continua em **Tudo**, mesmo sem nome, produto
  ou endereço. O painel removeu o filtro e as ações visíveis de revisão de
  conversa e esconde as etiquetas técnicas correspondentes. Os códigos e
  classificações persistidos continuam disponíveis para compatibilidade.
- Origem oficial `/var/www/vitalismen-panel-ec-inbox-v1/qr.html`. O HTML foi
  atualizado sobre os bytes da revisão pública, que também contém controles
  de QA. SHA-256 público e de origem
  `d5499581eff1db86d8e4a1c20bc4a3c08ca8f8ee174cb693ae1598f8c5c10f51`.
  Backup de HTML e vhost em `/var/backups/vitalismen-ec-panel-atendimento.hP0ZIRDG/`.
  Para rollback, repor atomicamente `qr.html.before` no mesmo destino.
- `tests/panel-chat-attention.test.mjs` passou com os bytes obtidos por HTTPS
  e respostas de API simuladas. O teste cobre a conversa sem nome e produto,
  a remoção das etiquetas, a leitura e a ordem das entradas comerciais.
  `nginx -t` passou. O health confirmou uma sessão WhatsApp conectada e o
  PM2 continuou no release `a857f8b2`.

### Primeira resposta manual aos pré-cadastros México — 2026-12-06

- A caixa de texto do atendimento México está disponível para um pré-cadastro
  VSL já gravado, inclusive sem entrada no WhatsApp. **Preencher saudação**
  insere um rascunho editável. O operador autenticado usa **Enviar** para
  iniciar a conversa. O serviço confirma o destinatário no WhatsApp e usa
  a mesma fila e registro de recibos das demais respostas manuais.
- Runtime `/opt/vitalismen-mx-inbox/v26-prelead-reply/` e
  `zzzzzzzz-prelead-reply-v26.conf`. HTML, CSS e JavaScript conferidos no
  HTTPS público, com CSS e JavaScript na versão 21. O aparelho 8416 voltou
  conectado. Passaram 40 testes MX e a simulação de primeira resposta
  repetida com os arquivos públicos. A simulação usou API fictícia.
- Backup em `/var/backups/vitalismen-mx-prelead-reply.KRgVzWlh/`. Para
  rollback, repor os três arquivos do painel, arquivar o drop-in v26,
  recarregar o systemd e reiniciar somente o serviço México.
