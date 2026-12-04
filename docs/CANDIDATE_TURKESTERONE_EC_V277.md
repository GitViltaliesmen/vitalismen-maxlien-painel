# Turkesterone Ecuador — candidata V277

Data: 2026-12-03
Base: produção V276, commit `803b02431610e096aea85ab0470616b30c5f6a11`
Estado: validada localmente em testes direcionados; **não publicada em produção**.

## Escopo aprovado

- Novo produto isolado: `turkesterone_ec`, país EC.
- Nova rota estática proposta no domínio EC: `https://ec.maxlien.shop/turkesterona-ec/`.
- VSL fornecida: player `vid-6b11b336ddd68e68476bef23`.
- CTA aparece ao atingir 2.220 segundos (37:00).
- Formulário obrigatório: nome, cidade e província; registra primeiro uma entrada VSL Turkesterone na API EC, depois abre o WhatsApp `553171862958` com texto exato e referência única `TKEC-*`. O visitante ainda precisa tocar em **Enviar** no WhatsApp para a mensagem chegar ao bot.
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

- `node --test tests/turkesterone-ec-v276.test.mjs`: 7/7 testes direcionados passaram, incluindo payload de prelead, UTMs, resposta inicial da Turkesterone e preservação do fluxo VSL Tex.
- `node --check` nos módulos JavaScript alterados: passou.
- Scripts da página, incluindo o módulo de entrada VSL, e painel: análise sintática passou.
- `git diff --check`: passou.
- `npm run official:path`: passou neste checkout isolado autorizado.
- O guard obrigatório `node scripts/audit-ec-product-micro-layer.mjs` não terminou: falta no ambiente Windows o módulo selado `gira21x-sealed-successor-v1.mjs`, disponível apenas no VPS. O guard não foi contornado.

## Bloqueios de publicação

- SentinelX não tem caminhos de escrita configurados para o VPS do bot (`writable_paths: 0`); o acesso SSH configurado também recusou autenticação. Portanto não é possível emitir/instalar a autoridade sucessora, materializar ou trocar a release V276.
- Não foi possível fazer smoke test público da nova rota nem confirmar uma entrada real no painel.
- Os testes simulados não enviam mensagem real. O inbound ao bot só acontece depois que o visitante toca em Enviar no WhatsApp.
- O `npm run senior:check` local também é bloqueado pela ausência do módulo selado acima.

## Gates antes da produção

1. Disponibilizar o módulo selado aprovado e emitir autoridade sucessora para a candidata, sem alterar V276 ativo.
2. Publicar a rota separada no domínio EC, sem alterar, reconfigurar ou depender da página `plusmen.shop/tex`.
3. Executar o guard EC, senior check e testes no release materializado; registrar backup e rollback.
4. Confirmar `current`, `pm_cwd`, `pm_exec_path`, health e sessão conectada no VPS do bot.
5. Smoke test visual da rota e entrada controlada de QA, verificando produto, formulário, preço e referência no painel; sem criar pedido, Dropi ou evento Meta.
6. Congelar hashes do release publicado somente depois de todos os gates passarem.

## Referência de integridade da candidata

Os SHA-256 dos arquivos da candidata estão em `docs/TURKESTERONE_EC_V277_SHA256.txt`. A lista exclui este documento e qualquer exceção local de guarda.
