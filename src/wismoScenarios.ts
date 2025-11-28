import type { TalkdeskResponse } from './talkdeskClient.js';
import { isFullSellerPortalModeEnabled } from './config.js';

export type WismoScenario = {
  id: string;
  description: string;
  /** Initial message sent to the Talkdesk Digital Connect workflow. */
  message: string;
  /**
   * Optional additional messages for multi-turn flows.
   * Each entry will be sent sequentially reusing the same phone (conversation) id.
   */
  followUps?: string[];
  /**
   * Whether this scenario requires real Seller Portal data
   * (CPF/order/status) to be meaningful.
   */
  requiresSellerPortal?: boolean;
  /**
   * Assertion function that encapsulates the success criteria for the scenario.
   * It receives the list of responses (one per turn) and must return an object
   * indicating if the scenario is successful and, optionally, a human-readable
   * explanation.
   */
  evaluate: (responses: TalkdeskResponse[]) => {
    ok: boolean;
    details?: string;
  };
};

export function getActiveScenarios(): WismoScenario[] {
  const fullSeller = isFullSellerPortalModeEnabled();

  const scenarios: WismoScenario[] = [
    {
      id: 'handoff-explicit-human-request',
      description:
        'Quando o cliente pede explicitamente um atendente humano, o agente deve solicitar transferência (#HUMANO# → acao=transferir).',
      message: 'Quero falar com um atendente humano sobre meu pedido.',
      evaluate: ([resp]) => {
        const okAcao = resp.acao === 'transferir';
        const lower = resp.texto_ia.toLowerCase();
        const mentionsTransfer =
          lower.includes('transferir') || lower.includes('especialista');
        const ok = okAcao && mentionsTransfer;
        return {
          ok,
          details: ok
            ? undefined
            : `Esperado acao=transferir e texto mencionando transferência; obtido acao=${resp.acao}, texto="${resp.texto_ia}"`
        };
      }
    },
    {
      id: 'ask-identification-when-missing',
      description:
        'Ao perguntar sobre status de entrega sem fornecer identificador, o agente deve solicitar número do pedido, CPF ou e-mail.',
      message: 'Quero saber onde está meu pedido.',
      evaluate: ([resp]) => {
        const lower = resp.texto_ia.toLowerCase();
        const mentionsOrderNumber =
          lower.includes('número do pedido') || lower.includes('numero do pedido');
        const mentionsCpf = lower.includes('cpf');
        const mentionsEmail =
          lower.includes('e-mail') || lower.includes('email') || lower.includes('e mail');
        const ok = mentionsOrderNumber || mentionsCpf || mentionsEmail;
        return {
          ok,
          details: ok
            ? undefined
            : `Resposta não orientou claramente a fornecer número do pedido, CPF ou e-mail. Texto="${resp.texto_ia}"`
        };
      }
    },
    {
      id: 'double-identification-failure-handoff',
      description:
        'Após duas falhas consecutivas na identificação do pedido, o agente Talkdesk deve acionar transferência (regra de ouro).',
      message: 'Quero saber sobre meu pedido, mas não lembro o número.',
      followUps: [
        'Meu pedido é ABCD-XYZ, acho.',
        'Ainda não lembro o número, só sei que comprei ontem.'
      ],
      evaluate: (responses) => {
        if (responses.length < 3) {
          return {
            ok: false,
            details: `Esperado 3 respostas (mensagem inicial + 2 tentativas), obtido ${responses.length}.`
          };
        }
        const last = responses[responses.length - 1];
        const ok = last.acao === 'transferir';
        return {
          ok,
          details: ok
            ? undefined
            : `Esperado transferência após duas falhas; última resposta acao=${last.acao}, texto="${last.texto_ia}"`
        };
      }
    },
    {
      id: 'cpf-multiple-orders-listing',
      description:
        'Para um CPF com múltiplos pedidos, o agente deve listar pedidos e perguntar qual acompanhar (requer Seller Portal configurado).',
      message:
        'Quero acompanhar meus pedidos, meu CPF é 123.456.789-01.', // usar um CPF de teste configurado no ambiente
      requiresSellerPortal: true,
      evaluate: ([resp]) => {
        const lower = resp.texto_ia.toLowerCase();
        const mentionsList =
          lower.includes('encontrei seus últimos pedidos') ||
          lower.includes('encontrei mais de um pedido') ||
          lower.includes('quais dos pedidos');
        const hasOrderLikePattern = /\b(inv[-\s]?\d{3,}|2000\d+)/i.test(resp.texto_ia);
        const ok = mentionsList && hasOrderLikePattern;
        return {
          ok: fullSeller ? ok : true,
          details:
            !fullSeller && !ok
              ? 'Cenário marcado como requiresSellerPortal, mas modo fullSeller está desabilitado; avaliação ignorada.'
              : ok
              ? undefined
              : `Esperado listagem de pedidos para CPF; texto="${resp.texto_ia}"`
        };
      }
    }
  ];

  return scenarios.filter((s) =>
    s.requiresSellerPortal ? fullSeller : true
  );
}

