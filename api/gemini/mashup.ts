import { generateMashupScenariosWithGemini } from '../../server/geminiService.ts';

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
    return;
  }

  try {
    const body =
      typeof req.body === 'string'
        ? JSON.parse(req.body)
        : (req.body as Record<string, unknown> | undefined) ?? {};
    const scenarios = await generateMashupScenariosWithGemini(body);
    res.status(200).json({ scenarios });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' &&
      err !== null &&
      'statusCode' in err &&
      typeof (err as { statusCode?: unknown }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Erreur lors de la création des scénarios mashup avec Gemini.';
    res.status(status).json({ error: message });
  }
}
