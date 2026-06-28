import { graph } from "../../../lib/agents/graph";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Unauthorized. Portal session required." },
        { status: 401 }
      );
    }

    const { topic, totalMarks, difficulty, syllabus } = await req.json();

    const parsedMarks = Number(totalMarks);

    if (!topic || !totalMarks || !difficulty || isNaN(parsedMarks) || parsedMarks <= 0) {
      return NextResponse.json(
        { error: "Missing or invalid fields: topic, totalMarks (must be a positive number), difficulty" },
        { status: 400 }
      );
    }

    const threadId = crypto.randomUUID();
    const config = { configurable: { thread_id: threadId } };

    const initialState = {
      topic,
      totalMarks: parsedMarks,
      difficulty,
      syllabus: syllabus || "",
      approvalStatus: "PENDING" as const,
      draftComplete: false,
      researchComplete: false,
      feedbackCount: 0,
    };

    // Invoke the graph which runs and interrupts before hitlCheckpoint
    await graph.invoke(initialState, config);

    // Retrieve state at the interrupt checkpoint
    const state = await graph.getState(config);

    return NextResponse.json({
      threadId,
      examDraft: state.values.examDraft || [],
      totalMarksCompiled: state.values.totalMarksCompiled || 0,
      draftComplete: state.values.draftComplete || false,
      approvalStatus: state.values.approvalStatus || "PENDING",
      feedbackCount: state.values.feedbackCount || 0,
    });
  } catch (error: any) {
    console.error("Error in /api/generate-exam:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
