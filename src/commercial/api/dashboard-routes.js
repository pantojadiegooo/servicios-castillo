import { ROLES } from "../core/roles.js";

export const dashboardRoutes = [
  {
    matches: (pathname, method) => pathname === '/api/admin/dashboard' && method === 'GET',
    handle({ res, session }) {
      if (!session || session.role !== ROLES.ADMINISTRACION) {
        return this.sendJson(res, 403, { error: 'Acceso restringido a Dirección y Administración' });
      }
      const projects = this.projectService.db.prepare(`
        SELECT p.*, c.business_name, c.contact_name, c.contact_email,
               u.name as engineer_name, u.last_name as engineer_last_name
        FROM projects p
        JOIN clients c ON p.client_id = c.id
        LEFT JOIN internal_users u ON p.assigned_engineer_id = u.id
        ORDER BY p.created_at DESC
      `).all();

      const pendingPayments = this.paymentService.db.prepare(`
        SELECT pay.*, p.name as project_name, c.business_name
        FROM payments pay
        JOIN projects p ON pay.project_id = p.id
        JOIN clients c ON p.client_id = c.id
        WHERE pay.status IN ('PENDING', 'PENDING_VERIFICATION')
        ORDER BY pay.created_at ASC
      `).all();

      const openTickets = this.ticketService.db.prepare(`
        SELECT t.*, p.name as project_name
        FROM tickets t
        JOIN projects p ON t.project_id = p.id
        WHERE t.internal_status != 'CLOSED'
        ORDER BY t.created_at DESC
      `).all();

      const recentAudit = this.auditService.getGlobalAuditTrail(20);

      this.sendJson(res, 200, {
        metrics: {
          totalProjects: projects.length,
          activeProjects: projects.filter(p => p.state === 'ACTIVE' || p.state === 'PLANNING' || p.state === 'DEVELOPMENT' || p.state === 'QA').length,
          frozenProjects: projects.filter(p => p.state === 'PROJECT_FROZEN').length,
          pendingPaymentsCount: pendingPayments.length,
          openTicketsCount: openTickets.length
        },
        projects,
        pendingPayments,
        openTickets,
        recentAudit
      });
      return;
    }
  },
  {
    matches: (pathname, method) => pathname === '/api/engineer/dashboard' && method === 'GET',
    handle({ res, session }) {
      if (!session || (session.role !== ROLES.INGENIERO && session.role !== ROLES.ADMINISTRACION)) {
        return this.sendJson(res, 403, { error: 'Acceso restringido a equipo de ingeniería' });
      }
      const assignedProjects = this.projectService.db.prepare(`
        SELECT p.*, c.business_name, c.contact_name, c.contact_email
        FROM projects p
        JOIN clients c ON p.client_id = c.id
        WHERE p.assigned_engineer_id = ?
        ORDER BY p.updated_at DESC
      `).all(session.userId);

      const assignedTickets = this.ticketService.db.prepare(`
        SELECT t.*, p.name as project_name
        FROM tickets t
        JOIN projects p ON t.project_id = p.id
        WHERE t.assigned_engineer_id = ? AND t.internal_status != 'CLOSED'
        ORDER BY t.created_at DESC
      `).all(session.userId);

      this.sendJson(res, 200, {
        assignedProjects,
        assignedTickets
      });
      return;
    }
  }
];
