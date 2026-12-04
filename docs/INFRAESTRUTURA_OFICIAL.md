# Infraestrutura oficial — MAXLIEN EC / Vitalismen

Atualizado em 2026-12-04. O mapa abaixo foi conferido por SSH, Cloudflare e respostas HTTP públicas. As seções antigas no fim deste arquivo são snapshots históricos.

## Mapa corrente: site público e bot EC

| Camada | Identidade confirmada | Função |
|---|---|---|
| Hostinger `72.60.137.77` (`srv1182009`) | SSH alias local `maxlien-vps`; usuário `codex`; `/opt/vitalismen-automacao/current`; release observado `20261202T001500Z_production-20261202-803b024` | Backend `maxlien.shop` e bot Vitalismen EC |
| VPS informado pelo operador como Contabo `169.58.51.100` (`vmi3455235`) | SSH `root@169.58.51.100`; vhost `/etc/nginx/sites-enabled/zz-plusmen.shop` | Entrada/reverse proxy para `plusmen.shop`, encaminhando por HTTPS ao upstream `maxlien.shop` |

Fluxo observado: visitante → Cloudflare → `169.58.51.100` (Contabo/reverse proxy) → `maxlien.shop` em `72.60.137.77` (Hostinger/backend). O bot e o backend ficam no Hostinger; o Contabo recebe e encaminha o tráfego público. A Cloudflare apresenta IPs de borda em consultas DNS comuns porque a zona está proxied; consultar o registro A dentro da zona para confirmar a origem `169.58.51.100`.

Os acessos SSH dos dois hosts foram testados neste ambiente sem compartilhar credenciais: `ssh maxlien-vps` e `ssh root@169.58.51.100`. As chaves ficam fora do repositório. Não voltar a pedir ao operador os IPs/usuários enquanto esses acessos funcionarem.

### Estado observado em 2026-12-04 — Plusmen fora do ar

- `https://plusmen.shop/`, `/tex` e `/turkesterona-ec/`: HTTP 521.
- No host `169.58.51.100`, `nginx.service` está `failed`, sem processo/listener nas portas 80 e 443. O `nginx -t` atual passa.
- O journal registra falha em 2026-12-03 06:15 CET: `host not found in upstream "maxlien.shop"` ao validar `/etc/nginx/sites-enabled/taviazen.shop:339`. Essa falha de configuração em outro vhost impediu o Nginx compartilhado de iniciar; o serviço não se recuperou automaticamente quando o DNS voltou.
- `maxlien.shop` resolve atualmente para `72.60.137.77` e retorna HTTP 200 em `/`, `/tex` e `/turkesterona-ec/`, mas os caminhos servem a mesma página informativa genérica. Isso não comprova a publicação da página Turkesterona.
- **Nenhum serviço, vhost, DNS ou arquivo foi alterado nesta auditoria.** Não iniciar/recarregar o Nginx global nem editar `taviazen.shop` sem inventário do impacto em todos os vhosts e backup. O domínio público de tráfego autorizado permanece `plusmen.shop`; preservar `plusmen.shop/tex`.

Não foi identificado um repositório de aplicação separado em Contabo. A origem versionada do bot segue sendo este repositório Vitalismen; o Nginx Contabo é uma camada de proxy. Não presumir que os arquivos do site estejam no Contabo nem criar um segundo projeto sem verificar a fonte de verdade.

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
