export const VALID_TAB_IDS = [
  'painel',
  'vacinas',
  'postos',
  'guia',
  'alertas',
  'nowcasting',
  'patentes'
] as const;

export type AppTabId = (typeof VALID_TAB_IDS)[number];

export interface AppUrlState {
  tab: AppTabId;
  uf: string | null;
  section: string | null;
}

const VALID_TAB_SET = new Set<string>(VALID_TAB_IDS);

export function parseAppUrlState(search: string, hash: string = ''): AppUrlState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawTab = (params.get('tab') || '').trim().toLowerCase();
  const tab: AppTabId = VALID_TAB_SET.has(rawTab) ? (rawTab as AppTabId) : 'painel';

  const rawUf = (params.get('uf') || '').trim().toUpperCase();
  const uf = /^[A-Z]{2}$/.test(rawUf) ? rawUf : null;

  const cleanHash = hash.replace(/^#/, '').trim();
  const section = cleanHash.length > 0 ? cleanHash : null;

  return { tab, uf, section };
}

export function buildAppUrl(
  basePathname: string,
  tab: string,
  uf: string | null,
  section?: string | null
): string {
  const params = new URLSearchParams();
  if (tab && tab !== 'painel') {
    params.set('tab', tab);
  } else if (uf || section) {
    params.set('tab', 'painel');
  }
  if (uf) {
    params.set('uf', uf);
  }
  const qs = params.toString();
  const hashPart = section ? `#${section}` : '';
  return `${basePathname}${qs ? `?${qs}` : ''}${hashPart}`;
}
