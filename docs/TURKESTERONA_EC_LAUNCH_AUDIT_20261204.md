# Auditoria de lançamento — Turkesterona EC

Data: 2026-12-04 (America/Sao_Paulo)

## Correção publicada no botão do checkout móvel

- O botão aos 37:00 dependia de um evento do VTurb que podia ocorrer enquanto o módulo de cadastro ainda carregava. O teste reproduziu o caso antes da correção. O HTML agora registra os ouvintes do vídeo antes de carregar o player. O botão de envio do formulário fica desabilitado até o módulo de cadastro assumir o envio.
- Foi substituído somente `public/turkesterona-ec/index.html`. SHA-256 na origem `c868a4425fd6542ac3eeae5feb9056e06555c8283db57dd236be71c09d2ea41f`. Os hashes da página VerdeVibe, da regra de dispositivo e de `lead-entry.js` foram reconferidos após a publicação. Backup em `/var/backups/plusmen-turkesterone-checkout.F5O3Zzx6/index.before`.
- Os 11 testes direcionados passaram. A nova simulação usou o HTML e o módulo públicos da rota original em perfis móveis de Facebook no Android e Instagram no iPhone. Verificou abertura do botão aos 37:00 com o player pronto antes do módulo, formulário preenchido ou em branco, a mesma referência no pré-cadastro e na pré-mensagem e abertura do WhatsApp final 2958 mesmo com pop-up bloqueado e POST indisponível. O pré-cadastro e a abertura do aplicativo foram interceptados na simulação. Nenhuma mensagem ou ficha nova foi criada.
- VerdeVibe continuou respondendo em desktop e o checkout móvel respondeu HTTP 200. O proxy recusou uma referência propositalmente inválida com HTTP 400. O WhatsApp permaneceu conectado. O teste real de inbound e quatro envios, descrito abaixo na V277 R5, é a evidência anterior de recebimento no aparelho de QA.

## Publicação V277 R4 — 10:09 em São Paulo

**Publicado em produção. A aprovação para tráfego pago aguarda a prova real pelo WhatsApp de QA.**

