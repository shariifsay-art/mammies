export type CompliancePageId =
  | 'contact'
  | 'pricing'
  | 'refund'
  | 'terms'
  | 'privacy'
  | 'about-developer';

export function resolveComplianceRoute(
  pathname: string,
  search = ''
): CompliancePageId | null {
  try {
    const params = new URLSearchParams(search || '');
    const pageParam = (params.get('page') || '').trim().toLowerCase();
    if (
      pageParam === 'contact' ||
      pageParam === 'pricing' ||
      pageParam === 'refund' ||
      pageParam === 'terms' ||
      pageParam === 'privacy' ||
      pageParam === 'about-developer'
    ) {
      return pageParam;
    }
  } catch {
    // Ignore malformed query string
  }

  const normalizedPath = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (normalizedPath === '/contact' || normalizedPath === '/contact-us') return 'contact';
  if (normalizedPath === '/pricing' || normalizedPath === '/plans') return 'pricing';
  if (
    normalizedPath === '/refund' ||
    normalizedPath === '/refund-policy' ||
    normalizedPath === '/return-policy'
  ) {
    return 'refund';
  }
  if (normalizedPath === '/terms' || normalizedPath === '/terms-and-conditions') return 'terms';
  if (normalizedPath === '/privacy' || normalizedPath === '/privacy-policy') return 'privacy';
  if (normalizedPath === '/about-developer' || normalizedPath === '/about-the-developer') {
    return 'about-developer';
  }

  return null;
}
