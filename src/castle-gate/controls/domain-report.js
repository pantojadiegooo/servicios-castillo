// DOM-03 through DOM-07 share the same score floor and veto rule.
export function domainReport(domainId, domainName, score, findings, summary) {
  const gateBreakersActive = findings.filter(f => f.isGateBreaker).length;
  return {
    domainId,
    domainName,
    score: Math.max(0, score),
    status: gateBreakersActive === 0 && score >= 70 ? 'PASS' : 'FAIL',
    gateBreakersActive,
    findings,
    summary: { ...summary, issuesCount: findings.length }
  };
}
