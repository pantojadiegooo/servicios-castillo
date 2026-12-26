const packages = [
  {
    aliases: [],
    subtotal: 12500,
    projName: 'Plataforma Corporativa Living Glass (Castle Gold)',
    scope: 'Desarrollo integral de plataforma web corporativa con Astro SSG, arquitectura de componentes Living Glass, optimización Core Web Vitals, accesibilidad WCAG 2.1 AA y certificación formal mediante Castle Gate CQS v1.1.',
    packageParam: 'Castle Gold ($12,500 MXN)'
  },
  {
    aliases: ['iron'],
    subtotal: 2800,
    projName: 'Sitio Web Esencial de Alta Velocidad (Castle Iron)',
    scope: 'Desarrollo de sitio web one-page esencial, arquitectura limpia, certificado SSL, optimización de carga y certificación Castle Gate C1.',
    packageParam: 'Castle Iron ($2,800 MXN)'
  },
  {
    aliases: ['bronze'],
    subtotal: 4500,
    projName: 'Landing Page Comercial de Alta Conversión (Castle Bronze)',
    scope: 'Desarrollo de landing comercial de hasta 5 secciones, formulario de captura, optimización de velocidad y certificación Castle Gate C1.',
    packageParam: 'Castle Bronze ($4,500 MXN)'
  },
  {
    aliases: ['silver'],
    subtotal: 7500,
    projName: 'Portal Web Corporativo Multi-página (Castle Silver)',
    scope: 'Desarrollo de sitio web corporativo de hasta 5 páginas, estructura SEO on-page, diseño modular y certificación Castle Gate C1.',
    packageParam: 'Castle Silver ($7,500 MXN)'
  },
  {
    aliases: ['platinum'],
    subtotal: 24500,
    projName: 'Plataforma Integrada con Pagos y CRM (Castle Platinum)',
    scope: 'Desarrollo de plataforma web de hasta 15 páginas, integración de pasarelas de pago (Stripe/Mercado Pago), webhooks para CRM y hardening de seguridad.',
    packageParam: 'Castle Platinum ($24,500 MXN)'
  },
  {
    aliases: ['diamond', 'medida', 'avanzado'],
    subtotal: 40000,
    projName: 'Ingeniería de Software a la Medida (Castle Diamond)',
    scope: 'Desarrollo de arquitectura de software personalizada por sprints, módulos operativos, portales con roles RBAC y gobernanza continua Castle Gate C4/C5.',
    packageParam: 'Castle Diamond (Desde $40,000 MXN)'
  },
  {
    aliases: ['checkup'],
    subtotal: 8900,
    projName: 'Diagnóstico Técnico Ágil 72h (Castle Checkup)',
    scope: 'Auditoría ágil de repositorio en 72 horas: escaneo de vulnerabilidades, fuga de credenciales, Core Web Vitals y sesión de entrega ejecutiva (100% bonificable).',
    packageParam: 'Castle Checkup ($8,900 MXN)',
    isEngineering: true
  },
  {
    aliases: ['audit'],
    subtotal: 19900,
    projName: 'Auditoría Técnica Profunda y Due Diligence (Castle Audit)',
    scope: 'Evaluación exhaustiva de arquitectura, modelo de riesgos de seguridad, análisis estático y roadmap de remediación con reporte ejecutivo.',
    packageParam: 'Castle Audit (Desde $19,900 MXN)',
    isEngineering: true
  },
  {
    aliases: ['emergency', 'urgencia'],
    subtotal: 5900,
    projName: 'Atención de Contingencias Técnicas (Castle Emergency)',
    scope: 'Intervención técnica inmediata para resolución de fallas críticas en producción y mitigación de riesgos.',
    packageParam: 'Castle Emergency ($5,900 MXN)',
    isEngineering: true
  },
  {
    aliases: ['rescue'],
    subtotal: 6900,
    projName: 'Intervención y Rescate de Código (Castle Rescue)',
    scope: 'Refactorización, estabilización y corrección de código heredado o con problemas de arquitectura.',
    packageParam: 'Castle Rescue (Desde $6,900 MXN)',
    isEngineering: true
  },
  {
    aliases: ['care', 'cuidado', 'soporte', 'mantenimiento'],
    subtotal: 590,
    projName: 'Póliza Mensual de Continuidad (Castle Care)',
    scope: 'Supervisión continua 24/7 de disponibilidad, monitoreo SSL, actualización periódica de dependencias y parches preventivos (Planes: Basic $590, Pro $990, Enterprise $1,890 MXN/mes).',
    packageParam: 'Castle Care (Desde $590 MXN/mes)',
    isCare: true,
    customCtaHref: `/contacto?necesidad=cuidado&paquete=${encodeURIComponent('Castle Care (Desde $590 MXN/mes)')}`
  },
  {
    aliases: ['gate', 'cqs', 'cli', 'licencia', 'gobernanza'],
    subtotal: 9900,
    projName: 'Licencia Anual Castle Gate CLI (CQS v1.1)',
    scope: 'Licencia anual del motor de verificación determinista de 65 controles CQS v1.1 para integración en runners privados de CI/CD (Tarifa base desde $9,900 MXN/año con políticas C1 a C6).',
    packageParam: 'Castle Gate CLI ($9,900 MXN/año)',
    isGate: true,
    customCtaHref: `/contacto?necesidad=gate&paquete=${encodeURIComponent('Castle Gate CLI ($9,900 MXN/año)')}`
  }
];

