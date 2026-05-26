import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";

export async function GET() {
  const tasks = await prisma.task.findMany({
    orderBy: [{ date: "asc" }, { time: "asc" }],
  });
  return NextResponse.json(tasks);
}

export async function POST(request: Request) {
  const body = await request.json();
  const task = await prisma.task.create({
    data: {
      title: String(body.title),
      category: String(body.category),
      date: new Date(body.date),
      time: String(body.time ?? "09:00"),
      status: String(body.status ?? "undone"),
      priority: Number(body.priority ?? 3),
      recurring: String(body.recurring ?? "none"),
      quick: Boolean(body.quick),
      important: Boolean(body.important),
      notes: String(body.notes ?? ""),
      remind: Boolean(body.remind),
      completedAt: body.completedAt ? new Date(body.completedAt) : null,
    },
  });
  return NextResponse.json(task, { status: 201 });
}
