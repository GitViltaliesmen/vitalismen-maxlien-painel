# Análise Plusmen · Turkesterona Equador

## Jornada verificada

Em 04/12/2026, a página pública entregou o player da Turkesterona no Android e no iPhone. O botão da oferta fica disponível aos 37:00. No teste real aprovado pelo operador, o formulário criou um pré-lead e o WhatsApp oficial final 2958 recebeu a mensagem com a mesma referência. O bot reconheceu a oferta e registrou quatro envios distintos. O teste não criou pedido nem conversão. [Manifesto da versão aprovada](freeze/ec-turkesterona-v277-r5-approved-20261204.json).

A repetição de 19 testes, no release materializado com rede isolada, verificou as chaves de duas visitas, a repetição da mesma solicitação sem novo pré-lead, os campos opcionais, o popup bloqueado e a abertura do WhatsApp quando o cadastro falha.

Há dois casos que a página não resolve sozinha. Se o visitante abrir o WhatsApp sem tocar em **Enviar**, a equipe fica com um pré-lead sem número. Se o visitante alterar o texto original ou o POST falhar, a mensagem pode chegar ao atendimento, mas perde o vínculo exato com a visita. Nesses casos, o relatório mantém a origem em aberto.

## Leitura da operação

Intervalo de 15:03 a 15:43 de 04/12/2026, horário de São Paulo. Duas visitas marcadas como QA ficaram fora da leitura comercial.

| Indicador | Observado |
| --- | --- |
| Aberturas da VSL | Sem instrumentação desta oferta |
| Formulários registrados fora do QA identificado | 1 |
| Formulários ainda sem WhatsApp vinculado | 1 |
| Inícios de checkout registrados | 0. A integração ainda não emite essa etapa |
| Pedidos confirmados | 0 |
| Compras aceitas pela Meta | 0 |
| Anúncios identificados | 0 |

O script [Análise Plusmen](../scripts/report-plusmen-turkesterona-ec.mjs) foi conferido com os dados da operação e com uma simulação de pedido vinculado e pedido sem atribuição. Ele consulta somente a base EC e devolve totais, agrupamento por ID de anúncio e recibos por dataset, sem exportar dados dos clientes. Pode ser executado em ambiente autorizado com a conexão `MONGODB_URI` já provisionada, passando a data inicial. A janela de visitas e de confirmações usa a mesma data inicial e o horário da execução.

```sh
node scripts/report-plusmen-turkesterona-ec.mjs 2026-12-04T18:02:59.702Z
```

## Origem da divergência na Meta

