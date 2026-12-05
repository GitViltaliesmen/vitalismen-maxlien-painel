# Turkesterone México — auditoria de liberação em 5 de dezembro de 2026

**Decisão.** O atendimento e a oferta estão publicados. A aprovação de tráfego pago com vendas mensuráveis depende do aceite de um pedido na Dropi México e da prova de eventos no dataset mexicano da Meta.

## Evidências da VSL e do atendimento

- A URL `https://plusmen.shop/turkesterona-mx/` respondeu HTTP 200 nos perfis móvel e desktop auditados. O player `6b11b741e9f9000bd87b4d01` e o manifesto `6b11b68b3c9810007748767f` responderam HTTP 200. O JavaScript público coincidiu com a fonte versionada.
- A simulação do JavaScript público validou a liberação do botão aos 2.160 segundos, a abertura do formulário pelo botão e pelo fim do vídeo, a referência `TKMX-*` reaproveitada no mesmo formulário e a abertura do WhatsApp final 8416, inclusive pelo link de recuperação. O visitante ainda precisa tocar em **Enviar** no WhatsApp. A página não persiste o pré-lead antes desse envio.
- O runtime MX v15 estava ativo e conectado. O histórico contém duas entradas `TKMX-*` em QA, zero entradas `TKMX-*` de telefones mexicanos e aceite anterior do provedor para saudação, prova social, frasco e oferta do 8637. Os 22 testes direcionados passaram. A prova de atendimento não representa confirmação de venda.

## Fechamento e Dropi México

- O operador pode completar a ficha com endereço, CEP, colônia, município, estado, quantidade e contraentrega e preparar o pedido. O runtime registrava zero pedidos preparados, zero tentativas de envio externo e zero IDs de aceite da Dropi no momento da auditoria.
- No painel autenticado da Dropi México, o formulário de criação reconheceu o produto 32712 e cotou a rota para Monterrey, Nuevo León, CEP 64000. A opção Quality-post apareceu a MXN 189 na consulta. O valor foi observado no formulário de cotação e pode mudar. O campo de venda da interface manual interpretou a digitação de `705.86` como `70,586`. O teste foi descartado antes de **Enviar al cliente**. Conferir o total exato de MXN 705,86 no recibo ao validar a integração.
- Em **Mis Integraciones**, a conta estava sem integrações e o seletor apresentava parceiros nominados, sem opção Vitalismen ou API própria. O serviço MX ainda não tem credencial Dropi. A API oficial mexicana recusou a consulta anônima com HTTP 401 e a documentação do ambiente de teste respondeu HTTP 503. A simulação interna não cria pedido, expedição ou cobrança.

## Meta e liberação

- A VSL publicada não contém Pixel Meta nem `InitiateCheckout`. O runtime mexicano não envia `Purchase`. O dataset `PLUSMEN | TURKESTERONA EC` documentado no projeto é do Equador. O Gerenciador de Anúncios solicitou login, então identidade da página, criativo, conjunto, destino e dataset do México ficaram sem verificação autenticada.
- Com acesso ao Gerenciador, identificar a conta, a página e o dataset mexicanos. Validar destino e configuração do anúncio no editor. Definir `Lead` para entrada confirmada no bot, `InitiateCheckout` para início do checkout e `Purchase` para confirmação real, com `MXN`, valor registrado e ID estável do pedido. Fazer a prova no recurso **Eventos de teste** antes de alterar otimização ou orçamento.
- Solicitar à Dropi o canal oficial de integração própria para o México e uma conta/rota de homologação. Instalar a chave somente pelo canal de segredos. Confirmar uma ordem de teste pelo ID no provedor, verificar o valor total e a condição de não expedir, e comprovar a rejeição de duplicidade. A relação final de evidências deve ligar referência da VSL, entrada no bot, confirmação da venda, ID Dropi e evento Meta.

### Verificação autenticada da Meta

