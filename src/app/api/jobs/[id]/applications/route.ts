import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.EMPLOYER, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const job = await prisma.job.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        title: true,
        companyName: true,
        employerId: true,
        status: true,
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (user.role !== Role.ADMIN && job.employerId !== user.id) {
      return NextResponse.json(
        { error: "You can only view applications for your own jobs" },
        { status: 403 }
      );
    }

    const applications = await prisma.application.findMany({
      where: { jobId: job.id },
      orderBy: { appliedAt: "desc" },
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

    return NextResponse.json({ job, applications });
  } catch (error) {
    console.error("GET /api/jobs/[id]/applications error:", error);
    return NextResponse.json(
      { error: "Failed to load job applications" },
      { status: 500 }
    );
  }
}