- O navegador da Turkesterona ainda não carrega um Pixel. O servidor grava a visita quando o formulário é enviado e, para esse produto, suprime explicitamente os eventos de página, checkout e lead.
- A fila de compra confirmada aceita Tex Ultra, Vit Power e Nitrix. Turkesterona ainda está fora da lista e não tem um destino próprio validado. Acrescentar a oferta à lista sem vincular o destino faria a compra seguir o roteamento genérico do Equador.
- O destino genérico ativo é `920532663934291`. O `1100892582698669` aparece em uma rota específica de Tex Ultra com origem verificada. Na janela de 27/11 a 04/12, a base registrou um recibo de Tex no dataset genérico e nenhum de Turkesterona. O recebimento no dataset e a atribuição a um anúncio são verificações diferentes.
- A credencial de leitura existente aponta para a conta `26714145304913323`. A consulta à conta anunciadora indicada anteriormente para Plusmen (`1088255310505694`) e aos dois IDs retornou HTTP 400, código Meta 200, subcódigo 5258005. O Gerenciador no navegador pediu login. A titularidade e o acesso da conta da Turkesterona ainda precisam ser verificados.
- A URL original usa uma apresentação informativa em desktop. Para a campanha, foi publicada uma rota separada que serve a mesma oferta de Turkesterone a todos os dispositivos. [Novo destino de anúncio](https://plusmen.shop/turkesterona-ec/anuncio/) · [Revisão de destinos pela Meta](https://eventsmanager.facebook.com/business/ads/review-policy-guidelines).

## Rascunho salvo no Gerenciador em 04/12/2026

O operador escolheu a conta **LATAM | GIRAUP | DOLAR** (`1118807690580190`), no portfólio Manuela Santos (`1104902089381854`). A visualização **Análise Plusmen · Turkesterona EC** ficou salva e foi reaberta para conferir a seleção. Inclui visualizações da página de destino, início de checkout, custo por início de checkout, compras, custo por compra, valor de conversão, ROAS e as métricas de entrega e gasto.

- [Rascunho da campanha](https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=1118807690580190&business_id=1104902089381854&selected_campaign_ids=120254039961530392) **PLUSMEN | Turkesterona EC | Vendas | 40+**, conjunto `120254039961520392` e anúncio `120254039961540392`. O conjunto gravou Site, Equador e faixa de 40 a 65+. O anúncio gravou o endereço da oferta e os parâmetros dinâmicos abaixo. A Meta exibiu “Todas as edições salvas” e “Em rascunho”. A mídia ainda está pendente.
- O dataset existente **MANUELA_SANTOS_LATAM_EC** (`28298613626504767`) pertence ao caminho do Vit Power no projeto. Com aceite expresso do operador, foi criado o dataset separado [**PLUSMEN | TURKESTERONA EC**](https://eventsmanager.facebook.com/events_manager2/list/dataset/3807976662674915/overview?business_id=1104902089381854&act=1118807690580190) (`3807976662674915`), na categoria **Saúde e bem-estar - outro**. Só a conta LATAM GIRAUP Dólar foi incluída no passo de vinculação. O novo dataset está selecionado no conjunto em rascunho com o evento padrão **Comprar**. A Meta confirmou o salvamento e informou que o dataset ainda não recebeu atividade.
- A prévia anterior mostrou **VerdeVibe – Rituales de Energía Verde**. O rascunho precisa apontar para a rota de anúncio publicada e ter a mídia conferida. HTTP desktop, móvel e com o identificador de prévia serviram título, player e formulário da mesma oferta na rota nova. Essa checagem foi feita no site, sem submeter uma campanha à revisão da Meta.
- Na leitura inicial de 4/11 a 3/12, a tabela de 25 anúncios da conta mostrou uma compra atribuída e US$ 114,91 de gasto total. Esse agregado inclui anúncios anteriores e não fornece evidência de venda da Turkesterona.

## Configuração proposta de campanha

**Turkesterona EC | Vendas | 40+**, com Equador e idade mínima de 40 anos como controles de público. O conjunto deve usar a fonte de dados que estiver vinculada à conta e à oferta, depois de validada no Gerenciador de Eventos. O público semelhante de 1% é uma expansão de um público de origem elegível. Para usar compradores anteriores, a base precisa permitir o uso publicitário e excluir dados sensíveis conforme os termos da Meta. [Controles do Advantage+](https://business-auth.facebook.com/business/ads/meta-advantage-plus/audience) · [Termos de dados para anunciantes](https://business.facebook.com/business/data-privacy/compliance).

Texto-base em espanhol para o rascunho: **Turkesterone Ecuador**. “Consulte la disponibilidad, los precios y las opciones de entrega de Turkesterone en Ecuador. Atención por WhatsApp.” Botão **Más información**.

Parâmetros do anúncio para a leitura interna por criativo:

```text
utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.id}}&utm_term={{adset.id}}&utm_content={{ad.id}}
```

Colunas da visualização **Análise Plusmen · Turkesterona EC** no Gerenciador. Usar alcance, impressões, gasto, cliques de saída, visualizações da página de destino, inícios de checkout, compras, valor de compras, custo por compra e ROAS. Para comparar criativos, abrir a aba **Anúncios** e manter a mesma janela de atribuição ao comparar períodos.

## Eventos que faltam ativar

| Evento | O que dispara | O que comprova |
| --- | --- | --- |
| `PageView` | A página da oferta foi efetivamente carregada | Visita à página |
| `Lead` | O WhatsApp recebeu a consulta e a vinculou ao formulário | Entrada no atendimento |
| `InitiateCheckout` | O cliente inicia um pedido após escolher um kit ou aceitar os dados de entrega | Início do processo de compra |
| `Purchase` | O pedido válido muda para confirmado pelo operador ou pelo bot | Venda confirmada |

O próximo sucessor precisa manter o ID do dataset e o ID do evento fixos por pedido, reutilizar a fila de confirmação e bloquear destino ausente. A prova usa **Eventos de teste** da fonte identificada para verificar os eventos e seus identificadores antes de ativar o envio. O painel interno mostra o recibo de aceitação da Meta. O Gerenciador informa se a compra foi atribuída a uma campanha segundo a janela configurada. Compras anteriores servem para análise e eventual público elegível, sem reapresentá-las como vendas do lançamento atual. [Parâmetros da API de Conversões](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/).

## Envio pela Dropi Equador

A ordem de fornecimento indicada pelo operador foi conferida no catálogo autenticado da Dropi Equador em 04/12/2026. O estoque é o exibido na consulta. O custo é por frasco, sem frete.

| Prioridade | ID Dropi | SKU | Vendido por | Estoque em Quito | Custo |
| --- | --- | --- | --- | ---: | ---: |
| Principal | [111484](https://app.dropi.ec/dashboard/product-details/111484/turkesterone) | `081348098` | NIBRESMA | 2.616 | USD 2,50 |
| Primeira reserva | [121970](https://app.dropi.ec/dashboard/product-details/121970/turkesterone-old-school) | `TURK` | No Me Fallo Supply | 1.036 | USD 3,99 |
| Segunda reserva | [110133](https://app.dropi.ec/dashboard/product-details/110133/turkesterone) | `123` | ECOMARKET | 481 | USD 5,00 |

O operador aprovou os três IDs como opções de fornecimento para a mesma oferta em 04/12/2026. O nome comercial continua **Turkesterone**, conforme a VSL. Fornecedor e ID de catálogo são dados internos de expedição. Na consulta, as fotos da Dropi exibiam Old School, enquanto `public/media/sales/ec/turkesterone.png` mostra JOBOOR. A aprovação define o nome comercial e a ordem dos fornecedores. As fotos de catálogo, por si só, não comprovam composição nem a apresentação do lote físico.

A candidata consulta o estoque por armazém antes de cotar o pedido. Usa o `111484` enquanto o saldo confirmado cobrir a quantidade inteira. Se o principal tiver de 0 a 5 frascos e o kit tiver 6, testa o `121970` para o kit inteiro. O `110133` vem depois pelo mesmo critério. Catálogo incompleto, estoque desconhecido, falha de sessão ou de cotação e resultado incerto de envio exigem revisão. Nenhum kit é dividido. O fluxo exige a autorização padrão do pedido e preserva o identificador externo no recibo de envio.

O release ativo mantém `turkesterone_ec` sem roteamento de expedição Dropi. Com a sessão renovada e validada, o catálogo retornou os armazéns `457` (`111484`), `8347` (`121970`) e `1544` (`110133`). Foram aceitas três cotações reais de seis frascos contra entrega com Servientrega para Quito. O `originCityId` é `802`. Em teste isolado no Hostinger, a própria função de cotação da candidata selecionou `111484` e `457`, cotou seis frascos por USD 147,99 e escolheu Servientrega. As únicas chamadas liberadas para esse teste foram catálogo e cotação. A candidata usa esses perfis via `DROPPI_EC_TURKESTERONE_WAREHOUSES` e exige `DROPPI_EC_TURKESTERONE_PRODUCT_ENABLED=true` na ativação do sucessor. O publicador informou `ATIVACAO_PERMITIDA=NAO` para o estado atual. Nenhum pedido foi criado.

## Renovação da sessão da Dropi no Hostinger

- O servidor já tinha e-mail, senha e chave 2FA protegidos, com acesso restrito ao root. A tentativa anterior não carregou o e-mail e a senha no processo de renovação. O login oficial foi repetido com esses dados no servidor. A sessão da mesma conta e a listagem HTTP 200 foram verificadas antes da troca. O estado anterior ficou em backup privado.
- `vitalismen-dropi-ec-session-renew.timer` executa a verificação a cada cinco minutos. O renovador oficial conserva uma sessão válida com mais de dez minutos e tenta renovar dentro dessa janela. Ele exige a mesma conta e país, geografia compatível e listagem autenticada antes de trocar o arquivo. Se a renovação falhar, o serviço registra revisão e o renovador oficial impede repetição para a mesma sessão. A primeira execução do timer confirmou `VALID_SESSION_RETAINED` depois da renovação autenticada desta auditoria.
- Em caso de revisão, consultar `systemctl status vitalismen-dropi-ec-session-renew.service` e `journalctl -u vitalismen-dropi-ec-session-renew.service`. O rollback da rotina é `sudo systemctl disable --now vitalismen-dropi-ec-session-renew.timer`. A rotina trata somente da sessão.

## Publicação do destino responsivo no Contabo

- A localização dedicada em `ops/publications/turkesterona-ec-layout/nginx-ad-routes.conf` serve o mesmo HTML e o mesmo módulo de entrada da oferta aprovada. A rota original e `/tex` responderam HTTP 200 após a publicação.
- Backup do vhost anterior em `/var/backups/plusmen-turkesterone-ad.YAu2MKwx/plusmen.shop.before`. O rollback restaura esse vhost, retira a configuração dedicada e valida `nginx -t` antes da recarga.

## Revisão final sem entrega de anúncios

- No Gerenciador da Meta, o conjunto `120254039961520392` estava em rascunho, com conversão no site, evento **Comprar** e dataset `3807976662674915`. O operador autorizou a criação da credencial exclusiva de integração direta. Ela foi guardada no diretório protegido do Hostinger, com acesso `0600`, e a configuração existente dos demais datasets foi preservada.
- O teste de `Purchase` do servidor foi aceito pela API. Para o canal Site, a Meta devolveu HTTP 200 e `events_received=1`, e o Gerenciador mostrou **Compra · Processado · Servidor** às 18:37 de São Paulo. O ID foi `QA-TKEC-SITE-e7deef68-9369-43c5-b067-94195b2e3bdb`. O teste usou o código de **Eventos de teste**, dados sintéticos e nenhum pedido real.
- A simulação montou o formulário e a pré-mensagem com a mesma referência, verificou a saudação e preparou a confirmação de seis frascos por USD 147,99. Com a sessão autenticada da Dropi, a função da candidata cotou o produto `111484`, armazém `457`, pela Servientrega contra entrega. A função de criação montou e validou o corpo oficial, mas a chamada de criação foi interceptada e recebeu um ID fictício. Nenhuma remessa, cobrança, mensagem ou pedido real foi iniciado por essa simulação.
- A candidata usa o dataset exclusivo e habilita `Purchase` apenas para pedidos comerciais da Turkesterone com confirmação a partir de `META_TURKESTERONE_PURCHASE_ACTIVE_AT`, preço da oferta e credencial dedicada. O worker segue o registro durável para impedir reenvios. Os testes cobrem ausência da credencial, confirmação anterior à ativação, preço incorreto, número de QA e concorrência.
- O release ativo continua V277 R5. O publicador reportou `ATIVACAO_PERMITIDA=NAO`. Os recibos reais validam o transporte de teste para a Meta e a cotação na Dropi. A fila comercial de compras e o envio de pedidos da Turkesterone ainda dependem da qualificação e ativação do sucessor. Nenhuma campanha foi publicada.

## Prévia do anúncio sem a xícara

- O rascunho `120254039961540392` apontava para `/turkesterona-ec/` e a Meta usava a imagem e o título de VerdeVibe como prévia. O endereço salvo no rascunho passou a ser `https://plusmen.shop/turkesterona-ec/anuncio/`. O editor confirmou “Todas as edições salvas” e exibiu o título da oferta Turkesterone Ecuador.
- O Contabo serve `anuncio.html` somente no destino de anúncios. O HTML foi gerado inserindo `ops/publications/turkesterona-ec-layout/ad-preview-head.html` antes de `</head>` no `index.html` aprovado. Inclui URL canônica, título, descrição e `og:image` com a foto aprovada do frasco. O navegador comum, o móvel e o perfil de leitura de prévia receberam a mesma oferta. A imagem retornou HTTP 200 como `image/png`.
- Na origem, o HTML de anúncio publicado tem SHA-256 `697360ed89b92326ede9676b971b3c4a3b221d2a182eb72ee2072fa74fe78ec5`. O deploy validou Nginx e comparou as respostas desktop e móvel de `/tex` e `/turkesterona-ec/` com as originais. O retorno da prévia ao estado anterior restaura o snippet de `/var/backups/plusmen-turkesterona-ad-preview.rgl051ph/ad.conf.before` e valida o Nginx antes da recarga.
- Com autorização do operador, o criativo passou a usar a foto `turkesterone.png` e o texto em espanhol da oferta. A Meta mostrou o frasco em Feed e Stories, “Todas as edições salvas” e “Em rascunho”. A consulta agregada de 01/12 até a revisão encontrou zero compras comerciais confirmadas da Turkesterona e nenhum inbound com anúncio Meta identificado pela UTM. Isso não fornece base para escolher um criativo vencedor por compra.

## Ativação da compra prospectiva no Hostinger

- A V277 R6, commit `4dcf8cb7e9eaafaecd762d95008847fa41dd1d3e`, árvore `e6dce3b351e67dfd2bc866e90ac25773eb015e8d`, entrou em produção às 19h33 de São Paulo. A verificação confirmou o diretório real do PM2, `current/src/index.js`, health HTTP 200 e uma sessão WhatsApp conectada. A autoridade da R6 tem SHA-256 `44063f006c43afd571b7bbe53b5515c9b1affe8cab3b993920a5a2fab776b318`.
- A qualificação Linux isolada aprovou 39 testes direcionados com o preload, 2 testes unitários de mídia, o guard de produto e as 15 etapas da configuração `senior:check`, incluindo a bateria principal de 482 testes sem falhas. A primeira execução dessa bateria atingiu o limite de tempo. A repetição completa retornou zero e o controlador verificou o recibo em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r6/qualification-cutover-proof.json`.
- A ativação habilitou o `Purchase` prospectivo da Turkesterona EC no dataset `3807976662674915`. A confirmação comercial usa o evento de venda e o recibo da fila V254. O recebimento comercial no novo release ainda depende da primeira confirmação real. `InitiateCheckout` e criação de pedidos da Turkesterona na Dropi não foram habilitados por essa ativação. A cotação real anterior continua documentada acima.
- O rollback documentado restaura a V277 R5 `20261204T172817Z_production-20261204-4463785`. O controlador salvou a configuração do PM2, o ponteiro anterior e o registro de ativação em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r6/cutover-4dcf8cb` antes da troca. A campanha foi mantida em rascunho durante as verificações.

## Início de checkout publicado na página do anúncio

- O destino `https://plusmen.shop/turkesterona-ec/anuncio/` passou a enviar `InitiateCheckout` ao dataset `3807976662674915` pelo Pixel do navegador. A opção de medição é voluntária. O evento usa a referência do pré-lead uma única vez naquela página, no clique válido em **Continuar por WhatsApp**. O código não repassa nome, cidade, província ou telefone do formulário. O pré-lead continua usando o mesmo caminho no bot.
- Passaram 14 testes direcionados. No HTML público, o ensaio com o SDK real da Meta confirmou uma requisição do Pixel com o dataset e a referência corretos, e zero requisições sem consentimento. O ensaio interceptou o coletor, o cadastro e a abertura do WhatsApp. Separadamente, a Meta aceitou um `InitiateCheckout` no transporte servidor em modo de teste, com HTTP 200 e `events_received=1`, ID `QA-TKEC-CHECKOUT-dd4e82e7-e757-4cff-9112-6b89d3644b98`. O recibo desse evento ainda não foi observado na lista visual da sessão de testes.
- O conteúdo publicado no Contabo vem do commit `08952256`. O SHA-256 do HTML é `40f0a0ee01440bce939743c1d9edcf77fae4f21cf946fd9266577b329f446380` e o do módulo é `1234e34d7176c4ae887b27d79dd2ac81ad888751e2d54637c39fd2f7811520a3`. O backup fica em `/var/backups/plusmen-turkesterone-checkout-meta._4_hsj0v`. O rollback restaura `anuncio.html.before` e `plusmen-turkesterona-ec-ad.conf.before`, valida e recarrega o Nginx.
- A comparação de hashes na origem aprovou `/tex`, `/turkesterona-ec/` e o módulo de cadastro compartilhado. O bot V277 R6 respondeu com a sessão WhatsApp conectada. O conjunto em rascunho continua com otimização em **Comprar**. A consulta de compras comerciais desta oferta ainda retornou zero registros.

## Correção do produto na ficha pública e conferência da primeira venda

- O Nginx do Hostinger servia `/qr.html` de `/var/www/vitalismen-panel-qr-v273-r1/qr.html`, mesmo com a V277 R6 ativa. Foi aplicada a alteração de produto de `c8977df2` à cópia servida, mantendo as personalizações do painel público. Somente o bloco `location = /qr.html` do vhost `ec.maxlien.shop.clean.conf` aponta para a nova cópia. A revisão pública é `v277-r6-turkesterona-ec`.
- `nginx -t` passou. A origem e o HTTPS público serviram `/var/www/vitalismen-panel-turkesterona-v277-r6/qr.html` com SHA-256 `a8aeaf83f81db605bef65d65edad33f23474e39dd838b25e2a1d534174b33258`. O teste do HTML verificou o seletor, os quatro preços da Turkesterona, os preços dos outros três produtos e a sintaxe dos scripts. Passaram 11 testes da oferta e três simulações de checkout no Chromium. O health confirmou uma sessão WhatsApp conectada. A primeira tentativa voltou ao vhost anterior enquanto o Nginx ainda servia o arquivo antigo após a recarga. Na segunda, a sondagem confirmou a troca na origem e no HTTPS público.
- O backup fica em `/var/backups/vitalismen-panel-turkesterona-v277-r6.ou5SWg/`. Para voltar, restaurar `ec.maxlien.shop.clean.conf.before` no vhost original, executar `nginx -t`, recarregar o Nginx e verificar o hash público. O arquivo anterior permanece em seu diretório.
- A consulta comercial somente leitura encontrou uma entrada real da oferta vinculada ao anúncio `120254039961540392` e com identificador de clique. A ficha correspondente estava em `atendendo`, com o produto Turkesterona e sem ID de pedido. A consulta de pedidos confirmados da oferta retornou zero. Os testes de checkout comprovam o disparo sob consentimento, sem comprovar o recebimento de um evento comercial dessa sessão no Gerenciador. Nenhum pedido, evento Meta comercial ou remessa foi criado nesta verificação.

## Modo de uso e revisão da primeira expedição

- O atalho `Turkesterone · Modo de uso` está publicado na seção **Funil** do painel `/qr.html` e usa o envio manual existente. O texto em espanhol orienta pelo rótulo do frasco, sem dose comum entre fornecedores. O catálogo autenticado dos três IDs retornou sem instruções de uso. A Old School Labs informa uma quantidade diferente para a sua formulação. Para vincular uma posologia ao SKU, guardar o verso do rótulo exato e validar o fabricante antes de oferecer a mensagem ao operador.
- O HTML público do modo de uso tem SHA-256 `fadc3f17c922ed837e2ddc7067d496ed6330975462a8f9a7970faa92e8d71726`. O backup do vhost fica em `/var/backups/vitalismen-panel-turkesterona-uso.oehM1d/`. A simulação validou a presença da ação apenas na Turkesterona e a sintaxe dos scripts. Nenhuma mensagem foi enviada nesta validação.
- Em Leads Clientes, o HTML público ignorava `turkesterone_ec` no seletor de envio. Foi corrigido para reconhecer o produto, aceitar a tabela promocional e habilitar a seleção somente com o catálogo autenticado ativo e os dados obrigatórios. O SHA-256 servido é `f22639baec961426253012e9b25302a63f2c879c4b8fc40b6ce9863f00f15bb2`. O backup do vhost fica em `/var/backups/vitalismen-leads-turkesterona.UlvA4N/`. Em ambos os casos, o rollback restaura o vhost do backup, exige `nginx -t` e recarga antes de conferir a resposta HTTPS.
- O primeiro pedido confirmado teve um `Purchase` aceito no dataset `3807976662674915`, em uma tentativa e sem nova emissão. O registro da visita possui referência e clique coincidentes com o pedido, confirmação da entrada pelo telefone e ordem temporal verificável. Esse vínculo é evidência interna. O Gerenciador de Anúncios aplica suas próprias regras de atribuição.
- O pedido também gerou cotação autenticada de um frasco por USD 35,99 para El Coca, Orellana, com o produto principal `111484`, armazém `457` e Servientrega. A consulta fez somente chamadas de catálogo e cotação. A falha anterior foi de configuração, antes da criação remota. A candidata `dd69fc8ae1e932dac63f9e626b15dd0aa6581e1a` verifica os indícios da visita em leitura e permite reautorizar exclusivamente o caso sem recibo, sem guia e sem criação incerta. A remessa segue por envio autorizado no painel.
- A V277 R7 entrou em produção às 23h28 de São Paulo em 04/12/2026. O release `20261205T015354Z_production-20261205-dd69fc8` tem árvore `e2fd6c68b76fb855afd082d67b28964856d7d68e` e autoridade `ba2e756d6ce6cc55c72e1b0e2b88e9e5d15acab022db2df6c9cd43376dfedaea`. Passaram o guard de produto, 41 testes direcionados, dois testes de mídia e as 15 etapas de `senior:check`, incluindo os 482 testes da bateria principal. O PM2 foi verificado no diretório efetivo da R7 e o WhatsApp manteve uma sessão conectada.
- As APIs autenticadas de catálogo, status Dropi e lista de pedidos retornaram HTTP 200. O produto ficou habilitado. O pedido consultado voltou à etapa de autorização humana, com origem comprovada na projeção do Vitalismen e o recibo Meta original intacto. O teste foi somente leitura e não criou remessa. O backup da troca e o estado anterior ficam em `/var/lib/vitalismen-deploy/ec-turkesterona-v277-r7/cutover-dd69fc8/`. A R6 continua pronta para rollback pelo controlador R7.

## Fila Tudo e checkout na mesma aba

- A abertura do painel e o filtro **Tudo** mostram Atendimento, Pedidos e Revisar em uma lista comercial. As conversas com entrada posterior à última resposta ficam primeiro, ordenadas pela entrada pendente, inclusive quando a mensagem foi lida. As guias individuais continuam disponíveis. A validação incluiu os casos observados nas filas Revisar e Pedidos, isolamento de Aquecimento e QA, e retorno a Tudo sem reclassificar conversas. A origem e o HTTPS serviram a revisão `v277-r7-fila-comercial`, SHA-256 `b411b3171a872ed1a03974ac2e954a134385dbc11ed9900bd3ed263a035c2c59`. O backup do vhost fica em `/var/backups/vitalismen-painel-fila.0sPzej/`.
- Quando o navegador bloqueava a nova aba, a navegação no mesmo documento podia descartar o evento que ainda aguardava o SDK da Meta. Na rota `/turkesterona-ec/anuncio/`, o fallback consentido aguarda o SDK até 650 ms e continua para o WhatsApp mesmo se o SDK falhar. A página e o módulo de medição continuam independentes. Passaram cinco testes no Chromium. O teste adicional contra HTTPS verificou um evento capturado no dataset `3807976662674915` antes da navegação e interceptou os serviços externos. A ocorrência histórica não foi reconstituída. O backup dos arquivos fica em `/var/backups/plusmen-turkesterone-checkout-same-tab.kgDLCz/`. As respostas de `/tex` e da página base da Turkesterona foram comparadas antes e depois.
- A revisão do conjunto de `83_Vestido_verde_GIRAUP21X` observou conversão no site, maximização de conversões e evento Comprar. O anúncio apontava para `/turkesterona-ec/anuncio/`, mas o conjunto estava vinculado ao pixel `28298613626504767`, com Colômbia, Equador e México incluídos. O conjunto aparecia como Preparando. A revisão foi somente leitura.
