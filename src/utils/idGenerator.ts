/**
 * Generates a unique ID using timestamp (base36) + random characters.
 * @returns A unique string ID like "lq2x5f_a8k3m"
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `${timestamp}_${random}`;
}
