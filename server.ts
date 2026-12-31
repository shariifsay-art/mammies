import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import fs from 'fs';
import { registerParentalRoutes } from './server/parentalRoutes.ts';
import { registerSourceExportRoute } from './server/sourceExportRoute.ts';
import { handleAiChatRequest, handleDevAssistantRequest } from './server/aiChatCore.ts';
import {
  getBillingStatus,
  handleCreateXpayCheckoutRequest,
  handleVerifyXpaySessionsRequest,
  handleXpayWebhookRequest,
} from './server/billingCore.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Cloud hosts (Render/Railway/Cloud Run) inject PORT; default to 3000 locally & in AI Studio
  const PORT = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production';

  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );
  app.use((req, res, next) => {
    if (
      req.path === '/manifest.json' ||
      req.path === '/manifest.webmanifest' ||
      req.path.startsWith('/.well-known/') ||
      req.path === '/sw.js' ||
      req.path === '/dev-sw.js' ||
      req.path === '/registerSW.js'
    ) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else if (/^\/(pwa-|apple-touch-icon|google-play-icon|icon|favicon)/.test(req.path)) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    next();
  });

  // Dedicated manifest endpoint serving the complete root manifest with standard PWA MIME type
  app.get(['/manifest.json', '/manifest.webmanifest'], (_req, res) => {
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const rootManifest = path.join(__dirname, 'manifest.json');
    const publicManifest = path.join(__dirname, 'public', 'manifest.json');
    const distManifest = path.join(distPath, 'manifest.json');
    const fileToServe = fs.existsSync(rootManifest)
      ? rootManifest
      : fs.existsSync(distManifest)
      ? distManifest
      : publicManifest;
    res.sendFile(fileToServe);
  });

  // Short direct link for the signed self-install Android APK (matches vercel.json)
  app.get('/apk', (_req, res) => {
    return res.redirect(
      302,
      'https://github.com/shariifsay-art/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk'
    );
  });

  registerParentalRoutes(app);
  registerSourceExportRoute(app);

  // AI Chat Route for Mammies Smart Assistant (Shared Core with Vercel Serverless API)
  app.post('/api/ai-chat', async (req, res) => {
    const result = await handleAiChatRequest({
      headers: req.headers,
      body: req.body,
    });
    return res.status(result.status).json(result.body);
  });

  // Owner-Only Project Development & Troubleshooting Assistant Route
  app.post('/api/dev-assistant', async (req, res) => {
    const result = await handleDevAssistantRequest({
      headers: req.headers,
      body: req.body,
    });
    return res.status(result.status).json(result.body);
  });

  // Billing Readiness Status (non-sensitive metadata only)
  app.get('/api/billing/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(getBillingStatus());
  });

  // Fail-closed XPay Webhook Verification & Auto-Activation Endpoint
  app.post('/api/billing/xpay-webhook', async (req, res) => {
    const rawBody = (req as express.Request & { rawBody?: string }).rawBody;
    const result = await handleXpayWebhookRequest({
      headers: req.headers,
      body: req.body,
      rawBody,
    });
    return res.status(result.status).json(result.body);
  });

  // Authenticated Hosted Checkout Session Creation (server-side pricing & metadata)
  app.post('/api/billing/xpay-checkout', async (req, res) => {
    const result = await handleCreateXpayCheckoutRequest({
      headers: req.headers,
      body: req.body,
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(result.status).json(result.body);
  });

  // Authenticated Server-Side XPay Session Verification (works without Firebase Admin key)
  app.post('/api/billing/verify-sessions', async (req, res) => {
    const result = await handleVerifyXpaySessionsRequest({
      headers: req.headers,
      body: req.body,
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(result.status).json(result.body);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (req.path.includes('.') && !req.path.endsWith('.html')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    app.use((req, res, next) => {
      if (req.path === '/' || req.path === '/index.html' || req.path === '/sw.js') {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else if (req.path.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      next();
    });
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      if (req.path.includes('.') && !req.path.endsWith('.html')) {
        return res.status(404).end();
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
