import { NextRequest, NextResponse } from "next/server";
import { JobStatus, JobType, Role, WorkMode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const job = await prisma.job.findUnique({
      where: { id: params.id },
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            companyName: true,
            headline: true,
            bio: true,
          },
        },
        _count: {
          select: { applications: true },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const user = await getCurrentUser();

    if (job.status !== JobStatus.OPEN) {
      const isOwnerOrAdmin =
        user && (user.role === Role.ADMIN || user.id === job.employerId);
      if (!isOwnerOrAdmin) {
        return NextResponse.json({ error: "Job not found" }, { status: 404 });
      }
    }

    let myApplication = null;
    if (user && user.role === Role.CANDIDATE) {
      myApplication = await prisma.application.findUnique({
        where: {
          jobId_candidateId: {
            jobId: job.id,
            candidateId: user.id,
          },
        },
        select: {
          id: true,
          stage: true,
          appliedAt: true,
          resumeUrl: true,
        },
      });
    }

    return NextResponse.json({ job, myApplication });
  } catch (error) {
    console.error("GET /api/jobs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load job details" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.EMPLOYER, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.job.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (user.role !== Role.ADMIN && existing.employerId !== user.id) {
      return NextResponse.json(
        { error: "You can only edit your own job listings" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body.companyName === "string" && body.companyName.trim()) {
      data.companyName = body.companyName.trim();
    }
    if (typeof body.location === "string" && body.location.trim()) {
      data.location = body.location.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (typeof body.requirements === "string" && body.requirements.trim()) {
      data.requirements = body.requirements.trim();
    }
    if (Object.values(WorkMode).includes(body.workMode)) {
      data.workMode = body.workMode;
    }
    if (Object.values(JobType).includes(body.jobType)) {
      data.jobType = body.jobType;
    }
    if (Object.values(JobStatus).includes(body.status)) {
      data.status = body.status;
    }
    if (typeof body.currency === "string" && body.currency.trim()) {
      data.currency = body.currency.trim().toUpperCase().slice(0, 6);
    }
    if (body.salaryMin !== undefined) {
      data.salaryMin =
        body.salaryMin === null || body.salaryMin === ""
          ? null
          : Number.parseInt(String(body.salaryMin), 10);
    }
    if (body.salaryMax !== undefined) {
      data.salaryMax =
        body.salaryMax === null || body.salaryMax === ""
          ? null
          : Number.parseInt(String(body.salaryMax), 10);
    }

    const updated = await prisma.job.update({
      where: { id: params.id },
      data,
      include: {
        _count: { select: { applications: true } },
      },
    });

    return NextResponse.json({ job: updated });
  } catch (error) {
    console.error("PATCH /api/jobs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update job" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.EMPLOYER, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.job.findUnique({
      where: { id: params.id },
      select: { id: true, employerId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (user.role !== Role.ADMIN && existing.employerId !== user.id) {
      return NextResponse.json(
        { error: "You can only delete your own job listings" },
        { status: 403 }
      );
    }

    await prisma.job.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Job deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/jobs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete job" },
      { status: 500 }
    );
  }
}
