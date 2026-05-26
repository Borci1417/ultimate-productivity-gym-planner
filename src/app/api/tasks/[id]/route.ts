import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json();
  const task = await prisma.task.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title) } : {}),
      ...(body.category !== undefined ? { category: String(body.category) } : {}),
      ...(body.date !== undefined ? { date: new Date(body.date) } : {}),
      ...(body.time !== undefined ? { time: String(body.time) } : {}),
      ...(body.status !== undefined ? { status: String(body.status) } : {}),
      ...(body.priority !== undefined ? { priority: Number(body.priority) } : {}),
      ...(body.recurring !== undefined ? { recurring: String(body.recurring) } : {}),
      ...(body.quick !== undefined ? { quick: Boolean(body.quick) } : {}),
      ...(body.important !== undefined ? { important: Boolean(body.important) } : {}),
      ...(body.notes !== undefined ? { notes: String(body.notes) } : {}),
      ...(body.remind !== undefined ? { remind: Boolean(body.remind) } : {}),
      ...(body.completedAt !== undefined ? { completedAt: body.completedAt ? new Date(body.completedAt) : null } : {}),
    },
  });
  return NextResponse.json(task);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
