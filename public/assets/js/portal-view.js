function renderIdentity(p) {
  document.getElementById('dash-project-id').textContent = String(p.id ?? '');
  document.getElementById('dash-project-name').textContent = String(p.name ?? '');
  document.getElementById('dash-client-name').textContent = 'Cliente: ' + String(p.business_name || p.contact_name || '');
  document.getElementById('dash-state-badge').textContent = String(p.state ?? '');
}

function renderProgress(p) {
  // Progreso
  const rawProgress = Number(p.progress?.progressPercentage);
  const pct = Number.isFinite(rawProgress) ? Math.min(100, Math.max(0, Math.round(rawProgress))) : 0;
  document.getElementById('dash-progress-label').textContent = pct + '%';
  document.getElementById('dash-progress-bar').style.width = pct + '%';
}

function renderEngineer(p, getSafeHttpUrl) {
  // Ingeniero
  if (p.engineer_name) {
    document.getElementById('dash-engineer-name').textContent = `Ing. ${String(p.engineer_name)} ${String(p.engineer_last_name || '')}`;
    document.getElementById('dash-engineer-title').textContent = String(p.engineer_job_title || 'Ingeniero de Software Principal');
    document.getElementById('dash-engineer-dept').textContent = String(p.engineer_department || 'Práctica de Arquitectura Web');
    const safePhotoUrl = getSafeHttpUrl(p.engineer_photo_url);
    if (safePhotoUrl) document.getElementById('dash-engineer-photo').src = safePhotoUrl;
  }
}

function renderFinance(p) {
  // Finanzas
  const finTotal = p.quotation ? p.quotation.total_mxn : 0;
  let finPaid = 0;
  if (p.payments) {
    p.payments.forEach(pay => { if (pay.status === 'PAID') finPaid += pay.total_mxn; });
  }
  const finBalance = Math.max(0, finTotal - finPaid);
  document.getElementById('dash-fin-total').textContent = '$' + finTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
  document.getElementById('dash-fin-paid').textContent = '$' + finPaid.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
  document.getElementById('dash-fin-balance').textContent = '$' + finBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
}

function renderDelivery(p, getSafeHttpUrl) {
  // Preentrega
  const predeliveryBanner = document.getElementById('predelivery-banner');
  if (p.state === 'PREDELIVERY' && p.preDelivery) {
    predeliveryBanner.style.display = 'block';
    const stagingLink = document.getElementById('btn-open-staging');
    const safeStagingUrl = getSafeHttpUrl(p.preDelivery.staging_url);
    stagingLink.href = safeStagingUrl || '#';
    if (safeStagingUrl) {
      stagingLink.removeAttribute('aria-disabled');
    } else {
      stagingLink.setAttribute('aria-disabled', 'true');
    }
  } else {
    predeliveryBanner.style.display = 'none';
  }

  // Entrega Ready
  const deliveryReadyBanner = document.getElementById('delivery-ready-banner');
  if (p.state === 'DELIVERY_READY') {
    deliveryReadyBanner.style.display = 'block';
  } else {
    deliveryReadyBanner.style.display = 'none';
  }
}

function stagePalette(stage) {
  let icon = '○';
  let color = 'var(--steel-soft)';
  let bg = 'rgba(7, 9, 14, 0.6)';

  if (stage.status === 'completed') {
    icon = 'OK';
    color = 'var(--success)';
    bg = 'rgba(0, 229, 153, 0.08)';
  } else if (stage.status === 'current') {
    icon = '●';
    color = 'var(--cyan)';
    bg = 'rgba(52, 107, 241, 0.12)';
  }
  return {icon, color, bg};
}

