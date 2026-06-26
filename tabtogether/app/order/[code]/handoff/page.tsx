"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getRestaurant } from "@/lib/restaurants";

type CheckoutRestaurant = {
  restaurant_id: string;
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  tax: number;
  tip_percent: number;
  tip_amount: number;
  total: number;
};

type CheckoutData = {
  delivery_service: string;
  grand_total: number;
  restaurants: CheckoutRestaurant[];
};

type Session = {
  id: string;
  code: string;
  restaurant_id: string | null;
  status: string;
  checkout_data: CheckoutData | null;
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

export default function Handoff() {
  const params = useParams();
  const code = params.code as string;
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [pollRestaurants, setPollRestaurants] = useState<PollRestaurant[]>([]);

  useEffect(() => {
    async function load() {
      const { data: s } = await supabase.from("sessions").select().eq("code", code).single();
      if (!s) { router.replace("/"); return; }
      if (s.status !== "placed") { router.replace(`/order/${code}`); return; }
      setSession(s);

      const [{ data: parts }, { data: items }, { data: pollRests }] = await Promise.all([
        supabase.from("participants").select().eq("session_id", s.id),
        supabase.from("cart_items").select().eq("session_id", s.id),
        supabase.from("poll_restaurants").select().eq("session_id", s.id),
      ]);

      if (parts) setParticipants(parts);
      if (items) setCartItems(items);
      if (pollRests) setPollRestaurants(pollRests);
    }
    load();
  }, [code, router]);

  if (!session?.checkout_data) {
    return (
      <main className="min-h-screen bg-orange-50 flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </main>
    );
  }

  const { checkout_data: cd } = session;
  const serviceLabel = cd.delivery_service === "ubereats" ? "Uber Eats" : "DoorDash";

  function serviceUrl(restaurantName: string): string {
    const q = encodeURIComponent(restaurantName);
    return cd.delivery_service === "ubereats"
      ? `https://www.ubereats.com/search?q=${q}`
      : `https://www.doordash.com/search/store/?q=${q}`;
  }

  function getActiveRestaurantIds(): string[] {
    const winners = pollRestaurants.filter((pr) => pr.is_winner);
    if (winners.length > 0) return winners.map((pr) => pr.restaurant_id);
    if (session.restaurant_id) return [session.restaurant_id];
    return [];
  }

  const activeIds = getActiveRestaurantIds();

  return (
    <main className="min-h-screen bg-orange-50 pb-10">
      <header className="bg-white border-b border-gray-100 px-6 py-4">
        <h1 className="text-xl font-bold text-gray-800">Order placed!</h1>
        <p className="text-sm text-gray-400 mt-0.5">Ordering via {serviceLabel}</p>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {activeIds.map((rid) => {
          const restaurant = getRestaurant(rid);
          const rc = cd.restaurants.find((r) => r.restaurant_id === rid);
          const restaurantItems = cartItems.filter((c) => c.restaurant_id === rid);
          if (!restaurant || !rc || restaurantItems.length === 0) return null;

          // Flat checklist: one row per (person, item)
          const checklist = participants.flatMap((p) =>
            restaurantItems
              .filter((c) => c.participant_id === p.id)
              .map((c) => ({
                key: c.id,
                itemName: c.item_name,
                quantity: c.quantity,
                person: p.name,
              }))
          );

          return (
            <div key={rid} className="bg-white rounded-2xl p-6 shadow-sm space-y-5">
              {/* Restaurant header + open button */}
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-lg font-bold text-gray-800">{restaurant.name}</h2>
                <a
                  href={serviceUrl(restaurant.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
                >
                  Open on {serviceLabel} ↗
                </a>
              </div>

              {/* Checklist */}
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Add to cart
                </p>
                <div className="space-y-2.5">
                  {checklist.map((row) => (
                    <div key={row.key} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 w-4 h-4 shrink-0 rounded border-2 border-gray-300" />
                      <span className="text-gray-700">
                        <span className="font-medium">{row.itemName}</span>
                        {row.quantity > 1 && (
                          <span className="text-gray-400"> ×{row.quantity}</span>
                        )}
                        <span className="text-gray-400"> — {row.person}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fee summary */}
              <div className="border-t border-gray-100 pt-4 space-y-1.5">
                <SummaryRow label="Subtotal" value={rc.subtotal} />
                <SummaryRow label="Delivery fee" value={rc.delivery_fee} />
                <SummaryRow label="Service fee" value={rc.service_fee} />
                <SummaryRow label={`Tax (${(TAX_RATE * 100).toFixed(0)}%)`} value={rc.tax} />
                <SummaryRow label={`Tip (${rc.tip_percent}%)`} value={rc.tip_amount} />
                <div className="flex justify-between text-base font-bold text-gray-800 pt-2 border-t border-gray-100">
                  <span>Restaurant total</span>
                  <span>${rc.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Grand total */}
        <div className="bg-orange-500 text-white rounded-2xl px-6 py-4 flex justify-between text-xl font-bold">
          <span>Group Total</span>
          <span>${cd.grand_total.toFixed(2)}</span>
        </div>

        <p className="text-center text-sm text-gray-400">
          Done?{" "}
          <Link href="/" className="text-orange-500 hover:underline">
            Start a new order
          </Link>
        </p>
      </div>
    </main>
  );
}

const TAX_RATE = 0.08;

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm text-gray-500">
      <span>{label}</span>
      <span>${value.toFixed(2)}</span>
    </div>
  );
}
