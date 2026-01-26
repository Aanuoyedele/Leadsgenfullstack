// Queue names for BullMQ
export const QUEUES = {
  SCRAPE: 'scrape',
  ENRICH: 'enrich',
  EXPORT: 'export',
  BILLING: 'billing',
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
