import { Component } from 'react'
import ErrorScreen from './ErrorScreen.jsx'

// Last safety net: shows a friendly screen instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    return this.state.failed ? <ErrorScreen /> : this.props.children
  }
}
