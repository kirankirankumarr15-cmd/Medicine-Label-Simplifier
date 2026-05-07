import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const medicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!medicine || medicine.userId !== (session.user as any).id) {
      return NextResponse.json({ error: "Medicine not found or access denied" }, { status: 404 });
    }

    return NextResponse.json({ medicine });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
