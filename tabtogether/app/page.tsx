import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-orange-50 flex flex-col items-center justify-center px-4">
      {/* Hero */}
      <div className="text-center max-w-xl">
        <h1 className="text-5xl font-bold text-orange-600 mb-3">TabTogether</h1>
        <p className="text-lg text-gray-600 mb-10">
          Group food ordering, minus the chaos. Start an order, share a code,
          and let everyone pick what they want.
        </p>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/order/new"
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-8 rounded-2xl text-lg transition-colors"
          >
            Start a Group Order
          </Link>
          <Link
            href="/join"
            className="bg-white hover:bg-orange-50 border-2 border-orange-500 text-orange-600 font-semibold py-3 px-8 rounded-2xl text-lg transition-colors"
          >
            Join an Order
          </Link>
        </div>

        {/* Poll option */}
        <p className="mt-6 text-sm text-gray-500">
          Not sure where to eat?{" "}
          <Link href="/poll/new" className="text-orange-500 font-medium hover:underline">
            Start a poll first
          </Link>
        </p>
      </div>

      {/* How it works */}
      <div className="mt-20 max-w-2xl w-full">
        <h2 className="text-center text-xl font-semibold text-gray-700 mb-8">
          How it works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="text-3xl mb-3">🍕</div>
            <h3 className="font-semibold text-gray-800 mb-1">1. Start an order</h3>
            <p className="text-sm text-gray-500">Choose a restaurant and kick off the group tab.</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="text-3xl mb-3">🔗</div>
            <h3 className="font-semibold text-gray-800 mb-1">2. Share the code</h3>
            <p className="text-sm text-gray-500">Friends join instantly — no account needed.</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="text-3xl mb-3">✅</div>
            <h3 className="font-semibold text-gray-800 mb-1">3. Everyone picks</h3>
            <p className="text-sm text-gray-500">See the full order come together in real time.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
