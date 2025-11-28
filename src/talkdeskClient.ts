import { getVoltagentBaseUrl } from './config.js';

export type TalkdeskResponse = {
  texto_ia: string;
  acao: 'continuar' | 'transferir';
};

export async function callTalkdeskDigitalConnect(
  message: string,
  phone = '+5511999999999'
): Promise<TalkdeskResponse> {
  const base = getVoltagentBaseUrl();
  const url = `${base}/orchestration/talkdesk-digital-connect`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message, phone })
  });

  if (!res.ok) {
    throw new Error(
      `talkdesk-digital-connect returned HTTP ${res.status} (${res.statusText})`
    );
  }

  const json = (await res.json()) as Partial<TalkdeskResponse>;

  if (
    !json ||
    typeof json.texto_ia !== 'string' ||
    (json.acao !== 'continuar' && json.acao !== 'transferir')
  ) {
    throw new Error(
      `Unexpected talkdesk-digital-connect response shape: ${JSON.stringify(
        json
      )}`
    );
  }

  return json as TalkdeskResponse;
}

