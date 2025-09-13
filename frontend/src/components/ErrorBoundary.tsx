import React from 'react';
import { Alert, Card, Button } from 'react-bootstrap';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="mt-4">
          <Card.Header>
            <Card.Title className="text-danger">页面加载错误</Card.Title>
          </Card.Header>
          <Card.Body>
            <Alert variant="danger">
              <Alert.Heading>抱歉，页面出现了错误</Alert.Heading>
              <p>
                页面在渲染过程中遇到了问题。这可能是由于数据加载失败或组件错误导致的。
              </p>
              {this.state.error && (
                <details className="mt-3">
                  <summary>错误详情</summary>
                  <pre className="mt-2 p-2 bg-light border rounded">
                    {this.state.error.message}
                    {this.state.error.stack && '\n\n' + this.state.error.stack}
                  </pre>
                </details>
              )}
            </Alert>
            <div className="d-flex gap-2">
              <Button 
                variant="primary" 
                onClick={() => window.location.reload()}
              >
                刷新页面
              </Button>
              <Button 
                variant="secondary" 
                onClick={() => window.history.back()}
              >
                返回上一页
              </Button>
            </div>
          </Card.Body>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
