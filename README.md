# 🎓 Auto-TA: Multi-Agent Academic Exam Generation Workspace

[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph-0.2-blue?style=for-the-badge&logo=langchain)](https://github.com/langchain-ai/langgraphjs)
[![Prisma](https://img.shields.io/badge/Prisma-6.1-blueviolet?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Gemini](https://img.shields.io/badge/Google-Gemini--API-orange?style=for-the-badge&logo=google)](https://deepmind.google/technologies/gemini/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)

Auto-TA is an advanced, multi-agent academic workstation designed to automate the process of creating high-quality, balanced exam papers. Built with Next.js 15, LangGraph, and Google's Gemini LLMs, it models the collaborative workflow of university teaching assistants and professors.

---

## 🏗️ Multi-Agent Architecture

The generation workflow is modeled as a state graph using **LangGraph**. The task is delegated to specific specialist agents, compiled, reviewed, and approved via human-in-the-loop validation.

```mermaid
graph TD
    A[Professor / Input Panel] -->|1. Topic, Difficulty, Marks| B(Manager Node)
    
    B -->|2. Deterministic Routing| C[Concept Writer Agent]
    B -->|2. Deterministic Routing| D[Programmer Agent]
    B -->|2. Deterministic Routing| E[Mathematician Agent]
    
    C -->|3. SAQs & MCQs| F(Editor Agent)
    D -->|3. Code Challenges| F
    E -->|3. Math Derivations| F
    
    F -->|4. Balances Marks & Schema| G{Feedback Checkpoint}
    G -->|Professor Feedbacks < 3| H[Human Feedback Loop]
    H -->|Re-route inputs| F
    
    G -->|Approved & Authenticated| I[Save to Database]
    G -->|Reject / Exit| J[Terminate Graph]
```

### 🤖 Meet the Agents
*   **Manager Agent (Routing Engine):** Reviews input parameters, determines required question domains (MCQs, code starters, math equations), and routes tasks dynamically with zero LLM overhead.
*   **Concept Writer Agent:** Synthesizes clear Short Answer Questions (SAQs) and Multiple Choice Questions (MCQs) mapped to specified topics.
*   **Programmer Agent:** Constructs realistic code challenges complete with Python syntax snippets, starter scaffolding, and expected test targets.
*   **Mathematician Agent:** Formulates numerical questions and step-by-step mathematical derivations.
*   **Editor Agent:** Acts as the compiler and quality control. Merges specialist outputs, balances target marks, regulates difficulty metrics, and structures the final schema using Gemini.

---

## ✨ Features

*   **🔧 Dynamic Configuration Panel:** Customize exam topics, difficulty configurations (`EASY`, `MEDIUM`, `HARD`), target marks (10–200), and custom syllabus details.
*   **⚡ Live Agent Status Tracer:** Observe specialist agents as they collaborate, write questions, and review schemas in real-time.
*   **📝 Interactive Review Panel:** Examine drafts before final saving, see total mark alignments, and toggle the **Answer Key (Expected Answers)** display.
*   **🔄 Professor-in-the-Loop Feedback:** Reject, adjust, or request modifications (up to 3 feedback iterations) to refine the exam.
*   **💾 Secure DB Persistence:** Authenticate as a professor and write approved exam sheets directly to SQLite using **Prisma**.
*   **📄 Export Options**:
    *   **Download Text (.md):** Export the full exam sheet as an structured, offline-ready Markdown document.
    *   **Print / Save PDF:** Beautiful print-ready stylesheets configured to save/print pristine student exam sheets (or teacher keys) in one click.

---

## 🛠️ Getting Started

### Prerequisites
*   Node.js (v18.x or later)
*   npm or yarn
*   A Gemini API Key (from Google AI Studio)

### 1. Installation
Clone the repository and install the dependencies:
```bash
git clone https://github.com/kumarjay-27/TA_AgentWeb.git
cd TA_AgentWeb
npm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory (or copy `.env` from template) and supply the necessary keys:
```env
NEXTAUTH_SECRET="auto-ta-secret-key-12345"
NEXTAUTH_URL="http://localhost:3000"

# Gemini API Key (Required for LangGraph Specialist Agents)
GOOGLE_API_KEY="YOUR_GEMINI_API_KEY_HERE"
```

### 3. Database Initialization
This project uses SQLite for convenience. Run Prisma migrations and seed the default user:
```bash
# Apply database migrations
npx prisma migrate dev --name init

# Seed the default Professor user
npx prisma db seed
```

### 4. Running the App Locally
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to inspect the application.

---

## 🔑 Default Credentials

For testing the session approval flow, log in with the default seeded account:
*   **Email:** `prof@university.edu`
*   **Password:** `password123`

---

## 📜 Technology Stack

*   **Frontend & Server API:** Next.js 15 (React 19, TypeScript)
*   **Database ORM:** Prisma v6
*   **Agentic Framework:** `@langchain/langgraph` & `@langchain/google-genai`
*   **Authentication:** NextAuth.js
*   **Styling:** Custom Modular CSS Variables
