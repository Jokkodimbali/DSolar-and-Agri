/** La synchronisation de D-Solar ERP publie des codes (panel, battery, inverter, kit). */
const LABELS: Record<string, [string, string]> = {
  panel: ['Panneau', 'Panneaux'],
  battery: ['Batterie', 'Batteries'],
  inverter: ['Onduleur', 'Onduleurs'],
  kit: ['Kit', 'Kits'],
};

export const categoryLabel = (value?: string | null, plural = false): string =>
  LABELS[value?.trim().toLowerCase() ?? '']?.[plural ? 1 : 0] ?? value ?? '—';
