import { ROLES } from "../core/roles.js";

export const commercialRoutes = [
  {
    matches: (pathname, method) => pathname === '/api/quotations' && method === 'POST',
    handle({ res, actorIp, body, session }) {
      // Solo Administración puede emitir cotizaciones
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede emitir cotizaciones oficiales' });
      }
      const result = this.quotationService.createQuotation({
        ...body,
        createdBy: session.userId,
        actorIp
      });
      this.sendJson(res, 201, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.startsWith('/api/quotations/') && method === 'GET',
    handle({ res, pathname }) {
      const projectId = pathname.replace('/api/quotations/', '').split('/')[0];
      const quotation = this.quotationService.getLatestQuotation(projectId);
      if (!quotation) return this.sendJson(res, 404, { error: 'Cotización no encontrada' });
      this.sendJson(res, 200, { quotation });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/quotations\/([^/]+)\/accept$/) && method === 'POST',
    handle({ res, pathname, actorIp, body }) {
      const projectId = pathname.split('/')[3];
      const result = this.quotationService.acceptQuotation(projectId, {
        acceptedByName: body.acceptedByName,
        acceptedByEmail: body.acceptedByEmail,
        acceptedIpAddress: actorIp
      });
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/contracts\/([^/]+)\/sign$/) && method === 'POST',
    handle({ res, pathname, actorIp, body }) {
      const projectId = pathname.split('/')[3];
      const result = this.contractService.signContract(projectId, {
        signerName: body.signerName,
        signerTitle: body.signerTitle,
        signerRfc: body.signerRfc,
        signerIp: actorIp
      });
      this.sendJson(res, 200, result);
      return;
    }
  }
];