- Hostinger em `/opt/vitalismen-automacao/releases/20261204T130321Z_production-20261204-270bc25`, commit `270bc253668242c868b7390fa8867795ea8b3efc`, árvore `7d44941567f3b69446793edc8db716d93fd867ee`, tag Git `production-20261204-270bc25`. O seletor reconhece o próprio selo V277 R4. A ativação confirmou o diretório real do processo PM2 e um WhatsApp conectado.
- A qualificação selada combinou as etapas 1–12 na R3 (baterias de 43 e 482 testes aprovadas) com as etapas 13–15 na R4 (guard senior, reconciliador de telefone e 22 testes aprovados). O guard de produto também passou na R4. Entre R3 e R4 mudaram o documento de escopo e o preload versionado. O recibo fica em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r4/qualification-cutover-proof.json`.
- Contabo serve `https://plusmen.shop/turkesterona-ec/` via Cloudflare. Nginx validado, HTML verificado na origem byte a byte e JS e imagem conferidos no HTTPS público por SHA-256. O HTML público tem apenas o acréscimo do beacon do Cloudflare. O SHA-256 do HTML móvel de `/tex` continuou `653c7e4b4d5db15fbed3cd5158ce7ff4010a50909c912fd26f7feee8e98e57aa`.
- No navegador móvel emulado, o player `vid-6b11b336ddd68e68476bef23` disparou `player:ready`, carregou o manifesto HLS com HTTP 200 e registrou a abertura única do formulário em 2220 segundos. Na página publicada, a simulação acionou o callback de 37:00 e verificou os três campos, a mesma referência no POST e no rascunho do WhatsApp final 2958, inclusive com POST 503 e popup bloqueado. Essas simulações interceptaram o POST e a saída para o WhatsApp.
- Um POST real pelo proxy público gerou e persistiu um pré-lead de QA como `turkesterone_ec`, sem evento de marketing na visita. A prova real de inbound, ficha vinculada, resposta única com os preços e recebimento no aparelho de QA segue pendente.
- Backups de ativação e PM2 em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r4/cutover-270bc25`, com V276 disponível para restauração pelo controlador selado. Vhost original e inventário dos ativos novos em `/var/backups/plusmen-turkesterona-ec-v277.I0bJQX`. A primeira recarga do Nginx foi revertida quando o smoke recebeu o 404 dos workers anteriores. O controlador passou a aguardar a configuração nova e aprovou os três ativos mais a rota Tex móvel antes de confirmar a publicação.

## Conferência do endereço e do conteúdo do vídeo

- Destino confirmado em navegador móvel emulado. A navegação principal permaneceu em [plusmen.shop/turkesterona-ec/](https://plusmen.shop/turkesterona-ec/), com HTTP 200. O endereço sem a barra final resolve para essa mesma página. Usar a URL completa em um único link para evitar misturar o rótulo Plusmen com um destino do Maxlien.
- O player e o acelerador carregaram o script da VTurb e os segmentos reais do manifesto `6b11b283ab45799bc395c12b`. No trecho de 38:30, o vídeo mostra o frasco JOBooR Turkesterone. A abertura tem cenas genéricas e o produto aparece mais adiante. A página legada `ec.maxlien.shop/m/` entrega outros IDs de player.
- A conferência do vídeo não enviou WhatsApp nem criou novo pré-cadastro.

## Apresentação por dispositivo publicada em 04/12/2026

- O endereço público [plusmen.shop/turkesterona-ec/](https://plusmen.shop/turkesterona-ec/) usa o perfil de smartphone já praticado no Plusmen. Em Android e iPhone, só o player VTurb aparece na abertura. O formulário de nome, cidade e província fica oculto até o gatilho de 2220 segundos. A foto e o cabeçalho que estavam acima do vídeo foram retirados.
- Computador e iPad recebem o documento informativo VerdeVibe servido pelo Plusmen em `/exutra`. Foi publicada uma cópia exata do HTML servido na origem, com referência aos ativos originais. SHA-256 do documento informativo `d371c5b6eb97619047ef7e6d06e98caf003cd42ea4c731878f0e7043e6c41cc2`. O HTML móvel tem SHA-256 `38430b5e11aa0f49eef49e116be8fce37778e6bd8a6d1237859ac4e7a9e80623`. A resposta varia por User-Agent e tem `Cache-Control: private, no-store` para separar os perfis no navegador e na CDN.
- Prévia isolada do Nginx aprovada para Android, iPhone, computador e iPad. Os mesmos quatro perfis passaram no HTTPS público. Em computador e iPad, a página não fez solicitação à VTurb. No Android, a simulação do gatilho verificou a abertura do formulário e a referência no rascunho do WhatsApp final 2958, com POST e destino de WhatsApp interceptados. O teste não enviou mensagem real.
- `/tex` manteve os hashes dos dois perfis, inclusive via Cloudflare. O trabalho foi publicado na origem Contabo. O release do bot segue V277 R4. Backup e recibo de ativação em `/var/backups/plusmen-turkesterona-layout.Wq6DnO`. O rollback restaura `index.before` no diretório da Turkesterona e `vhost.before` no vhost Plusmen, valida e recarrega o Nginx e retira os dois arquivos novos da publicação.

## Auditoria de entrada pelo aparelho 8637

- Às 11:07 em São Paulo, o teste no navegador móvel usou a página pública e acionou o evento real do player com tempo simulado. O formulário ficou oculto em 2219 segundos e abriu em 2220. Nome, cidade e província foram enviados em um único POST real. A API respondeu HTTP 200, aceitou `turkesterone_ec` e persistiu a visita de QA `6b12c926c205ad402015350a`.
- O navegador preparou a mesma referência `TKEC-21c693fc-3c67-4688-afbc-f306776f947e` no rascunho do WhatsApp final 2958. O teste do navegador interceptou a saída para o WhatsApp. Na verificação do banco, a visita estava aguardando WhatsApp e não havia mensagem nova do final 8637 desde a ativação. O processo informou sessão conectada e o telefone de QA segue listado nas permissões de teste e inbound.
- A lista operacional do painel filtra pré-cadastros sem telefone enquanto aguarda a primeira mensagem do WhatsApp. O pré-cadastro gravado ficou nessa condição. Acompanhamento pendente do envio manual dessa referência, uma vez, pelo aparelho de QA já autorizado. O teste não gerou compra nem evento Meta.
- Na simulação isolada do roteador com o perfil observado do 8637, o primeiro reset do QA eliminava a ficha recém-vinculada. A correção candidata aplica a associação confirmada da Turkesterona depois desse reset pontual. O teste de regressão passou com a entrada gravada, os três campos presentes e a negociação anterior de Tex preservada. Esse defeito ocorre depois do recebimento. A prova de transporte ainda requer uma mensagem nova do aparelho 8637.

## Refinamento do fim do vídeo e da primeira resposta

- Às 13:01 em São Paulo, a mensagem real do 8637 foi persistida pelo dispositivo vinculado e associada à visita Turkesterona. O roteador reconheceu o pedido de informações, mas o envio de texto foi bloqueado pela marcação anterior `manual:no_auto_resend` no QA. O log, o estado da ficha e a ausência de resposta confirmaram o bloqueio.
- No Contabo, a página móvel abre o botão aos 37:00 e troca o player pelo formulário ao clicar ou ao fim do vídeo. Os três campos são opcionais. O rascunho e o pré-cadastro compartilham a mesma referência TKEC. O link para reabrir a conversa preserva a referência. Versão publicada `20261204-form2`, backup em `/var/backups/plusmen-turkesterona-form.U4Chtz`.
- O navegador emulado passou nos cenários com dados, sem campos preenchidos e com falha do cadastro e popup bloqueado. A API de produção aceitou um pré-cadastro controlado em branco. Nenhum WhatsApp adicional foi enviado. Os arquivos de `/tex` e a página informativa foram conferidos.
- A candidata do bot preserva os campos recebidos, processa uma nova referência válida em contato com histórico e acrescenta à resposta de preço a saudação da Ana López. A exceção da proteção é somente para o 8637 em contexto real de inbound do dispositivo vinculado, com o ID da mesma mensagem e pré-cadastro validado. A marcação de proteção permanece no cadastro.
- Os 17 testes direcionados passaram no Hostinger em um snapshot sem rede. O publicador materializou o commit `5dc10ca9eea33906d308a945750be09ffeded642` e confirmou sua árvore. O seletor de preload rejeitou a identidade da candidata e removeu o stage incompleto. A V277 R4, o PID do PM2 e a sessão WhatsApp seguiram ativos.
- As imagens sociais do Tex relatam experiências com outro produto. O transporte ativo separa mídia manual e pós-venda autorizado de mídia automática. A saudação em texto ainda exige publicação pelo sucessor selado e teste real, e os áudios, prova social e frasco ainda não foram ativados como sequência automática.

## Provas sociais e mídias compartilhadas

- O operador aprovou o uso dos relatos do nicho com produto não identificado. Na implementação, o catálogo compartilhado usa uma legenda em espanhol que informa essa condição. O relato não é apresentado como resultado da Turkesterona nem de outro produto específico.
- A sequência candidata envia a saudação e a oferta e então usa o áudio universal `CONHECER_NECESSIDADES_CLIENTES.ogg`, a prova `social_01.jpeg` e o frasco oficial da Turkesterona. As mídias são verificadas por SHA-256 e autorizadas somente no contexto da entrada WhatsApp verificada e da visita vinculada. A sequência persiste um início único e só avança com identificador do provedor. Uma etapa sem confirmação vai para revisão, sem novo envio automático.
- Superfood não está no catálogo Equador verificado e não integra esta revisão.

## Ativação da V277 R5 no Hostinger

- Às 15:03 de 04/12/2026 em São Paulo, o controlador confirmou o release `20261204T172817Z_production-20261204-4463785`, commit `4463785990e54cb972b3d2256de27a17aed45408` e árvore `d48a97690702b85717e384036bcc5b2ca40f070c`. O Git oficial registra o código ativo na tag `production-20261204-4463785`. O PM2 e os caminhos reais de trabalho e execução apontavam para essa versão. O health público retornou HTTP 200 com uma sessão WhatsApp conectada.
- A qualificação no release materializado passou no guard EC, em 24 testes direcionados em rede isolada e nas baterias de 43, 482 e 22 testes de regressão, com zero falhas. O executor de qualificação atingiu seu limite após iniciar a bateria principal. A bateria concluiu e gravou 482 aprovações no mesmo log. As seis etapas finais do `senior:check` foram validadas separadamente no mesmo release, todas com código de saída zero. O recibo com os hashes das evidências está em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r5/qualification-cutover-proof.json`.
- Os arquivos de ativação, configuração PM2 e referência ao release anterior foram copiados para `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r5/cutover-4463785`. O rollback selado restaura a V277 R4 `20261204T130321Z_production-20261204-270bc25`. No Cloudflare, a conferência pública retornou HTTP 200 com o player VTurb aprovado e a versão de formulário `20261204-form2`. O HTML móvel de `/tex` retornou o hash de regressão já registrado.
- Um pré-lead separado foi preparado para QA. O operador validou a jornada preenchendo o formulário da página pública, que gerou outra referência de visita e a associou ao mesmo aparelho de QA final 8637.

