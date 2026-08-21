export function collectionTableName(collection: string): string {
  return `payload_${collection.replace(/[^a-zA-Z0-9_]/g, '_')}`
}

export function versionsTableName(collection: string): string {
  return `${collectionTableName(collection)}_v`
}

export function generateId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}

export function nowISO(): string {
  return new Date().toISOString()
}
