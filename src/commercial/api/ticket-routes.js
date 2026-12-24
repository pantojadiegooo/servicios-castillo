import { ROLES } from "../core/roles.js";

export const ticketRoutes = [
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/tickets$/) && method === 'GET',
    handle({ res, pathname, session }) {
      const projectId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      this.authService.enforceProjectIsolation(session, projectId);
      const tickets = this.ticketService.getProjectTickets(projectId, session.role);
      this.sendJson(res, 200, { tickets });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/tickets$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const projectId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      this.authService.enforceProjectIsolation(session, projectId);
      const result = this.ticketService.createTicket({
        projectId,
        title: body.title,
        description: body.description,
        severity: body.severity,
        evidenceUrls: body.evidenceUrls,
        actor: { userId: session.userId, name: session.email, role: session.role, ip: actorIp }
      });
      this.sendJson(res, 201, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/tickets\/([^/]+)\/messages$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const ticketId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      const result = this.ticketService.addMessage(
        ticketId,
        body.message,
        body.evidenceUrls,
        body.isInternalNote && session.role !== ROLES.CLIENTE,
        { userId: session.userId, name: session.email, role: session.role, ip: actorIp }
      );
      this.sendJson(res, 201, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/tickets\/([^/]+)\/resolve$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const ticketId = pathname.split('/')[3];
      if (!session || (session.role !== ROLES.INGENIERO && session.role !== ROLES.ADMINISTRACION)) {
        return this.sendJson(res, 403, { error: 'Solo ingenieros o administración pueden resolver técnicamente un ticket' });
      }
      const result = this.ticketService.resolveTicketInternal(
        ticketId,
        body.resolutionNotes || 'Problema corregido en entorno correspondiente.',
        { userId: session.userId, name: session.email, role: session.role, ip: actorIp }
      );
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/tickets\/([^/]+)\/confirm-resolved$/) && method === 'POST',
    handle({ res, pathname, actorIp, session }) {
      const ticketId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.CLIENTE) {
        return this.sendJson(res, 403, { error: 'Solo el cliente puede confirmar el cierre definitivo del ticket' });
      }
      const result = this.ticketService.confirmTicketResolvedClient(ticketId, session.email, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  }
];
