import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

// POST — log a dose taken
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { medicineId, notes, skipped } = await req.json();
    if (!medicineId) return NextResponse.json({ error: "medicineId required" }, { status: 400 });

    const log = await prisma.doseLog.create({
      data: {
        userId: (session.user as any).id,
        medicineId,
        notes: notes || null,
        skipped: skipped || false,
      },
    });

    return NextResponse.json({ log });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET — get logs for a specific medicine
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const medicineId = searchParams.get("medicineId");

    const where: any = { userId: (session.user as any).id };
    if (medicineId) where.medicineId = medicineId;

    const logs = await prisma.doseLog.findMany({
      where,
      orderBy: { takenAt: "desc" },
      take: 20,
      include: { medicine: { select: { simplifiedOutput: true } } },
    });

    return NextResponse.json({ logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