- Na conta LATAM GIRAUP Dólar (`1118807690580190`) do portfólio Manuela Santos 1, a tabela de 26 campanhas apresentou `PLUSMEN | Turkesterona EC | Vendas | 40+`. Nenhuma campanha identificada como Turkesterone México apareceu na tabela examinada.
- O seletor autenticado do Gerenciador de Eventos nessa conta ofereceu `PLUSMEN | TURKESTERONA EC` (`3807976662674915`) e `MANUELA_SANTOS_LATAM_EC` (`28298613626504767`). Essas fontes não comprovam configuração para o México. O formulário para `PLUSMEN | TURKESTERONA MX` foi preenchido com a categoria **Saúde e bem-estar - outro**. O botão **Criar** exige aceite dos Termos das Ferramentas Comerciais da Meta, pendente de autorização específica.
- Revisar quais eventos e parâmetros o dataset permite antes de integrar. Usar somente o conjunto mexicano aprovado, limitar os dados a campos permitidos e verificar a recepção com **Eventos de teste**. Nenhum anúncio ou orçamento foi alterado nessa conferência.

### Contas designadas por país no portfólio Manuela Santos 1

| País | Conta de anúncios | ID |
| --- | --- | --- |
| México | LATAM \| GIRAUP \| MX \| USD | 1118807690580190 |
| Equador | GIRA21X \| ECUADOR \| DIGITAL \| USD | 1068995969491085 |
| Colômbia | LATAM \| COLOMBIA \| USD \| VENTAS | 1088255310505694 |

- O nome da conta MX foi alterado e conferido nas configurações e no Gerenciador de Anúncios. As outras duas contas já estavam identificadas pelo país. Os nomes são identificação operacional e não alteram segmentação, histórico ou moeda.
- A campanha `PLUSMEN | Turkesterona EC | Vendas | 40+` constava como desativada na conta MX. A exportação de configuração selecionada gerou só o cabeçalho e a Meta informou que anúncios com vários textos, idiomas ou descrições de link não podiam ser exportados. A conta Equador, com 3 campanhas desativadas, não tinha a campanha Turkesterona EC.
- Entre os ativos conectados, `PLUSMEN | TURKESTERONA EC` estava apenas na conta MX. `MANUELA_SANTOS_LATAM_EC` estava nas contas MX e Equador. A adição da conta Equador ao dataset específico da oferta foi preparada, aguardando autorização para conceder acesso. A remoção dos vínculos antigos depende da verificação do destino e das referências das campanhas e dos rascunhos.
- O dataset colombiano que recebe eventos (`1100892582698669`) tem somente a conta Colômbia como ativo conectado. A segunda fonte homônima (`1809061474143958`) não mostra eventos nem ativos conectados. Nenhuma das duas foi alterada. Nesta etapa não se publicou nem se ativou campanha.

### Separação concluída dos ativos existentes e rascunho do México

- A Meta confirmou a conexão da conta de anúncios Equador (`1068995969491085`) com `PLUSMEN | TURKESTERONA EC` (`3807976662674915`). Após conferir o acesso na conta Equador, removemos a conta MX dos ativos conectados desse dataset e de `MANUELA_SANTOS_LATAM_EC` (`28298613626504767`). A tela de cada fonte passou a mostrar apenas a conta Equador como ativo conectado. O vínculo da Colômbia permaneceu como verificado acima.
- Na conta MX (`1118807690580190`), ficaram salvos em rascunho a campanha `PLUSMEN | Turkesterone MX | Vendas`, o conjunto `MX | Site | Turkesterone` e o anúncio `MX | Turkesterone | VSL` com a Página Manuela Santos e a URL `https://plusmen.shop/turkesterona-mx/`. O editor confirmou o México como única localização. O conjunto usa conversão no site. O criativo está em aberto e a Meta preencheu o valor padrão de USD 25/dia no rascunho. Nenhuma campanha foi publicada nem houve gasto iniciado por esta alteração.
- O seletor do conjunto continuou a oferecer fontes equatorianas mesmo após a remoção dos ativos conectados. A fonte herdada `MANUELA_SANTOS_LATAM_EC` permanecia visível e nenhum evento de conversão foi selecionado. A criação do dataset MX ainda exige aceite dos termos. Após criá-lo, selecionar explicitamente a nova fonte e validar os eventos mexicanos antes da publicação.
- A conta MX retém a campanha histórica do Equador desativada e dois anúncios do Equador em rascunho. A revisão em massa foi fechada sem publicação. Esses itens aparecem junto ao rascunho MX e devem ficar fora de uma futura publicação mexicana.
- Nova requisição HTTPS com perfil de iPhone recebeu HTTP 200 na URL mexicana e encontrou o player `6b11b741e9f9000bd87b4d01`. Esta etapa não gerou evento Meta, mensagem de WhatsApp ou pedido Dropi.

