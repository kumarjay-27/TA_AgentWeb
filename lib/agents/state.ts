import { Annotation } from "@langchain/langgraph";

export interface ExamQuestion {
  id: string;
  type: "SAQ" | "MCQ" | "CODE" | "MATH";
  question: string;
  marks: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  expectedAnswer: string;
  codeStarter?: string;
  options?: string[]; // Stored as a JSON string in DB, but represented as array here
}

export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export const GraphAnnotation = Annotation.Root({
  // Inputs
  topic: Annotation<string>(),
  totalMarks: Annotation<number>(),
  difficulty: Annotation<Difficulty>(),
  syllabus: Annotation<string | undefined>(),

  // Agent Outputs
  conceptQuestions: Annotation<string>(),
  codeQuestions: Annotation<string>(),
  mathQuestions: Annotation<string>(),

  // Compiled Outputs
  examDraft: Annotation<ExamQuestion[]>(),
  totalMarksCompiled: Annotation<number>(),

  // Routing States
  researchComplete: Annotation<boolean>(),
  draftComplete: Annotation<boolean>(),
  humanFeedback: Annotation<string>(),
  approvalStatus: Annotation<ApprovalStatus>(),
  feedbackCount: Annotation<number>(),
});
