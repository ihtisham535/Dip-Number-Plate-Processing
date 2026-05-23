import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import multer from 'multer';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env'), override: true });

const app = express();
const port = process.env.PORT || 4000;
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const pythonExecutable = process.env.PYTHON_BIN || 'py';
const pythonScript = path.join(__dirname, 'plateProcessor.py');
const uploadsDir = path.join(__dirname, 'uploads');
const outputsDir = path.join(__dirname, 'outputs');
const mongoHost = process.env.MONGODB_HOST || '127.0.0.1';
const mongoPort = process.env.MONGODB_PORT || '27017';
const mongoDbName = process.env.MONGODB_DB_NAME || 'number_plate_processor';
const mongoUri = process.env.MONGODB_URI || `mongodb://${mongoHost}:${mongoPort}/${mongoDbName}`;
const mongoClient = new MongoClient(mongoUri);
let scansCollection;

fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(outputsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    callback(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({ storage });

async function persistScan(record) {
  const payload = {
    ...record,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  const result = await scansCollection.insertOne(payload);
  return {
    id: result.insertedId.toString(),
    ...record,
    createdAt: payload.createdAt.toISOString()
  };
}

async function listScans() {
  return scansCollection.find().sort({ createdAt: -1 }).limit(20).toArray();
}

function runPythonProcessor(inputPath, action) {
  return new Promise((resolve, reject) => {
    const args = [
      '-3.11',
      pythonScript,
      '--input',
      inputPath,
      '--action',
      action,
      '--output-dir',
      outputsDir
    ];

    const child = spawn(pythonExecutable, args, {
      cwd: __dirname,
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8'
      }
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', data => {
      stdout += data.toString();
    });

    child.stderr.on('data', data => {
      stderr += data.toString();
    });

    child.on('error', reject);

    child.on('close', code => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || `Python processor failed with exit code ${code}`));
        return;
      }

      try {
        resolve(JSON.parse(stdout.trim()));
      } catch (error) {
        reject(new Error(`Unable to parse processor output: ${stdout}\n${error.message}`));
      }
    });
  });
}

app.use(cors({ origin: frontendOrigin }));
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));
app.use('/outputs', express.static(outputsDir));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/scans', async (_req, res) => {
  try {
    const scans = await listScans();
    res.json(scans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/process', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'Image is required.' });
      return;
    }

    const action = req.body.action === 'blur' ? 'blur' : 'extract';
    const uploadedUrl = `/uploads/${req.file.filename}`;
    const result = await runPythonProcessor(req.file.path, action);

    const record = await persistScan({
      originalName: req.file.originalname,
      uploadedPath: req.file.path,
      uploadedUrl,
      processedPath: result.processed_path,
      processedUrl: result.processed_url,
      action,
      plateText: result.plate_text || '',
      detected: Boolean(result.detected),
      notes: result.notes || ''
    });

    res.json({
      id: record.id,
      action: record.action,
      plateText: record.plateText,
      detected: record.detected,
      uploadedUrl: record.uploadedUrl,
      processedUrl: record.processedUrl,
      notes: record.notes
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

async function start() {
  await mongoClient.connect();
  scansCollection = mongoClient.db(mongoDbName).collection('scans');
  await scansCollection.createIndex({ createdAt: -1 });

  app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
    console.log(`MongoDB connected to ${mongoHost}:${mongoPort}/${mongoDbName}`);
  });
}

start().catch(error => {
  console.error(error);
  process.exit(1);
});