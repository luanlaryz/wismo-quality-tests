# WISMO Quality Tests

Projeto de testes de integração/E2E para validar a qualidade do agente de WISMO exposto pelo `voltagent-app` (VoltAgent) **sem modificar o `base-monorepo`**.

Os testes tratam o `voltagent-app` como um serviço externo (caixa-preta) e exercitam o fluxo do agente via endpoint:

- `POST /orchestration/talkdesk-digital-connect`

## Pré-requisitos

- Node.js >= 20
- `voltagent-app` em execução em algum ambiente acessível via HTTP
  - Porta padrão local: `3141`
  - Talkdesk Digital Connect habilitado (endpoint `/orchestration/talkdesk-digital-connect`)
- (Opcional) Seller Portal API e Snowflake configurados para cenários que dependem de dados reais.

## Variáveis de ambiente

- `VOLTAGENT_BASE_URL` (opcional)
  - URL base do `voltagent-app`.
  - Padrão: `http://localhost:3141`
- `WISMO_ENABLE_SELLER_TESTS` (opcional)
  - Quando definido como `true`, habilita cenários que assumem um ambiente de Seller Portal/Snowflake funcional (`requiresSellerPortal`).
  - Quando não definido ou diferente de `true`, esses cenários são automaticamente ignorados.

## Como instalar dependências

No diretório `wismo-quality-tests`:

```bash
cd ~/Documents/inventa/rebase/temp/gravit-pg/wismo-quality-tests
npm install
```

> Você também pode usar `pnpm` ou `yarn` se preferir, ajustando os comandos conforme sua ferramenta.

## Como executar os testes

1. **Suba o `voltagent-app` manualmente** (sem intervenção do agente de IA), por exemplo:

   ```bash
   # No base-monorepo (apenas exemplo; ajuste conforme seu fluxo)
   cd ~/Documents/inventa/rebase/temp/gravit-pg/base-monorepo
   pnpm -F @app/voltagent-app dev
   ```

   Certifique-se de que o servidor está respondendo em `http://localhost:3141` ou ajuste `VOLTAGENT_BASE_URL`.

2. **(Opcional) Habilite cenários que usam Seller Portal/Snowflake**:

   ```bash
   export WISMO_ENABLE_SELLER_TESTS=true
   ```

   Esses cenários assumem que o `voltagent-app` está configurado com:

   - `SELLER_PORTAL_API_BASE_URL`
   - Algum modo de autenticação (`SELLER_PORTAL_API_AUTH_MODE` e variáveis relacionadas)
   - Dados de teste previamente conhecidos (CPF/pedidos) no ambiente de sandbox.

3. **Execute a suíte completa**:

   ```bash
   cd ~/Documents/inventa/rebase/temp/gravit-pg/wismo-quality-tests
   npm test
   ```

   Ou focado apenas nos testes WISMO:

   ```bash
   npm run test:wismo
   ```

## Interpretação dos resultados

- Cada cenário é identificado por um `id` descritivo (por exemplo, `handoff-explicit-human-request`).
- Em caso de falha, a mensagem de erro do teste exibirá o motivo (por exemplo, ausência de pedido de identificação, ausência de transferência após duas falhas, etc.).
- A qualidade do agente pode ser metrificada por:
  - **Taxa de sucesso dos cenários**: número de cenários OK / total.
  - Acompanhando os cenários mais críticos (handoff, pedido de identificador, fluxos com CPF).

## Extensões recomendadas

- Adicionar novos cenários em `src/wismoScenarios.ts` para cobrir:
  - Pedidos entregues, em trânsito, cancelados, reembolsados (com CPFs/id conhecidos no sandbox).
  - Erros de autorização/indisponibilidade simulados no Seller Portal.
- Adicionar um pequeno script de agregação de métricas (por exemplo, gerando um JSON com `task_success_rate`, `error_handling_success_rate`, etc.) a partir dos resultados de teste.