### Dataset mexicano criado e selecionado

- Com autorização do operador para criação e aceite dos termos, a Meta criou `PLUSMEN | TURKESTERONA MX` (`1929068504748230`) no portfólio Manuela Santos 1. A seção **Compartilhamento** confirmou somente `LATAM | GIRAUP | MX | USD` (`1118807690580190`). A categoria é **Saúde e bem-estar - outro**, com configuração básica ativada e correspondência automática de dados do site desativada.
- O editor do conjunto `MX | Site | Turkesterone` mostrou somente o dataset MX no seletor. O evento **Comprar** foi salvo na campanha em rascunho. No momento da verificação, o editor listava **Comprar** e **Iniciar finalização da compra** como eventos inativos. Nenhum anúncio foi publicado.
- A URL pública abriu com a VSL mexicana pelo recurso **Eventos de teste**. A abertura não exibiu evento recebido. A API de Conversões aparece com conexão pendente. O Explorador da Graph API só ofereceu aplicativos do Equador. A integração direta do dataset MX oferece emissão de token sem acesso adicional à API de qualidade, pendente de autorização específica. A prova de recepção deve usar eventos de teste e dados fictícios.
- Passaram 21 testes direcionados dos arquivos `tests/mx-*.test.mjs`. Com os bytes do JavaScript público, a simulação conferiu o CTA aos 36:00, abertura do formulário, referência `TKMX-*` e link para o WhatsApp final 8416. A suíte `senior:check` não iniciou no Windows porque o módulo selado `gira21x-sealed-successor-v1.mjs` não está disponível localmente. Nenhuma alteração de aplicação ou VPS foi publicada nesta etapa.
- Ainda falta instrumentar `InitiateCheckout` na abertura do formulário e definir o registro explícito de venda confirmada que aciona `Purchase` no serviço MX. A preparação do pedido e o aceite logístico são estados distintos da confirmação da venda. A prova de envio à Dropi continua pendente de aceite pelo provedor.

### Prova de recepção Meta e nova conferência operacional

- Foi emitida a credencial exclusiva do dataset MX, sem Dataset Quality API. Foi gravada criptografada com `systemd-creds` no Hostinger, em arquivo `root:root` com modo `0600`. O runtime da aplicação ainda não usa essa credencial em eventos de produção.
- Um POST controlado pelo Hostinger retornou HTTP 200 e `events_received=2`, com trace `AFE5XIFYzDIjET79xuaktci`. A aba **Eventos de teste** do dataset `1929068504748230` exibiu como **Processado** o `InitiateCheckout` e o `Purchase` das referências `qa-mx-3cdd2881e16a-*`. O valor de QA foi MXN 705,86. O teste usou identificação fictícia e o modo de teste da Meta, sem venda ou cliente real. Ainda falta integrar os gatilhos da VSL e do fechamento ao dataset.
- A VSL, o JavaScript, a imagem, o player VTurb, o manifesto e o atendimento MX responderam HTTP 200. `/tex` respondeu HTTP 200. Os 21 testes focados MX passaram novamente.
- O serviço isolado MX v15 permaneceu ativo, mas a sessão final 8416 entrou em `logged_out` às 14:10:42 de Brasília e o painel autenticado confirmou vínculo encerrado. O histórico contém duas entradas do checkout QA e saídas históricas aceitas. A captura e a resposta novas exigem parear o 8416 e repetir o trajeto com o aparelho 8637 aprovado. Até essa prova, o WhatsApp do celular pode receber mesmo com o bot desconectado.
- A simulação autenticada de **Pedidos México** preparou Monterrey, CEP 64000, SKU Dropi 32712 e MXN 705,86 para um frasco. O painel exibiu **Envio direto aguardando a integração da Dropi México**, coerente com a ausência da credencial na unidade MX. A documentação oficial respondeu e confirmou a autenticação por `dropi-integration-key`. O jornal registrava zero aceites externos. O fornecimento ou habilitação dessa chave e a prova com ID Dropi continuam pendentes.
- Rascunho MX sem publicação. Liberação de tráfego permanece pendente do pareamento, da passagem de um novo lead até a resposta do bot, da integração dos eventos reais e do aceite logístico. O Equador permaneceu no release `dd69fc8`.

