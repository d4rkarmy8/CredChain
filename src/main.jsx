import React, { Component } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return <main style={{ padding: 32, color: "#e6eefb" }}>
        <h1 style={{ letterSpacing: 0 }}>CredChain could not start</h1>
        <p>Please send this message to the developer:</p>
        <pre style={{ whiteSpace: "pre-wrap", color: "#ffb4b4" }}>{this.state.error.message}</pre>
      </main>;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><ErrorBoundary><App /></ErrorBoundary></React.StrictMode>
);
