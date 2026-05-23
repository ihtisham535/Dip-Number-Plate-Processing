# Project Summary: PlateFlow Studio

## 1. Project Overview

PlateFlow Studio is a full-stack number plate processing application. It allows a user to upload an image of a vehicle, then either extract the number plate text using OCR or blur the plate for privacy protection.

The project combines computer vision, OCR, a web UI, and database storage in one workflow. It was built to demonstrate both image processing and a modern web application architecture.

## 2. Main Purpose

The project solves two common tasks:

1. Extract vehicle number plate text from an image.
2. Blur or hide the number plate in the image for privacy.

It also stores processed results in MongoDB so the user can see a history of past scans.

## 3. Key Features

- Image upload with drag-and-drop support.
- Two processing modes: extract plate text and blur plate.
- OCR-based text recognition for plate extraction.
- Number plate masking and blurring for privacy.
- MongoDB persistence for scan history.
- Clean modern frontend UI built with React.
- Node.js backend API for processing and storage.
- Python-based plate detection and OCR worker.

## 4. Technologies Used

### Frontend

- React
- JavaScript
- Vite
- CSS

### Backend

- Node.js
- Express.js
- Multer for file upload handling
- MongoDB native driver for database access
- dotenv for environment variables

### Image Processing and OCR

- Python 3.11
- OpenCV
- NumPy
- pytesseract
- Tesseract OCR engine

### Database

- MongoDB
- MongoDB Compass for viewing saved records

## 5. High-Level Architecture

The app follows a simple client-server-worker structure:

1. The user uploads an image in the React frontend.
2. The frontend sends the file to the Node.js backend.
3. The backend saves the file and calls the Python OCR worker.
4. The Python script detects the plate, extracts text, or blurs the plate.
5. The backend stores the result in MongoDB.
6. The frontend displays the result and recent history.

## 6. Project Workflow

### Extract Mode

1. User selects an image.
2. Backend sends the image to the Python processor.
3. OpenCV detects the likely number plate region.
4. The plate area is perspective-corrected.
5. Tesseract OCR extracts the plate text.
6. The extracted text and image result are returned to the UI.
7. The scan is saved in MongoDB.

### Blur Mode

1. User selects an image.
2. Backend sends the image to the Python processor.
3. OpenCV detects the likely number plate region.
4. The plate area is blurred with Gaussian blur.
5. The processed image is returned to the UI.
6. The scan is saved in MongoDB.

## 7. Main Modules in the Project

### `frontend/src/App.jsx`

This file contains the main React UI. It handles:

- File selection
- Drag-and-drop upload
- Action selection
- Sending the image to the backend
- Showing the result and history

### `frontend/src/styles.css`

This file defines the entire visual design of the app, including layout, cards, buttons, preview areas, and responsive behavior.

### `backend/server.js`

This is the backend API server. It handles:

- Uploading image files
- Running the Python OCR worker
- Saving processed data in MongoDB
- Returning the scan history

### `backend/plateProcessor.py`

This Python script performs the image analysis. It handles:

- Plate detection using contours
- Perspective transformation
- OCR text extraction with Tesseract
- Blur processing for privacy

### `backend/.env`

This file stores runtime configuration such as:

- Port number
- MongoDB connection string
- Python executable path
- Tesseract path

## 8. Folder Structure

```text
project-root/
├── backend/
│   ├── server.js
│   ├── plateProcessor.py
│   ├── .env
│   ├── uploads/
│   └── outputs/
├── frontend/
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── README.md
├── PROJECT_SUMMARY.md
└── package.json
```

## 9. Database Design

The application stores each scan as a document in the `scans` collection.

Typical fields include:

- originalName
- uploadedPath
- uploadedUrl
- processedPath
- processedUrl
- action
- plateText
- detected
- notes
- createdAt
- updatedAt

## 10. Why These Technologies Were Chosen

### React

React was used for a fast, interactive, component-based user interface.

### Node.js and Express

Node.js provides a simple backend for handling uploads, API routes, and database operations.

### Python and OpenCV

Python is a strong choice for image processing and computer vision. OpenCV makes it easier to detect and transform the number plate region.

### Tesseract OCR

Tesseract is used to recognize alphanumeric text from the detected plate area.

### MongoDB

MongoDB stores scan history in a flexible document format and works well for keeping processed image metadata and OCR results.

## 11. Environment and Setup Requirements

- Node.js 18 or newer
- Python 3.11
- MongoDB running locally on `127.0.0.1:27017` or another configured URI
- Tesseract OCR installed at the configured path

## 12. How to Run the Project

1. Install Python dependencies:

```bash
py -3.11 -m pip install opencv-python numpy pytesseract matplotlib
```

2. Install Node dependencies:

```bash
npm install
```

3. Start the app:

```bash
npm run dev
```

4. Open the frontend in the browser at:

```text
http://localhost:5173
```

## 13. How the UI Works

The UI is designed like a small professional dashboard. It includes:

- A branded header
- A dropzone for image upload
- Mode selection buttons
- A result summary panel
- A before-and-after preview section
- A recent scans activity feed

## 14. Important Processing Notes

- The system does not just rename or crop the plate; it uses computer vision to find the likely plate region.
- OCR accuracy depends on image quality, plate clarity, and lighting.
- If plate detection fails, the app returns a safe failure message instead of crashing.

## 15. Limitations

- OCR accuracy may vary for blurred, angled, or low-resolution images.
- Detection may fail if the plate is too small or the image is too noisy.
- Results depend on the availability of Tesseract and the correct environment configuration.

## 16. Possible Future Improvements

- Add user authentication.
- Support bulk image uploads.
- Improve OCR accuracy with better pre-processing.
- Add export to CSV or PDF.
- Add image tagging and advanced history filters.
- Support cloud storage for processed images.

## 17. Good Points to Mention in Slides

If you are making a presentation, you can use these slide points:

1. Problem statement
2. Project objective
3. Technologies used
4. System architecture
5. Workflow diagram
6. UI screenshots
7. Database schema
8. OCR and image processing approach
9. Results and limitations
10. Future scope

## 18. Short Presentation Description

PlateFlow Studio is a full-stack number plate processing system that lets users upload an image, extract plate text, or blur the plate for privacy. It uses React for the UI, Node.js for the API, Python and OpenCV for plate processing, Tesseract for OCR, and MongoDB for storing scan history.
