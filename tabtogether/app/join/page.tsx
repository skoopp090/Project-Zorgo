"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function JoinOrder() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleJoin() {
    if (!code.trim() || !name.trim()) return;
    setLoading(true);
    setError("");

    const upperCode = code.trim().toUpperCase();

    const { data: session, error: sessionErr } = await supabase
      .from("sessions")
      .select()
      .eq("code", upperCode)
      .single();

    if (sessionErr || !session) {
      setError("Code not found — double-check it and try again.");
      setLoading(false);
      return;
    }

    const { data: participant, error: partErr } = await supabase
      .from("participants")
      .insert({ session_id: session.id, name: name.trim(), is_host: false })
      .select()
      .single();

    if (partErr || !participant) {
      setError("Couldn't join. Try again.");
      setLoading(false);
      return;
    }

    localStorage.setItem(`tabtogether_participant_${upperCode}`, participant.id);
    router.push(`/order/${upperCode}`);
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm p-10 max-w-md w-full">
        <Link href="/" className="text-sm text-orange-500 hover:underline mb-6 block">
          ← Back
        </Link>
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Join an order</h1>
        <p className="text-gray-500 mb-6">Enter the code your host shared with you.</p>

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <label className="block text-sm font-medium text-gray-700 mb-1">Join code</label>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. A1B2C3"
          maxLength={6}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 font-mono tracking-widest uppercase text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300 mb-4"
        />

        <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          placeholder="e.g. Jordan"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300 mb-6"
        />

        <button
          onClick={handleJoin}
          disabled={!code.trim() || !name.trim() || loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-200 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-2xl transition-colors"
        >
          {loading ? "Joining..." : "Join Order"}
        </button>
      </div>
    </main>
  );
}
