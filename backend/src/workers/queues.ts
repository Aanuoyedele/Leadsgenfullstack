// Queue names for BullMQ
export const QUEUES = {
  SCRAPE: 'scrape',
  ENRICH: 'enrich',
  EXPORT: 'export',
  BILLING: 'billing',
} as const;

/**
 * Worker settings tuned for Upstash, which bills per Redis command.
 *
 * An idle BullMQ worker blocks on Redis for drainDelay seconds and then asks
 * again, and checks for stalled jobs every stalledInterval ms. With the
 * defaults (5s and 30s) three idle workers send millions of commands a month,
 * over the free quota, even when nobody uses the app. New jobs still start
 * straight away: adding a job wakes the blocked worker.
 */
export const WORKER_OPTIONS = {
  drainDelay: 300, // seconds
  stalledInterval: 5 * 60 * 1000, // ms
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
