import { NextRequest, NextResponse } from "next/server";
import { ApplicationStage, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.EMPLOYER, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.application.findUnique({
      where: { id: params.id },
      include: {
        job: {
          select: { employerId: true },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (user.role !== Role.ADMIN && existing.job.employerId !== user.id) {
      return NextResponse.json(
        { error: "You can only update applications for your own jobs" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data: { stage?: ApplicationStage; notes?: string | null } = {};

    if (body.stage !== undefined) {
      if (!Object.values(ApplicationStage).includes(body.stage)) {
        return NextResponse.json(
          { error: "Invalid application stage" },
          { status: 400 }
        );
      }
      data.stage = body.stage as ApplicationStage;
    }

    if (body.notes !== undefined) {
      data.notes =
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : null;
    }

    const application = await prisma.application.update({
      where: { id: params.id },
      data,
      include: {
        candidate: {
          select: {
            id: true,
            name: true,
            email: true,
            headline: true,
            bio: true,
            resumeUrl: true,
          },
        },
      },
    });

    return NextResponse.json({ application });
  } catch (error) {
    console.error("PATCH /api/applications/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update application" },
      { status: 500 }
    );
  }
}
