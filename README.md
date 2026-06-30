# SymptomSense Symptoms Checker

SymptomSense is a modern, empathetic healthcare awareness tool built on the MERN stack (MongoDB, Express, React, Node.js). It enables users to input their symptoms in plain natural language, select a translation target, and receive an AI-generated clinical analysis containing possible conditions, likelihood metrics, severity indicators, home comfort remedies, seek-doctor thresholds, and downloadable PDF reports.

The application features a unique **Dual Fallback System**, allowing the entire platform to function offline or without paid keys by routing database operations to local JSON files and symptom queries to a keyword analyzer.

---

## 🏗️ Architecture & Workflow

```mermaid
graph TD
    User([User]) -->|Inputs Symptoms / Speech| FE[React Frontend - Vite & Tailwind]
    FE -->|API Call with JWT| BE[Express Backend - Node]
    BE -->|1. Validate Token| Auth[Auth Middleware]
    Auth -->|2. Check Endpoint Limit| Limiter[Rate Limiter - 30 req/15min]
    Limiter -->|3. Route Request| Route{Router}
    
    Route -->|POST /api/analyze| RouteAnalyze[Analyze Route]
    RouteAnalyze -->|Has Anthropic API Key?| KeyCheck{API Key Check}
    KeyCheck -->|Yes| Claude[Claude 3.5 Sonnet API]
    KeyCheck -->|No / Error| KeywordFallback[Local Keyword Fallback Engine]
    
    Route -->|POST /api/chat| RouteChat[Chat Route]
    RouteChat -->|Has Anthropic API Key?| ChatKeyCheck{API Key Check}
    ChatKeyCheck -->|Yes| ClaudeChat[Claude Chat API]
    ChatKeyCheck -->|No / Error| OfflineChat[Offline Pre-programmed Chat Engine]

    Claude --> DBCheck{MONGO_URI Present?}
    KeywordFallback --> DBCheck
    
    DBCheck -->|Yes| MongoDB[(MongoDB Atlas)]
    DBCheck -->|No / Error| FallbackJSON[(Local fallback.json File)]
    
    Route -->|Report| PDFGen[PDFKit Document Generator]
    PDFGen -->|Stream PDF File| Download[Download PDF Report]
```

---

## 🌟 Key Features

1. **AI-Powered Symptom Checking**: Natural language symptom analysis using Claude 3.5 Sonnet with automated retry prompting to ensure consistent schema compliance.
2. **Interactive Clarifying Chat**: Compassionate, conversational chatbot allowing multi-turn clarifying questions and contextual health recommendations.
3. **Dual Fallback Core**:
   * **Database Fallback**: Automatically redirects read/write actions to a structured `backend/data/fallback.json` local file if MongoDB is unavailable or unconfigured.
   * **AI Analysis Fallback**: Automatically parses and matches symptom text keywords to mock clinical analyses if Anthropic API keys are absent or fail.
4. **Multilingual Translation**: Responses are translated dynamically into the user's selected language (e.g., English, Telugu, Hindi, Spanish) via contextual prompt engineering.
5. **Aesthetic Dashboard & Navigation**: High-fidelity UI using dark mode styling, Outfit typography, glowing glassmorphic elements, custom scrollbars, and Framer Motion animations.
6. **PDF Generation**: Generates high-quality A4 clinical reports containing patient context, symptom summaries, severity alerts (color-coded), and disclaimer sections using `pdfkit`.
7. **Speech Recognition Integration**: Leverages the browser's Web Speech API to provide hands-free voice transcription input.
8. **Rate Limiting Protection**: Imposes `express-rate-limit` guards (max 30 requests/15 mins per IP) on all heavy AI endpoint routes.

---

## 📁 Repository Structure

```text
symptoms-sense/
├── README.md                  # This documentation file
├── out.txt                    # Backend health check record
└── symptomsense/
    ├── README.md              # Project root documentation copy
    ├── backend/
    │   ├── data/              # Fallback file-based database store
    │   │   └── fallback.json  
    │   ├── middleware/        # Authentication and guards (JWT)
    │   ├── models/            # Mongoose Schemas (User, UserReport)
    │   ├── routes/            # REST API Endpoint Routers (auth, analyze, chat, history, report)
    │   ├── db.js              # Database router (MongoDB <-> fallback.json switcher)
    │   ├── server.js          # Express entrypoint and server runner
    │   ├── seed.js            # Offline database seeder script
    │   └── package.json       # Backend dependency definitions
    └── frontend/
        ├── public/            # Static assets
        ├── src/
        │   ├── components/    # Layout modules (Auth, Dashboard, History, SymptomChecker, etc.)
        │   ├── context/       # React Context Providers (AuthContext)
        │   ├── utils/         # Frontend API clients and helpers
        │   ├── App.jsx        # Routing configuration
        │   ├── index.css      # Core Tailwind CSS file
        │   └── main.jsx       # React DOM entrypoint
        ├── tailwind.config.js # Tailwind theme extensions
        ├── vite.config.js     # React-Vite compilation definitions
        └── package.json       # Frontend dependency definitions
```

