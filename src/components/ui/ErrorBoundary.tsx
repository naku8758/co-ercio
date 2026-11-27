import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Captura errores de renderizado y muestra una salida digna, sin pantalla en blanco. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Co-Ercio: error no esperado', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="error-boundary" role="alert" aria-live="assertive">
        <div className="error-boundary-card">
          <span className="error-boundary-mark" aria-hidden="true">
            !
          </span>
          <h1>Algo salió mal</h1>
          <p>
            No pudimos cargar esta sección. Reintenta o vuelve al catálogo; tu información no se
            perdió.
          </p>
          <div className="error-boundary-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => this.setState({ error: null })}
            >
              Reintentar
            </button>
            <a className="btn btn-ghost" href="/">
              Ir al inicio
            </a>
          </div>
          <details>
            <summary>Detalle técnico</summary>
            <code>{this.state.error.message}</code>
          </details>
        </div>
      </main>
    )
  }
}
