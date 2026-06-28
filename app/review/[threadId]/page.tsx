import { graph } from "../../../lib/agents/graph";
import ReviewWorkspace from "./ReviewWorkspace";

type Params = Promise<{ threadId: string }>;

interface PageProps {
  params: Params;
}

export default async function ReviewPage(props: PageProps) {
  const { threadId } = await props.params;
  const config = { configurable: { thread_id: threadId } };
  
  let checkpoint;
  try {
    checkpoint = await graph.getState(config);
  } catch (err) {
    console.error("Failed to load checkpoint:", err);
  }

  if (!checkpoint || !checkpoint.values || Object.keys(checkpoint.values).length === 0) {
    return (
      <div style={{ padding: "100px 20px", textAlign: "center", color: "var(--text-secondary)" }}>
        <h2 style={{ fontSize: "2rem", color: "var(--text-primary)", marginBottom: "16px" }}>Exam Thread Not Found</h2>
        <p style={{ maxWidth: "500px", margin: "0 auto", color: "var(--text-muted)" }}>
          The thread ID <code>{threadId}</code> does not exist or has expired. Make sure you generated the exam correctly.
        </p>
        <a href="/generate" className="btn btn-primary" style={{ marginTop: "24px" }}>
          Go to Generator
        </a>
      </div>
    );
  }

  const initialValues = {
    topic: checkpoint.values.topic || "",
    totalMarks: checkpoint.values.totalMarks || 0,
    difficulty: checkpoint.values.difficulty || "MEDIUM",
    syllabus: checkpoint.values.syllabus || "",
    examDraft: checkpoint.values.examDraft || [],
    totalMarksCompiled: checkpoint.values.totalMarksCompiled || 0,
    approvalStatus: checkpoint.values.approvalStatus || "PENDING",
    feedbackCount: checkpoint.values.feedbackCount || 0,
  };

  return (
    <ReviewWorkspace threadId={threadId} initialValues={initialValues} />
  );
}
