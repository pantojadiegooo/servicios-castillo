export const systemRoutes = [
  {
    matches: (pathname, method) => (pathname === '/health' || pathname === '/api/health') && method === 'GET',
    handle({ res }) {
      let dbOk = false;
      try {
        if (this.projectService?.db) {
          this.projectService.db.prepare('SELECT 1').get();
          dbOk = true;
        }
      } catch {
        dbOk = false;
      }
      this.sendJson(res, dbOk ? 200 : 503, {
        status: dbOk ? 'ok' : 'degraded',
        database: dbOk ? 'ok' : 'error',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        version: '1.1.0'
      });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/auth/otp' && method === 'POST',
    handle({ res, actorIp, body }) {
      const result = this.authService.requestOtp(body.email, body.projectId, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/auth/verify' && method === 'POST',
    handle({ res, actorIp, body }) {
      const result = this.authService.verifyOtp(body.email, body.otp, actorIp);

      // Fijar cookie HttpOnly para máxima seguridad en navegadores
      res.setHeader('Set-Cookie', `gc_session=${result.sessionToken}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/auth/logout' && method === 'POST',
    handle({ res, sessionToken }) {
      if (sessionToken) {
        this.authService.revokeSession(sessionToken);
      }
      res.setHeader('Set-Cookie', 'gc_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
      this.sendJson(res, 200, { success: true, message: 'Sesión finalizada exitosamente' });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/auth/me' && method === 'GET',
    handle({ res, session }) {
      if (!session) return this.sendJson(res, 401, { error: 'No autenticado' });
      this.sendJson(res, 200, { user: session });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/webhooks/stripe' && method === 'POST',
    handle({ req, res, rawBody, body }) {
      const signature = req.headers['stripe-signature'];
      const result = this.paymentService.processStripeWebhook(body, rawBody, signature);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/webhooks/mercadopago' && method === 'POST',
    handle({ req, res, parsedUrl, body }) {
      const xSignature = req.headers['x-signature'];
      const xRequestId = req.headers['x-request-id'];
      const dataId = body.data?.id || body.id || parsedUrl.searchParams.get('data.id') || parsedUrl.searchParams.get('id');

      const result = this.paymentService.processMercadoPagoWebhook({
        payload: body,
        dataId: String(dataId || ''),
        xRequestId: String(xRequestId || ''),
        xSignatureHeader: String(xSignature || '')
      });
      this.sendJson(res, 200, result);
      return;
    }
  }
];
