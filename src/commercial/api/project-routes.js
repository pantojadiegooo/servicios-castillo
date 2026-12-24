import { ROLES } from "../core/roles.js";

export const projectRoutes = [
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)$/) && method === 'GET',
    handle({ res, pathname, session }) {
      const projectId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      this.authService.enforceProjectIsolation(session, projectId);

      const project = this.projectService.getProjectById(projectId);
      if (!project) return this.sendJson(res, 404, { error: 'Proyecto no encontrado' });

      this.sendJson(res, 200, { project });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/activate$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede autorizar la activación del proyecto' });
      }
      const result = this.projectService.activateProject(
        projectId,
        session.userId,
        body.engineerId,
        body.targetDeliveryDate,
        actorIp
      );
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/assign-engineer$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const projectId = pathname.split('/')[3];
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Solo Administración puede asignar ingenieros' });
      }
      const result = this.projectService.assignEngineer(projectId, body.engineerId, session.userId, actorIp);
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/transition$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const projectId = pathname.split('/')[3];
      if (!session) return this.sendJson(res, 401, { error: 'Se requiere autenticación' });
      this.authService.enforceProjectIsolation(session, projectId);

      const result = this.projectService.transitionState(
        projectId,
        body.toState,
        { userId: session.userId, role: session.role, ip: actorIp },
        body.rationale
      );
      this.sendJson(res, 200, result);
      return;
    }
  },
  {
    matches: (pathname, method) => pathname.match(/^\/api\/projects\/([^/]+)\/milestones\/([^/]+)$/) && method === 'POST',
    handle({ res, pathname, actorIp, body, session }) {
      const milestoneId = pathname.split('/')[5];
      if (!session || (session.role !== ROLES.INGENIERO && session.role !== ROLES.ADMINISTRACION)) {
        return this.sendJson(res, 403, { error: 'Solo ingenieros asignados o administración pueden actualizar hitos' });
      }
      const result = this.projectService.updateMilestone(
        milestoneId,
        body.status,
        body.evidenceUrl,
        { userId: session.userId, role: session.role, ip: actorIp }
      );
      this.sendJson(res, 200, result);
      return;
    }
  }
];
