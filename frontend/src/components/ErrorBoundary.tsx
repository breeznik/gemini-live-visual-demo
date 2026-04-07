import { Component, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: string; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: "" };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          width: "100%", height: "100vh", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", background: "var(--bg)", gap: "16px",
        }}>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--text)" }}>Something went wrong</p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text-tertiary)", maxWidth: "400px", textAlign: "center" }}>
            {this.state.error}
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 24px", fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 500,
              background: "var(--accent)", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer",
            }}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
