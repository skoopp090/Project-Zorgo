"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { restaurants } from "@/lib/restaurants";

function generateCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function NewPoll() {
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(restaurants.map((r) => r.id));
  const [maxVotes, setMaxVotes] = useState(1);
  const [winnersCount, setWinnersCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleRestaurant(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  }

  async function handleCreate() {
    if (!hostName.trim() || selectedIds.length < 2) return;
    setLoading(true);
    setError("");

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    supabase.from("sessions").delete().lt("created_at", cutoff);

    const code = generateCode();

    const { data: session, error: sessionErr } = await supabase
      .from("sessions")
      .insert({
        code,
        restaurant_id: null,
        status: "poll",
        max_votes_per_person: maxVotes,
        winners_count: Math.min(winnersCount, selectedIds.length),
      })
      .select()
      .single();

    if (sessionErr || !session) {
      setError("Couldn't create the poll. Try again.");
      setLoading(false);
      return;
    }

    await supabase
      .from("poll_restaurants")
      .insert(selectedIds.map((id) => ({ session_id: session.id, restaurant_id: id })));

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

    localStorage.setItem(`tabtogether_participant_${code}`, participant.id);
    router.push(`/order/${code}`);
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4 py-10">
      <div className="bg-white rounded-2xl shadow-sm p-10 max-w-md w-full">
        <Link href="/" className="text-sm text-orange-500 hover:underline mb-6 block">
          ← Back
        </Link>
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Start a poll</h1>
        <p className="text-gray-500 mb-6">
          Let the group vote on where to eat before you order.
        </p>

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
        <input
          type="text"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          placeholder="e.g. Alex"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300 mb-6"
        />

        <p className="text-sm font-medium text-gray-700 mb-2">
          Restaurants on the ballot{" "}
          <span className="text-gray-400 font-normal">(pick at least 2)</span>
        </p>
        <div className="flex flex-col gap-2 mb-6">
          {restaurants.map((r) => (
            <button
              key={r.id}
              onClick={() => toggleRestaurant(r.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-colors flex items-center justify-between ${
                selectedIds.includes(r.id)
                  ? "border-orange-500 bg-orange-50 text-orange-700"
                  : "border-gray-200 text-gray-400 hover:border-gray-300"
              }`}
            >
              <span className="font-medium">{r.name}</span>
              {selectedIds.includes(r.id) && (
                <span className="text-orange-500 font-bold text-sm">✓</span>
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Votes per person
            </label>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => setMaxVotes(n)}
                  className={`flex-1 py-2 rounded-xl border-2 font-semibold text-sm transition-colors ${
                    maxVotes === n
                      ? "border-orange-500 bg-orange-50 text-orange-600"
                      : "border-gray-200 text-gray-500 hover:border-orange-300"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Winners
            </label>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => setWinnersCount(n)}
                  className={`flex-1 py-2 rounded-xl border-2 font-semibold text-sm transition-colors ${
                    winnersCount === n
                      ? "border-orange-500 bg-orange-50 text-orange-600"
                      : "border-gray-200 text-gray-500 hover:border-orange-300"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={handleCreate}
          disabled={!hostName.trim() || selectedIds.length < 2 || loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-200 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-2xl transition-colors"
        >
          {loading ? "Creating..." : "Start Poll"}
        </button>
      </div>
    </main>
  );
}