## Aprovação do teste real em 04/12/2026

- Pelas 15:15 em São Paulo, a consulta de produção encontrou uma entrada WhatsApp para a referência do formulário usado no teste aprovado. A visita de Turkesterona EC foi vinculada ao contato de QA e preservou os campos de nome, cidade e província.
- O registro de envio contém quatro identificadores distintos aceitos pelo dispositivo vinculado. Houve uma saudação com preços, um áudio universal, uma prova social com legenda de produto não identificado e uma foto do frasco. A última mídia foi registrada às 15:18. A imagem enviada pelo operador mostra as quatro mensagens recebidas, e o operador aprovou o fluxo. A janela do teste não contém pedido para o QA e a visita não tem conversão Meta registrada.
- A Turkesterona EC foi aprovada para captação pelo WhatsApp na página pública. O congelamento da entrega registra o release ativo, os hashes, a evidência do teste e os backups. [Manifesto de aprovação](freeze/ec-turkesterona-v277-r5-approved-20261204.json).

## Registro anterior à ativação

As seções abaixo registram a auditoria inicial, quando a V276 ainda estava ativa e a rota nova retornava 404.

## Resultado

O site Plusmen voltou a responder. **A página Turkesterona e o percurso até o bot não estão liberados para tráfego.** A rota pública escolhida ainda retorna 404 e o backend de produção não tem o produto no release ativo.

