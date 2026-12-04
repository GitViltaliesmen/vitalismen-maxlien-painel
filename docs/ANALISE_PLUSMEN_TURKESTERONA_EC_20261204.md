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
- Na mesma URL, o computador recebe uma página informativa VerdeVibe sem o vídeo e a oferta que aparecem no celular. Essa diferença precisa ser tratada antes de usar a URL como destino de anúncio. O destino submetido à revisão deve apresentar a mesma oferta que o visitante recebe. [Meta sobre a revisão de destinos](https://about.fb.com/news/2017/08/news-feed-fyi-addressing-cloaking-so-people-see-more-authentic-posts/).

## Rascunho salvo no Gerenciador em 04/12/2026

O operador escolheu a conta **LATAM | GIRAUP | DOLAR** (`1118807690580190`), no portfólio Manuela Santos (`1104902089381854`). A visualização **Análise Plusmen · Turkesterona EC** ficou salva e foi reaberta para conferir a seleção. Inclui visualizações da página de destino, início de checkout, custo por início de checkout, compras, custo por compra, valor de conversão, ROAS e as métricas de entrega e gasto.

- [Rascunho da campanha](https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=1118807690580190&business_id=1104902089381854&selected_campaign_ids=120254039961530392) **PLUSMEN | Turkesterona EC | Vendas | 40+**, conjunto `120254039961520392` e anúncio `120254039961540392`. O conjunto gravou Site, Equador e faixa de 40 a 65+. O anúncio gravou o endereço da oferta e os parâmetros dinâmicos abaixo. A Meta exibiu “Todas as edições salvas” e “Em rascunho”. A mídia ainda está pendente.
- O dataset existente **MANUELA_SANTOS_LATAM_EC** (`28298613626504767`) pertence ao caminho do Vit Power no projeto. Com aceite expresso do operador, foi criado o dataset separado [**PLUSMEN | TURKESTERONA EC**](https://eventsmanager.facebook.com/events_manager2/list/dataset/3807976662674915/overview?business_id=1104902089381854&act=1118807690580190) (`3807976662674915`), na categoria **Saúde e bem-estar - outro**. Só a conta LATAM GIRAUP Dólar foi incluída no passo de vinculação. O novo dataset está selecionado no conjunto em rascunho com o evento padrão **Comprar**. A Meta confirmou o salvamento e informou que o dataset ainda não recebeu atividade.
- A prévia do anúncio na Meta mostrou o título **VerdeVibe – Rituales de Energía Verde** e a imagem de uma xícara. A publicação e o tráfego pago dependem de apresentar a mesma oferta de Turkesterona a quem revisa o anúncio e a quem clica nele.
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

As fotos de catálogo dos três IDs mostram **Old School** e a menção **with Tongkat Ali**. A imagem aprovada para a oferta, `public/media/sales/ec/turkesterone.png`, mostra um frasco **JOBOOR**. Para habilitar expedição, conferir o rótulo e a ficha do frasco efetivamente expedido e alinhar a apresentação enviada ao cliente à oferta. A descrição e as fotos do catálogo deixam essa correspondência pendente.

Após validar a apresentação, a seleção deve avançar na ordem da tabela somente quando houver estoque confirmado abaixo da quantidade integral do kit no fornecedor anterior. Falha de sessão, indisponibilidade de cotação e resultado incerto de envio exigem revisão. Cada pedido fica com um único fornecedor. Ao confirmar a criação na Dropi, persistir o ID externo antes de qualquer tentativa de recuperação.

O release ativo mantém `turkesterone_ec` sem roteamento de expedição Dropi. A consulta autenticada no navegador confirmou os IDs comerciais do catálogo. Para ligar o envio, a integração do servidor ainda precisa de sessão válida, identificação do armazém de origem e cotação elegível para contra entrega. Os 36 testes anteriores em rede isolada preservaram `turkesterone_ec`, a cobrança contra entrega e os totais de USD 35,99, 70,00, 80,99 e 147,99 para 1, 2, 3 e 6 frascos. A consulta de catálogo foi somente leitura.
