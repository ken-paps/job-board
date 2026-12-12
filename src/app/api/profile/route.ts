import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, safeUserSelect } from "@/lib/auth";

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const data: Record<string, string | null> = {};

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      data.name = body.name.trim();
    }
    if (body.headline !== undefined) {
      data.headline =
        typeof body.headline === "string" && body.headline.trim()
          ? body.headline.trim()
          : null;
    }
    if (body.bio !== undefined) {
      data.bio =
        typeof body.bio === "string" && body.bio.trim()
          ? body.bio.trim()
          : null;
    }
    if (body.companyName !== undefined) {
      data.companyName =
        typeof body.companyName === "string" && body.companyName.trim()
          ? body.companyName.trim()
          : null;
    }
    if (body.resumeUrl !== undefined) {
      data.resumeUrl =
        typeof body.resumeUrl === "string" && body.resumeUrl.trim()
          ? body.resumeUrl.trim()
          : null;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: safeUserSelect,
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
