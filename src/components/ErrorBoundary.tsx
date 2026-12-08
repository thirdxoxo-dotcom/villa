import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Villa Paradise ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed.error) {
          displayDetail = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Plain error message
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#141817] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E1D8] rounded-xl p-8 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#1B4D3E]">Villa Paradise</p>
              <h1 className="font-display text-3xl font-semibold text-[#141817]">
                Unable to complete request
              </h1>
              <p className="text-sm text-[#4A524F] leading-relaxed">
                A database or application safeguard interrupted this action. You can reload the
                workspace to resume safely.
              </p>
            </div>
            <div className="p-4 bg-[#F3F1EC] rounded-lg border border-[#E4E1D8] text-xs font-mono text-[#141817] break-words">
              {displayDetail}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-medium rounded-lg hover:bg-[#133A2E] transition-colors cursor-pointer"
            >
              Reload Villa Paradise
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
