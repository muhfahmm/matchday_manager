import {
  Component,
  StrictMode,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import "./styles/root.css";
import { App } from "./App";

interface AppErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Application rendering failed.", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas p-6 text-ink">
        <section
          role="alert"
          className="w-full max-w-3xl rounded-panel border border-rose-500/50 bg-surface p-6 shadow-2xl"
        >
          <h1 className="text-lg font-extrabold text-rose-300">
            Matchday Manager mengalami error
          </h1>
          <p className="mt-3 break-words text-sm text-ink">
            {this.state.error.message || "Terjadi kesalahan saat menampilkan aplikasi."}
          </p>
          <details className="mt-4">
            <summary className="cursor-pointer text-xs font-bold text-ink-muted">
              Detail error
            </summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-menu bg-elevated p-3 text-[11px] text-ink-muted">
              {this.state.error.stack ?? "Stack trace tidak tersedia."}
            </pre>
          </details>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
          >
            Muat ulang aplikasi
          </button>
        </section>
      </main>
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
