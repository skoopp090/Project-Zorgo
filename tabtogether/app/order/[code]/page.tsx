"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getRestaurant, type MenuItem, type Restaurant } from "@/lib/restaurants";

// ── Types ──────────────────────────────────────────────────────────────────

type Session = {
  id: string;
  code: string;
  restaurant_id: string | null;
  status: "poll" | "ordering";
  max_votes_per_person: number;
  winners_count: number;
};

type Participant = {
  id: string;
  name: string;
  is_host: boolean;
};

type CartItem = {
  id: string;
  participant_id: string;
  item_id: string;
  item_name: string;
  item_price: number;
  quantity: number;
  restaurant_id: string | null;
};

type PollRestaurant = {
  id: string;
  restaurant_id: string;
  is_winner: boolean;
};

type Vote = {
  id: string;
  participant_id: string;
  restaurant_id: string;
};

// ── Shared header ──────────────────────────────────────────────────────────

function RoomHeader({
  title,
  code,
  participantCount,
  copied,
  leaving,
  onCopy,
  onLeave,
}: {
  title: string;
  code: string;
  participantCount: number;
  copied: boolean;
  leaving: boolean;
  onCopy: () => void;
  onLeave: () => void;
}) {
  return (
    <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-gray-800">{title}</h1>
        <div className="flex items-center gap-2 mt-0.5">
          <p className="text-sm text-gray-400">
            Code:{" "}
            <span className="font-mono font-bold text-orange-500 tracking-widest">{code}</span>
          </p>
          <button
            onClick={onCopy}
            className="text-xs text-orange-500 hover:text-orange-600 border border-orange-200 hover:border-orange-400 rounded-md px-2 py-0.5 transition-colors"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <p className="text-sm text-gray-500 hidden sm:block">
          {participantCount} {participantCount === 1 ? "person" : "people"} here
        </p>
        <button
          onClick={onLeave}
          disabled={leaving}
          className="text-sm text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
        >
          {leaving ? "Leaving..." : "Leave"}
        </button>
      </div>
    </header>
  );
}

// ── Poll view ──────────────────────────────────────────────────────────────

