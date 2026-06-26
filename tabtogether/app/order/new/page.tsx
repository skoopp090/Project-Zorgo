"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { restaurants } from "@/lib/restaurants";

function generateCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function NewOrder() {
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!hostName.trim() || !restaurantId) return;
    setLoading(true);
    setError("");

    // Best-effort cleanup: remove sessions older than 24 hours.
    // Cascade deletes their participants and cart_items automatically.
    // We don't await this so it never blocks or fails the user flow.
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    supabase.from("sessions").delete().lt("created_at", cutoff);

    const code = generateCode();

    const { data: session, error: sessionErr } = await supabase
      .from("sessions")
      .insert({ code, restaurant_id: restaurantId })
      .select()
      .single();

    if (sessionErr || !session) {
      setError("Couldn't create the session. Try again.");
      setLoading(false);
      return;
    }

    const { data: participant, error: partErr } = await supabase
      .from("participants")
      .insert({ session_id: session.id, name: hostName.trim(), is_host: true })
      .select()
      .single();

    if (partErr || !participant) {
      setError("Couldn't add you as host. Try again.");
      setLoading(false);
      return;
    }

    // Remember who I am in this session (no login required)
    localStorage.setItem(`tabtogether_participant_${code}`, participant.id);
    router.push(`/order/${code}`);
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm p-10 max-w-md w-full">
        <Link href="/" className="text-sm text-orange-500 hover:underline mb-6 block">
          ← Back
        </Link>
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Start a group order</h1>
        <p className="text-gray-500 mb-6">Pick a restaurant and enter your name to get started.</p>

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
        <input
          type="text"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          placeholder="e.g. Alex"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300 mb-6"
        />

        <label className="block text-sm font-medium text-gray-700 mb-2">Choose a restaurant</label>
        <div className="flex flex-col gap-2 mb-6">
          {restaurants.map((r) => (
            <button
              key={r.id}
              onClick={() => setRestaurantId(r.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-colors ${
                restaurantId === r.id
                  ? "border-orange-500 bg-orange-50 text-orange-700 font-semibold"
                  : "border-gray-200 hover:border-orange-300 text-gray-700"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <button
          onClick={handleCreate}
          disabled={!hostName.trim() || !restaurantId || loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-200 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-2xl transition-colors"
        >
          {loading ? "Creating..." : "Create Order"}
        </button>
      </div>
    </main>
  );
}