export function estimate(packageHint) {
  const hint = String(packageHint || '').toLowerCase();
  return packages.find(row => row.aliases.some(alias => hint.includes(alias))) ?? packages[0];
}

const terms = {
  care: {
    depositLabel: 'Cuota Mensual Estimada',
    depositNote: '(Póliza mensual recurrente sin plazo forzoso).',
    balanceLabel: 'Saldo Posterior',
    balanceNote: '($0.00 MXN - Facturación mensual anticipada).',
    termsNotice: 'Castle Care se gestiona como suscripción recurrente con planes desde $590 MXN/mes (Basic $590, Pro $990, Enterprise $1,890 MXN/mes). No requiere anticipo de obra tradicional.'
  },
  gate: {
    depositLabel: 'Inversión Anual Base',
    depositNote: '(Licencia anual de runner CI/CD).',
    balanceLabel: 'Saldo Posterior',
    balanceNote: '($0.00 MXN - Licencia anual liquidada al 100%).',
    termsNotice: 'Castle Gate CLI se contrata bajo licenciamiento anual desde $9,900 MXN/año según el nivel de política requerido (C1 a C6).'
  },
  engineering: {
    depositLabel: 'Pago Único Requerido (100%)',
    depositNote: '(Liquidación total previa al inicio de ingeniería).',
    balanceLabel: 'Saldo Posterior (0%)',
    balanceNote: '($0.00 MXN - Sin saldos pendientes contra entrega).',
    termsNotice: 'La capacidad de ingeniería se reserva después de confirmar el pago y recibir accesos e insumos necesarios.'
  },
  project: {
    depositLabel: 'Anticipo Requerido (50%)',
    depositNote: '(Para reserva de capacidad e inicio de trabajos).',
    balanceLabel: 'Finiquito contra Entrega (50%)',
    balanceNote: '(Tras validación de preentrega con Castle Gate).'
  }
};

export function updateTermsUI(isEngineering, isCare, isGate) {
  const row = isCare ? terms.care : isGate ? terms.gate : isEngineering ? terms.engineering : terms.project;
  const fields = {
    'q-deposit-label': row.depositLabel, 'q-deposit-note': row.depositNote,
    'q-balance-label': row.balanceLabel, 'q-balance-note': row.balanceNote,
    'q-terms-notice': row.termsNotice
  };
  for (const [id, value] of Object.entries(fields)) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.innerText = value || '';
    if (id === 'q-terms-notice') el.style.display = value ? 'block' : 'none';
  }
}

export function renderAmounts(subtotal, total, upfront) {
  const deposit = upfront ? total : Math.round((total / 2) * 100) / 100;
  const balance = upfront ? 0 : Math.round((total - deposit) * 100) / 100;
  for (const [key, amount] of Object.entries({subtotal, total, deposit, balance})) {
    document.getElementById('q-' + key).innerText = '$' + Number(amount).toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
  }
}