function PollView({
  session,
  pollRestaurants,
  votes,
  participants,
  myParticipantId,
  isHost,
  voting,
  closingPoll,
  code,
  copied,
  leaving,
  onVote,
  onClosePoll,
  onCopy,
  onLeave,
}: {
  session: Session;
  pollRestaurants: PollRestaurant[];
  votes: Vote[];
  participants: Participant[];
  myParticipantId: string;
  isHost: boolean;
  voting: string | null;
  closingPoll: boolean;
  code: string;
  copied: boolean;
  leaving: boolean;
  onVote: (restaurantId: string) => void;
  onClosePoll: () => void;
  onCopy: () => void;
  onLeave: () => void;
}) {
  const myVotes = votes.filter((v) => v.participant_id === myParticipantId);
  const votesLeft = session.max_votes_per_person - myVotes.length;

  return (
    <main className="min-h-screen bg-orange-50 pb-28">
      <RoomHeader
        title="Vote on where to eat"
        code={code}
        participantCount={participants.length}
        copied={copied}
        leaving={leaving}
        onCopy={onCopy}
        onLeave={onLeave}
      />

      <div className="max-w-4xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Voting panel */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-700">Restaurants</h2>
            <span className="text-sm text-gray-500">
              {votesLeft} vote{votesLeft !== 1 ? "s" : ""} left
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {pollRestaurants.map((pr) => {
              const info = getRestaurant(pr.restaurant_id);
              const count = votes.filter((v) => v.restaurant_id === pr.restaurant_id).length;
              const hasMyVote = myVotes.some((v) => v.restaurant_id === pr.restaurant_id);
              const canVote = hasMyVote || votesLeft > 0;

              return (
                <button
                  key={pr.id}
                  onClick={() => onVote(pr.restaurant_id)}
                  disabled={voting === pr.restaurant_id || !canVote}
                  className={`w-full text-left px-4 py-4 rounded-xl border-2 transition-colors flex items-center justify-between ${
                    hasMyVote
                      ? "border-orange-500 bg-orange-50"
                      : canVote
                      ? "border-gray-200 bg-white hover:border-orange-300"
                      : "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <p
                      className={`font-medium ${
                        hasMyVote ? "text-orange-700" : "text-gray-800"
                      }`}
                    >
                      {info?.name ?? pr.restaurant_id}
                    </p>
                    {hasMyVote && (
                      <p className="text-xs text-orange-400 mt-0.5">Your vote · tap to remove</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-500">
                      {count} {count === 1 ? "vote" : "votes"}
                    </span>
                    {hasMyVote && <span className="text-orange-500 font-bold">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Participants panel */}
        <section>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Who&apos;s here</h2>
          <div className="flex flex-col gap-3">
            {participants.map((p) => {
              const theirVoteCount = votes.filter((v) => v.participant_id === p.id).length;
              const isMe = p.id === myParticipantId;
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-xl px-4 py-3 shadow-sm flex items-center justify-between"
                >
                  <p className="font-medium text-gray-800">
                    {p.name}{" "}
                    {isMe && <span className="text-xs text-orange-400 font-normal">(you)</span>}
                    {p.is_host && (
                      <span className="text-xs text-gray-400 font-normal ml-1">· host</span>
                    )}
                  </p>
                  <span className="text-sm text-gray-400">
                    {theirVoteCount}/{session.max_votes_per_person} voted
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {isHost && (
        <div className="fixed bottom-6 inset-x-0 flex justify-center px-4">
          <button
            onClick={onClosePoll}
            disabled={closingPoll}
            className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 px-10 rounded-2xl shadow-lg transition-colors"
          >
            {closingPoll ? "Tallying votes..." : "Close Poll & See Results"}
          </button>
        </div>
      )}
    </main>
  );
}

// ── Ordering view ──────────────────────────────────────────────────────────

function OrderingView({
  session,
  winningRestaurants,
  participants,
  cartItems,
  myParticipantId,
  isHost,
  adding,
  code,
  copied,
  leaving,
  activeRestaurantId,
  onAddItem,
  onSetActiveRestaurant,
  onCopy,
  onLeave,
}: {
  session: Session;
  winningRestaurants: PollRestaurant[];
  participants: Participant[];
  cartItems: CartItem[];
  myParticipantId: string;
  isHost: boolean;
  adding: string | null;
  code: string;
  copied: boolean;
  leaving: boolean;
  activeRestaurantId: string | null;
  onAddItem: (item: MenuItem, restaurantId: string) => void;
  onSetActiveRestaurant: (id: string) => void;
  onCopy: () => void;
  onLeave: () => void;
}) {
  const orderingRestaurants: Restaurant[] =
    winningRestaurants.length > 0
      ? (winningRestaurants
          .map((pr) => getRestaurant(pr.restaurant_id))
          .filter(Boolean) as Restaurant[])
      : session.restaurant_id
      ? ([getRestaurant(session.restaurant_id)].filter(Boolean) as Restaurant[])
      : [];

  const activeRestaurant =
    orderingRestaurants.find((r) => r.id === activeRestaurantId) ?? orderingRestaurants[0];
  const isMulti = orderingRestaurants.length > 1;
  const grandTotal = cartItems.reduce(
    (sum, c) => sum + Number(c.item_price) * c.quantity,
    0
  );

  return (
    <main className="min-h-screen bg-orange-50">
      <RoomHeader
        title={isMulti ? "Group Order" : (activeRestaurant?.name ?? "Group Order")}
        code={code}
        participantCount={participants.length}
        copied={copied}
        leaving={leaving}
        onCopy={onCopy}
        onLeave={onLeave}
      />

      {/* Host checkout banner */}
      {isHost && (
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between">
          <p className="text-sm text-gray-500">Ready to place the order?</p>
          <a
            href={`/order/${code}/checkout`}
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            Checkout →
          </a>
        </div>
      )}

      {/* Restaurant tabs — only shown when multiple winners */}
      {isMulti && (
        <div className="bg-white border-b border-gray-100 px-6 flex gap-1 overflow-x-auto">
          {orderingRestaurants.map((r) => (
            <button
              key={r.id}
              onClick={() => onSetActiveRestaurant(r.id)}
              className={`py-3 px-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                r.id === (activeRestaurantId ?? orderingRestaurants[0]?.id)
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Menu */}
        <section>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            {activeRestaurant?.name ?? "Menu"}
          </h2>
          <div className="flex flex-col gap-3">
            {activeRestaurant?.items.map((item) => {
              const myQty =
                cartItems.find(
                  (c) =>
                    c.participant_id === myParticipantId &&
                    c.item_id === item.id &&
                    c.restaurant_id === activeRestaurant.id
                )?.quantity ?? 0;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl px-4 py-3 flex items-center justify-between shadow-sm"
                >
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-400">${item.price.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {myQty > 0 && (
                      <span className="text-sm font-semibold text-orange-500">×{myQty}</span>
                    )}
                    <button
                      onClick={() => onAddItem(item, activeRestaurant.id)}
                      disabled={adding === `${activeRestaurant.id}-${item.id}`}
                      className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold w-8 h-8 rounded-full transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Everyone's orders */}
        <section>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Orders</h2>
          <div className="flex flex-col gap-4">
            {participants.map((p) => {
              const theirItems = cartItems.filter((c) => c.participant_id === p.id);
              const subtotal = theirItems.reduce(
                (sum, c) => sum + Number(c.item_price) * c.quantity,
                0
              );
              const isMe = p.id === myParticipantId;

              return (
                <div key={p.id} className="bg-white rounded-xl p-4 shadow-sm">
                  <p className="font-semibold text-gray-800 mb-2">
                    {p.name}{" "}
                    {isMe && (
                      <span className="text-xs text-orange-400 font-normal">(you)</span>
                    )}
                    {p.is_host && (
                      <span className="text-xs text-gray-400 font-normal ml-1">· host</span>
                    )}
                  </p>

                  {theirItems.length === 0 ? (
                    <p className="text-sm text-gray-400">Nothing added yet.</p>
                  ) : isMulti ? (
                    // Group by restaurant when multiple winners
                    orderingRestaurants.map((r) => {
                      const rItems = theirItems.filter((c) => c.restaurant_id === r.id);
                      if (rItems.length === 0) return null;
                      return (
                        <div key={r.id} className="mb-2 last:mb-0">
                          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                            {r.name}
                          </p>
                          {rItems.map((c) => (
                            <div
                              key={c.id}
                              className="flex justify-between text-sm text-gray-600 py-0.5"
                            >
                              <span>
                                {c.item_name} ×{c.quantity}
                              </span>
                              <span>
                                ${(Number(c.item_price) * c.quantity).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    })
                  ) : (
                    theirItems.map((c) => (
                      <div
                        key={c.id}
                        className="flex justify-between text-sm text-gray-600 py-0.5"
                      >
                        <span>
                          {c.item_name} ×{c.quantity}
                        </span>
                        <span>${(Number(c.item_price) * c.quantity).toFixed(2)}</span>
                      </div>
                    ))
                  )}

                  {theirItems.length > 0 && (
                    <div className="border-t border-gray-100 mt-2 pt-2 flex justify-between text-sm font-semibold text-gray-700">
                      <span>Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {cartItems.length > 0 && (
            <div className="mt-4 bg-orange-500 text-white rounded-xl px-4 py-3 flex justify-between font-semibold">
              <span>Group Total</span>
              <span>${grandTotal.toFixed(2)}</span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export default function OrderRoom() {
  const params = useParams();
  const code = params.code as string;
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [pollRestaurants, setPollRestaurants] = useState<PollRestaurant[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [myParticipantId, setMyParticipantId] = useState<string | null>(null);
  const [activeRestaurantId, setActiveRestaurantId] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [voting, setVoting] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [closingPoll, setClosingPoll] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setMyParticipantId(localStorage.getItem(`tabtogether_participant_${code}`));
  }, [code]);

  // Initial load
  useEffect(() => {
    async function init() {
      const { data: s } = await supabase
        .from("sessions")
        .select()
        .eq("code", code)
        .single();

      if (!s) {
        setNotFound(true);
        return;
      }
      if (s.status === "placed") {
        router.replace(`/order/${code}/handoff`);
        return;
      }
      setSession(s);

      const [{ data: parts }, { data: items }, { data: pollRests }, { data: vs }] =
        await Promise.all([
          supabase.from("participants").select().eq("session_id", s.id),
          supabase.from("cart_items").select().eq("session_id", s.id),
          supabase.from("poll_restaurants").select().eq("session_id", s.id),
          supabase.from("votes").select().eq("session_id", s.id),
        ]);

      if (parts) setParticipants(parts);
      if (items) setCartItems(items);
      if (pollRests) setPollRestaurants(pollRests);
      if (vs) setVotes(vs);

      if (s.status === "ordering") {
        const winners = (pollRests ?? []).filter((pr: PollRestaurant) => pr.is_winner);
        if (winners.length > 0) {
          setActiveRestaurantId(winners[0].restaurant_id);
        } else if (s.restaurant_id) {
          setActiveRestaurantId(s.restaurant_id);
        }
      }
    }
    init();
  }, [code]);

  // Poll every 4 seconds. Depends only on session.id so the interval isn't
  // recreated on every state update — session is accessed from the closure
  // intentionally stale for status comparison (detecting transitions).
  useEffect(() => {
    if (!session) return;
    const sessionId = session.id;
    const prevStatus = session.status;

    const interval = setInterval(async () => {
      const [
        { data: parts },
        { data: items },
        { data: pollRests },
        { data: vs },
        { data: freshSession },
      ] = await Promise.all([
        supabase.from("participants").select().eq("session_id", sessionId),
        supabase.from("cart_items").select().eq("session_id", sessionId),
        supabase.from("poll_restaurants").select().eq("session_id", sessionId),
        supabase.from("votes").select().eq("session_id", sessionId),
        supabase.from("sessions").select().eq("id", sessionId).single(),
      ]);

      if (parts) setParticipants(parts);
      if (items) setCartItems(items);
      if (pollRests) setPollRestaurants(pollRests);
      if (vs) setVotes(vs);

      if (freshSession) {
        if (freshSession.status === "placed") {
          router.replace(`/order/${code}/handoff`);
          return;
        }
        setSession(freshSession);
        // Non-host viewers: react to poll → ordering transition
        if (prevStatus === "poll" && freshSession.status === "ordering") {
          const winners = (pollRests ?? []).filter((pr: PollRestaurant) => pr.is_winner);
          if (winners.length > 0) {
            setActiveRestaurantId(winners[0].restaurant_id);
          } else if (freshSession.restaurant_id) {
            setActiveRestaurantId(freshSession.restaurant_id);
          }
        }
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function toggleVote(restaurantId: string) {
    if (!myParticipantId || !session) return;
    setVoting(restaurantId);

    const existing = votes.find(
      (v) => v.participant_id === myParticipantId && v.restaurant_id === restaurantId
    );

    if (existing) {
      await supabase.from("votes").delete().eq("id", existing.id);
      setVotes((prev) => prev.filter((v) => v.id !== existing.id));
    } else {
      const myVoteCount = votes.filter((v) => v.participant_id === myParticipantId).length;
      if (myVoteCount >= session.max_votes_per_person) {
        setVoting(null);
        return;
      }
      const { data } = await supabase
        .from("votes")
        .insert({
          session_id: session.id,
          participant_id: myParticipantId,
          restaurant_id: restaurantId,
        })
        .select()
        .single();
      if (data) setVotes((prev) => [...prev, data]);
    }

    setVoting(null);
  }

  async function closePoll() {
    if (!session) return;
    setClosingPoll(true);

    const tallies: Record<string, number> = {};
    for (const v of votes) {
      tallies[v.restaurant_id] = (tallies[v.restaurant_id] ?? 0) + 1;
    }

    const sorted = [...pollRestaurants].sort(
      (a, b) => (tallies[b.restaurant_id] ?? 0) - (tallies[a.restaurant_id] ?? 0)
    );
    const winnerIds = new Set(
      sorted.slice(0, session.winners_count).map((pr) => pr.restaurant_id)
    );

    await Promise.all([
      ...pollRestaurants.map((pr) =>
        supabase
          .from("poll_restaurants")
          .update({ is_winner: winnerIds.has(pr.restaurant_id) })
          .eq("id", pr.id)
      ),
      supabase.from("sessions").update({ status: "ordering" }).eq("id", session.id),
    ]);

    const updated = pollRestaurants.map((pr) => ({
      ...pr,
      is_winner: winnerIds.has(pr.restaurant_id),
    }));
    setPollRestaurants(updated);
    setSession((prev) => (prev ? { ...prev, status: "ordering" } : null));

    const firstWinner = updated.find((pr) => pr.is_winner);
    if (firstWinner) setActiveRestaurantId(firstWinner.restaurant_id);

    setClosingPoll(false);
  }

  async function addItem(item: MenuItem, restaurantId: string) {
    if (!myParticipantId || !session) return;
    const key = `${restaurantId}-${item.id}`;
    setAdding(key);

    const existing = cartItems.find(
      (c) =>
        c.participant_id === myParticipantId &&
        c.item_id === item.id &&
        c.restaurant_id === restaurantId
    );

    if (existing) {
      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + 1 })
        .eq("id", existing.id);
      if (!error) {
        setCartItems((prev) =>
          prev.map((c) => (c.id === existing.id ? { ...c, quantity: c.quantity + 1 } : c))
        );
      }
    } else {
      const { data, error } = await supabase
        .from("cart_items")
        .insert({
          session_id: session.id,
          participant_id: myParticipantId,
          item_id: item.id,
          item_name: item.name,
          item_price: item.price,
          quantity: 1,
          restaurant_id: restaurantId,
        })
        .select()
        .single();
      if (!error && data) setCartItems((prev) => [...prev, data]);
    }

    setAdding(null);
  }

  async function handleLeave() {
    if (!myParticipantId || !session) return;
    setLeaving(true);

    await supabase.from("participants").delete().eq("id", myParticipantId);

    const { count } = await supabase
      .from("participants")
      .select("*", { count: "exact", head: true })
      .eq("session_id", session.id);

    if (count === 0) {
      await supabase.from("sessions").delete().eq("id", session.id);
    }

    localStorage.removeItem(`tabtogether_participant_${code}`);
    router.push("/");
  }

  function handleCopyCode() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ── Loading / error states ─────────────────────────────────────────────────

  if (notFound) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 text-lg mb-4">Session not found.</p>
          <Link href="/" className="text-orange-500 hover:underline">
            ← Back to home
          </Link>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </main>
    );
  }

  if (!myParticipantId) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm p-10 max-w-sm w-full text-center">
          <p className="text-gray-700 mb-1 font-semibold">
            You haven&apos;t joined this session yet.
          </p>
          <p className="text-gray-400 text-sm mb-6">
            Enter the code on the join page to add yourself.
          </p>
          <Link
            href="/join"
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-6 rounded-2xl transition-colors inline-block"
          >
            Join
          </Link>
        </div>
      </main>
    );
  }

  // ── Route to the right view ────────────────────────────────────────────────

  const isHost = participants.find((p) => p.id === myParticipantId)?.is_host ?? false;
  const winningRestaurants = pollRestaurants.filter((pr) => pr.is_winner);

  const sharedProps = {
    code,
    copied,
    leaving,
    onCopy: handleCopyCode,
    onLeave: handleLeave,
  };

  if (session.status === "poll") {
    return (
      <PollView
        {...sharedProps}
        session={session}
        pollRestaurants={pollRestaurants}
        votes={votes}
        participants={participants}
        myParticipantId={myParticipantId}
        isHost={isHost}
        voting={voting}
        closingPoll={closingPoll}
        onVote={toggleVote}
        onClosePoll={closePoll}
      />
    );
  }

  return (
    <OrderingView
      {...sharedProps}
      session={session}
      winningRestaurants={winningRestaurants}
      participants={participants}
      cartItems={cartItems}
      myParticipantId={myParticipantId}
      isHost={isHost}
      adding={adding}
      activeRestaurantId={activeRestaurantId}
      onAddItem={addItem}
      onSetActiveRestaurant={setActiveRestaurantId}
    />
  );
}