---

## ⚙️ Environment Variables

### Backend Configuration (`symptomsense/backend/.env`)

Create a `.env` file under the `backend` folder with the following variables:

```properties
PORT=5000
HOST=127.0.0.1
MONGO_URI=mongodb+srv://your_username:your_password@cluster0.mongodb.net/symptomsense
ANTHROPIC_API_KEY=your_anthropic_api_key_here
JWT_SECRET=super_secret_symptomsense_jwt_key
```
> [!NOTE]
> If `MONGO_URI` is left blank, the server will switch to **database fallback mode** and store information in `backend/data/fallback.json`.
> If `ANTHROPIC_API_KEY` is omitted, the server will switch to **local fallback mode** using pre-configured keyword matching patterns.

### Frontend Configuration (`symptomsense/frontend/.env`)

Create a `.env` file under the `frontend` folder:

```properties
VITE_API_URL=http://127.0.0.1:5000
```

---

## 🚀 Setup & Installation

### Prerequisite
Ensure you have [Node.js](https://nodejs.org/) installed (v16.0.0 or higher recommended).

### Step 1: Run the Backend Service

1. Open your terminal and navigate to the backend folder:
   ```bash
   cd symptomsense/backend
   ```
2. Install node dependencies:
   ```bash
   npm install
   ```
3. Initialize configuration:
   * Copy the example file: `cp .env.example .env` (or configure a `.env` manually).
4. (Optional) Run the local seeder:
   ```bash
   npm run seed
   ```
5. Launch the backend server:
   ```bash
   npm run dev
   ```
   *The server starts by default on `http://127.0.0.1:5000`. If port 5000 is occupied, it automatically falls back to port 5001.*

---

### Step 2: Run the Frontend Application

1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd symptomsense/frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch the development server:
   ```bash
   npm run dev
   ```
   *The React SPA client runs by default on `http://localhost:3000` (controlled via `vite.config.js`).*

---

## 🔌 API Documentation

All request payloads require a JWT Bearer header if authenticated:
`Authorization: Bearer <your_jwt_token>`

### 1. Authentication Routes

* **POST** `/api/auth/register`
  * Registers a new account.
  * **Payload**:
    ```json
    {
      "name": "John Doe",
      "email": "john@example.com",
      "password": "password123",
      "age": 32,
      "gender": "male"
    }
    ```
  * **Response**: Returns the JWT token along with sanitized user details.

* **POST** `/api/auth/login`
  * Validates credentials and returns session token.
  * **Payload**:
    ```json
    {
      "email": "john@example.com",
      "password": "password123"
    }
    ```

---

### 2. Diagnosis & Chat Routes

* **POST** `/api/analyze` *(Requires JWT Auth & Subject to Rate Limit)*
  * Submits symptoms and receives structural analysis.
  * **Payload**:
    ```json
    {
      "symptoms": "I have severe chest pain that radiates to my left arm",
      "language": "English",
      "age": 32,
      "gender": "male"
    }
    ```
  * **Response**:
    ```json
    {
      "success": true,
      "reportId": "d3b07384-d113-4a1e-8b6a-72efde0c2c1a",
      "usedFallback": false,
      "aiResult": {
        "possibleConditions": [
          {
            "name": "Angina or Suspected Cardiac Event",
            "likelihood": "high",
            "description": "Reduced blood flow to the heart muscle..."
          }
        ],
        "severity": "emergency",
        "precautions": ["Stop all physical activity", "Loosen tight clothing"],
        "seekDoctorIf": ["Pain radiates to your left arm or jaw"],
        "homeRemedies": ["Rest quietly", "Call emergency services"],
        "disclaimer": "This is a preliminary analysis..."
      }
    }
    ```

* **POST** `/api/chat` *(Requires JWT Auth & Subject to Rate Limit)*
  * Multi-turn chat assistant.
  * **Payload**:
    ```json
    {
      "messages": [
        { "role": "user", "content": "I feel a burning sensation in my stomach." },
        { "role": "assistant", "content": "It could be acid reflux..." },
        { "role": "user", "content": "What foods should I avoid?" }
      ],
      "language": "English",
      "age": 32,
      "gender": "male"
    }
    ```

---

### 3. History & Reports

* **GET** `/api/history`
  * Returns user's historic diagnoses. Supports filters `?severity=emergency`, sorting `?sort=oldest` or `?sort=newest` (default), and pagination limits.
* **DELETE** `/api/history/:reportId`
  * Deletes a record from the database.
* **GET** `/api/report/pdf/:reportId`
  * Generates and returns a downloadable binary stream of a styled PDF report.

---

## ⚕️ Safety Disclaimer

SymptomSense is a educational health-awareness concept system and **does not constitute professional medical advice, clinical diagnosis, or treatment plans**. Users should always consult a licensed doctor or emergency services for persistent or severe physical symptoms.

---

## 📄 License
This project is open-source. Feel free to modify and adapt it for learning or demonstration purposes.
