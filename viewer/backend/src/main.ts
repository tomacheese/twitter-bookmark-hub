import path from 'node:path'
import { serve } from '@hono/node-server'
import { openDatabase } from './infra/database'
import { createServer } from './server'
import { Logger } from '@book000/node-utils'

const logger = Logger.configure('main')

const DATA_DIR = process.env.DATA_DIR ?? '/data'
const PORT = Number(process.env.VIEWER_PORT ?? '3000')

const dbPath = path.join(DATA_DIR, 'db.sqlite')
logger.info(`Opening database: ${dbPath}`)

const db = openDatabase(dbPath)
const app = createServer(db)

serve({ fetch: app.fetch, port: PORT }, () => {
  logger.info(`Server listening on port ${PORT}`)
})

// PID 1 の node は SIGTERM のハンドラが無いと終了しないため、DB を閉じて終了する
const shutdown = () => {
  logger.info('Shutting down...')
  try {
    db.close()
  } finally {
    // eslint-disable-next-line unicorn/no-process-exit
    process.exit(0)
  }
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
