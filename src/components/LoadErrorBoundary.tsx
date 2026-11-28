import { Component, type ReactNode } from 'react';
import type { Messages } from '../i18n';
import { reloadOnce } from './reloadOnce';

// Ottaa kiinni laiskasti ladattavan sivun (React.lazy) latausvirheen, esim. kun uusi julkaisu
// on poistanut vanhan pakettitiedoston tai verkko katkesi. Ilman tätä koko sovellus tyhjenisi.

interface Props {
  messages: Messages['loadError'];
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class LoadErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Sivun lataus epäonnistui', error);
    reloadOnce();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { title, text, reload } = this.props.messages;
    return (
      <div className="app load-error" role="alert">
        <h1>{title}</h1>
        <p>{text}</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          {reload}
        </button>
      </div>
    );
  }
}