## Estado comprovado

- Contabo `169.58.51.100`: Nginx ativo; `nginx -t` aprovado. O backup da recuperação está em `/var/backups/nginx/plusmen-recovery-before-20261204T040915Z.tar.gz`.
- `https://plusmen.shop/` redireciona para `/exutra` e termina em HTTP 200.
- `https://plusmen.shop/tex` responde HTTP 200 com a VSL Tex preservada.
- `https://plusmen.shop/turkesterona-ec/` responde HTTP 404; não há arquivo da página na origem local de Plusmen.
- Bot EC na Hostinger: health HTTP 200; `whatsapp.ready=true`, `state=connected`, `connectedSessions=1` e `degradedReasons=[]` às 04:34:47 UTC. PM2 continua em `/opt/vitalismen-automacao/releases/20261202T001500Z_production-20261202-803b024` (V276, commit `803b02431610e096aea85ab0470616b30c5f6a11`).
- O release V276 não contém `turkesterone_ec` nos módulos de catálogo, conversa e painel.
- O preflight cross-origin direto para o endpoint EC responde HTTP 204 sem `Access-Control-Allow-Origin`. A candidata agora usa o proxy same-origin existente, evitando esse bloqueio do navegador; ainda é necessário confirmar um POST de QA contra o backend após a publicação.
- A candidata V277 no PR #98 está em rascunho. Os testes direcionados agora passam 9/9 localmente, incluindo o contrato de que uma falha no pré-lead não condiciona a abertura do WhatsApp e o fallback quando o popup é bloqueado; `npm run senior:check` e o guard de microcamada no Windows não conseguem carregar o módulo selado instalado apenas no VPS.
- Foi confirmado que o destino WhatsApp da candidata coincide com a CTA Tex móvel publicada. A rota `/tex` não foi alterada; em desktop, o vhost mantém a resposta legada já existente.
- O stage foi tentado na revisão anterior da branch, commit `459a469409de7c0b8e4eaf999c3dbed8711e03ee`, árvore `ff3f030e882af434dd0404a7bde29cde5af9425c`. O validador do VPS rejeitou essa identidade/preload, esperando a identidade registrada `fe32da042617335d11b9fcde2e5dc0d4519c9915`. O stage incompleto foi removido automaticamente. A revisão atual `21c6be353055b501f48294c1b4d76724e2a4fc21` não foi materializada nem testada no VPS porque ainda não há autoridade sucessora registrada para ela. O symlink `current`, PM2 e a sessão WhatsApp não foram alterados.
- `vitalismen-stage status` confirmou `STAGING_PERMITIDO=SIM` e `ATIVACAO_PERMITIDA=NAO` após a tentativa.
- A execução GitHub Actions `EC panel quality gate` falhou em Node 20 e 22 ao rodar testes de métricas que importam `/usr/local/lib/vitalismen-deploy/gira21x-sealed-successor-v1.mjs`, ausente no runner. Os passos anteriores da execução passaram; isso não foi falha nos 9 testes direcionados de Turkesterona. Não copiar o módulo selado para CI nem desativar esse gate.
- Nenhum inbound real de Turkesterona ou resposta persistida no painel foi comprovado; os testes locais são simulações, não uma aceitação pelo WhatsApp.