### Recuperação do vínculo após a auditoria

- O operador fez novo pareamento e a v15 confirmou o vínculo às 15:22:06 de Brasília. A revisão de recuperação v16 retomou a mesma sessão às 15:26:30. A documentação de publicação e rollback está em [Arquivos oficiais](ARQUIVOS_OFICIAIS.md#recuperação-de-sessão-whatsapp-méxico-após-código-500). A autorização de tráfego ainda depende da prova de um lead novo, da ativação dos eventos reais e do aceite logístico.

### Conferência final de tráfego em 5 de dezembro, horário de Brasília

- A URL mexicana, a imagem, o JavaScript, o player e o manifesto retornaram HTTP 200. A página do produto foi servida para iPhone e desktop. Simulação com o HTML e JavaScript publicados confirmou CTA oculto aos 35:59, visível aos 36:00, formulário aberto também no fim do vídeo, campos transportados para o WhatsApp final 8416 e referência `TKMX-*` estável num novo clique. As tentativas de abertura do WhatsApp foram interceptadas no teste e nenhuma mensagem real foi enviada. O formulário não cria pré-lead antes de o visitante enviar a mensagem no WhatsApp.
- O runtime MX v19 estava ativo e com atendimento real e abertura automática habilitados. O painel mostrou o final 8416 conectado. No jornal houve três entradas de QA, duas com referência `TKMX-*`, e 13 saídas aceitas pelo dispositivo. O cadastro manual existente não comprova entrada pelo funil. Houve zero entradas por WhatsApp de remetente mexicano registradas no jornal. Os 33 testes direcionados passaram, assim como o guard oficial no VPS.
- No Gerenciador de Eventos autenticado, a visão geral de `PLUSMEN | TURKESTERONA MX` (`1929068504748230`) exibiu nenhuma atividade de produção. `InitiateCheckout` e `Purchase` constam como processados em **Eventos de teste**. O código público não dispara `InitiateCheckout` e o serviço MX não dispara `Purchase`. A categoria permanece **Saúde e bem-estar - outro**, com configuração básica ativa. Verificar a elegibilidade dos eventos e dos campos antes de ativar transmissão de dados de produção.
- Na conta `1118807690580190`, o anúncio `MX | Turkesterone | VSL` permanecia em rascunho, com a página Manuela Santos e o destino `https://plusmen.shop/turkesterona-mx/`. O conjunto incluía México, conversão no site, pixel `PLUSMEN | TURKESTERONA MX` e evento **Comprar**. O editor ainda mostra **Configurar criativo** na seção de mídia obrigatória. Nenhuma configuração, orçamento ou estado de veiculação foi alterado.
- O envio logístico nativo na conta mexicana abre o formulário do produto 32712. O automático continua bloqueado depois do login por um HTTP 403 da Dropi ao navegador automatizado do VPS. Em produção havia um pedido preparado e nenhum aceite externo. A ficha preparada contém endereço de simulação e precisa de endereço confirmado para virar um pedido real. A validação comercial continua pendente do primeiro ID Dropi confirmado e dos eventos de produção no dataset correto.

### Medição publicada em seguida

- O commit `eefa3bef` ativou o serviço MX v21 com a credencial criptografada do dataset `1929068504748230`. O destino é fixo para México. A URL de medição é `/turkesterona-mx/measurement`, encaminhada do Contabo à rota MX do Hostinger. POST sem dados retornou 422; origem diferente de Plusmen retornou 403. Sem autorização do visitante ou sem `fbclid`, o formulário continua até o WhatsApp e nenhum evento de medição é enviado.
- O `InitiateCheckout` usa o horário da abertura do formulário e a escolha explícita de medição. A mesma referência `TKMX-*` acompanha o WhatsApp. A opção **Confirmar venda real** aparece após aprovação da ficha e registra o valor confirmado com o cliente. Com clique consentido vinculado à referência de entrada, enfileira `Purchase` no mesmo dataset em `MXN`, com origem `chat`. Ficha simulada fica fora e venda sem clique autorizado fica registrada somente no painel. Nenhum nome, telefone, e-mail, endereço ou texto do WhatsApp integra o payload Meta. A fila usa ID estável e registra aceite ou rejeição.
- O JavaScript da VSL servido em HTTPS tem SHA-256 `60a5c2b47831803a33bbf46d7e0e3150352c9614bcac5f35b5f4fdb95d7fd36c`. Simulação da frente confirmou CTA aos 36:00, consentimento explícito, payload mínimo e referência preservada até o 8416. Passaram 35 testes. O painel online mostrou o final 8416 conectado. O módulo publicado foi exercitado com jornal em memória e `test_event_code`: HTTP 200 para `InitiateCheckout` (trace `ATBSt5g_udGMxZaXPuCB3ca`) e `Purchase` (trace `AuDquA93OdX8WX2_ExZsVlc`). Nenhum evento fictício foi gravado na fila de produção. O primeiro clique e a primeira compra genuínos ainda não foram observados.
- A logística automática da Dropi permanece bloqueada. Nenhuma campanha foi ativada. Backups em `/var/backups/vitalismen-mx-meta.EyPSt4of/` no Hostinger e `/var/backups/plusmen-mx-meta.3oGKIIfb/` no Contabo. Para rollback, restaurar primeiro o vhost e os dois arquivos da VSL no Contabo, rodar `nginx -t` e recarregar. Em seguida, restaurar o vhost do Hostinger, validar e recarregar Nginx, retirar somente `zzz-meta-v21.conf`, recarregar unidades e reiniciar MX. Preservar os jornais, a sessão e as credenciais. O release e o HTML do Equador e os arquivos Tex foram conferidos antes e depois.

### Simulação completa antes do tráfego

- `tests/mx-launch-journey.test.mjs` usa o HTML e o JavaScript públicos no perfil iPhone quando `MX_AUDIT_PUBLIC=1`. O relógio do player é simulado. O botão fica oculto aos 35:59 e aparece aos 36:00. O teste abre o formulário, preenche nome, cidade e estado, autoriza a medição e confere a mesma referência `TKMX-*` no início do checkout e na mensagem destinada ao final 8416.
- O processador de entrada registra a mensagem uma vez e mostra uma não lida no painel. O bot envia saudação personalizada, prova social, frasco e preço aos 0, 15, 30 e 45 segundos do relógio simulado. A ficha continua disponível após reabrir o jornal. O teste prepara e aprova um pedido fictício com CEP 64000, produto 32712 e valor de MXN 705,86. A fila entrega `InitiateCheckout` e `Purchase` simulados ao destino MX com a mesma identificação de clique. Uma segunda tentativa logística reaproveita o mesmo aceite simulado.
- Passaram 36 testes focados, incluindo a triagem do painel. Os cinco módulos de produção exercitados pela simulação coincidem por SHA-256 com o serviço MX v21 ativo. Atendimento de clientes, abertura automática do checkout e credencial do dataset MX estão ativos. Duas entradas `TKMX-*` anteriores do aparelho QA constam no jornal. A nova referência preparada para esta conferência aguardava o envio pelo aparelho 8637 na última consulta.
- A simulação usa um jornal temporário e intercepta os provedores. A Meta já aceitou os dois tipos de evento em **Eventos de teste**, conforme os recibos acima. A primeira atribuição real ainda deve ser conferida no Gerenciador de Eventos. O aceite da Dropi nesta simulação é fictício. O primeiro pedido real pode ser concluído pela interface autenticada da Dropi México, com dados confirmados e conferência do total. O envio automático pelo servidor continua sem aceite externo após o HTTP 403 do integrador. Nenhum anúncio foi publicado.

Para repetir no PowerShell:

```powershell
$env:MX_AUDIT_PUBLIC = '1'
$mxTests = (Get-ChildItem tests/mx-*.test.mjs).FullName
node --test @mxTests tests/panel-chat-attention.test.mjs
```
