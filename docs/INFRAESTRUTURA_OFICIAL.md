# Infraestrutura oficial — MAXLIEN EC / Vitalismen

Atualizado em 2026-12-04. O mapa abaixo foi conferido por SSH, Cloudflare e respostas HTTP públicas. As seções antigas no fim deste arquivo são snapshots históricos.

## Mapa corrente: site público e bot EC

| Camada | Identidade confirmada | Função |
|---|---|---|
| Hostinger `72.60.137.77` (`srv1182009`) | SSH alias local `maxlien-vps`; usuário `codex`; `/opt/vitalismen-automacao/current`; release observado `20261202T001500Z_production-20261202-803b024` | Backend `maxlien.shop` e bot Vitalismen EC |
| VPS informado pelo operador como Contabo `169.58.51.100` (`vmi3455235`) | SSH `root@169.58.51.100`; vhost `/etc/nginx/sites-enabled/zz-plusmen.shop`; arquivos locais em `/var/www/plusmen-tex-vsl-v1/` | Entrada Cloudflare e origem do site Plusmen; serve localmente a apresentação móvel `/tex` e seus assets, e encaminha rotas/API específicas para Hostinger |

Fluxo observado: visitante → Cloudflare → `169.58.51.100` (Contabo, Nginx e arquivos locais Plusmen); as rotas de API encaminhadas seguem para `maxlien.shop` em `72.60.137.77` (Hostinger/backend). O bot e o backend EC ficam no Hostinger; a página Tex e assets móveis estão no Contabo. A Cloudflare apresenta IPs de borda em consultas DNS comuns porque a zona está proxied; consultar o registro A dentro da zona para confirmar a origem `169.58.51.100`.

Os acessos SSH dos dois hosts foram testados neste ambiente sem compartilhar credenciais: `ssh maxlien-vps` e `ssh root@169.58.51.100`. As chaves ficam fora do repositório. Não voltar a pedir ao operador os IPs/usuários enquanto esses acessos funcionarem.

### Estado observado em 2026-12-04 — entrada recuperada, Turkesterona pendente

- Antes do reparo, `https://plusmen.shop/`, `/tex` e `/turkesterona-ec/` retornavam HTTP 521. O Nginx estava parado após a falha registrada em 2026-12-03 06:15 CET: `host not found in upstream "maxlien.shop"` ao validar `/etc/nginx/sites-enabled/taviazen.shop:339`.
- Em 2026-12-04, após backup integral e `nginx -t` aprovado, o Nginx foi iniciado. Backup: `/var/backups/nginx/plusmen-recovery-before-20261204T040915Z.tar.gz`. O serviço está ativo e ouvindo nas portas 80/443.
- Verificação pública após recuperação: `https://plusmen.shop/` HTTP 200; `/tex` HTTP 200, título `Tex Ultra Ecuador`; `/turkesterona-ec/` HTTP 404. Os vhosts habilitados são `verdevibe.online`, `taviazen.shop` e `zz-plusmen.shop`; nenhum dos outros dois foi editado.
- O Nginx Plusmen serve localmente a página `/tex` e seus assets móveis em `/var/www/plusmen-tex-vsl-v1/`. Rotas de API são encaminhadas ao backend Hostinger conforme o vhost/snippets.
- A V277 existe como candidata local, com os arquivos em `public/turkesterona-ec/`, mas a página ainda não foi copiada para a origem Plusmen. A aplicação EC V276 em produção não contém `turkesterone_ec`, e o endpoint ao vivo não devolve CORS para `https://plusmen.shop`; não há percurso funcional da nova página ao bot ainda. A publicação exige sucessor selado aceito pela cadeia vigente. **Não anunciar a URL Turkesterona** enquanto `/turkesterona-ec/` for 404 e o pré-lead não estiver confirmado.
- O backend `maxlien.shop` é para as APIs/redirecionamentos encaminhados e não substitui a URL pública autorizada `plusmen.shop`. Preservar exatamente `plusmen.shop/tex`.

Não foi identificado um repositório de aplicação separado no Contabo. O Nginx e os arquivos estáticos Plusmen estão no Contabo; a origem versionada do bot segue sendo este repositório Vitalismen. Não presumir que todo o conteúdo do site esteja no Contabo nem criar um segundo projeto sem verificar a fonte de verdade.

## Snapshot histórico de 2026-08-17 — não usar como estado atual

O conteúdo abaixo registra o estado anterior à V17 e permanece apenas para contexto histórico; contém valores e decisões operacionais que já foram superados pelo mapa corrente e pelo `AGENTS.md`.

## Identidade e isolamento

- Projeto: `MAXLIEN EC — VITALISMEN OFICIAL`.
- Dominio: `https://ec.maxlien.shop/`.
- VPS: `72.60.137.77`.
- Aplicacao: `/opt/vitalismen-automacao/current`.
- Processo: `vitalismen-automation` no PM2 do root.
- Banco: `vitalismen_automacao`.
- GitHub: `GitViltaliesmen/vitalismen-maxlien-painel`.
- Branch de producao: `production`.
- Marcador: `.vitalismen-official-root`.

Nao usar projetos, dominios, bancos, numeros, pixels, funis, VPSs ou repositorios fora deste mapa sem pedido explicito do operador.

## Estado ativo confirmado antes da V17

```text
current -> /opt/vitalismen-automacao/releases/20260817T022344Z_production-20260816-e0e2c54
commit  -> e0e2c548be9aeecf076fc5b5ec2a1405f0e0e0e0
tag     -> production-20260816-e0e2c54
```

O processo Node ativo executava `/opt/vitalismen-automacao/current/src/index.js`; Z-API estava conectada e era o transporte oficial. Baileys em `scanning` nao degrada a operacao quando a Z-API esta pronta.

## Entrada publica atual

- `/n/`: Tex Ultra Ecuador.
- `/m/`: Vit Power Ecuador.
- Nitrix: somente entrada explicitamente identificada ou selecao manual controlada.
- WhatsApp publico atual: final `8416`.
- Tabela promocional Tex Ultra: 1 frasco USD 35.99, 2 frascos USD 70.00, 3 frascos USD 80.99 e 6 frascos USD 147.99.

## Camada sucessora

A V17 em `docs/PRODUCTION_SECURITY_PRODUCT_INTEGRITY_FREEZE_V17_20260817.md` protege rotas sensiveis e impede produto real por fallback silencioso. Ela nao altera os valores, o numero, o funil, o scheduler, a memoria ou o contrato de autorizacao Dropi.

## Verificacao operacional

```sh
readlink -f /opt/vitalismen-automacao/current
pm2 jlist
curl -fsS https://ec.maxlien.shop/api/health/
```

No `pm2 jlist`, `vitalismen-automation` precisa ter `pm_cwd` e `pm_exec_path` no release apontado por `current`. O release anterior permanece como rollback e nunca deve ser apagado durante a promocao.
