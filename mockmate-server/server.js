import 'dotenv/config'
import crypto from 'node:crypto'
import { unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import multer from 'multer'
import nodemailer from 'nodemailer'
import WordExtractor from 'word-extractor'

const app = express()
const port = Number(process.env.PORT || 3001)
const verificationCodes = new Map()
const scrypt = promisify(crypto.scrypt)
const isMainModule = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

const mongoUri = process.env.MONGODB_URI
let mongoError = null

// --- MongoDB connection ---
if (mongoUri) {
  mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .then(() => console.log('MongoDB connected'))
    .catch((err) => {
      mongoError = err.message
      console.error('MongoDB connection error:', err.message)
    })
} else {
  mongoError = 'MONGODB_URI is missing.'
  console.warn('MongoDB URI missing. Set MONGODB_URI in .env to enable database persistence.')
}

// --- User schema/model ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  salt: { type: String, required: true },
  hash: { type: String, required: true },
}, { timestamps: true })

const User = mongoose.model('User', userSchema)
const interviewSchema = new mongoose.Schema({
  userEmail: { type: String, required: true, lowercase: true, index: true },
  category: { type: String, required: true },
  answers: { type: [String], default: [] },
  scores: { type: Object, required: true },
  total: { type: Number, required: true },
}, { timestamps: true })
const Interview = mongoose.model('Interview', interviewSchema)

const allowedOrigins = [
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5174',
  'http://localhost:5174',
  'http://127.0.0.1:5175',
  'http://localhost:5175',
]

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }
    callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
}))
app.use(express.json())

const mailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
const transporter = mailConfigured ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE !== 'false',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
}) : null
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

const passwordDigest = async (password, salt = crypto.randomBytes(16).toString('hex')) => ({
  salt,
  hash: (await scrypt(password, salt, 64)).toString('hex'),
})

const passwordsMatch = async (password, account) => {
  const digest = await passwordDigest(password, account.salt)
  return crypto.timingSafeEqual(Buffer.from(digest.hash, 'hex'), Buffer.from(account.hash, 'hex'))
}

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, mailConfigured, dbConnected: mongoose.connection.readyState === 1, mongoConfigured: Boolean(mongoUri), mongoError })
})

app.get('/api/admin/users', async (_request, response) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: 'Database is not connected yet.' })
  }

  try {
    const users = await User.find({}, { name: 1, email: 1, createdAt: 1 }).sort({ createdAt: -1 }).lean()
    const interviews = await Interview.find({}).sort({ createdAt: -1 }).lean()
    return response.json({ users: users.map((user) => {
      const userInterviews = interviews.filter((interview) => interview.userEmail === user.email)
      const latestInterview = userInterviews[0]
      return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      verified: true,
      track: 'Not selected',
      joined: user.createdAt?.toISOString().slice(0, 10) || 'Unknown',
      score: latestInterview ? `${latestInterview.total}%` : '--',
      color: 'violet',
      history: userInterviews.map((interview) => ({
        id: interview._id.toString(),
        category: interview.category,
        date: interview.createdAt?.toISOString().slice(0, 10) || 'Unknown',
        questions: interview.answers.length,
        score: `${interview.total}%`,
      })),
    }}) })
  } catch (error) {
    console.error('Admin users lookup failed:', error.message)
    return response.status(500).json({ message: 'Could not load users.' })
  }
})

app.get('/api/admin/stats', async (_request, response) => {
  if (mongoose.connection.readyState !== 1) return response.status(503).json({ message: 'Database is not connected yet.' })
  try {
    const [userCount, interviews] = await Promise.all([User.countDocuments(), Interview.find({}, { total: 1, createdAt: 1 }).lean()])
    const averageScore = interviews.length
      ? Math.round(interviews.reduce((sum, interview) => sum + interview.total, 0) / interviews.length)
      : 0
    const today = new Date().toISOString().slice(0, 10)
    const activeToday = interviews.filter((interview) => interview.createdAt?.toISOString().slice(0, 10) === today).length
    return response.json({ totalUsers: userCount, interviewsTaken: interviews.length, averageScore, activeToday })
  } catch (error) {
    console.error('Admin stats lookup failed:', error.message)
    return response.status(500).json({ message: 'Could not load dashboard stats.' })
  }
})

app.get('/api/interviews', async (request, response) => {
  if (mongoose.connection.readyState !== 1) return response.status(503).json({ message: 'Database is not connected yet.' })
  try {
    const interviews = await Interview.find({ userEmail: request.query.email?.toLowerCase() }).sort({ createdAt: -1 }).lean()
    return response.json({ interviews: interviews.map((interview) => ({
      id: interview._id.toString(),
      category: interview.category,
      date: interview.createdAt?.toISOString().slice(0, 10) || 'Unknown',
      questions: interview.answers.length,
      score: interview.total,
    })) })
  } catch (error) {
    console.error('Interview history lookup failed:', error.message)
    return response.status(500).json({ message: 'Could not load interview history.' })
  }
})

