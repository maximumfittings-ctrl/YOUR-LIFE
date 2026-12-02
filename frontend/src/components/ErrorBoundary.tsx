import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#0D241C] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-emerald-900/15 rounded-2xl p-6 space-y-4">
            <h1 className="text-xl font-semibold text-[#0D3B2E]">LIFE — YOUR LIFE</h1>
            <p className="text-sm text-slate-700">
              Something went wrong while rendering this view. Please reload or switch back to Demo Mode.
            </p>
            <pre className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-x-auto text-rose-700">
              {this.state.message}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium hover:bg-[#114232] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
