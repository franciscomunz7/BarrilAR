import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('BarrilAR ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText p-6">
          <div className="max-w-md w-full rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-6 text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-down/15 text-down">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold mb-2">Algo salió mal</h1>
            <p className="text-sm text-lightMuted dark:text-darkMuted mb-5">
              Ocurrió un error inesperado al mostrar esta sección de BarrilAR. Podés recargar la
              página para continuar.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-lg bg-amberOil hover:bg-amberOil-hover px-4 py-2 text-sm font-semibold text-darkBg transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
