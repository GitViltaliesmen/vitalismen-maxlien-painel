# Auditoria de lançamento — Turkesterona EC

Data: 2026-12-04 (America/Sao_Paulo)

## Resultado

O site Plusmen voltou a responder. **A página Turkesterona e o percurso até o bot não estão liberados para tráfego.** A rota pública escolhida ainda retorna 404 e o backend de produção não tem o produto no release ativo.

## Estado comprovado

- Contabo `169.58.51.100`: Nginx ativo; `nginx -t` aprovado. O backup da recuperação está em `/var/backups/nginx/plusmen-recovery-before-20261204T040915Z.tar.gz`.
- `https://plusmen.shop/` redireciona para `/exutra` e termina em HTTP 200.
- `https://plusmen.shop/tex` responde HTTP 200 com a VSL Tex preservada.
- `https://plusmen.shop/turkesterona-ec/` responde HTTP 404; não há arquivo da página na origem local de Plusmen.
- Bot EC na Hostinger: health HTTP 200; `whatsapp.ready=true`, `state=connected`, `connectedSessions=1` e `degradedReasons=[]` às 04:34:47 UTC. PM2 continua em `/opt/vitalismen-automacao/releases/20261202T001500Z_production-20261202-803b024` (V276, commit `803b02431610e096aea85ab0470616b30c5f6a11`).
- O release V276 não contém `turkesterone_ec` nos módulos de catálogo, conversa e painel.
- O preflight `OPTIONS` do endpoint `/api/whatsapp/vsl-entry` responde HTTP 204, mas **não inclui `Access-Control-Allow-Origin` para `https://plusmen.shop`**. A página candidata não consegue registrar o pré-lead no navegador com o backend atual.
- A candidata V277 no PR #98 está em rascunho. Seus 8 testes direcionados passam localmente, mas `npm run senior:check` e o guard de microcamada no Windows não conseguem carregar o módulo selado instalado apenas no VPS.
- Foi tentado stage isolado da ref `refs/heads/codex/turkesterona-ec-v277`, commit `459a469409de7c0b8e4eaf999c3dbed8711e03ee`, árvore `ff3f030e882af434dd0404a7bde29cde5af9425c`. O validador do VPS rejeitou a identidade/preload, esperando a identidade registrada `fe32da042617335d11b9fcde2e5dc0d4519c9915`. O stage incompleto foi removido automaticamente. O symlink `current`, PM2 e a sessão WhatsApp não foram alterados.
- `vitalismen-stage status` confirmou `STAGING_PERMITIDO=SIM` e `ATIVACAO_PERMITIDA=NAO` após a tentativa.
- Nenhum inbound real de Turkesterona ou resposta persistida no painel foi comprovado; os testes locais são simulações, não uma aceitação pelo WhatsApp.

## Causa do bloqueio

Há duas partes de produção que precisam mudar em coordenação: a origem Plusmen precisa servir a página e a API EC precisa registrar o pré-lead e reconhecer o produto na conversa. A candidata local contém essas mudanças, mas a autoridade selada do VPS não reconhece sua identidade. Publicar só a página deixa a chamada de pré-lead sem CORS e o bot V276 sem tratamento do produto; publicar só o backend também deixa a URL Plusmen em 404.

## Gates para liberar

1. Criar um sucessor legítimo da V276 com a lista fechada de arquivos e hashes da mudança Turkesterona. Emitir e validar a autoridade pela cadeia de publicação existente; não alterar o validador para ignorar a identidade rejeitada.
2. Fazer o stage oficial passar no Linux, incluindo os guards protegidos e os testes de isolamento do Tex e dos outros produtos.
3. Publicar o backend e confirmar o CORS do endpoint real para a origem exata `https://plusmen.shop`.
4. Publicar a página em `/turkesterona-ec/` na origem Contabo com backup, sem tocar em `/tex` nem nos outros vhosts.
5. Fazer uma simulação da página/formulário e, em seguida, uma prova real com o telefone QA autorizado: pré-lead persistido, CTA abre o WhatsApp correto, mensagem inbound aparece no painel e uma única resposta de Turkesterona persiste após recarga. Não criar pedido, evento Meta ou Dropi no QA.
6. Só então declarar a URL pronta para tráfego. SKU/Dropi e eventos de compra Meta permanecem não integrados e não devem ser anunciados como funcionais.

## Preservado

Nenhuma alteração foi ativada em produção. V276, PM2, WhatsApp conectado, `/tex`, campanhas, eventos Meta, pedidos e demais produtos permaneceram intactos. A alteração local preexistente em `scripts/assert-official-root.mjs` continua fora da candidata e não foi incluída em commit.
