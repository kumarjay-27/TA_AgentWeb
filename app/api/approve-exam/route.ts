import { graph } from "../../../lib/agents/graph";
import { prisma } from "../../../lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth";

export async function POST(req: NextRequest) {
  try {
    // Check professor session
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Unauthorized. Professor session required." },
        { status: 401 }
      );
    }

    const { threadId } = await req.json();

    if (!threadId) {
      return NextResponse.json(
        { error: "Missing required field: threadId" },
        { status: 400 }
      );
    }

        const config = { configurable: { thread_id: threadId } };
    const checkpoint = await graph.getState(config);

    if (!checkpoint || !checkpoint.values || Object.keys(checkpoint.values).length === 0) {
      return NextResponse.json(
        { error: "Active exam thread not found" },
        { status: 404 }
      );
    }

    const { topic, totalMarks, difficulty, examDraft } = checkpoint.values;

    if (!examDraft || examDraft.length === 0) {
      return NextResponse.json(
        { error: "No compiled draft found to approve and save." },
        { status: 400 }
      );
    }

    // Save exam and questions in a database transaction
    const savedExam = await prisma.$transaction(async (tx) => {
      const examRecord = await tx.exam.create({
        data: {
          title: `Exam on ${topic} (${difficulty})`,
          topic,
          totalMarks: Number(totalMarks),
          difficulty,
          status: "READY",
        },
      });

      const questionsData = examDraft.map((q: any) => ({
        examId: examRecord.id,
        type: q.type,
        question: q.question,
        marks: Number(q.marks),
        difficulty: q.difficulty,
        expectedAnswer: q.expectedAnswer,
        codeStarter: q.codeStarter || null,
        options: q.options ? JSON.stringify(q.options) : null,
      }));

      await tx.question.createMany({
        data: questionsData,
      });

      return examRecord;
    });

    // Update the state to APPROVED and resume graph execution to complete/terminate cleanly
    await graph.updateState(config, {
      approvalStatus: "APPROVED" as const,
    });

    await graph.invoke(null, config);

    return NextResponse.json({
      success: true,
      examId: savedExam.id,
      message: "Exam approved and saved to database successfully.",
    });
  } catch (error: any) {
    console.error("Error in /api/approve-exam:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
