// If one Trends section hits an error, show a note in that section instead of blanking the whole app.
import { Component, type ReactNode } from 'react';

export class SectionBoundary extends Component<{ name: string; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidCatch(e: unknown) {
    console.error(`Trends: ${this.props.name} crashed`, e);
  }
  render() {
    if (this.state.error) {
      return (
        <section className="card">
          <p className="card__hint">
            Something went wrong showing {this.props.name}. The rest of Trends still works. (Error: {this.state.error})
          </p>
        </section>
      );
    }
    return this.props.children;
  }
}
