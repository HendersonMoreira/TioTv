import { Component, Suspense, lazy, type ComponentType, type ReactNode } from 'react';

// Um deploy novo apaga os arquivos antigos; quem estava com a aba aberta precisa recarregar.
class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="status error" role="alert">
        <p>Nao foi possivel carregar esta pagina.</p>
        <button type="button" className="account-btn" onClick={() => window.location.reload()}>Recarregar</button>
      </div>
    );
  }
}

export function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>) {
  const Page = lazy(async () => ({ default: await load() })) as unknown as ComponentType<P>;

  return function LazyPage(props: P) {
    return (
      <PageErrorBoundary>
        <Suspense fallback={<p className="status">Carregando...</p>}>
          <Page {...props} />
        </Suspense>
      </PageErrorBoundary>
    );
  };
}
