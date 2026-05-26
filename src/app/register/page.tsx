"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { usePlannerStore } from "@/lib/planner-store";

export default function RegisterPage() {
  const register = usePlannerStore((state) => state.register);
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = register(name, password);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    router.push("/");
  };

  return (
    <main className="grid min-h-screen place-items-center bg-black px-4 text-zinc-100">
      <form className="w-full max-w-md rounded-lg border border-white/10 bg-zinc-950 p-6 shadow-2xl" onSubmit={submit}>
        <p className="text-sm uppercase text-zinc-500">Registracija</p>
        <h1 className="mt-1 text-2xl font-semibold text-white">Ustvari račun</h1>
        <p className="mt-2 text-sm text-zinc-400">Vsak račun ima svoj ločen urnik, task-e in statistiko.</p>

        <label className="mt-6 grid gap-2 text-sm text-zinc-300">
          Uporabniško ime
          <input
            autoComplete="username"
            className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="mt-3 grid gap-2 text-sm text-zinc-300">
          Geslo
          <input
            autoComplete="new-password"
            className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {message ? (
          <p className="mt-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-100">
            {message}
          </p>
        ) : null}

        <button className="mt-5 h-11 w-full rounded-lg bg-emerald-400 font-semibold text-black hover:bg-emerald-300">
          Registriraj
        </button>
        <Link className="mt-4 block text-sm text-zinc-400 hover:text-white" href="/login">
          Že imam račun
        </Link>
      </form>
    </main>
  );
}