app.post('/api/interviews', async (request, response) => {
  if (mongoose.connection.readyState !== 1) return response.status(503).json({ message: 'Database is not connected yet.' })
  const { email, category, answers, scores, total } = request.body
  if (!email || !category || !Array.isArray(answers) || !scores || !Number.isFinite(total)) {
    return response.status(400).json({ message: 'Incomplete interview result.' })
  }
  try {
    const interview = await Interview.create({ userEmail: email.toLowerCase(), category, answers, scores, total })
    return response.status(201).json({ id: interview._id.toString() })
  } catch (error) {
    console.error('Interview save failed:', error.message)
    return response.status(500).json({ message: 'Could not save interview result.' })
  }
})

app.post('/api/cv/extract-doc', upload.single('file'), async (request, response) => {
  if (!request.file) return response.status(400).json({ message: 'Choose a DOC file.' })
  const temporaryPath = path.join(os.tmpdir(), `mockmate-${crypto.randomUUID()}.doc`)
  try {
    await writeFile(temporaryPath, request.file.buffer)
    const document = await new WordExtractor().extract(temporaryPath)
    return response.json({ text: document.getBody() })
  } catch (error) {
    console.error('DOC extraction failed:', error.message)
    return response.status(422).json({ message: 'This DOC file could not be read. Please save it as DOCX or PDF and upload again.' })
  } finally {
    await unlink(temporaryPath).catch(() => {})
  }
})

app.post('/api/auth/send-code', async (request, response) => {
  const { email, name, password } = request.body
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return response.status(400).json({ message: 'Enter a valid email address.' })
  }
  if (!name?.trim()) {
    return response.status(400).json({ message: 'Enter your full name.' })
  }
  if (!password || password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return response.status(400).json({ message: 'Password must be 8+ characters with uppercase, lowercase, number, and special character.' })
  }

  const code = crypto.randomInt(100000, 1000000).toString()
  verificationCodes.set(email.toLowerCase(), { code, name: name.trim(), password, expiresAt: Date.now() + 10 * 60 * 1000 })

  if (!mailConfigured) {
    return response.json({
      message: `Demo mode: verification code sent to ${email}. Use code ${code} to complete registration.`,
      demoCode: code,
    })
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: 'Your MockMate verification code',
      text: `Hi ${name || 'there'}, your MockMate verification code is ${code}. It expires in 10 minutes.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:520px"><h2>MockMate email verification</h2><p>Hi ${name || 'there'},</p><p>Use this 6-digit code to finish creating your account:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px 0;color:#4f46e5">${code}</div><p>This code expires in 10 minutes.</p></div>`,
    })
    return response.json({ message: 'Verification code sent.', demoCode: code })
  } catch (error) {
    verificationCodes.delete(email.toLowerCase())
    console.error('Email delivery failed:', error.message)
    return response.status(502).json({ message: 'We could not send the verification email. Check your SMTP settings.' })
  }
})

app.post('/api/auth/verify-code', async (request, response) => {
  const { email, code } = request.body
  const record = verificationCodes.get(email?.toLowerCase())
  if (!record || record.expiresAt < Date.now()) {
    verificationCodes.delete(email?.toLowerCase())
    return response.status(400).json({ message: 'Code expired. Request a new code.' })
  }
  if (record.code !== String(code).trim()) {
    return response.status(400).json({ message: 'Incorrect verification code.' })
  }
  verificationCodes.delete(email.toLowerCase())

  try {
    const account = await passwordDigest(record.password)
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { name: record.name, email: email.toLowerCase(), ...account },
      { upsert: true, returnDocument: 'after' },
    )
    return response.json({ verified: true, user: { name: user.name, email: user.email } })
  } catch (error) {
    console.error('Account creation failed:', error.message)
    return response.status(500).json({ message: 'Could not create your account.' })
  }
})

app.post('/api/auth/login', async (request, response) => {
  const { email, password } = request.body
  try {
    const account = await User.findOne({ email: email?.toLowerCase() })
    if (!account || !(await passwordsMatch(password || '', account))) {
      return response.status(401).json({ message: 'Email is not verified or the password is incorrect.' })
    }
    return response.json({ user: { name: account.name, email: account.email } })
  } catch (error) {
    console.error('Login failed:', error.message)
    return response.status(500).json({ message: 'Something went wrong. Try again.' })
  }
})

if (isMainModule) {
  app.listen(port, () => console.log(`MockMate auth server running on http://127.0.0.1:${port}`))
}

export { app }