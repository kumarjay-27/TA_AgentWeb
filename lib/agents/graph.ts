import { StateGraph, MemorySaver, START, END } from "@langchain/langgraph";
import { GraphAnnotation } from "./state";
import { conceptWriterNode, programmerNode, mathematicianNode } from "./specialists";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// Initialize Gemini 2.5 Flash
const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.2,
});

/**
 * Invoke LLM with exponential backoff for 429 Rate Limits / Quota Exceptions.
 */
async function invokeLlmWithBackoff(prompt: string, retries = 3, delay = 2000): Promise<any> {
  try {
    return await llm.invoke(prompt);
  } catch (error: any) {
    const isRateLimit =
      error?.status === 429 ||
      error?.message?.includes("429") ||
      error?.message?.includes("Quota exceeded") ||
      error?.message?.includes("Rate limit");

    if (isRateLimit && retries > 0) {
      console.warn(`LLM Rate Limited (429) in Editor. Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return invokeLlmWithBackoff(prompt, retries - 1, delay * 2);
    }
    throw error;
  }
}

/**
 * Editor Agent Node: Compiles and merges questions from the concept writer,
 * programmer, and mathematician agents into a single, cohesive exam draft.
 * Adjusts question marks to sum exactly to totalMarks, and integrates humanFeedback if present.
 */
export async function editorNode(state: typeof GraphAnnotation.State) {
  const {
    conceptQuestions,
    codeQuestions,
    mathQuestions,
    totalMarks,
    humanFeedback,
    examDraft,
  } = state;

  const prompt = `You are an academic exam Editor Agent.
Your task is to compile a single coherent exam containing a list of questions from the raw outputs of three specialist agents:
Concept Questions: ${conceptQuestions || "[]"}
Code Questions: ${codeQuestions || "[]"}
Math Questions: ${mathQuestions || "[]"}

Constraints:
1. The final exam must contain a JSON array of questions matching the expected schema.
2. The sum of the marks of all questions in the final exam MUST be exactly equal to ${totalMarks}. Adjust the marks of individual questions if necessary to meet this exact total.
3. If there is human feedback: "${humanFeedback || "None"}", you MUST incorporate it to modify, adjust, add, or remove questions as requested.
4. Current draft (if any): ${JSON.stringify(examDraft || [])}.

Each question in the output JSON array must follow this schema exactly:
{
  "id": "unique-uuid-or-id",
  "type": "SAQ" | "MCQ" | "CODE" | "MATH",
  "question": "question text",
  "marks": number,
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "expectedAnswer": "expected answer or solution",
  "codeStarter": "starter Python code skeleton" (only for CODE type, omit or null for others),
  "options": ["option 1", "option 2"] (only for MCQ type, omit or null for others)
}

Provide ONLY the raw JSON array. Do not include markdown code block formatting (such as \`\`\`json) or any preamble or explanation.`;

  const response = await invokeLlmWithBackoff(prompt);
  const content = typeof response.content === "string" ? response.content : JSON.stringify(response.content);

  // Clean markdown format if present
  let cleaned = content.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/```$/, "");
  }

  try {
    const questions = JSON.parse(cleaned);

    let totalMarksCompiled = 0;
    if (Array.isArray(questions)) {
      questions.forEach((q: any) => {
        totalMarksCompiled += Number(q.marks) || 0;
      });
    }

    return {
      examDraft: questions,
      totalMarksCompiled,
      draftComplete: true,
      approvalStatus: "PENDING" as const,
      // Clear humanFeedback since it is processed/integrated
      humanFeedback: "",
    };
  } catch (error) {
    console.error("Failed to parse editor JSON output:", error, cleaned);
    throw error;
  }
}

/**
 * HITL Checkpoint Node: Dummy placeholder node where execution interrupts
 * for human review.
 */
export function hitlCheckpointNode(state: typeof GraphAnnotation.State) {
  return {};
}

/**
 * Deterministic Manager Routing function.
 * Routes without calling an LLM (0 API cost).
 */
export function managerRouter(state: typeof GraphAnnotation.State) {
  // If exam has been approved, finish
  if (state.approvalStatus === "APPROVED") {
    return "END";
  }

  // If exam has been rejected, route back to the editor to integrate feedback
  if (state.approvalStatus === "REJECTED") {
    return "editor";
  }

  // If specialist agent raw questions are not yet generated, start the parallel pipeline
  if (!state.conceptQuestions) {
    return ["conceptWriter", "programmer", "mathematician"];
  }

  // If compilation/drafting is not complete, route to editor
  if (!state.draftComplete) {
    return "editor";
  }

  // If draft is complete and approval status is PENDING, route to HITL checkpoint
  if (state.draftComplete && state.approvalStatus === "PENDING") {
    return "hitlCheckpoint";
  }

  return "END";
}

// Assemble the StateGraph workflow
const workflow = new StateGraph(GraphAnnotation)
  // Add specialist nodes
  .addNode("conceptWriter", conceptWriterNode)
  .addNode("programmer", programmerNode)
  .addNode("mathematician", mathematicianNode)
  // Add editor node
  .addNode("editor", editorNode)
  // Add hitl checkpoint node
  .addNode("hitlCheckpoint", hitlCheckpointNode);

// Set up PARALLEL transitions between specialists and editor
workflow.addEdge("conceptWriter", "editor");
workflow.addEdge("programmer", "editor");
workflow.addEdge("mathematician", "editor");

// Conditional routing from START
workflow.addConditionalEdges(START, managerRouter, {
  conceptWriter: "conceptWriter",
  programmer: "programmer",
  mathematician: "mathematician",
  editor: "editor",
  hitlCheckpoint: "hitlCheckpoint",
  END: END,
});

// Conditional routing from editor node
workflow.addConditionalEdges("editor", managerRouter, {
  conceptWriter: "conceptWriter",
  programmer: "programmer",
  mathematician: "mathematician",
  editor: "editor",
  hitlCheckpoint: "hitlCheckpoint",
  END: END,
});

// Conditional routing from HITL checkpoint node
workflow.addConditionalEdges("hitlCheckpoint", managerRouter, {
  conceptWriter: "conceptWriter",
  programmer: "programmer",
  mathematician: "mathematician",
  editor: "editor",
  hitlCheckpoint: "hitlCheckpoint",
  END: END,
});

// Compile the graph with memory checkpointer and interrupt before HITL Checkpoint node
const globalForMemory = global as unknown as { memory: MemorySaver };
const memory = globalForMemory.memory || new MemorySaver();
if (process.env.NODE_ENV !== "production") {
  globalForMemory.memory = memory;
}

export const graph = workflow.compile({
  checkpointer: memory,
  interruptBefore: ["hitlCheckpoint"],
});
