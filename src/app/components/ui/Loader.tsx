export function LoadingSpinner({ size = 32, text }: { size?: number; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative flex items-center justify-center">
        <div className="absolute w-14 h-14 border-2 border-secondary/15 rounded-full animate-spin" style={{ animationDuration: "1.5s" }} />
        <svg
          className="text-secondary/60 animate-pulse"
          width={size - 4}
          height={size - 4}
          viewBox="0 0 21 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animationDuration: "1s" }}
        >
          <path d="m3.7 21.3h13.6m-6.2-3.5l8.6-9.5c0.2-0.2 0.2-0.3 0.3-0.4q0-0.1 0-0.2c0-0.1-0.1-0.2-0.3-0.4l-4.1-5c-0.1-0.1-0.2-0.2-0.2-0.2q-0.1-0.1-0.2-0.1c0 0-0.1 0-0.2 0h-9c-0.1 0-0.2 0-0.2 0q-0.1 0-0.2 0.1c0 0-0.1 0.1-0.2 0.2l-4.1 5c-0.2 0.2-0.3 0.3-0.3 0.4q0 0.1 0 0.2c0.1 0.1 0.1 0.2 0.3 0.4l8.6 9.5c0.2 0.2 0.3 0.3 0.4 0.4q0.2 0 0.4 0c0.1-0.1 0.2-0.2 0.4-0.4zm-2.5-15.8l-2 5.8 3.9 10.1 3.9-10.1-2-5.8m-11.1 5.8h18.4" />
        </svg>
      </div>
      {text && <p className="text-sm text-text-secondary tracking-[0.05em]">{text}</p>}
    </div>
  );
}

export default function Loader({ text, variant = "overlay" }: { text?: string; variant?: "overlay" | "page" }) {
  const isPage = variant === "page";
  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center ${isPage ? "bg-[#fff7ee]" : "bg-[#fff7ee]/80 backdrop-blur-[1px]"}`}>
      <div className="relative flex items-center justify-center">
        <div className="absolute w-32 h-32 border-2 border-secondary/10 rounded-full animate-ping" style={{ animationDuration: "2s" }} />
        <div className="absolute w-28 h-28 border border-secondary/20 rounded-full animate-spin" style={{ animationDuration: "3s" }} />

        <svg
          className="w-14 h-14 text-secondary animate-pulse"
          viewBox="0 0 21 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animationDuration: "1.5s" }}
        >
          <path d="m3.7 21.3h13.6m-6.2-3.5l8.6-9.5c0.2-0.2 0.2-0.3 0.3-0.4q0-0.1 0-0.2c0-0.1-0.1-0.2-0.3-0.4l-4.1-5c-0.1-0.1-0.2-0.2-0.2-0.2q-0.1-0.1-0.2-0.1c0 0-0.1 0-0.2 0h-9c-0.1 0-0.2 0-0.2 0q-0.1 0-0.2 0.1c0 0-0.1 0.1-0.2 0.2l-4.1 5c-0.2 0.2-0.3 0.3-0.3 0.4q0 0.1 0 0.2c0.1 0.1 0.1 0.2 0.3 0.4l8.6 9.5c0.2 0.2 0.3 0.3 0.4 0.4q0.2 0 0.4 0c0.1-0.1 0.2-0.2 0.4-0.4zm-2.5-15.8l-2 5.8 3.9 10.1 3.9-10.1-2-5.8m-11.1 5.8h18.4" />
        </svg>
      </div>

      {text && (
        <p className="mt-8 text-sm text-text-secondary tracking-[0.08em]">{text}</p>
      )}

      <div className="mt-10 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-secondary/50"
            style={{
              animation: `loaderDot 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes loaderDot {
          0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
