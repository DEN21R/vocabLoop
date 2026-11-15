import app from '../server/src/app.js'
import { connectDB } from '../server/src/config/db.js'

export default async function handler(req, res) {
  try {
    req.url = req.url.replace(/^\/api(?=\/|$)/, '') || '/'
    // Speech does not need MongoDB (and must also work during a DB outage).
    if (!/^\/tts\/?(?:\?|$)/.test(req.url)) await connectDB()

    return app(req, res)
  } catch (error) {
    console.error('MongoDB connection failed:', error)
    return res.status(500).json({ error: 'Database connection failed' })
  }
}
