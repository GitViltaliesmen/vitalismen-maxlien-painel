# Regras Fixas do Projeto

## Mapa permanente de infraestrutura e acesso — Plusmen / Vitalismen EC

Verificado em 2026-12-04. O site público Plusmen e o bot EC usam camadas diferentes; não confundir os servidores:

- **Bot e aplicação Vitalismen EC:** VPS Hostinger `72.60.137.77`, hostname `srv1182009`; o alias SSH local `maxlien-vps` funciona e entra como usuário `codex`. Aplicação em `/opt/vitalismen-automacao/current`; release observado `20261202T001500Z_production-20261202-803b024`.
- **Entrada pública de `plusmen.shop`:** o registro A da zona Cloudflare aponta para `169.58.51.100`. O host responde como `vmi3455235` e o operador o identifica como VPS Contabo. O acesso SSH de leitura neste ambiente funciona por `ssh root@169.58.51.100`.
- O Contabo contém o vhost `/etc/nginx/sites-enabled/zz-plusmen.shop` e **serve arquivos locais do Plusmen**: a VSL móvel `/tex` e seus assets vêm de `/var/www/plusmen-tex-vsl-v1/`. Rotas e APIs específicas também podem ser encaminhadas por snippets Nginx para `maxlien.shop` na Hostinger. O Contabo, portanto, é a entrada pública e hospeda parte do site; a Hostinger hospeda o backend EC e o bot.
- Não foi identificado um repositório de aplicação separado no Contabo. O vhost e os arquivos estáticos Plusmen são implantados diretamente no servidor; o código-fonte do bot continua neste repositório Vitalismen. Não presumir que o conteúdo do site esteja todo num só host nem usar outro repositório como fonte sem identificar sua origem e autorização.

**Recuperação em 2026-12-04:** o Nginx do Contabo foi iniciado após backup integral e `nginx -t` aprovado. Backup: `/var/backups/nginx/plusmen-recovery-before-20261204T040915Z.tar.gz`. A falha anterior ocorreu em 2026-12-03 06:15 CET porque `maxlien.shop` não resolveu durante validação de `/etc/nginx/sites-enabled/taviazen.shop:339`. O Nginx atende três vhosts; não editar os outros dois. Após a recuperação, `https://plusmen.shop/` e `/tex` voltaram a responder HTTP 200, e `/tex` manteve o título `Tex Ultra Ecuador`. A rota Turkesterona retornava 404 até a publicação da V277 R4.

Não editar `taviazen.shop`, não trocar DNS como atalho nem recarregar o Nginx global sem backup, inventário e validação de todos os vhosts. A recuperação descrita acima já foi feita; mudanças futuras devem continuar restritas ao vhost Plusmen e à rota aprovada.

