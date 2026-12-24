/**
 * ============================================================================
 * GRUPO CASTILLO — ENRUTADOR HTTP DE LA API COMERCIAL (v1.1)
 * ============================================================================
 * Despacha todas las peticiones HTTP del Portal de Clientes, Panel Administrativo,
 * Panel de Ingeniería y Webhooks de Pasarelas de Pago.
 * Implementa CORS seguro, sesiones seguras en cookies HttpOnly y Bearer tokens,
 * control de acceso por roles (RBAC) y aislamiento multi-tenant a nivel de aplicación.
 */

import { systemRoutes } from './system-routes.js';
import { commercialRoutes } from './commercial-routes.js';
import { projectRoutes } from './project-routes.js';
import { deliveryRoutes } from './delivery-routes.js';
import { paymentRoutes } from './payment-routes.js';
import { ticketRoutes } from './ticket-routes.js';
import { dashboardRoutes } from './dashboard-routes.js';

const routes = [
  ...systemRoutes,
  ...commercialRoutes,
  ...projectRoutes,
  ...deliveryRoutes,
  ...paymentRoutes,
  ...ticketRoutes,
  ...dashboardRoutes,
];

export class CommercialApiRouter {
  /**
   * @param {object} services
   * @param {import('../services/auth.service.js').AuthService} services.authService
   * @param {import('../services/quotation.service.js').QuotationService} services.quotationService
   * @param {import('../services/contract.service.js').ContractService} services.contractService
   * @param {import('../services/project.service.js').ProjectService} services.projectService
   * @param {import('../services/payment.service.js').PaymentService} services.paymentService
   * @param {import('../services/predelivery.service.js').PreDeliveryService} services.preDeliveryService
   * @param {import('../services/delivery.service.js').DeliveryService} services.deliveryService
   * @param {import('../services/ticket.service.js').TicketService} services.ticketService
   * @param {import('../services/document.service.js').DocumentService} services.documentService
   * @param {import('../services/audit.service.js').AuditService} services.auditService
   */
  constructor(services) {
    this.authService = services.authService;
    this.quotationService = services.quotationService;
    this.contractService = services.contractService;
    this.projectService = services.projectService;
    this.paymentService = services.paymentService;
    this.preDeliveryService = services.preDeliveryService;
    this.deliveryService = services.deliveryService;
    this.ticketService = services.ticketService;
    this.documentService = services.documentService;
    this.auditService = services.auditService;
  }

  /**
   * Extrae el token de sesión de la cabecera Cookie o Authorization.
   * @param {import('node:http').IncomingMessage} req
   * @returns {string|null}
   */
  extractSessionToken(req) {
    // 1. Intentar desde cabecera Authorization (Bearer <token>)
    const authHeader = req.headers['authorization'] || '';
    if (authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7).trim();
    }

    // 2. Intentar desde Cookie HttpOnly (gc_session=<token>)
    const cookieHeader = req.headers['cookie'] || '';
    if (cookieHeader) {
      const match = cookieHeader.match(/(?:^|;\s*)gc_session=([^;]+)/);
      if (match && match[1]) {
        return decodeURIComponent(match[1].trim());
      }
    }

    return null;
  }

  /**
   * Manejador central de peticiones HTTP.
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} res
   * @param {string} rawBody
   */
  async handleRequest(req, res, rawBody = '') {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const method = (req.method || 'GET').toUpperCase();
    const actorIp = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';

    // Headers CORS y Seguridad (Restringido al dominio oficial)
    const origin = req.headers?.origin;
    const configuredOrigin = process.env.CORS_ORIGIN || 'https://grupocastillo.lat';
    const isDev = process.env.NODE_ENV !== 'production';
    const allowedOrigin = (!origin || isDev || origin === configuredOrigin) ? (origin || configuredOrigin) : configuredOrigin;

    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, stripe-signature, x-signature, x-request-id');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');

    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    let body = {};
    if (rawBody && (req.headers?.['content-type'] || '').includes('application/json')) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        this.sendJson(res, 400, { error: 'Formato JSON inválido en el cuerpo de la petición' });
        return;
      }
    }

    // Extracción de contexto de sesión seguro
    const sessionToken = this.extractSessionToken(req);
    const session = sessionToken ? this.authService.validateSession(sessionToken) : null;

    try {
      const route = routes.find(candidate => candidate.matches(pathname, method));
      if (route) {
        return route.handle.call(this, {
          req, res, rawBody, parsedUrl, pathname, method, actorIp, body, session, sessionToken
        });
      }
      // Ruta no encontrada
      this.sendJson(res, 404, { error: `Ruta de API no encontrada: ${method} ${pathname}` });

    } catch (error) {
      console.error('Error en API Comercial:', error);
      this.sendJson(res, 400, { error: error.message || 'Error interno en el procesamiento' });
    }
  }

  /**
   * Helper para enviar respuestas JSON.
   * @param {import('node:http').ServerResponse} res
   * @param {number} statusCode
   * @param {object} data
   */
  sendJson(res, statusCode, data) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  }
}
