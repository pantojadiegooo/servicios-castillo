import { getPackageTrackingTimeline } from '../core/state-machine.js';
import { calculateProjectProgress } from '../core/progress-calculator.js';

export function readProject(db, projectId) {
  const project = fetchProjectHeader(db, projectId);
  if (!project) return null;

  const { quotation, contract } = fetchTerms(db, projectId);

  // Obtener hitos
  const milestones = db.prepare(`
    SELECT * FROM milestones WHERE project_id = ? ORDER BY code ASC
  `).all(projectId);

  // Obtener pagos
  const payments = db.prepare(`
    SELECT * FROM payments WHERE project_id = ? ORDER BY created_at ASC
  `).all(projectId);

  // Obtener preentregas
  const preDelivery = db.prepare(`
    SELECT * FROM pre_deliveries WHERE project_id = ? ORDER BY created_at DESC LIMIT 1
  `).get(projectId);

  // Obtener tickets
  const tickets = db.prepare(`
    SELECT * FROM tickets WHERE project_id = ? ORDER BY created_at DESC
  `).all(projectId);

  // Calcular progreso matemático
  const progressData = calculateProjectProgress(milestones);

  // Obtener timeline visual
  const timeline = getPackageTrackingTimeline(project.state);

  return {
    ...project,
    quotation,
    contract,
    milestones,
    payments,
    preDelivery,
    tickets,
    progress: progressData,
    timeline
  };
}

function fetchProjectHeader(db, projectId) {
  const projectStmt = db.prepare(`
    SELECT p.*, c.business_name, c.contact_name, c.contact_email, c.contact_phone, c.rfc_tax_id,
           u.name as engineer_name, u.last_name as engineer_last_name, u.job_title as engineer_job_title,
           u.department as engineer_department, u.photo_url as engineer_photo_url
    FROM projects p
    JOIN clients c ON p.client_id = c.id
    LEFT JOIN internal_users u ON p.assigned_engineer_id = u.id
    WHERE p.id = ?
  `);
  return projectStmt.get(projectId);
}

function fetchTerms(db, projectId) {
  // Obtener versión activa de cotización
  const quotation = db.prepare(`
    SELECT * FROM quotation_versions WHERE project_id = ? ORDER BY version_number DESC LIMIT 1
  `).get(projectId);

  // Obtener contrato
  const contract = db.prepare(`
    SELECT * FROM contracts WHERE project_id = ?
  `).get(projectId);

  return { quotation, contract };
}
