/** Every claim on the site carries one of these. Planned is never available. */
export type Status = 'available' | 'in-development' | 'planned';

export const STATUS_LABEL: Record<Status, string> = {
  available: 'Available',
  'in-development': 'In development',
  planned: 'Planned',
};

export const STATUS_VARIANT = {
  available: 'success',
  'in-development': 'info',
  planned: 'outline',
} as const satisfies Record<Status, string>;
