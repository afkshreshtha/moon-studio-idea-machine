"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type TitleOption = {
  angle: string;
  text: string;
};

type ReleaseKit = {
  titles: TitleOption[];
  description: string;
  hashtags: string[];
  tags: string[];
};

type HistoryItem = {
  id: string;
  format: string;
  topic: string;
  kit: ReleaseKit;
  createdAt: string;
};

const FORMATS = [
  "Original Song / Music Video",
  "AI Short Film / Trailer",
  "Behind-the-Scenes / YouTube Short",
];

const SAMPLE_PROMPTS = [
  {
    format: "Original Song / Music Video",
    topic:
      "Late-night lo-fi synthwave track about driving through rain-soaked Tokyo streets with analog tape warmth",
  },
  {
    format: "AI Short Film / Trailer",
    topic:
      "A 3-minute sci-fi short film where an archivist discovers memories stored inside abandoned vinyl records",
  },
];
const STORAGE_KEY = "studio_idea_history";
const STORAGE_EVENT = "studio-history-change";

function subscribeHistory(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getHistorySnapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerHistorySnapshot(): string {
  return "[]";
}
export default function Home() {
  const [format, setFormat] = useState(FORMATS[0]);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReleaseKit | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const rawHistory = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot,
  );

  const history = useMemo<HistoryItem[]>(() => {
    try {
      const parsed = JSON.parse(rawHistory);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawHistory]);

  const saveHistory = (items: HistoryItem[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, topic }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate metadata.");
        return;
      }

      setResult(data);
      const entry: HistoryItem = {
        id: crypto.randomUUID(),
        format,
        topic: topic.trim(),
        kit: data,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      saveHistory([entry, ...history].slice(0, 6));
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyFullKit = () => {
    if (!result) return;
    const full = [
      "TITLE OPTIONS:",
      ...result.titles.map((t, i) => `${i + 1}. [${t.angle}] ${t.text}`),
      "\nDESCRIPTION:",
      result.description,
      "\nHASHTAGS:",
      result.hashtags.join(" "),
      "\nSTUDIO TAGS:",
      result.tags.join(", "),
    ].join("\n");
    handleCopy("full-kit", full);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <header className="space-y-2 border-b border-zinc-800 pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/50 px-3 py-1 rounded-full">
            Studio Release Utility
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            YouTube Release Idea Machine
          </h1>
          <p className="text-zinc-400 text-sm">
            Turn a song concept or short film brief into mobile-tested YouTube
            titles, descriptions, hashtags, and Studio tags in seconds.
          </p>
        </header>

        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
              1. Release Format
            </label>
            <div className="flex flex-wrap gap-2">
              {FORMATS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFormat(item)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition border ${
                    format === item
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="topic"
                className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                2. Song or Film Concept
              </label>
              <div className="flex gap-2">
                {SAMPLE_PROMPTS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setFormat(sample.format);
                      setTopic(sample.topic);
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                  >
                    Try sample {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="topic"
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe the mood, genre, story hook, instruments, or visual style..."
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-950/60 border border-red-800/60 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm text-white transition"
          >
            {loading ? "Generating Release Kit..." : "Generate YouTube Kit"}
          </button>
        </form>

        {/* Results */}
        {result && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Generated Release Kit</h2>
              <button
                onClick={copyFullKit}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition"
              >
                {copiedKey === "full-kit"
                  ? "Copied Full Kit!"
                  : "Copy Full Kit"}
              </button>
            </div>

            {/* Titles */}
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-6 space-y-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Title Angles (Mobile Safe ≤ 60 chars)
              </h3>
              <div className="space-y-2.5">
                {result.titles.map((t, i) => {
                  const len = t.text.length;
                  const safe = len <= 60;
                  return (
                    <div
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-indigo-400">
                            {t.angle}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full ${
                              safe
                                ? "bg-emerald-950 text-emerald-300 border border-emerald-800/50"
                                : "bg-amber-950 text-amber-300 border border-amber-800/50"
                            }`}
                          >
                            {len} chars{" "}
                            {safe ? "• Mobile fit" : "• May truncate"}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-zinc-100">
                          {t.text}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCopy(`title-${i}`, t.text)}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition"
                      >
                        {copiedKey === `title-${i}` ? "Copied" : "Copy"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  YouTube Description
                </h3>
                <button
                  onClick={() => handleCopy("desc", result.description)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 transition"
                >
                  {copiedKey === "desc" ? "Copied" : "Copy Description"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl p-4 leading-relaxed">
                {result.description}
              </pre>
            </div>

            {/* Hashtags & Tags */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Hashtags
                  </h3>
                  <button
                    onClick={() =>
                      handleCopy("hashtags", result.hashtags.join(" "))
                    }
                    className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200"
                  >
                    {copiedKey === "hashtags" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.hashtags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-md text-indigo-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Studio Tags (CSV)
                  </h3>
                  <button
                    onClick={() => handleCopy("tags", result.tags.join(", "))}
                    className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200"
                  >
                    {copiedKey === "tags" ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-lg p-3 leading-relaxed">
                  {result.tags.join(", ")}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Recent History */}
        {history.length > 0 && (
          <section className="border-t border-zinc-800 pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Recent Runs (Saved Locally)
              </h3>
              <button
                onClick={() => saveHistory([])}
                className="text-xs text-zinc-500 hover:text-zinc-300"
              >
                Clear history
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setFormat(item.format);
                    setTopic(item.topic);
                    setResult(item.kit);
                  }}
                  className="text-left p-3 rounded-xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800/80 transition"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                    <span>{item.format}</span>
                    <span>{item.createdAt}</span>
                  </div>
                  <p className="text-xs text-zinc-200 line-clamp-1">
                    {item.topic}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
