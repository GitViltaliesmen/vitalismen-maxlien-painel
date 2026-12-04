# Turkesterone Ecuador — candidata V277

Data: 2026-12-03
Base: produção V276, commit `803b02431610e096aea85ab0470616b30c5f6a11`
Estado: validada localmente em testes direcionados; **não publicada em produção**.

## Escopo aprovado

- Novo produto isolado: `turkesterone_ec`, país EC.
- Nova rota solicitada pelo operador no domínio Plusmen: `https://plusmen.shop/turkesterona-ec/`. O formulário envia o pré-lead ao caminho same-origin `/api/whatsapp/vsl-entry`, que o vhost Plusmen já encaminha ao backend EC; não depende de CORS entre domínios.
- VSL fornecida: player `vid-6b11b336ddd68e68476bef23`.
- CTA aparece ao atingir 2.220 segundos (37:00).
- Formulário obrigatório: nome, cidade e província; inicia o registro do pré-lead e abre imediatamente o WhatsApp `553171862958` com texto exato e referência única `TKEC-*`. Se o pré-lead falhar, o formulário continua abrindo a conversa; o visitante ainda precisa tocar em **Enviar** no WhatsApp para a mensagem chegar ao bot. O destino coincide com a CTA Tex móvel atualmente publicada.
- A entrada usa `skipMeta: true`: registra clique/prelead e UTMs, sem emitir eventos Meta.
- Tabela promocional aprovada: 1 frasco USD 35.99; 2 USD 70.00; 3 USD 80.99; 6 USD 147.99.
- O painel reconhece o produto e oferece seus preços e imagem próprios. O primeiro inbound explícito da VSL recebe uma resposta determinística de texto com os preços aprovados, com trava persistente contra duplicidade; depois fica em atendimento humano/manual.
- A imagem veio do arquivo fornecido pelo operador; SHA-256 `E0446B5FF5618268090015271FF80E3AE71BAFB1B9DA1928C1B25810BA8721D0`.

## Preservações

- `/tex`, o player Tex, sua CTA, formulário, bridge e tráfego não foram editados nesta candidata.
- Nenhum áudio, prova social, ingrediente, alegação de saúde ou funil de Vit Power, Nitrix ou Tex é atribuído automaticamente à Turkesterone.
- Campanhas, Pixel/CAPI, transporte WhatsApp, modo operacional, pedido e processos ativos não foram alterados.
- SKU, nome e URL Dropi de Turkesterone não foram confirmados. Criação/envio Dropi segue bloqueado.
- Meta `Purchase` e atribuição de vendas da Turkesterone não foram integrados nem alterados.
- Colômbia e México ficam fora deste escopo.
- A alteração local em `scripts/assert-official-root.mjs` é uma exceção de contexto somente deste checkout; não integra a candidata e deve permanecer fora do commit.

## Validação executada

- `node --test tests/turkesterone-ec-v276.test.mjs`: 9/9 testes direcionados passaram, incluindo payload de pré-lead, UTMs, resposta inicial, preservação do fluxo VSL Tex, fallback de popup bloqueado e garantia de que uma falha de pré-lead não segura a abertura do WhatsApp.
- `node --check` nos módulos JavaScript alterados: passou.
- Scripts da página, incluindo o módulo de entrada VSL, e painel: análise sintática passou.
- `git diff --check`: passou.
- `npm run official:path`: passou neste checkout isolado autorizado.
- O guard obrigatório `node scripts/audit-ec-product-micro-layer.mjs` não terminou: falta no ambiente Windows o módulo selado `gira21x-sealed-successor-v1.mjs`, disponível apenas no VPS. O guard não foi contornado.

## Bloqueios de publicação

- Auditoria da rota anterior em `ec.maxlien.shop/turkesterona-ec/`: HTTP 200, mas serve a página genérica `Educación y Desarrollo | Maxlien`, sem o player, produto, entrada VSL ou telefone previstos; a inicialização de Pixel observada não foi atribuída a esta oferta. Essa rota não é a URL escolhida pelo operador.
- A origem Plusmen foi recuperada em 2026-12-04: `/` redireciona para `/exutra` e termina em HTTP 200, e `/tex` retorna HTTP 200. A rota nova `/turkesterona-ec/` ainda retorna HTTP 404, portanto não usar essa URL em tráfego até publicar o artefato. A antiga resposta 521 foi temporária e não é o bloqueio atual.
- A checagem CORS cross-origin ao endpoint EC não retorna `Access-Control-Allow-Origin` para `https://plusmen.shop`. A candidata usa a rota same-origin já encaminhada pelo vhost Plusmen; um POST de QA ainda precisa ser confirmado após o backend sucessor ser publicado.
- O VPS oficial confirmado pelo SentinelX aponta `current` para `20261202T001500Z_production-20261202-803b024`. O módulo selado `gira21x-sealed-successor-v1.mjs` existe no host, mas a política SentinelX conectada informa `writable_paths: 0` e não permite executar `node`/`npm`; não há, portanto, caminho autorizado neste ambiente para emitir/instalar a autoridade sucessora ou materializar a release.
- A API oficial de saúde observada em 2026-12-04 04:34:47 UTC informou WhatsApp pronto/conectado, uma sessão e `degradedReasons: []`. Isso comprova o estado do transporte naquele horário, não o percurso do novo produto.
- A revisão anterior da candidata (commit `459a469409de7c0b8e4eaf999c3dbed8711e03ee`) foi rejeitada no stage por identidade/preload não autorizado; a tentativa foi removida e V276 permaneceu ativo. A revisão atual (`21c6be353055b501f48294c1b4d76724e2a4fc21`) ainda não foi materializada no VPS porque não há autoridade sucessora registrada para ela.
- A verificação HEAD sem credenciais em `https://plusmen.shop/api/whatsapp/vsl-entry` retornou HTTP 401; isso comprova que o caminho proxy existe, não que o POST de formulário esteja autorizado ou persistido. O POST de QA fica pendente do release sucessor.
- Nenhum inbound real de Turkesterone ou resposta persistida foi comprovado.
- Os testes simulados não enviam mensagem real. O inbound ao bot só acontece depois que o visitante toca em Enviar no WhatsApp.
- O `npm run senior:check` local também é bloqueado pela ausência do módulo selado acima.

## Gates antes da produção

1. Restabelecer e disponibilizar o host oficial Plusmen para a rota nova sem alterar `plusmen.shop/tex`.
2. Disponibilizar um caminho de publicação autorizado para o host Plusmen e para o VPS EC, permitindo usar o módulo selado existente sem contornar as guardas.
3. Publicar a página apenas em `/turkesterona-ec/` no Plusmen e confirmar o POST de pré-lead pelo proxy same-origin; não alterar a rota `/tex`.
4. Emitir a autoridade sucessora e executar o guard EC, senior check e testes no release materializado; registrar backup e rollback.
5. Confirmar `current`, `pm_cwd`, `pm_exec_path`, health e sessão conectada no VPS do bot.
6. Smoke test visual da URL Plusmen e entrada controlada de QA, verificando produto, player, formulário, preço, prelead e referência no painel; sem criar pedido, Dropi ou evento Meta.
7. Congelar hashes dos artefatos publicados somente depois de todos os gates passarem.

## Referência de integridade da candidata

Os SHA-256 dos arquivos da candidata estão em `docs/TURKESTERONE_EC_V277_SHA256.txt`. A lista exclui este documento e qualquer exceção local de guarda.
