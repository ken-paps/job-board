import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await requireAuth([Role.CANDIDATE, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const applications = await prisma.application.findMany({
      where: { candidateId: user.id },
      orderBy: { appliedAt: "desc" },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            companyName: true,
            location: true,
            workMode: true,
            jobType: true,
            salaryMin: true,
            salaryMax: true,
            currency: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json({ applications });
  } catch (error) {
    console.error("GET /api/applications/mine error:", error);
    return NextResponse.json(
      { error: "Failed to load your applications" },
      { status: 500 }
    );
  }
}
