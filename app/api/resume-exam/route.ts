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

    const { threadId, humanFeedback, approve } = await req.json();

    if (!threadId) {
      return NextResponse.json(
        { error: "Missing required field: threadId" },
        { status: 400 }
      );
    }

    const config = { configurable: { thread_id: threadId } };
    const currentState = await graph.getState(config);

    if (!currentState || !currentState.values || Object.keys(currentState.values).length === 0) {
      return NextResponse.json(
        { error: "Active exam thread not found" },
        { status: 404 }
      );
    }

    const feedbackCount = currentState.values.feedbackCount || 0;

    // Handle approval path
    if (approve === true) {
      await graph.updateState(config, {
        approvalStatus: "APPROVED" as const,
      });

      // Resume execution
      await graph.invoke(null, config);

      const state = await graph.getState(config);
      return NextResponse.json({
        examDraft: state.values.examDraft || [],
        totalMarksCompiled: state.values.totalMarksCompiled || 0,
        draftComplete: state.values.draftComplete || false,
        approvalStatus: state.values.approvalStatus || "APPROVED",
        feedbackCount: state.values.feedbackCount || 0,
      });
    }

    // Handle rejection/feedback path
    if (!humanFeedback) {
      return NextResponse.json(
        { error: "Missing required field: humanFeedback or approve=true" },
        { status: 400 }
      );
    }

    if (feedbackCount >= 3) {
      return NextResponse.json(
        { error: "Feedback loop limit reached (maximum 3 iterations allowed)" },
        { status: 400 }
      );
    }

    // Inject feedback and update state to trigger re-draft
    await graph.updateState(config, {
      humanFeedback,
      approvalStatus: "REJECTED" as const,
      draftComplete: false, // Force editor node to run again
      feedbackCount: feedbackCount + 1,
    });

    // Resume execution
    await graph.invoke(null, config);

    // Retrieve state at next interrupt
    const state = await graph.getState(config);

    return NextResponse.json({
      examDraft: state.values.examDraft || [],
      totalMarksCompiled: state.values.totalMarksCompiled || 0,
      draftComplete: state.values.draftComplete || false,
      approvalStatus: state.values.approvalStatus || "PENDING",
      feedbackCount: state.values.feedbackCount || 0,
    });
  } catch (error: any) {
    console.error("Error in /api/resume-exam:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
