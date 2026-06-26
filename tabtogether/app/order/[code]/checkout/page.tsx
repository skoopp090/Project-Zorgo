"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getRestaurant, type Restaurant } from "@/lib/restaurants";

const DELIVERY_FEE = 2.99;
const SERVICE_FEE = 1.49;
const TAX_RATE = 0.08;
const TIP_OPTIONS = [10, 15, 18, 20, 25];

type Session = {
  id: string;
  code: string;
  restaurant_id: string | null;
  status: string;
};

type Participant = { id: string; name: string };
type CartItem = {
  id: string;
  participant_id: string;
  item_name: string;
  item_price: number;
  quantity: number;
  restaurant_id: string | null;
};
type PollRestaurant = { id: string; restaurant_id: string; is_winner: boolean };

type RestaurantBreakdown = {
  restaurant: Restaurant;
  participantRows: { participant: Participant; items: CartItem[]; subtotal: number }[];
  subtotal: number;
  tax: number;
  tipPercent: number;
  tipAmount: number;
  total: number;
};

function activeRestaurantIds(session: Session, pollRests: PollRestaurant[]): string[] {
  const winners = pollRests.filter((pr) => pr.is_winner);
  if (winners.length > 0) return winners.map((pr) => pr.restaurant_id);
  if (session.restaurant_id) return [session.restaurant_id];
  return [];
}