**Destino público oficial da Turkesterona Equador:** [plusmen.shop/turkesterona-ec/](https://plusmen.shop/turkesterona-ec/), servido pelo Contabo desde a ativação da V277 R4 em 2026-12-04. Usar essa URL integral como destino e testar o endereço final no navegador. A rota `ec.maxlien.shop/m/` pertence ao fluxo existente de Vit Power. O Maxlien hospeda o backend do bot e o proxy de pré-cadastro do Plusmen usa esse backend internamente. A VSL aprovada da Turkesterona usa o player VTurb `6b11b336ddd68e68476bef23` e o manifesto `6b11b283ab45799bc395c12b`. Conferir também o vídeo efetivamente reproduzido. O estado da prova real e da liberação para tráfego fica em `docs/TURKESTERONA_EC_LAUNCH_AUDIT_20261204.md`. Preservar `/tex`.

As conexões SSH já foram verificadas neste ambiente. Não pedir novamente IP, usuário ou senha enquanto esses aliases/chaves locais funcionarem. Nunca registrar senha, token ou chave privada neste arquivo. Se um acesso falhar, informar o host e o erro exato; falha de acesso não autoriza trocar VPS ou DNS.

Na rota pública da Turkesterona, o smartphone inicia apenas com o player. Aos 37:00, aparece o botão de consulta. O clique ou o fim do vídeo abre o formulário e encerra a exibição do player. Nome, cidade e província são opcionais. Computador e tablet recebem a página informativa Plusmen da mesma rota. A implementação Contabo está em `ops/publications/turkesterona-ec-layout/`. Validar os dois perfis no HTTPS público e comparar os hashes de `/tex` antes e depois de qualquer mudança nessa rota.

### Regra permanente de exibição das VSLs Plusmen por dispositivo

- Preservar um endereço por oferta. Nos destinos de anúncio `/turkesterona-ec/anuncio/` e `/turkesterona-mx/`, o celular monta a VSL do VTurb. Computador e tablet exibem a apresentação informativa do mesmo produto e país, com botão de consulta pelo WhatsApp. A oferta, a prévia e o destino devem identificar o mesmo produto em qualquer dispositivo.
- Carregar o player e os recursos VTurb exclusivamente no perfil de celular. Usar o tamanho da tela e o tipo de interação do dispositivo como regra de layout, sem critérios de origem, plataforma, cabeçalho de robô ou revisão do anúncio. O player fica inerte nos outros perfis.
- Tratar recargas e visitas repetidas por computador ou tablet como acessos normais à página informativa. Manter o CTA acessível nesses dispositivos, inclusive em redes onde celular e computador compartilham IP.
- Ao trocar o embed, preservar os segundos aprovados do CTA (37:00 EC e 36:00 MX), o número de WhatsApp de cada país, o formulário e a medição opcional na rota de anúncio. Antes e depois de publicar, testar celular, tablet e computador, inclusive o clique no CTA informativo. Exigir ausência de requisições ao VTurb fora do perfil de celular.

## Regra maxima EC Maxlien — Tex Ultra / Nitrix / Vit Power

Regra maxima e permanente: este projeto, quando tratar de `ec.maxlien.shop/n/`, e somente Equador na VPS Hostinger oficial, Git Equador e dominio publico oficial:

```sh
https://ec.maxlien.shop/n/
ssh root@72.60.137.77
/opt/vitalismen-automacao/current
```

Decisao operacional mais recente, autorizada pelo operador em 2026-07-26:

- produto oficial do trafego atual `/n/`: Tex Ultra Ecuador;
- tabela promocional Tex Ultra: 1 frasco USD 35.99, 2 frascos USD 70.00, 3 frascos USD 80.99 e 6 frascos USD 147.99;
- Nitrix Oxide Ecuador e Vit Power Ecuador continuam disponiveis para selecao/alteracao manual no painel e envio controlado ao Dropi;
- cada VSL conserva seu proprio produto de origem: `/n/` abre Tex Ultra, `/m/` abre Vit Power e uma entrada Nitrix explicitamente identificada abre Nitrix;
- o painel e multiproduto, mas a troca manual vale somente para a ficha/pedido daquele cliente e nunca altera a atribuicao das outras VSLs;
- a origem da VSL deve permanecer registrada separadamente mesmo quando o operador troca o produto do pedido a pedido do cliente;
- toda oferta deve usar `frasco`/`frascos`, nunca `mes`/`meses`;
- nenhum funil, audio, imagem ou prova de outro produto pode ser aplicado automaticamente ao Tex Ultra.

Correcao obrigatoria de nomenclatura: nao e Superfull. Superfull nao deve ser criado, roteado, citado, reaproveitado ou tratado como produto deste fluxo.

E proibido misturar, importar, copiar, comparar ou publicar qualquer coisa de Colombia, Contabo, Maxtourus, outro dominio, outro numero, outro banco, outro pixel, outro funil, outro VPS ou outro Git sem pedido explicito do operador citando exatamente essa origem.

Qualquer mudanca neste fluxo deve ser micro camada pontual. Nao esta autorizado mexer no motor principal do bot, preco, checkout, Dropi, Meta/CAPI, pixel, Z-API, numero de WhatsApp, funil comercial ou memoria de pedidos sem aprovacao explicita.

Estado congelado e trava de escopo:

```sh
FREEZE_EC_NITRIX_VIT_POWER_MICRO_LAYER_20260708.md
```

Guard obrigatorio antes de publicar alteracao de produto EC:

```sh
node scripts/audit-ec-product-micro-layer.mjs
```

## Regra maxima anti-spam WhatsApp EC

Nunca deixar scheduler reenviar automaticamente a mesma midia, guia, print, fatura, audio ou mensagem para o mesmo cliente/pedido.

Risco maximo: repeticao automatica pode banir o WhatsApp oficial `5515991418416`.

O unico telefone brasileiro autorizado para testes controlados de entrada e saida e
`5515998038637`. Ele nunca deve ser tratado como cliente real, gerar pedido, Dropi,
Meta/CAPI ou disparo em massa.

Para validar a Turkesterona EC, usar permanentemente somente o aparelho de teste
`5515998038637` como remetente e o WhatsApp oficial final 2958 como destino.
Rastrear a mesma referência `TKEC-*` no pré-cadastro da VSL e na mensagem recebida.
Se o navegador apenas abrir o rascunho, manter o status de aguardo até aparecer
entrada nova do aparelho de teste. Usar simulação isolada para repetir cenários.

Incidente congelado:

```sh
FREEZE_EC_GUIDE_PRINT_SPAM_GUARD_20260708.md
```

Antes de finalizar qualquer deploy no VPS, conferir obrigatoriamente que o PM2 esta executando o release atual, nao apenas que o symlink `current` mudou:

```sh
pm2 jlist
readlink -f /opt/vitalismen-automacao/current
```

O processo `vitalismen-automation` precisa ter `pm_cwd` e `pm_exec_path` apontando para o release ativo. Se PM2 continuar em release antigo, recriar apenas esse processo apontando para `/opt/vitalismen-automacao/current`.

Qualquer scheduler que envia ao cliente precisa ter:

- campo persistido no schema para "ja enviado";
- lock persistido no schema;
- busca por historico antes de reenviar;
- guard automatizado cobrindo os pontos acima.

## Modos operacionais oficiais e transporte WhatsApp EC

### Prazo da primeira resposta e cadência da Turkesterone

- Para uma entrada nova, elegível e com WhatsApp conectado, iniciar a tentativa
  de saudação em até 10 segundos quando a fila estiver livre. Medir a partir da
  entrada do WhatsApp e registrar separadamente tentativa, aceite e entrega.
- No México v25, iniciar a saudação sem pausa artificial. Na mesma conversa,
  manter o intervalo de 15 segundos entre saudação, prova social, foto do
  frasco e preços. Alternar os destinatários com mensagens pendentes, com um
  envio de cada vez e pelo menos 2 segundos entre inícios de envio. Uma nova
  mensagem do cliente cancela as etapas pendentes da abertura. Preservar os
  bloqueios persistidos de duplicidade e de resultado incerto.
- Antes de publicar alterações nessa cadência, simular entrada única, duas
  conversas, dez conversas simultâneas e interrupção pelo cliente. Conferir a
  conexão do serviço após a publicação. Só registrar entrega de produção com
  recibo para o ID do envio e o mesmo destinatário.
- No Equador, auditar separadamente quem chegou pelo WhatsApp e quem teve a
  visita correlacionada. Preservar a atribuição Meta mesmo quando faltar
  correspondência. A revisão candidata para reconhecer o formulário oficial
  exige entrada ao vivo pelo dispositivo verificado e referência TKEC válida.
  Publicar essa revisão somente pelo processo de sucessor selado do Equador.

O contrato versionado de `scripts/senior-guard.mjs` e a fonte de verdade para a combinacao de flags. Existem somente dois estados validos; combinacoes parciais sao proibidas.

No modo observacao/nao operacional, identificado pela ausencia de `VIT_POWER_OPERATIONAL_AUTOMATION_APPROVED=true`, as flags de funil, resposta automatica, roteamento inbound, scheduler e automacoes pos-venda protegidas pelo guard permanecem desligadas. Nesse modo, `WHATSAPP_FUNNEL_ENABLED=false` e uma trava anti-legado.

No modo operacional aprovado, identificado por `VIT_POWER_OPERATIONAL_AUTOMATION_APPROVED=true`, todas as flags acopladas devem ter exatamente os valores exigidos pelo senior guard. Nesse modo completo, `WHATSAPP_FUNNEL_ENABLED=true` nao e violacao e nao autoriza retorno de `src/services/funnelService.js` ou de qualquer fluxo removido.

Nunca alterar apenas `WHATSAPP_FUNNEL_ENABLED`. A troca entre modos e uma mudanca operacional coordenada, exige decisao explicita e deve manter o conjunto inteiro validado pelo senior guard.

Para a operacao EC publicada em 2026-11-26, o transporte oficial de entrada e saida e o dispositivo WhatsApp Business vinculado, selecionado por `EC_WHATSAPP_TRANSPORT=baileys_text`. O release V274 ativo e `20261126T024208Z_production-20261126-4d8efd8`, commit `4d8efd8cb2464e434c43fbcfbbb145eb1555b873`; V271 `20261125T040212Z_production-20261125-7020adb` permanece integro para rollback. O canal logico `EC_PRIMARY` usa o vinculo root em `/opt/vitalismen-automacao/shared/runtime/whatsapp-channel/ec-primary.json`, separado do `sessionId` tecnico historico. Conferir `current`, PM2, health, sessao e vinculo no VPS antes de qualquer trabalho novo. Nao restaurar Z-API como transporte, failover ou sessao manual por padrao. Referencias legadas a Z-API permanecem apenas como historico, compatibilidade e rollback ate serem removidas por sucessores selados especificos; sua presenca no codigo nao autoriza uso operacional. O health deve consultar o dispositivo vinculado por mecanismo somente leitura, sem enviar mensagem ou criar sessao.

O envio manual de audio e imagem pelo painel ainda nao esta comprovado de ponta a ponta em producao: tres tentativas anteriores de QA em 24/11/2026 ficaram sem recibo do provedor. A V269 corrigiu a selecao antiga de sessao `zapi` no modo vinculado e a excecao de pais exclusivamente para o telefone de QA. Nao repetir arquivos de resultado incerto. Exigir novos recibos reais de audio e imagem, persistencia apos recarga e confirmacao no telefone de QA antes de declarar essa funcao operacional. Se a prova falhar, interromper novos envios e avaliar rollback para V271, predecessor direto da V274 ativa; nao restaurar V268 automaticamente.

Para sucessores do canal vinculado, proibir envio, consulta de status e failover operacionais pela Z-API. Preservar registros historicos e artefatos selados apenas para auditoria e rollback. No painel, distinguir ID aceito pelo dispositivo, recibo de entrega e recibo de leitura; um unico tique nao prova recebimento pelo cliente. Estado ambiguo ou mensagem aguardando sincronizacao nao autoriza reenvio automatico. Toda mudanca de transporte exige teste com o telefone QA, persistencia apos recarga e comparacao dos caminhos reais do PM2 antes da liberacao.

### Entrada e comprovacao de entrega WhatsApp — EC e MX

- Tratar ID de envio e estado conectado como sinais de transporte. Marcar entrega ou leitura somente por recibo do WhatsApp para o mesmo ID na sessao ativa. Expor falha explicita e pendencia no historico. Validar a exibicao no celular QA antes de declarar ponta a ponta operacional.
- A retentativa criptografica solicitada pelo proprio WhatsApp pode recuperar apenas o envelope original de saida pelo mesmo ID, destinatario direto confirmado e diretorio de sessao. O cache nao pode fornecer mensagens recebidas. Preservar o endereco recebido ou confirmado pelo provedor. Proibido reenviar como mensagem nova, alternar numero/LID para tentar de novo ou marcar os envios antigos como entregues sem recibo.
- No MX, salvar o pre-cadastro da VSL antes de abrir o WhatsApp e mostrar **Aguardando WhatsApp** ate uma entrada ser verificada. A resposta automatica exige mensagem nova inequivoca. Se a identidade do remetente nao puder ser confirmada, manter o cadastro para atendimento. Auditar duplicidade, reconexao, recibos e a passagem completa com dados de QA antes de liberar uma mudanca.

### Canal logico e troca futura de celular EC

A V274 publicada, documentada em `docs/EC_PRIMARY_CHANNEL_V274_20261125.md`, separa o canal logico `EC_PRIMARY` do numero efetivamente conectado. O `sessionId` legado permanece apenas como ID tecnico para manter afinidade e historico no painel; nunca serve como prova de que a conta conectada esta aprovada. Entrada, saida e escrita de pedidos devem verificar a mesma geracao ativa do vinculo root em `shared/runtime/whatsapp-channel/ec-primary.json`. Uma conta substituta em preparo so pode trocar mensagens com `5515998038637` ate haver prova de entrada, recibo de saida e ativacao expressa da geracao. Falta ou corrupcao do vinculo no transporte vinculado bloqueia o transporte. Nao ativar automaticamente numero novo, nao reenviar mensagens de resultado incerto e nao apagar historico anterior.

O runtime V274 ja le o vinculo; a autoridade sucessora, release e tag estao registrados no documento V274. Uma futura troca de conta exige stage, prova QA de entrada e saida, ativacao da nova geracao e validacao autenticada. O QR de pareamento e especifico da conta; trocar a conta conectada nao atualiza automaticamente o numero publico da CTA/VSL. Toda eventual mudanca no destino publico exige autorizacao e teste separados, preservando player, pagina e funil.

## Congelamento total atual

O estado aprovado em 2026-05-17 esta congelado em:

```sh
docs/CONGELAMENTO_TOTAL_VITALISMEN_2026-05-17.md
approved_freezes/CONGELADO_TOTAL_VITALISMEN_20260517_021215.txt
```

Antes de mexer em painel WhatsApp, Dropi Ecuador, funil Vit Power, midia, audio, imagem, video, foto da atendente, memoria de cliente, numeros conectados, filtro EC, pedidos confirmados ou formulario de cliente, ler esse congelamento.

Regra dura: nao alterar, remover, reordenar, simplificar ou refazer comportamento congelado sem pedido explicito do operador citando o ponto que deve mudar.

## Isolamento de outros projetos de automacao

Este projeto e somente a automacao oficial Vitalismen / Vit Power Ecuador.

Os caminhos locais oficiais e autorizados são:

```sh
/Users/greson/Documents/Vitalismen Automacao
C:\Users\Wolfe\Documents\SITES\MAXLIENSHOP_JULHO_2026\Vitalismen Automacao
```

O caminho oficial no VPS e:

```sh
/opt/vitalismen-automacao/current
```

Para continuar o trabalho V274, o operador autorizou o checkout isolado
`C:\Users\Wolfe\.codex\worktrees\ec-whatsapp-web-cutover\Vitalismen Automacao`.
Ele compartilha o Git oficial da pasta local acima, mas tem branch e arquivos de
trabalho separados. Em 26/11/2026, este checkout estava limpo na linha V274;
a pasta local principal estava na branch V195, com alteracoes rastreadas e
nao rastreadas ainda nao inventariadas. Nao copiar, mesclar, apagar ou fazer
`git reset`/`git clean` na pasta principal para reconciliar as duas. Antes de
qualquer mudanca, conferir `git rev-parse --show-toplevel`, branch, status,
marcador oficial e release ativo no VPS.

Antes de trabalhar, conferir o marcador `.vitalismen-official-root` e rodar `npm run official:path` quando houver qualquer duvida de contexto.

Nao abrir, alterar, comparar, empacotar, testar, iniciar, parar, deployar ou usar como referencia qualquer outro projeto de automacao sem pedido explicito do usuario citando esse projeto.

Projetos fora de escopo incluem, mas nao se limitam a:

- `/Users/greson/Documents/New project 4/[aquecimento total maio de 2026]`
- qualquer automacao de aquecimento separada da Vitalismen;
- copias antigas, zips, pastas temporarias ou projetos paralelos.

Se a conversa disser apenas "retome", "continue", "o bot", "a automacao" ou algo semelhante, assumir sempre a pasta oficial do sistema operacional atual:

```sh
/Users/greson/Documents/Vitalismen Automacao
C:\Users\Wolfe\Documents\SITES\MAXLIENSHOP_JULHO_2026\Vitalismen Automacao
```

Antes de usar outra pasta, confirmar com o usuario. Se houver confusao de contexto, parar e reancorar em `.vitalismen-official-root`, `docs/CAMINHO_OFICIAL_UNICO.md`, `PROJETO_OFICIAL_VITALISMEN.md`, `docs/RETOMADA_2026-05-10.md` e nesta regra.

## Arquivos oficiais primeiro

Antes de alterar qualquer VSL, checkout, painel, automacao, funil, Dropi, WhatsApp ou integracao:

1. Localizar qual e o arquivo oficial em producao ou a fonte de verdade registrada.
2. Ler o arquivo oficial atual antes de editar.
3. Ler `docs/ARQUITETURA_AUTOMACAO_OFICIAL.md` antes de mexer em funil, WhatsApp, prompt, audio ou scheduler.
4. Se o arquivo oficial estiver no VPS, baixar ou inspecionar a versao do VPS antes de aplicar patch local.
5. Fazer backup do arquivo oficial antes de substituir em producao.
6. Aplicar a menor alteracao possivel.
7. Validar na URL/servico oficial depois do deploy.
8. Registrar o caminho oficial, backup e validacao em `docs/ARQUIVOS_OFICIAIS.md` ou no documento operacional correspondente.

Nao editar com base em copia temporaria, zip, pasta antiga, `.codex-tmp`, print, memoria da conversa ou suposicao quando houver arquivo oficial acessivel.

## Ordem de prioridade

1. VPS em producao.
2. Arquivo oficial registrado em `docs/ARQUIVOS_OFICIAIS.md`.
3. Pasta local oficial: `/Users/greson/Documents/Vitalismen Automacao`.
4. Documentacao em `docs/`.
5. Copias temporarias ou antigas somente como referencia.

## Regra fixa do painel WhatsApp

No painel integrado `public/qr.html`, a coluna esquerda de conversas (`#chatList`, `.chat-item`, `renderChats`) nunca deve exibir texto de mensagens. Ela serve somente para listar contatos/conversas com avatar, nome/telefone, horario e selos operacionais como `Fechou`, `Humano` ou status de pedido.

Conteudo de mensagem (`message.body`, `chat.lastMessage.body`, transcricoes, midia ou texto completo) deve aparecer exclusivamente no painel central da conversa (`#conversation`, `renderMessages`) depois que o contato for selecionado.

E proibido recolocar `chat.lastMessage.body` ou qualquer preview textual de mensagem dentro de `.chat-item`, `.chat-preview`, `.chat-title` ou `.chat-foot`. Busca interna pode usar campos de mensagem se necessario, mas nada disso deve ser renderizado na coluna esquerda.

O painel Vitalismen nao deve misturar contatos de outros projetos, aquecimento, status do WhatsApp, grupos ou IDs tecnicos LID sem telefone real. A lista de conversas e metricas deve ser filtrada pela sessao oficial conectada da Vitalismen e mostrar apenas chats validos com telefone resolvido.

Antes de publicar qualquer mudanca no painel, validar que:

- `document.querySelectorAll('.chat-preview .meta').length === 0`;
- ao selecionar um contato, as bolhas aparecem em `#conversation`;
- a lista esquerda continua sem mensagem junto ao numero.
- `status@broadcast`, chats `@g.us` e IDs `@lid` sem telefone real nao aparecem como clientes.

### Congelamento da triagem do painel EC — 2026-12-05

A revisao aprovada `v277-r7-fila-lidas` esta registrada em
`docs/freeze/ec-panel-triagem-v277-r7-approved-20261205.json`. A tag
`freeze-ec-painel-triagem-20261205` fixa o codigo e o teste daquela revisao.
O operador atualizou a caixa de entrada do Equador em 2026-12-05. Esta regra
passa a valer em `/qr.html`:

- **Tudo** abre por padrao e mostra todo o historico comercial valido. As
  conversas nao lidas ficam acima das lidas. Dentro de cada grupo, a ordem e
  decrescente pela ultima mensagem recebida, ou pela data de entrada quando
  ainda nao ha mensagem. Acao interna, pedido e resposta enviada nao sobem um
  contato antigo. Uma nova mensagem do cliente o traz de volta ao topo.
- **Nao lidas** conta conversas com mensagens nao lidas, e o selo de cada
  contato conta as mensagens dele. Ao abrir uma conversa, ela sai imediatamente
  do filtro e o total cai em um, mesmo sem resposta. A conversa permanece aberta
  e continua em Tudo. Persistir a leitura na API existente. Se gravar falhar,
  restaurar o item na fila e avisar o operador. Uma leitura confirmada resiste a
  uma consulta antiga, e nova entrada volta a contar como nao lida.
- Exibir somente **Tudo** e **Nao lidas** como abas principais. **Novos** e
  **Pendentes** ficam em **Filtros** para uso operacional. Favoritas e grupos
  ficam fora da caixa principal. Aplicar o isolamento da sessao EC e as regras
  de visibilidade do painel descritas acima.

Qualquer mudanca futura nessa regra exige autorizacao explicita do operador.

Antes de publicar uma mudanca nessa area, conferir a revisao e o SHA-256
atualmente servidos, preservar uma copia da origem e do vhost, e executar
`node --test tests/panel-chat-attention.test.mjs` com o HTML candidato. Conferir
o HTTPS publico apos a troca e manter o backup registrado no inventario.

### Atendimento sem fila Revisar — 2026-12-06

Toda conversa comercial válida que chegou ao WhatsApp oficial do Equador
aparece em **Tudo**, inclusive com nome, endereço ou produto em branco.
Classificações antigas `review` aparecem em **Atendimento**. Remover a fila,
as opções de revisão de conversa e os rótulos técnicos de revisão da lista.
A falta de informação cabe na ficha. Uma conversa comercial sem resposta
continua disponível para atendimento mesmo depois de lida. Aplicar os testes
de inclusão com dados incompletos, leitura, ordenação e isolamento de grupos,
broadcasts e LID sem telefone válido antes de publicar mudanças nesta regra.

## Funil Vit Power congelado

O funil inicial Vit Power do Equador esta congelado como processo oficial em `docs/FUNIL_ATENDIMENTO_FECHAMENTO.md`.

Nao refazer nem trocar a ordem aprovada sem pedido explicito. A ordem oficial e:

3. `social_01`
4. `social_02`
5. `vit_power_bottle`
6. texto de valores perguntando quantos frascos deseja

O sistema deve gravar memoria por contato para nao repetir etapas ja enviadas e deve respeitar pausas humanas configuradas por `INITIAL_FUNNEL_*`.

Formulario da VSL/CTA nunca deve ser respondido por IA livre quando trouxer dados de pedido. A regra oficial e deterministica: salvar os dados, perguntar somente campo faltante, ou enviar confirmacao final sem telefone quando estiver completo.

Regra operacional atual: o funil deve ler intencao forte antes de aplicar a etapa rigida. Quantidade clara, confirmacao, dados de pedido, entrega em agencia/domicilio e correcao de dados devem ser capturados, salvos e usados para continuar pelo proximo campo faltante. Se o cliente quebrar a ordem, nao reiniciar o funil.

Depois da apresentacao/preco, resposta de quantidade (`1`, `uno`, `1 frasco`, `3`, `tres`, `3 frascos`, `6`, `seis`, `6 frascos`) tem prioridade sobre complemento de audio. O bot deve enviar o audio especifico da quantidade, nao o audio geral `TRATAMENTO_Y_PRECIOS_PROMOCAO`.

Automacoes legadas que conflitam com o funil Vit Power foram removidas do caminho automatico:

- `src/services/funnelService.js` nao deve voltar.
- Recuperacao de rascunho nao deve voltar ao scheduler.
- Scheduler automatico de envio/retirada nao deve voltar sem decisao explicita.

Antes de testar ou mexer em automacao, rodar:

```sh
npm run senior:check
```

Quando a mudanca envolver o VPS, tambem verificar em producao:

```sh
cd /root/wa_wpp
npm run senior:check
```

O VPS `/root/wa_wpp` possui fluxos antigos bloqueados por flag. Nao religar `SERVER_FUNNEL_ENABLED` nem `AI_WORKER_ENABLED` sem pedido explicito e sem registrar a decisao em `docs/ARQUITETURA_AUTOMACAO_OFICIAL.md`.

Nao religar nem recriar caminhos antigos sem atualizar `docs/ARQUITETURA_AUTOMACAO_OFICIAL.md`.
