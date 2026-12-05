import React from 'react';

/**
 * Catches WebGL / React Three Fiber initialization or render errors cleanly
 * so the glassmorphic tutoring HUD remains 100% usable.
 */
export class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'WebGL context could not be initialized.'
    };
  }

  componentDidCatch(error) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex h-full w-full items-center justify-center p-6 text-center"
          role="status"
          aria-live="polite"
        >
          <div className="glass-tutor-light max-w-md rounded-2xl p-6 text-slate-900">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-indigo-700">
              3D Fallback Mode
            </p>
            <h2 className="mt-2 font-display text-lg font-semibold text-slate-900">
              Interactive 3D Canvas Unavailable
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {this.state.message} You can continue using the node selector pills, visual graphs, and Socratic Tutor panel without interruption.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
