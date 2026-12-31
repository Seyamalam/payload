import { defineSchema } from 'convex/server'

import { payloadTables } from './tables.js'

export default defineSchema(payloadTables)

export { payloadTables }
