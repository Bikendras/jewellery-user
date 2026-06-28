"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, X } from "lucide-react";
import {
  useGetChatHistoryQuery,
  useSendChatMessageMutation,
  type ChatMessage,
} from "@/features/chat/chatApi";
import { useAppSelector } from "@/hooks/useAppSelector";

function getCookieToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const cookie = document.cookie || "";
  const tokenRow = cookie
    .split("; ")
    .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="));
  if (!tokenRow) return undefined;
  const token = tokenRow.split("=")[1];
  return token || undefined;
}

function renderTextWithLinks(text: string, className?: string) {
  const t = String(text ?? "");
  const urlRx = /(https?:\/\/[^\s)]+)(?=[\s)]|$)/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = urlRx.exec(t)) !== null) {
    const start = match.index;
    const url = match[1];
    if (start > last) parts.push(t.slice(last, start));
    parts.push(
      <a
        key={`${start}-${url}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={className ?? "underline"}
      >
        {url}
      </a>
    );
    last = start + url.length;
  }
  if (last < t.length) parts.push(t.slice(last));
  return <>{parts}</>;
}

function Bubble({ role, content }: { role: ChatMessage["role"]; content: string }) {
  const isUser = role === "user";
  const isTyping = content === "__LOADING__";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-xl px-4 py-3 text-sm shadow-sm ${
          isUser
            ? "bg-secondary text-white"
            : "bg-[var(--color-beige)] text-[var(--color-primary)]"
        }`}
      >
        {isTyping ? (
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.2s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.1s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
          </span>
        ) : (
          renderTextWithLinks(
            content,
            isUser ? "underline text-white" : "underline text-[var(--color-primary)]"
          )
        )}
      </div>
    </div>
  );
}

