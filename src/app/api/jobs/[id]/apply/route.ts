import { NextRequest, NextResponse } from "next/server";
import { JobStatus, Prisma, Role } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.CANDIDATE]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const job = await prisma.job.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, title: true },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.status !== JobStatus.OPEN) {
      return NextResponse.json(
        { error: "This job is no longer accepting applications" },
        { status: 400 }
      );
    }

    const existingApp = await prisma.application.findUnique({
      where: {
        jobId_candidateId: {
          jobId: job.id,
          candidateId: user.id,
        },
      },
      select: { id: true },
    });

    if (existingApp) {
      return NextResponse.json(
        { error: "You have already applied to this position" },
        { status: 409 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let coverLetter: string | null = null;
    let resumeUrl = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawCover = formData.get("coverLetter");
      const rawResumeUrl = formData.get("resumeUrl");
      const file = formData.get("resumeFile");

      coverLetter =
        typeof rawCover === "string" && rawCover.trim()
          ? rawCover.trim()
          : null;

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            { error: "Resume file must be 5MB or smaller" },
            { status: 400 }
          );
        }

        const ext = path.extname(file.name).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return NextResponse.json(
            { error: "Only PDF, DOC, or DOCX resume files are allowed" },
            { status: 400 }
          );
        }

        const uploadDir = path.join(
          process.cwd(),
          "public",
          "uploads",
          "resumes"
        );
        await mkdir(uploadDir, { recursive: true });

        const safeName = `${user.id}-${Date.now()}-${crypto
          .randomBytes(4)
          .toString("hex")}${ext}`;
        const filePath = path.join(uploadDir, safeName);
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);

        resumeUrl = `/uploads/resumes/${safeName}`;
      } else if (typeof rawResumeUrl === "string" && rawResumeUrl.trim()) {
        resumeUrl = rawResumeUrl.trim();
      }
    } else {
      const body = await request.json();
      coverLetter =
        typeof body.coverLetter === "string" && body.coverLetter.trim()
          ? body.coverLetter.trim()
          : null;
      resumeUrl =
        typeof body.resumeUrl === "string" ? body.resumeUrl.trim() : "";
    }

    if (!resumeUrl) {
      return NextResponse.json(
        { error: "Please upload a PDF/DOCX resume or provide a resume URL" },
        { status: 400 }
      );
    }

    const application = await prisma.application.create({
      data: {
        jobId: job.id,
        candidateId: user.id,
        coverLetter,
        resumeUrl,
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            companyName: true,
          },
        },
      },
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "You have already applied to this position" },
        { status: 409 }
      );
    }
    console.error("POST /api/jobs/[id]/apply error:", error);
    return NextResponse.json(
      { error: "Failed to submit application" },
      { status: 500 }
    );
  }
}