## Causa do bloqueio

Há duas partes de produção que precisam mudar em coordenação: a origem Plusmen precisa servir a página e a API EC precisa registrar o pré-lead e reconhecer o produto na conversa. O proxy same-origin e a saída WhatsApp com fallback foram tratados na candidata local. A autoridade selada do VPS ainda não reconhece sua identidade. Publicar só a página deixa o bot V276 sem tratamento do produto; publicar só o backend também deixa a URL Plusmen em 404.

## Gates para liberar

1. Criar um sucessor legítimo da V276 com a lista fechada de arquivos e hashes da mudança Turkesterona. Emitir e validar a autoridade pela cadeia de publicação existente; não alterar o validador para ignorar a identidade rejeitada.
2. Fazer o stage oficial passar no Linux, incluindo os guards protegidos e os testes de isolamento do Tex e dos outros produtos.
3. Publicar o backend e confirmar o registro de pré-lead via proxy same-origin Plusmen→Hostinger, sem criar pedido ou evento Meta.
4. Publicar a página em `/turkesterona-ec/` na origem Contabo com backup, sem tocar em `/tex` nem nos outros vhosts.
5. Fazer uma simulação da página/formulário e, em seguida, uma prova real com o telefone QA autorizado: pré-lead persistido, CTA abre o WhatsApp correto, mensagem inbound aparece no painel e uma única resposta de Turkesterona persiste após recarga. Não criar pedido, evento Meta ou Dropi no QA.
6. Só então declarar a URL pronta para tráfego. SKU/Dropi e eventos de compra Meta permanecem não integrados e não devem ser anunciados como funcionais.

## Preservado

Nenhuma alteração foi ativada em produção. V276, PM2, WhatsApp conectado, `/tex`, campanhas, eventos Meta, pedidos e demais produtos permaneceram intactos. A alteração local preexistente em `scripts/assert-official-root.mjs` continua fora da candidata e não foi incluída em commit.
