# PlateFlow Studio

Structured number-plate extraction and blur app with a React frontend, Node.js backend, Python OCR worker, and MongoDB storage.

## What you need

Before running the project, make sure these are installed on your system:

1. Node.js 18 or newer.
2. Python 3.11.
3. MongoDB Community Server or a reachable MongoDB instance on `127.0.0.1:27017`.
4. MongoDB Compass if you want to inspect the saved data.
5. Tesseract OCR installed at `C:\Program Files\Tesseract-OCR\tesseract.exe`.

## Project Layout

- `frontend/` contains the React UI.
- `backend/` contains the API server and Python OCR worker.
- `backend/.env` contains the runtime settings.

## Step-by-Step Setup

### 1. Open the project folder

Open this folder in VS Code or your terminal:

```bash
c:\Users\dell\Desktop\dip\dip
```

### 2. Check the backend environment file

Open [backend/.env](backend/.env) and confirm these values:

```dotenv
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173
PYTHON_BIN=py
USE_MONGODB=true
MONGODB_HOST=127.0.0.1
MONGODB_PORT=27017
MONGODB_DB_NAME=number_plate_processor
MONGODB_URI=mongodb://127.0.0.1:27017/number_plate_processor
TESSERACT_PATH=C:\Program Files\Tesseract-OCR\tesseract.exe
```

If your MongoDB server is on a different host or port, update `MONGODB_HOST`, `MONGODB_PORT`, and `MONGODB_URI`.

### 3. Make sure MongoDB is running

Start the MongoDB service or run your local MongoDB server so it accepts connections on `127.0.0.1:27017`.

If you are using MongoDB Compass, connect it to:

```text
mongodb://127.0.0.1:27017
```

Then open the `number_plate_processor` database and the `scans` collection.

### 4. Install Python dependencies

The OCR worker needs these Python packages:

```bash
py -3.11 -m pip install opencv-python numpy pytesseract matplotlib
```

If `py` is not available, use your Python 3.11 executable instead.

### 5. Install Node dependencies

From the project root, install the Node packages:

```bash
npm install
```

### 6. Start the app

Run both the backend and frontend together:

```bash
npm run dev
```

This starts:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

## How to Use

1. Open `http://localhost:5173` in your browser.
2. Choose either `Extract plate text` or `Blur plate`.
3. Upload an image.
4. Click `Run analysis`.
5. The result and history should appear in the UI.
6. The saved records will also be written to MongoDB in the `number_plate_processor.scans` collection.

## Verify MongoDB Data

After processing an image, you can verify the saved data in two ways:

1. In the app, the latest history section should update.
2. In MongoDB Compass, open `number_plate_processor > scans` and refresh the collection.

## Useful Commands

```bash
npm run dev
npm run build
npm run start
```

## Troubleshooting

### MongoDB shows no data

- Confirm MongoDB is running on `127.0.0.1:27017`.
- Confirm `backend/.env` has `USE_MONGODB=true`.
- Confirm Compass is connected to the same MongoDB URI as the backend.
- Refresh the `scans` collection in Compass after running a new upload.

### OCR does not work

- Confirm Tesseract is installed at `C:\Program Files\Tesseract-OCR\tesseract.exe`.
- Check `backend/.env` and update `TESSERACT_PATH` if needed.
- Reinstall the Python packages with the command above.

### Frontend does not load

- Make sure `npm run dev` is still running.
- Check that port `5173` is free.

### Backend does not start

- Make sure port `4000` is free.
- Make sure MongoDB is reachable.
- If needed, stop any old Node process using port `4000` and restart the app.
=======

