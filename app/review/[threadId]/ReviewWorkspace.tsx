"use client";

import React, { useState } from "react";
import "../../globals.css";
import "../../generate/generate.css";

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

interface ReviewWorkspaceProps {
  threadId: string;
  initialValues: {
    topic: string;
    totalMarks: number;
    difficulty: string;
    syllabus: string;
    examDraft: ExamQuestion[];
    totalMarksCompiled: number;
    approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
    feedbackCount: number;
  };
}

export default function ReviewWorkspace({ threadId, initialValues }: ReviewWorkspaceProps) {
  const [examDraft, setExamDraft] = useState<ExamQuestion[]>(initialValues.examDraft);
  const [totalMarksCompiled, setTotalMarksCompiled] = useState(initialValues.totalMarksCompiled);
  const [approvalStatus, setApprovalStatus] = useState(initialValues.approvalStatus);
  const [feedbackCount, setFeedbackCount] = useState(initialValues.feedbackCount);

  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>(["Review mode initialized."]);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, msg]);
  };

  // Calculate marks distribution
  let conceptMarks = 0;
  let codeMarks = 0;
  let mathMarks = 0;

  examDraft.forEach((q) => {
    if (q.type === "SAQ" || q.type === "MCQ") {
      conceptMarks += Number(q.marks) || 0;
    } else if (q.type === "CODE") {
      codeMarks += Number(q.marks) || 0;
    } else if (q.type === "MATH") {
      mathMarks += Number(q.marks) || 0;
    }
  });

  const totalSum = conceptMarks + codeMarks + mathMarks;
  const getPercent = (val: number) => {
    if (totalSum === 0) return 0;
    return Math.round((val / totalSum) * 100);
  };

  const handleRequestRevision = async () => {
    if (!feedback.trim() || feedbackCount >= 3) return;

    setLoading(true);
    setAuthError(null);
    addLog(`Submitting feedback: "${feedback}"`);

    try {
      const res = await fetch("/api/resume-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          humanFeedback: feedback,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit revision");

      setExamDraft(data.examDraft);
      setTotalMarksCompiled(data.totalMarksCompiled);
      setFeedbackCount(data.feedbackCount);
      setApprovalStatus(data.approvalStatus);
      setFeedback("");
      addLog(`Revision cycle ${data.feedbackCount} completed.`);
    } catch (err: any) {
      addLog(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAndSave = async () => {
    setLoading(true);
    setAuthError(null);
    addLog("Sending approval request...");

    try {
      const res = await fetch("/api/approve-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setAuthError("Unauthorized. Please log in using the credentials to approve and save exams.");
        addLog("Authentication check failed.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to approve exam");
      }

      setSavedExamId(data.examId);
      setApprovalStatus("APPROVED");
      addLog(`Exam successfully saved in database (ID: ${data.examId}). Workflow complete.`);
    } catch (err: any) {
      addLog(`Error during saving: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1400px", margin: "0 auto" }}>
      {/* Header */}
      <header style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "20px", marginBottom: "30px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="dashboard-title" style={{ fontSize: "2rem" }}>Exam Quality Assurance</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
            Topic: <strong>{initialValues.topic}</strong> | Target Marks: {initialValues.totalMarks} | Difficulty: {initialValues.difficulty}
          </p>
        </div>
        <div>
          <a href="/generate" className="btn btn-secondary" style={{ padding: "8px 16px", fontSize: "0.9rem" }}>
            ← Back to Generator
          </a>
        </div>
      </header>

      {/* Split workspace */}
      <div className="generate-container" style={{ gridTemplateColumns: "1.7fr 1.3fr" }}>
        {/* Left Side: Question List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card">
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Compiled Questions ({examDraft.length})</span>
              <span className="badge badge-info">Current Sum: {totalMarksCompiled}m</span>
            </h3>

            {savedExamId && (
              <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid var(--accent-emerald)", borderRadius: "8px", padding: "16px", marginBottom: "20px", color: "#34d399" }}>
                <strong>Exam Approved Successfully!</strong>
                <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>Written to SQLite database under Exam ID: <code>{savedExamId}</code>.</p>
              </div>
            )}

            {authError && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid #ef4444", borderRadius: "8px", padding: "16px", marginBottom: "20px", color: "#f87171" }}>
                <strong>Authentication Required</strong>
                <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>{authError}</p>
                <a href="/login" className="btn btn-secondary" style={{ marginTop: "10px", padding: "6px 12px", fontSize: "0.85rem" }}>
                  Go to Login Portal
                </a>
              </div>
            )}

            <div className="questions-container" style={{ maxHeight: "680px" }}>
              {examDraft.map((q, idx) => (
                <div className="question-item" key={`${q.id || "q"}-${idx}`} style={{ marginBottom: "16px" }}>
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

                  <div className="question-details">
                    <strong>Expected Answer:</strong> {q.expectedAnswer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Quality Assessment, Feedback & Logs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

          {/* Analysis Card */}
          <div className="card">
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "16px" }}>Assessment Metrics</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "4px" }}>
                  <span>Conceptual (SAQ/MCQ)</span>
                  <strong>{conceptMarks} Marks ({getPercent(conceptMarks)}%)</strong>
                </div>
                <div className="agent-progress-container" style={{ width: "100%", height: "8px" }}>
                  <div className="agent-progress-bar" style={{ width: `${getPercent(conceptMarks)}%`, backgroundColor: "var(--accent-purple)" }} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "4px" }}>
                  <span>Practical (CODE)</span>
                  <strong>{codeMarks} Marks ({getPercent(codeMarks)}%)</strong>
                </div>
                <div className="agent-progress-container" style={{ width: "100%", height: "8px" }}>
                  <div className="agent-progress-bar" style={{ width: `${getPercent(codeMarks)}%`, backgroundColor: "var(--accent-blue)" }} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "4px" }}>
                  <span>Numerical (MATH)</span>
                  <strong>{mathMarks} Marks ({getPercent(mathMarks)}%)</strong>
                </div>
                <div className="agent-progress-container" style={{ width: "100%", height: "8px" }}>
                  <div className="agent-progress-bar" style={{ width: `${getPercent(mathMarks)}%`, backgroundColor: "var(--accent-emerald)" }} />
                </div>
              </div>

            </div>
          </div>

          {/* Feedback & Actions */}
          {approvalStatus !== "APPROVED" && (
            <div className="card">
              <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "16px" }}>Professor Feedback Panel</h3>
              <div className="form-group">
                <textarea
                  className="form-input"
                  style={{ minHeight: "120px" }}
                  placeholder="Provide precise review feedback (e.g. increase difficulty of python coding starter scaffolding, change MCQ choices)..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  disabled={loading || feedbackCount >= 3}
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "6px" }}>
                  <span>Thread ID: {threadId}</span>
                  <span>Revision limit: {feedbackCount}/3</span>
                </div>
              </div>

              <div className="feedback-actions">
                <button
                  onClick={handleRequestRevision}
                  className="btn btn-secondary"
                  disabled={loading || !feedback.trim() || feedbackCount >= 3}
                >
                  {loading ? "Revising..." : "Request Revision"}
                </button>

                <button
                  onClick={handleApproveAndSave}
                  className="btn btn-success"
                  disabled={loading}
                >
                  {loading ? "Approving..." : "Approve & Save"}
                </button>
              </div>
            </div>
          )}

          {/* Operation Logs */}
          <div className="card">
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "12px" }}>System Logs</h3>
            <div className="status-log" style={{ height: "150px" }}>
              {logs.map((log, index) => (
                <div key={index} className="status-log-line">{log}</div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
