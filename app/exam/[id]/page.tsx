import { prisma } from "../../../lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth";
import { notFound } from "next/navigation";
import "../../globals.css";

type Params = Promise<{ id: string }>;

interface ExamPageProps {
  params: Params;
}

export default async function StudentExamPage(props: ExamPageProps) {
  const { id } = await props.params;

  // Fetch the exam from SQLite via Prisma
  const exam = await prisma.exam.findUnique({
    where: { id },
    include: { questions: true },
  });

  if (!exam) {
    notFound();
  }

  // Retrieve requesting user's session
  const session = await getServerSession(authOptions);
  const currentUserId = session?.user ? (session.user as any).id : null;

  // Check owner condition
  const isOwner = currentUserId && exam.userId === currentUserId;

  // Sanitize the questions: strip expectedAnswer unless owner
  const sanitizedQuestions = exam.questions.map((q) => {
    let parsedOptions: string[] = [];
    if (q.type === "MCQ" && q.options) {
      try {
        parsedOptions = JSON.parse(q.options);
      } catch (e) {
        console.error("Failed to parse MCQ options:", e);
      }
    }

    return {
      id: q.id,
      type: q.type,
      question: q.question,
      marks: q.marks,
      difficulty: q.difficulty,
      codeStarter: q.codeStarter,
      options: parsedOptions,
      expectedAnswer: isOwner ? q.expectedAnswer : undefined,
    };
  });

  return (
    <div className="print-container">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print {
            display: none !important;
          }
          .card {
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            padding: 0 !important;
          }
          .question-item {
            page-break-inside: avoid;
            border: 1px solid #999999 !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
          }
          .question-details {
            background: #f3f4f6 !important;
            color: #000000 !important;
            border: 1px solid #d1d5db !important;
          }
          .question-starter-code {
            background: #f9fafb !important;
            color: #111827 !important;
            border: 1px solid #e5e7eb !important;
          }
        }
        .print-container {
          max-width: 850px;
          margin: 40px auto;
          padding: 20px;
        }
        .exam-meta-block {
          border-bottom: 2px solid var(--border-color);
          padding-bottom: 16px;
          margin-bottom: 30px;
        }
      `}} />

      <div className="exam-meta-block">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h1 style={{ fontSize: "2rem", fontWeight: 700 }}>{exam.title}</h1>
          <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>Total Marks: {exam.totalMarks}</span>
        </div>
        <p style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
          Topic: {exam.topic} | Difficulty: {exam.difficulty}
        </p>
        
        {isOwner && (
          <div style={{ marginTop: "12px", background: "rgba(59,130,246,0.15)", border: "1px solid var(--accent-blue)", borderRadius: "6px", padding: "8px 12px", fontSize: "0.85rem", color: "#60a5fa" }} className="no-print">
            <strong>Professor View:</strong> Authenticated as exam creator. Solutions / expected rubrics are displayed below.
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {sanitizedQuestions.map((q, idx) => (
          <div key={q.id} className="question-item" style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "20px", background: "rgba(255,255,255,0.01)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
              <span className="question-type-badge">{q.type}</span>
              <span style={{ fontWeight: 600, color: "var(--accent-emerald)" }}>{q.marks} Marks</span>
            </div>

            <div style={{ fontSize: "1.1rem", fontWeight: 500, marginBottom: "16px" }}>
              {idx + 1}. {q.question}
            </div>

            {q.type === "MCQ" && q.options.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginLeft: "20px", marginBottom: "16px" }}>
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "16px", height: "16px", borderRadius: "50%", border: "1.5px solid var(--text-secondary)" }} />
                    <span>{opt}</span>
                  </div>
                ))}
              </div>
            )}

            {q.type === "CODE" && q.codeStarter && (
              <div style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "4px" }}>Starter Boilerplate:</div>
                <pre className="question-starter-code">
                  <code>{q.codeStarter}</code>
                </pre>
              </div>
            )}

            {/* Display solution rubric if owner */}
            {q.expectedAnswer && (
              <div className="question-details" style={{ marginTop: "16px" }}>
                <strong>Expected Answer Key:</strong>
                <p style={{ marginTop: "4px", whiteSpace: "pre-wrap" }}>{q.expectedAnswer}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: "40px", display: "flex", gap: "16px" }} className="no-print">
        <button className="btn btn-primary" onClick={() => typeof window !== "undefined" && window.print()}>
          Print Exam Paper
        </button>
        <a href="/generate" className="btn btn-secondary">
          Go back
        </a>
      </div>
    </div>
  );
}
