"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { usePlannerStore } from "@/lib/planner-store";

export default function ChangePasswordPage() {
  const currentUserId = usePlannerStore((state) => state.currentUserId);
  const changePassword = usePlannerStore((state) => state.changePassword);
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!currentUserId) router.replace("/login");
  }, [currentUserId, router]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = changePassword(oldPassword, newPassword);
    setMessage(result.message);
    if (result.ok) {
      setOldPassword("");
      setNewPassword("");
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-black px-4 text-zinc-100">
      <form className="w-full max-w-md rounded-lg border border-white/10 bg-zinc-950 p-6 shadow-2xl" onSubmit={submit}>
        <p className="text-sm uppercase text-zinc-500">Varnost</p>
        <h1 className="mt-1 text-2xl font-semibold text-white">Sprememba gesla</h1>
        <p className="mt-2 text-sm text-zinc-400">Izberi novo geslo za svoj račun.</p>

        <label className="mt-6 grid gap-2 text-sm text-zinc-300">
          Trenutno geslo
          <input
            autoComplete="current-password"
            className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
            type="password"
            value={oldPassword}
            onChange={(event) => setOldPassword(event.target.value)}
          />
        </label>
        <label className="mt-3 grid gap-2 text-sm text-zinc-300">
          Novo geslo
          <input
            autoComplete="new-password"
            className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        </label>

        {message ? (
          <p className="mt-3 rounded-lg border border-white/10 bg-white/[0.06] p-3 text-sm text-zinc-200">{message}</p>
        ) : null}

        <button className="mt-5 h-11 w-full rounded-lg bg-emerald-400 font-semibold text-black hover:bg-emerald-300">
          Shrani geslo
        </button>
        <Link className="mt-4 block text-sm text-zinc-400 hover:text-white" href="/">
          Nazaj v planer
        </Link>
      </form>
    </main>
  );
}
