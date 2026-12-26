import { ROLES } from "../core/roles.js";

export const paymentRoutes = [
  {
    matches: (pathname, method) => pathname.match(/^\/api\/payments\/([^/]+)\/receipt$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const paymentId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.CLIENTE) {
        return this.sendJson(res, 403, { error: 'Solo el cliente puede adjuntar comprobantes de pago' });
      }
      const result = this.paymentService.submitBankTransferReceipt(paymentId, body.comprobanteUrl, session.email, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/payments\/([^/]+)\/verify$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const paymentId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede conciliar pagos manualmente' });
      }
      const result = this.paymentService.verifyPaymentManual(paymentId, session.userId, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/financials$/) && method === 'GET',
    handle({ res, pathname, session }) {
      const projectId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      this.authService.enforceProjectIsolation(session, projectId);
      const summary = this.paymentService.getProjectFinancialSummary(projectId);
      this.sendJson(res, 200, { summary });
      return;
    }
  }
];
