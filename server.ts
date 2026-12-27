import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateAiChallengesWithGemini,
  generateAiIdeasWithGemini,
  generateDrawingTipsWithGemini,
  generateMashupScenariosWithGemini,
  generatePhotoAwardsWithGemini,
} from './server/geminiService.ts';
import { attachTraitRapideServer } from './server/traitRapideServer.ts';
import { resolveReferenceImageFromUrl } from './server/referenceImageService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  // Real-time WebSocket multiplayer server for Trait Rapide (/ws/trait-rapide)
  attachTraitRapideServer(httpServer);

  app.use(express.json({ limit: '8mb' }));

  // Server-side Gemini API route (GEMINI_API_KEY stays strictly on the server)
  app.post('/api/gemini/ideas', async (req, res) => {
    try {
      const ideas = await generateAiIdeasWithGemini(req.body ?? {});
      res.json({ ideas });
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
          : 'Erreur lors de la génération avec Gemini.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/tips', async (req, res) => {
    try {
      const tips = await generateDrawingTipsWithGemini(req.body ?? {});
      res.json({ tips });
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
          : 'Erreur lors de la génération des conseils dessin.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/challenges', async (req, res) => {
    try {
      const challenges = await generateAiChallengesWithGemini(req.body ?? {});
      res.json({ challenges });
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
          : 'Erreur lors de la proposition de défis avec Gemini.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/mashup', async (req, res) => {
    try {
      const scenarios = await generateMashupScenariosWithGemini(req.body ?? {});
      res.json({ scenarios });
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
  });

  app.post('/api/gemini/awards', async (req, res) => {
    try {
      const awards = await generatePhotoAwardsWithGemini(req.body ?? {});
      res.json({ awards });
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
          : 'Erreur lors de la remise des prix rigolos avec Gemini.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/reference-image', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
      const resolved = await resolveReferenceImageFromUrl(rawUrl);
      res.json(resolved);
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
          : 'Impossible de récupérer cette image depuis le lien.';
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build dist/ manquant. Lancez npm run build d’abord.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier Carnage server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