function createStage(stageData) {
  const stage = stageData || {};
  const div = document.createElement('div');
  div.style.cssText = 'flex:1; min-width:120px; text-align:center; padding:0.75rem; border-radius:var(--radius-sm)';

  const {icon, color, bg} = stagePalette(stage);

  div.style.background = bg;
  div.style.border = `1px solid ${stage.status === 'current' ? 'var(--cyan)' : 'var(--line-dark)'}`;

  const iconElement = document.createElement('div');
  iconElement.style.cssText = `font-size: 1.1rem; color: ${color}; font-weight: bold; margin-bottom: 0.2rem;`;
  iconElement.textContent = icon;

  const nameElement = document.createElement('div');
  nameElement.style.cssText = `font-size: 0.82rem; color: ${color}; font-weight: 600;`;
  nameElement.textContent = String(stage.name ?? '');

  div.append(iconElement, nameElement);
  return div;
}

function ticketFields(ticket) {
  const ticketId = document.createElement('span');
  ticketId.style.cssText = 'font-family: var(--f-mono); font-size: 0.75rem; color: var(--cyan);';
  ticketId.textContent = String(ticket.id ?? '');

  const severity = document.createElement('span');
  severity.className = 'badge';
  severity.style.cssText = `font-size: 0.65rem; background: ${ticket.severity === 'S1' ? 'rgba(255, 59, 92, 0.2)' : 'rgba(52, 107, 241, 0.15)'}; color: ${ticket.severity === 'S1' ? 'var(--danger)' : 'var(--cyan)'};`;
  severity.textContent = String(ticket.severity ?? '');

  const created = document.createElement('span');
  created.style.cssText = 'font-size: 0.78rem; color: var(--steel-soft);';
  const createdDate = new Date(ticket.created_at);
  created.textContent = Number.isNaN(createdDate.getTime()) ? '' : createdDate.toLocaleDateString('es-MX');
  return [ticketId, severity, created];
}

function createTicketSummary(ticket) {
  const ticketSummary = document.createElement('div');
  const ticketMeta = document.createElement('div');
  ticketMeta.style.cssText = 'display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;';

  const [ticketId, severity, created] = ticketFields(ticket);

  const title = document.createElement('strong');
  title.style.cssText = 'color: var(--paper); font-size: 0.92rem;';
  title.textContent = String(ticket.title ?? '');

  ticketMeta.append(ticketId, severity, created);
  ticketSummary.append(ticketMeta, title);
  return ticketSummary;
}

function addResolveButton(ticket, ticketActions, confirmResolved) {
  if (ticket.client_facing_status === 'Resuelto' && ticket.internal_status !== 'CLOSED') {
    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'btn btn-primary';
    confirmButton.style.cssText = 'font-size: 0.75rem; padding: 0.35rem 0.75rem; background: var(--success); color: #06080C;';
    confirmButton.textContent = 'Confirmar Problema Resuelto';
    confirmButton.addEventListener('click', () => confirmResolved(String(ticket.id ?? '')));
    ticketActions.appendChild(confirmButton);
  }
}

function createTicketActions(ticket, confirmResolved) {
  const ticketActions = document.createElement('div');
  ticketActions.style.cssText = 'display: flex; align-items: center; gap: 0.75rem;';

  const status = document.createElement('span');
  status.style.cssText = 'font-size: 0.82rem; color: var(--steel-light);';
  status.appendChild(document.createTextNode('Estado: '));
  const statusValue = document.createElement('strong');
  statusValue.style.color = 'var(--paper)';
  statusValue.textContent = String(ticket.client_facing_status ?? '');
  status.appendChild(statusValue);
  ticketActions.appendChild(status);

  addResolveButton(ticket, ticketActions, confirmResolved);
  return ticketActions;
}

function createTicket(ticketData, confirmResolved) {
  const ticket = ticketData || {};
  const ticketCard = document.createElement('div');
  ticketCard.style.cssText = 'padding: 1.25rem; background: #07090E; border: 1px solid var(--line-dark); border-radius: var(--radius-sm); margin-bottom: 0.85rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;';

  const ticketSummary = createTicketSummary(ticket);

  const ticketActions = createTicketActions(ticket, confirmResolved);

  ticketCard.append(ticketSummary, ticketActions);
  return ticketCard;
}

export { renderIdentity, renderProgress, renderEngineer, renderFinance, renderDelivery, createStage, createTicket };
