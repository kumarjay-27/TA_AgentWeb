import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { GraphAnnotation } from "./state";

// Initialize Gemini 2.5 Flash
const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.2,
});

export function splitMarks(total: number, difficulty: string) {
  const parsed = Number(total);
  const marks = isNaN(parsed) || parsed <= 0 ? 50 : parsed;
  const concept = Math.round(marks * 0.40);
  const code = Math.round(marks * 0.35);
  const math = marks - concept - code;
  return { concept, code, math };
}

/**
 * Helper to clean LLM markdown preambles or backticks from JSON responses.
 */
function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/```$/, "");
  }
  return cleaned.trim();
}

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
      console.warn(`LLM Rate Limited (429). Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return invokeLlmWithBackoff(prompt, retries - 1, delay * 2);
    }
    throw error;
  }
}

/**
 * Generate specialist questions with try-catch JSON parsing and automatic single-retry fallback.
 */
async function generateAndValidateQuestions(
  prompt: string,
  agentName: string
): Promise<string> {
  let content = "";
  try {
    const response = await invokeLlmWithBackoff(prompt);
    content = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
    const cleaned = cleanJsonResponse(content);
    JSON.parse(cleaned); // Attempt parsing to validate
    return cleaned;
  } catch (error: any) {
    console.warn(`${agentName} failed first parsing attempt. Triggering single-retry fallback prompt...`, error);
    
    const fallbackPrompt = `${prompt}

CRITICAL WARNING: Your previous response could not be parsed as valid JSON.
You MUST output ONLY a valid JSON array matching the exact schema specified.
Do NOT include any markdown code blocks, backticks (\`\`\`json), preamble, comments, or trailing text.`;

    try {
      const response = await invokeLlmWithBackoff(fallbackPrompt);
      content = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
      const cleaned = cleanJsonResponse(content);
      JSON.parse(cleaned); // Validate again
      return cleaned;
    } catch (retryError: any) {
      console.error(`${agentName} failed second parsing attempt:`, retryError);
      throw new Error(`Agent [${agentName}] failed to generate parseable JSON: ${retryError.message}`);
    }
  }
}

export async function conceptWriterNode(state: typeof GraphAnnotation.State) {
  const { topic, totalMarks, difficulty, syllabus } = state;
  const { concept: conceptMarks } = splitMarks(totalMarks, difficulty);

  if (conceptMarks <= 0) {
    return { conceptQuestions: "[]" };
  }

  const prompt = `You are an academic exam Concept Writer Specialist Agent.
Generate a JSON list of exam questions (SAQ and MCQ) focusing on conceptual knowledge for the topic: "${topic}".
The total marks for these concept questions MUST sum up exactly to: ${conceptMarks}.
Difficulty: ${difficulty}.
Syllabus/Context: ${syllabus || "None provided"}.

Each question in the JSON array must follow this schema exactly:
{
  "id": "unique-uuid-or-id",
  "type": "SAQ" | "MCQ",
  "question": "question text",
  "marks": number,
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "expectedAnswer": "brief expected answer",
  "options": ["option 1", "option 2", "option 3", "option 4"] (strictly only if type is MCQ, omit or set to null if SAQ)
}

Provide ONLY the raw JSON array. Do not include markdown code block formatting (such as \`\`\`json) or any preamble or explanation.`;

  const conceptQuestions = await generateAndValidateQuestions(prompt, "Concept Writer");
  return { conceptQuestions };
}

export async function programmerNode(state: typeof GraphAnnotation.State) {
  const { topic, totalMarks, difficulty, syllabus } = state;
  const { code: codeMarks } = splitMarks(totalMarks, difficulty);

  if (codeMarks <= 0) {
    return { codeQuestions: "[]" };
  }

  const prompt = `You are an academic exam Programmer Specialist Agent.
Generate a JSON list of exam questions focusing on Python coding problems for the topic: "${topic}".
The total marks for these programming questions MUST sum up exactly to: ${codeMarks}.
Difficulty: ${difficulty}.
Syllabus/Context: ${syllabus || "None provided"}.

Each question in the JSON array must follow this schema exactly:
{
  "id": "unique-uuid-or-id",
  "type": "CODE",
  "question": "programming question text",
  "marks": number,
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "expectedAnswer": "expected Python code solution",
  "codeStarter": "starter Python code boilerplate structure or skeleton for students"
}

Provide ONLY the raw JSON array. Do not include markdown code block formatting (such as \`\`\`json) or any preamble or explanation.`;

  const codeQuestions = await generateAndValidateQuestions(prompt, "Programmer");
  return { codeQuestions };
}

export async function mathematicianNode(state: typeof GraphAnnotation.State) {
  const { topic, totalMarks, difficulty, syllabus } = state;
  const { math: mathMarks } = splitMarks(totalMarks, difficulty);

  if (mathMarks <= 0) {
    return { mathQuestions: "[]" };
  }

  const prompt = `You are an academic exam Mathematician Specialist Agent.
Generate a JSON list of exam questions focusing on multi-step numerical math problems for the topic: "${topic}".
The total marks for these mathematical questions MUST sum up exactly to: ${mathMarks}.
Difficulty: ${difficulty}.
Syllabus/Context: ${syllabus || "None provided"}.

Each question in the JSON array must follow this schema exactly:
{
  "id": "unique-uuid-or-id",
  "type": "MATH",
  "question": "mathematical question statement",
  "marks": number,
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "expectedAnswer": "step-by-step mathematical solution/derivation and final answer"
}

Provide ONLY the raw JSON array. Do not include markdown code block formatting (such as \`\`\`json) or any preamble or explanation.`;

  const mathQuestions = await generateAndValidateQuestions(prompt, "Mathematician");
  return { mathQuestions };
}
