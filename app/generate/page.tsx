"use client";

import React, { useState, useEffect, useRef } from "react";
import "./generate.css";

// Interface for questions matching the Graph definitions
interface ExamQuestion {
  id: string;
  type: "SAQ" | "MCQ" | "CODE" | "MATH";
  question: string;
  marks: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  expectedAnswer: string;
  codeStarter?: string;
  options?: string[] | string;
}

export default function GenerateExamPage() {
  // Input fields state
  const [topic, setTopic] = useState("");
  const [totalMarks, setTotalMarks] = useState(50);
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [syllabus, setSyllabus] = useState("");

  // App running state
  const [loading, setLoading] = useState(false);
  const [threadId, setThreadId] = useState("");
  const [examDraft, setExamDraft] = useState<ExamQuestion[]>([]);
  const [totalMarksCompiled, setTotalMarksCompiled] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [approvalStatus, setApprovalStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [includeAnswers, setIncludeAnswers] = useState(true);

  // Tracer Simulation states
  const [activeStage, setActiveStage] = useState<"none" | "manager" | "specialists" | "editor" | "done">("none");
  const [conceptProgress, setConceptProgress] = useState(0);
  const [programmerProgress, setProgrammerProgress] = useState(0);
  const [mathematicianProgress, setMathematicianProgress] = useState(0);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // References for handling timers and simulation state updates
  const logsEndRef = useRef<HTMLDivElement>(null);
  const simulationInterval = useRef<NodeJS.Timeout | null>(null);

  // Scroll terminal logs to bottom automatically
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLogs]);

  const addLog = (msg: string) => {
    setTerminalLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  // Run the simulation steps
  const startSimulation = (apiPromise: Promise<any>) => {
    // Clear previous timers & progress
    if (simulationInterval.current) clearInterval(simulationInterval.current);
    setConceptProgress(0);
    setProgrammerProgress(0);
    setMathematicianProgress(0);
    setTerminalLogs([]);
    setSavedExamId(null);
    setAuthError(null);

    // Stage 1: Manager Routing
    setActiveStage("manager");
    addLog("Manager Agent: Initializing LangGraph workspace...");
    addLog(`Manager Agent: Allocating marks based on 40/35/25 distribution: Concept Writer (${Math.round(totalMarks * 0.4)}m), Programmer (${Math.round(totalMarks * 0.35)}m), Mathematician (${totalMarks - Math.round(totalMarks * 0.4) - Math.round(totalMarks * 0.35)}m).`);
    addLog("Manager Agent: Performing deterministic routing. Activating specialist nodes concurrently.");

    let tick = 0;
    simulationInterval.current = setInterval(() => {
      tick += 100;

      // 1.2 seconds: Transition to specialists
      if (tick === 1200) {
        setActiveStage("specialists");
        addLog("Concept Writer Node: Triggered (building SAQs/MCQs)...");
        addLog("Programmer Node: Triggered (constructing Python script challenges)...");
        addLog("Mathematician Node: Triggered (generating multi-step derivations)...");
      }

      // Specialists progress simulations
      if (tick > 1200 && tick < 4500) {
        setConceptProgress((prev) => Math.min(prev + Math.floor(Math.random() * 8) + 4, 100));
        setProgrammerProgress((prev) => Math.min(prev + Math.floor(Math.random() * 6) + 3, 100));
        setMathematicianProgress((prev) => Math.min(prev + Math.floor(Math.random() * 7) + 4, 100));

        if (tick === 2500) addLog("Programmer Node: Writing test suites & starter scaffold...");
        if (tick === 3200) addLog("Mathematician Node: Solving system of equations equations...");
        if (tick === 4000) addLog("Concept Writer Node: Checking conceptual definitions...");
      }

      // Force completing progress when we reach compiler phase
      if (tick >= 4500 && tick < 4800) {
        setConceptProgress(100);
        setProgrammerProgress(100);
        setMathematicianProgress(100);
      }

      // 4.8 seconds: Transition to editor compiling
      if (tick === 4800) {
        setActiveStage("editor");
        addLog("Editor Node: Collecting specialist outputs...");
        addLog("Editor Node: Reviewing total exam marks and merging question lists...");
        addLog("Editor Node: Balancing difficulties and formatting schemas...");
      }

      // Guard fallback: Keep editor simulating until api completes
    }, 100);

    // Wait for the actual API call to complete
    apiPromise
      .then((data) => {
        // Complete simulation immediately on success
        if (simulationInterval.current) clearInterval(simulationInterval.current);
        setConceptProgress(100);
        setProgrammerProgress(100);
        setMathematicianProgress(100);
        setActiveStage("done");
        
        setThreadId(data.threadId);
        setExamDraft(data.examDraft);
        setTotalMarksCompiled(data.totalMarksCompiled);
        setFeedbackCount(data.feedbackCount);
        setApprovalStatus(data.approvalStatus);

        addLog(`Editor Node: Draft successfully compiled (Actual sum of marks: ${data.totalMarksCompiled}m).`);
        addLog("Orchestration interrupted at compilation checkpoint. Yielding control to Professor.");
        setLoading(false);
      })
      .catch((err) => {
        if (simulationInterval.current) clearInterval(simulationInterval.current);
        setActiveStage("none");
        addLog(`ERROR: Orchestration execution failed. Details: ${err.message || err}`);
        setLoading(false);
      });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setLoading(true);
    
    const apiPromise = fetch("/api/generate-exam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic,
        totalMarks,
        difficulty,
        syllabus,
      }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate exam");
      return data;
    });

    startSimulation(apiPromise);
  };

  const handleFeedbackSubmit = async () => {
    if (!feedback.trim() || !threadId) return;

    setLoading(true);
    setExamDraft([]);
    
    const apiPromise = fetch("/api/resume-exam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        threadId,
        humanFeedback: feedback,
      }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update draft");
      return data;
    });

    // Speedier re-run simulation for feedback loop
    if (simulationInterval.current) clearInterval(simulationInterval.current);
    setActiveStage("manager");
    setConceptProgress(0);
    setProgrammerProgress(0);
    setMathematicianProgress(0);
    setTerminalLogs([]);
    setFeedback("");

    addLog("Manager Agent: Feedback received. Re-routing workflow.");
    addLog(`Human Feedback: "${feedback}"`);
    
    let tick = 0;
    simulationInterval.current = setInterval(() => {
      tick += 100;
      if (tick === 500) {
        setActiveStage("editor");
        addLog("Editor Node: Re-evaluating current questions list with Human Feedback...");
        addLog("Editor Node: Adjusting exam constraints & scaling marks...");
      }
    }, 100);

    apiPromise
      .then((data) => {
        if (simulationInterval.current) clearInterval(simulationInterval.current);
        setActiveStage("done");
        setExamDraft(data.examDraft);
        setTotalMarksCompiled(data.totalMarksCompiled);
        setFeedbackCount(data.feedbackCount);
        setApprovalStatus(data.approvalStatus);
        
        addLog(`Editor Node: Re-draft compiled successfully (Marks: ${data.totalMarksCompiled}m).`);
        addLog("Orchestration interrupted. Yielding control back to Professor.");
        setLoading(false);
      })
      .catch((err) => {
        if (simulationInterval.current) clearInterval(simulationInterval.current);
        setActiveStage("none");
        addLog(`ERROR: Feedback re-generation failed. Details: ${err.message}`);
        setLoading(false);
      });
  };

  const handleApprove = async () => {
    if (!threadId) return;
    setLoading(true);
    setAuthError(null);

    try {
      const res = await fetch("/api/approve-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId }),
      });

      const data = await res.json();
      
      if (res.status === 401) {
        // Return clear session warning
        setAuthError("Unauthorized. Please log in using the credentials to approve exams.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to approve exam");
      }

      setSavedExamId(data.examId);
      setApprovalStatus("APPROVED");
      addLog(`DATABASE: Exam successfully written to DB (ID: ${data.examId}).`);
      addLog("Manager Agent: Graph state status completed cleanly as APPROVED. Workflow terminated.");
    } catch (err: any) {
      addLog(`ERROR: Approval failed. Details: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadAsMarkdown = () => {
    let text = `# ${topic} Exam Draft\n\n`;
    text += `**Difficulty:** ${difficulty}\n`;
    text += `**Total Marks:** ${totalMarksCompiled} / ${totalMarks}\n`;
    if (syllabus) {
      text += `**Syllabus Context:** ${syllabus}\n`;
    }
    text += `\n---\n\n`;

    examDraft.forEach((q, idx) => {
      text += `### Question ${idx + 1} (${q.type} - ${q.marks} Marks)\n`;
      text += `${q.question}\n\n`;

      if (q.type === "MCQ" && q.options) {
        let opts: string[] = [];
        if (Array.isArray(q.options)) {
          opts = q.options;
        } else if (typeof q.options === "string") {
          try {
            opts = JSON.parse(q.options);
          } catch (e) {
            opts = [q.options];
          }
        }
        opts.forEach((opt: string, oIdx: number) => {
          text += `- [ ] ${String.fromCharCode(65 + oIdx)}. ${opt}\n`;
        });
        text += `\n`;
      }

      if (q.type === "CODE" && q.codeStarter) {
        text += `\`\`\`python\n${q.codeStarter}\n\`\`\`\n\n`;
      }

      if (includeAnswers) {
        text += `**Expected Answer:** ${q.expectedAnswer}\n\n`;
      }
      text += `\n`;
    });

    const blob = new Blob([text], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-exam.md`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ padding: "20px" }}>
      <header style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "20px", marginBottom: "40px" }}>
        <h1 className="dashboard-title">Auto-TA</h1>
        <p className="dashboard-subtitle">Multi-Agent Academic Exam Generation Workspace</p>
      </header>

      <div className="generate-container">
        {/* Left Side: Inputs and Status Tracer */}
        <div className="config-panel">
          <div className="card">
            <h3>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="9" y1="9" x2="15" y2="9"></line>
                <line x1="9" y1="13" x2="15" y2="13"></line>
                <line x1="9" y1="17" x2="15" y2="17"></line>
              </svg>
              Configure Generator
            </h3>
            
            <form onSubmit={handleGenerate}>
              <div className="form-group">
                <label className="form-label">Exam Topic</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Dynamic Programming, Object-Oriented Design"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label">Total Marks</label>
                  <input
                    type="number"
                    className="form-input"
                    min="10"
                    max="200"
                    value={totalMarks || ""}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setTotalMarks(isNaN(val) ? 0 : val);
                    }}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Difficulty Level</label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    disabled={loading}
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Syllabus Context (Optional)</label>
                <textarea
                  className="form-textarea"
                  placeholder="Paste textbook outlines, scope, or learning outcomes to direct the questions..."
                  value={syllabus}
                  onChange={(e) => setSyllabus(e.target.value)}
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%" }}
                disabled={loading || !topic}
              >
                {loading ? "Generating exam..." : "Generate Exam Draft"}
              </button>
            </form>
          </div>

          {/* Tracer Status Panel */}
          {activeStage !== "none" && (
            <div className="card" style={{ marginTop: "24px" }}>
              <h3>Agent Status Panel</h3>
              <div className="agent-tracer">
                
                {/* Manager Node */}
                <div className={`agent-node ${activeStage === "manager" ? "active" : ""}`}>
                  <div className={`agent-indicator ${activeStage === "manager" ? "running" : "completed"}`} />
                  <div className="agent-info">
                    <div className="agent-name">Manager Node</div>
                    <div className="agent-description">Dynamic Routing Engine (0 LLM Cost)</div>
                  </div>
                </div>

                {/* Concept Node */}
                <div className={`agent-node ${activeStage === "specialists" ? "active" : ""}`}>
                  <div className={`agent-indicator ${activeStage === "specialists" ? "running" : activeStage === "editor" || activeStage === "done" ? "completed" : "idle"}`} />
                  <div className="agent-info">
                    <div className="agent-name">Concept Writer Agent</div>
                    <div className="agent-description">SAQs & MCQs Generation</div>
                  </div>
                  {activeStage === "specialists" && (
                    <div className="agent-progress-container">
                      <div className="agent-progress-bar" style={{ width: `${conceptProgress}%` }} />
                    </div>
                  )}
                  <div className="agent-status-text">
                    {activeStage === "specialists" ? `${conceptProgress}%` : activeStage === "editor" || activeStage === "done" ? "Done" : "Idle"}
                  </div>
                </div>

                {/* Programmer Node */}
                <div className={`agent-node ${activeStage === "specialists" ? "active" : ""}`}>
                  <div className={`agent-indicator ${activeStage === "specialists" ? "running" : activeStage === "editor" || activeStage === "done" ? "completed" : "idle"}`} />
                  <div className="agent-info">
                    <div className="agent-name">Programmer Agent</div>
                    <div className="agent-description">Coding Challenges & Scaffolds</div>
                  </div>
                  {activeStage === "specialists" && (
                    <div className="agent-progress-container">
                      <div className="agent-progress-bar" style={{ width: `${programmerProgress}%` }} />
                    </div>
                  )}
                  <div className="agent-status-text">
                    {activeStage === "specialists" ? `${programmerProgress}%` : activeStage === "editor" || activeStage === "done" ? "Done" : "Idle"}
                  </div>
                </div>

                {/* Mathematician Node */}
                <div className={`agent-node ${activeStage === "specialists" ? "active" : ""}`}>
                  <div className={`agent-indicator ${activeStage === "specialists" ? "running" : activeStage === "editor" || activeStage === "done" ? "completed" : "idle"}`} />
                  <div className="agent-info">
                    <div className="agent-name">Mathematician Agent</div>
                    <div className="agent-description">Numerical System Questions</div>
                  </div>
                  {activeStage === "specialists" && (
                    <div className="agent-progress-container">
                      <div className="agent-progress-bar" style={{ width: `${mathematicianProgress}%` }} />
                    </div>
                  )}
                  <div className="agent-status-text">
                    {activeStage === "specialists" ? `${mathematicianProgress}%` : activeStage === "editor" || activeStage === "done" ? "Done" : "Idle"}
                  </div>
                </div>

                {/* Editor Node */}
                <div className={`agent-node ${activeStage === "editor" ? "active" : ""}`}>
                  <div className={`agent-indicator ${activeStage === "editor" ? "compiling" : activeStage === "done" ? "completed" : "idle"}`} />
                  <div className="agent-info">
                    <div className="agent-name">Editor Agent</div>
                    <div className="agent-description">Compiler & Merging (GEMINI-2.5-FLASH)</div>
                  </div>
                </div>

              </div>

              {/* Logs output */}
              <div className="status-log">
                {terminalLogs.map((log, idx) => (
                  <div className="status-log-line" key={idx}>{log}</div>
                ))}
                <div ref={logsEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Compiled Exam Review */}
        <div className="preview-panel">
          <div className="card" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <h3>Exam Review Panel</h3>

            {examDraft.length === 0 && !loading && (
              <div className="preview-empty-state">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>No draft generated. Run the generator to inspect compiled exams.</p>
              </div>
            )}

            {loading && examDraft.length === 0 && (
              <div className="preview-empty-state shimmer-bg">
                <p style={{ animation: "pulse-ring 1.5s infinite" }}>Running Exam Generation Pipeline...</p>
              </div>
            )}

            {examDraft.length > 0 && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <div className="exam-header-meta">
                  <div>
                    <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Compiled Exam Draft</h2>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Thread ID: {threadId}</p>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <span className="badge badge-info">Marks: {totalMarksCompiled} / {totalMarks}</span>
                    <span className={`badge ${approvalStatus === "APPROVED" ? "badge-success" : "badge-warning"}`}>
                      {approvalStatus}
                    </span>
                  </div>
                </div>

                {/* Export Action Controls */}
                <div className="export-actions-container">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={includeAnswers}
                      onChange={(e) => setIncludeAnswers(e.target.checked)}
                    />
                    Include Answer Key (Expected Answers)
                  </label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={downloadAsMarkdown} className="btn btn-secondary btn-sm" style={{ padding: "6px 12px", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "6px" }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      Download Text (.md)
                    </button>
                    <button onClick={handlePrint} className="btn btn-secondary btn-sm" style={{ padding: "6px 12px", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "6px" }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9V2h12v7"></path>
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                        <rect x="6" y="14" width="12" height="8"></rect>
                      </svg>
                      Print / Save PDF
                    </button>
                  </div>
                </div>

                {/* Displaying Saved Exam Success */}
                {savedExamId && (
                  <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid var(--accent-emerald)", borderRadius: "8px", padding: "16px", marginBottom: "20px", color: "#34d399" }}>
                    <strong>Exam Approved Successfully!</strong>
                    <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>Written to database under ID: <code>{savedExamId}</code>. Graph workflow has terminated.</p>
                  </div>
                )}

                {/* Displaying NextAuth Authorization Warnings */}
                {authError && (
                  <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid #ef4444", borderRadius: "8px", padding: "16px", marginBottom: "20px", color: "#f87171" }}>
                    <strong>Authorization Required</strong>
                    <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>{authError}</p>
                    <a href="/login" className="btn btn-secondary" style={{ marginTop: "10px", padding: "6px 12px", fontSize: "0.85rem" }}>
                      Go to Login
                    </a>
                  </div>
                )}

                <div className="questions-container">
                  {examDraft.map((q, idx) => (
                    <div className="question-item" key={`${q.id || "q"}-${idx}`}>
                      <div className="question-item-header">
                        <span className="question-type-badge">{q.type}</span>
                        <span className="question-marks">{q.marks} Marks</span>
                      </div>
                      <div className="question-text">{idx + 1}. {q.question}</div>
                      
                      {q.type === "MCQ" && Array.isArray(q.options) && (
                        <div style={{ margin: "10px 0 10px 20px" }}>
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "4px" }}>
                              <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt}
                            </div>
                          ))}
                        </div>
                      )}

                      {q.type === "CODE" && q.codeStarter && (
                        <pre className="question-starter-code">
                          <code>{q.codeStarter}</code>
                        </pre>
                      )}

                      {includeAnswers && (
                        <div className="question-details">
                          <strong>Expected Answer:</strong> {q.expectedAnswer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Feedback loop area */}
                {approvalStatus !== "APPROVED" && (
                  <div className="feedback-container">
                    <label className="form-label">Review Feedback</label>
                    <textarea
                      className="form-input"
                      placeholder="e.g. Reduce the math section difficulty, add one more Python loop question..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      disabled={loading || feedbackCount >= 3}
                    />
                    <div className="feedback-counter">
                      Feedback iterations: {feedbackCount}/3
                    </div>

                    <div className="feedback-actions">
                      <button
                        onClick={handleFeedbackSubmit}
                        className="btn btn-secondary"
                        disabled={loading || !feedback.trim() || feedbackCount >= 3}
                      >
                        Submit Feedback
                      </button>
                      <button
                        onClick={handleApprove}
                        className="btn btn-success"
                        disabled={loading}
                      >
                        Approve & Save
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
