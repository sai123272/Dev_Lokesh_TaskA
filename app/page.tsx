"use client";
import { useState } from "react";

type SearchResult = { id: string; title: string; snippet: string; score: number };
export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [summary, setSummary] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  async function onSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setMessage("");
    setSummary("");
    setLoading(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResults([]);
        setError(data?.error ?? "Something went wrong");
      } else {
        setResults(data.results ?? []);
        setSummary(data.summary ?? "");
        setMessage(data.message ?? "");
      }
    } catch (err) {
      setError("Network error. Please try again.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen mx-auto max-w-2xl p-6 flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Mini Search</h1>
      <form onSubmit={onSearch} className="flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          placeholder="Search FAQs (e.g., trust badges)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          className="border rounded px-4 py-2 disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      {error && (
        <div className="text-red-600 text-sm">{error}</div>
      )}

      {!loading && !error && message && (
        <div className="text-gray-600 text-sm">{message}</div>
      )}

      {!loading && !error && results.length > 0 && (
        <section className="space-y-4">
          {summary && (
            <p className="text-sm text-gray-700 bg-gray-50 border rounded p-3">{summary}</p>
          )}
          {results.map((r) => (
            <article key={r.id} className="border rounded p-3">
              <h2 className="font-medium">{r.title}</h2>
              <p className="text-sm text-gray-700">{r.snippet}</p>
            </article>
          ))}
        </section>
      )}

      {!loading && !error && results.length === 0 && !message && (
        <p className="text-sm text-gray-500">Try a search to see results.</p>
      )}
    </main>
  );
}

