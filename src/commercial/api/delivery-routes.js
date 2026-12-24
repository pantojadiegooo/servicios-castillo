import { ROLES } from "../core/roles.js";

export const deliveryRoutes = [
  {
    matches: (pathname, method) => pathname === '/api/predelivery/publish' && method === 'POST',
    handle({ res, actorIp, body, session }) {
      if (!session || (session.role !== ROLES.INGENIERO && session.role !== ROLES.ADMINISTRACION)) {
        return this.sendJson(res, 403, { error: 'No autorizado para publicar preentrega' });
      }
      const result = this.preDeliveryService.publishPreDelivery({
        projectId: body.projectId,
        stagingUrl: body.stagingUrl,
        castleGateValidationId: body.castleGateValidationId,
        castleGateScore: body.castleGateScore,
        castleGateCert: body.castleGateCert,
        actorId: session.userId,
        actorRole: session.role,
        actorIp
      });
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/predelivery\/([^/]+)\/authorize$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede autorizar la preentrega' });
      }
      const result = this.preDeliveryService.authorizePreDelivery(projectId, session.userId, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/predelivery\/([^/]+)\/approve$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.CLIENTE) {
        return this.sendJson(res, 403, { error: 'Solo el cliente puede aprobar la preentrega' });
      }
      this.authService.enforceProjectIsolation(session, projectId);
      const result = this.preDeliveryService.approvePreDelivery(projectId, session.email, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/predelivery\/([^/]+)\/observations$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.CLIENTE) {
        return this.sendJson(res, 403, { error: 'Solo el cliente puede reportar observaciones de preentrega' });
      }
      this.authService.enforceProjectIsolation(session, projectId);
      const result = this.preDeliveryService.reportObservations(
        projectId,
        body.notes,
        body.evidenceUrls,
        session.email,
        actorIp
      );
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/delivery\/([^/]+)\/authorize$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede autorizar la entrega final' });
      }
      const result = this.deliveryService.authorizeDelivery(projectId, session.userId, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/delivery\/([^/]+)\/confirm$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.CLIENTE) {
        return this.sendJson(res, 403, { error: 'Solo el cliente puede confirmar recepción del handoff' });
      }
      this.authService.enforceProjectIsolation(session, projectId);
      const result = this.deliveryService.confirmReceiptAndStartWarranty(projectId, session.email, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  }
];