export default function ChatWidget() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const getActiveToken = () => getCookieToken();
  // Never read cookies in useState initializer: SSR has no document → hydration mismatch vs client.
  const [activeToken, setActiveToken] = useState<string | undefined>(undefined);

  useEffect(() => {
    setMounted(true);
    setActiveToken(getActiveToken());
  }, []);

  // Keep in sync after login/logout (simple polling)
  useEffect(() => {
    if (!mounted) return;
    const t = setInterval(() => setActiveToken(getActiveToken()), 1000);
    return () => clearInterval(t);
  }, [mounted]);

  const { data, isLoading, refetch } = useGetChatHistoryQuery(
    { limit: 100, cacheBuster: activeToken || "no-token" },
    { skip: !isAuthenticated || !activeToken || !isOpen }
  );
  const [sendMessage, { isLoading: isSending }] = useSendChatMessageMutation();

  const messages = useMemo(() => {
    const fromServer = data?.messages ?? [];
    if (localMessages.length === 0) return fromServer;

    // If server already has the same message(s), don't show optimistic duplicates.
    const serverKey = new Set(fromServer.map((m) => `${m.role}::${m.content}`));
    const optimistic = localMessages.filter((m) => !serverKey.has(`${m.role}::${m.content}`));
    return [...fromServer, ...optimistic];
  }, [data?.messages, localMessages]);

  useEffect(() => {
    if (!isOpen) return;
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [isOpen, messages.length, isSending]);

  if (!mounted) return null;
  if (!isAuthenticated) return null;

  const needsLogin = !activeToken;

  const handleClose = () => {
    setIsOpen(false);
    // Avoid stale optimistic messages if modal was closed mid-send.
    setLocalMessages([]);
  };

  const handleSend = async () => {
    const message = input.trim();
    if (!message) return;
    if (needsLogin) return;
    setInput("");

    const tmpId = `local-${Date.now()}`;
    setLocalMessages((prev) => [
      ...prev,
      { id: tmpId, role: "user", content: message } as ChatMessage,
      { id: `${tmpId}-loading`, role: "assistant", content: "__LOADING__" } as ChatMessage,
    ]);

    try {
      const result = await sendMessage({ message }).unwrap();
      setLocalMessages((prev) =>
        prev.map((m) =>
          m.id === `${tmpId}-loading` ? { id: `${tmpId}-reply`, role: "assistant", content: result.reply } : m,
        ),
      );

      // DB is source of truth. After we have server copy, clear optimistic messages to avoid duplicates.
      await refetch();
      setLocalMessages([]);
    } catch (err) {
      const status =
        typeof err === "object" && err && "status" in err && typeof (err as any).status !== "undefined"
          ? String((err as any).status)
          : undefined;
      const data =
        typeof err === "object" && err && "data" in err
          ? (err as any).data
          : typeof err === "object" && err && "error" in err
            ? (err as any).error
            : undefined;

      const apiMessage =
        typeof data === "string"
          ? data
          : data && typeof data === "object" && (typeof (data as any).messagge === "string" || typeof (data as any).message === "string")
            ? String((data as any).messagge || (data as any).message)
            : undefined;

      const fallback =
        status === "401"
          ? "Unauthorized (401). Please login again / correct token."
          : "Message failed. Please try again.";

      setLocalMessages((prev) => [
        ...prev.map((m) =>
          m.id === `${tmpId}-loading`
            ? ({
                id: `${tmpId}-err`,
                role: "assistant",
                content: apiMessage ? `${apiMessage}${status ? ` (status ${status})` : ""}` : fallback,
              } as ChatMessage)
            : m,
        ),
      ]);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-16 right-5 z-[9998] grid h-14 w-14 place-items-center rounded-full bg-secondary text-white shadow-[0_18px_42px_rgba(34,20,8,0.25)] transition hover:scale-105"
        aria-label="Open chat"
      >
        <MessageCircle className="h-6 w-6" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[9999]" data-lenis-prevent>
          <div className="absolute inset-0 bg-black/40 cursor-pointer" onClick={handleClose} />

          <div
            className="absolute bottom-5 right-5 w-[min(420px,calc(100vw-2.5rem))] overflow-hidden rounded-3xl bg-white shadow-[0_25px_70px_rgba(34,20,8,0.12)]"
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-[var(--color-beige)] bg-white px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-[var(--color-primary)]">MIVORAA</div>
                <div className="text-xs text-[var(--color-text-secondary)]">Jewellery related help</div>
              </div>
              <div className="flex items-center gap-2">
                {!needsLogin && (
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="rounded-xl bg-[var(--color-beige)] px-3 py-2 text-xs text-[var(--color-primary)] transition hover:brightness-95"
                  >
                    Refresh
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="grid h-9 w-9 place-items-center rounded-xl text-[var(--color-text-secondary)] transition hover:bg-[var(--color-beige)]"
                  aria-label="Close chat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div
              ref={scrollerRef}
              className="h-[55vh] space-y-3 overflow-auto bg-[var(--color-bg)] p-4 overscroll-contain"
              data-lenis-prevent
            >
              {needsLogin ? (
                <div className="space-y-4">
                  <Bubble
                    role="assistant"
                    content="Sign in to use the jewellery AI assistant. After login, you can ask questions and your chat history will be saved to your account."
                  />
                  <Link
                    href="/login"
                    className="inline-flex rounded-xl bg-secondary px-4 py-2.5 text-sm font-medium text-white transition hover:scale-105"
                  >
                    Go to login
                  </Link>
                </div>
              ) : isLoading ? (
                <p className="text-sm text-[var(--color-text-secondary)]">Loading chat…</p>
              ) : messages.length === 0 ? (
                <Bubble
                  role="assistant"
                  content="Hi! Main jewellery assistant hoon. Aapko kis type ka jewellery chahiye?"
                />
              ) : (
                messages.map((m) => <Bubble key={m.id} role={m.role} content={m.content} />)
              )}
            </div>

            <div className="border-t border-[var(--color-beige)] bg-white p-3">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={needsLogin ? "Sign in to start chatting…" : "Type your question…"}
                  rows={2}
                  disabled={needsLogin}
                  className="min-h-[44px] flex-1 resize-none rounded-xl bg-[var(--color-bg)] px-4 py-3 text-sm text-[var(--color-primary)] outline-none placeholder:text-[var(--color-text-secondary)] disabled:cursor-not-allowed disabled:opacity-70"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <button
                  onClick={handleSend}
                  disabled={isSending || needsLogin}
                  className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-white transition hover:scale-105 disabled:opacity-60"
                  type="button"
                >
                  {isSending ? "Sending…" : "Send"}
                </button>
              </div>
              <p className="mt-2 text-xs text-[var(--color-text-secondary)]">Enter = send, Shift+Enter = new line</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

