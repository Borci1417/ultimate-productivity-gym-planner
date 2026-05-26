"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { usePlannerStore } from "@/lib/planner-store";

export default function LoginPage() {
  const login = usePlannerStore((state) => state.login);
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!login(name, password)) {
      setError("Napačno ime ali geslo.");
      return;
    }
    router.push("/");
  };

  return (
    <main className="grid min-h-screen place-items-center bg-black px-4 text-zinc-100">
      <form className="w-full max-w-md rounded-lg border border-white/10 bg-zinc-950 p-6 shadow-2xl" onSubmit={submit}>
        <p className="text-sm uppercase text-zinc-500">Prijava</p>
        <h1 className="mt-1 text-2xl font-semibold text-white">Prijava v planer</h1>
        <p className="mt-2 text-sm text-zinc-400">Vnesi uporabniško ime in geslo za dostop do svojega urnika.</p>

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
            autoComplete="current-password"
            className="h-11 rounded-lg border border-white/10 bg-black/50 px-3 text-white outline-none"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error ? <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-100">{error}</p> : null}

        <button className="mt-5 h-11 w-full rounded-lg bg-emerald-400 font-semibold text-black hover:bg-emerald-300">
          Prijava
        </button>
        <Link className="mt-4 block text-sm text-zinc-400 hover:text-white" href="/register">
          Ustvari račun
        </Link>
      </form>
    </main>
  );
}
