import { useEffect, useRef, useState } from "react";
import { cinemaApi } from "@/lib/cinema";

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, string | number>,
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-identity="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("script")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.dataset.googleIdentity = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("script"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function GoogleSignInButton({
  onCredential,
  onError,
}: {
  onCredential: (credential: string) => void;
  onError?: (message: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [notice, setNotice] = useState("");
  onCredentialRef.current = onCredential;
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;

    async function mount() {
      const config = await cinemaApi.googleConfig();
      if (cancelled) return;
      if (!config.clientId) {
        setNotice("Thêm GOOGLE_CLIENT_ID vào file .env rồi khởi động lại server.");
        return;
      }
      await loadGoogleScript();
      if (cancelled || !hostRef.current || !window.google) return;
      window.google.accounts.id.initialize({
        client_id: config.clientId,
        callback: (response) => {
          if (response.credential) {
            onCredentialRef.current(response.credential);
            return;
          }
          onErrorRef.current?.("Google không trả về thông tin đăng nhập");
        },
      });
      hostRef.current.innerHTML = "";
      const width = Math.max(240, Math.min(360, hostRef.current.clientWidth));
      window.google.accounts.id.renderButton(hostRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width,
        logo_alignment: "left",
      });
    }

    mount().catch(() => {
      if (!cancelled) setNotice("Không tải được đăng nhập Google");
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (notice) {
    return (
      <div>
        <button
          type="button"
          disabled
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white px-4 py-3 text-sm font-semibold text-black/40"
        >
          <GoogleMark />
          Đăng nhập bằng Google
        </button>
        <p className="mt-2 text-center text-[11px] leading-5 text-white/35">{notice}</p>
      </div>
    );
  }

  return <div ref={hostRef} className="flex min-h-11 justify-center overflow-hidden rounded-xl" />;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4 5.5l6.3 5.3C39.8 36.7 44 31 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}