export default function Checkout() {
  const params = useParams();
  const code = params.code as string;
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [pollRestaurants, setPollRestaurants] = useState<PollRestaurant[]>([]);
  const [deliveryService, setDeliveryService] = useState<"ubereats" | "doordash">("ubereats");
  const [tips, setTips] = useState<Record<string, number>>({});
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [notHost, setNotHost] = useState(false);

  useEffect(() => {
    async function load() {
      const myId = localStorage.getItem(`tabtogether_participant_${code}`);

      const { data: s } = await supabase.from("sessions").select().eq("code", code).single();
      if (!s) { router.replace("/"); return; }
      if (s.status === "placed") { router.replace(`/order/${code}/handoff`); return; }
      setSession(s);

      const [{ data: parts }, { data: items }, { data: pollRests }] = await Promise.all([
        supabase.from("participants").select().eq("session_id", s.id),
        supabase.from("cart_items").select().eq("session_id", s.id),
        supabase.from("poll_restaurants").select().eq("session_id", s.id),
      ]);

      if (parts) setParticipants(parts);
      if (items) setCartItems(items);
      if (pollRests) setPollRestaurants(pollRests);

      const me = (parts ?? []).find((p: Participant & { is_host: boolean }) => p.id === myId);
      if (!me?.is_host) { setNotHost(true); setLoading(false); return; }

      const ids = activeRestaurantIds(s, pollRests ?? []);
      setTips(Object.fromEntries(ids.map((id) => [id, 15])));
      setLoading(false);
    }
    load();
  }, [code, router]);

  function buildBreakdowns(): RestaurantBreakdown[] {
    if (!session) return [];
    return activeRestaurantIds(session, pollRestaurants)
      .map((rid) => {
        const restaurant = getRestaurant(rid);
        if (!restaurant) return null;

        const tipPercent = tips[rid] ?? 15;
        const participantRows = participants
          .map((p) => {
            const items = cartItems.filter(
              (c) => c.participant_id === p.id && c.restaurant_id === rid
            );
            const subtotal = items.reduce((s, c) => s + Number(c.item_price) * c.quantity, 0);
            return { participant: p, items, subtotal };
          })
          .filter((row) => row.items.length > 0);

        const subtotal = participantRows.reduce((s, row) => s + row.subtotal, 0);
        const tax = subtotal * TAX_RATE;
        const tipAmount = subtotal * (tipPercent / 100);
        const total = subtotal + DELIVERY_FEE + SERVICE_FEE + tax + tipAmount;

        return { restaurant, participantRows, subtotal, tax, tipPercent, tipAmount, total };
      })
      .filter((b): b is RestaurantBreakdown => b !== null && b.participantRows.length > 0);
  }

  async function handleFinalize() {
    if (!session) return;
    setFinalizing(true);
    setError("");

    const breakdowns = buildBreakdowns();
    const grandTotal = breakdowns.reduce((s, b) => s + b.total, 0);

    const { error: err } = await supabase
      .from("sessions")
      .update({
        status: "placed",
        delivery_service: deliveryService,
        checkout_data: {
          delivery_service: deliveryService,
          grand_total: grandTotal,
          restaurants: breakdowns.map((b) => ({
            restaurant_id: b.restaurant.id,
            subtotal: b.subtotal,
            delivery_fee: DELIVERY_FEE,
            service_fee: SERVICE_FEE,
            tax: b.tax,
            tip_percent: b.tipPercent,
            tip_amount: b.tipAmount,
            total: b.total,
          })),
        },
      })
      .eq("id", session.id);

    if (err) {
      setError("Couldn't finalize. Try again.");
      setFinalizing(false);
      return;
    }

    router.push(`/order/${code}/handoff`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </main>
    );
  }

  if (notHost) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-2">Only the host can access checkout.</p>
          <Link href={`/order/${code}`} className="text-orange-500 hover:underline">
            ← Back to order
          </Link>
        </div>
      </main>
    );
  }

  const breakdowns = buildBreakdowns();
  const grandTotal = breakdowns.reduce((s, b) => s + b.total, 0);

  return (
    <main className="min-h-screen bg-orange-50 pb-10">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">Checkout</h1>
        <Link href={`/order/${code}`} className="text-sm text-orange-500 hover:underline">
          ← Back to order
        </Link>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Delivery service */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-semibold text-gray-700 mb-3">Ordering via</p>
          <div className="flex gap-3">
            {(["ubereats", "doordash"] as const).map((svc) => (
              <button
                key={svc}
                onClick={() => setDeliveryService(svc)}
                className={`flex-1 py-3 rounded-xl border-2 font-semibold text-sm transition-colors ${
                  deliveryService === svc
                    ? "border-orange-500 bg-orange-50 text-orange-700"
                    : "border-gray-200 text-gray-500 hover:border-orange-300"
                }`}
              >
                {svc === "ubereats" ? "Uber Eats" : "DoorDash"}
              </button>
            ))}
          </div>
        </div>

        {/* Per-restaurant breakdown */}
        {breakdowns.map((b) => (
          <div key={b.restaurant.id} className="bg-white rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-800">{b.restaurant.name}</h2>

            {/* Items per person */}
            <div className="space-y-4">
              {b.participantRows.map((row) => (
                <div key={row.participant.id}>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    {row.participant.name}
                  </p>
                  {row.items.map((c) => (
                    <div
                      key={c.id}
                      className="flex justify-between text-sm text-gray-500 py-0.5 pl-3"
                    >
                      <span>
                        {c.item_name} ×{c.quantity}
                      </span>
                      <span>${(Number(c.item_price) * c.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-medium text-gray-600 pl-3 pt-1 border-t border-gray-50 mt-1">
                    <span>Subtotal</span>
                    <span>${row.subtotal.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Fees + tip */}
            <div className="border-t border-gray-100 pt-4 space-y-2">
              <FeeRow label="Restaurant subtotal" value={b.subtotal} />
              <FeeRow label="Delivery fee" value={DELIVERY_FEE} />
              <FeeRow label="Service fee" value={SERVICE_FEE} />
              <FeeRow label={`Tax (${(TAX_RATE * 100).toFixed(0)}%)`} value={b.tax} />

              <div className="flex items-center justify-between py-1">
                <span className="text-sm text-gray-600">Tip</span>
                <div className="flex gap-1.5">
                  {TIP_OPTIONS.map((pct) => (
                    <button
                      key={pct}
                      onClick={() =>
                        setTips((prev) => ({ ...prev, [b.restaurant.id]: pct }))
                      }
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors ${
                        (tips[b.restaurant.id] ?? 15) === pct
                          ? "bg-orange-500 text-white"
                          : "bg-gray-100 text-gray-500 hover:bg-orange-100 hover:text-orange-600"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <FeeRow label={`Tip (${b.tipPercent}%)`} value={b.tipAmount} />

              <div className="flex justify-between text-base font-bold text-gray-800 pt-3 border-t border-gray-100">
                <span>Restaurant total</span>
                <span>${b.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}

        {/* Grand total + finalize */}
        <div className="bg-orange-500 text-white rounded-2xl p-6 shadow-sm">
          <div className="flex justify-between text-xl font-bold mb-5">
            <span>Group Total</span>
            <span>${grandTotal.toFixed(2)}</span>
          </div>
          {error && <p className="text-orange-100 text-sm mb-3">{error}</p>}
          <button
            onClick={handleFinalize}
            disabled={finalizing || breakdowns.length === 0}
            className="w-full bg-white hover:bg-orange-50 text-orange-600 font-bold py-3 rounded-xl transition-colors disabled:opacity-60"
          >
            {finalizing ? "Finalizing..." : "Finalize Order →"}
          </button>
        </div>
      </div>
    </main>
  );
}

function FeeRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm text-gray-500">
      <span>{label}</span>
      <span>${value.toFixed(2)}</span>
    </div>
  );
}
