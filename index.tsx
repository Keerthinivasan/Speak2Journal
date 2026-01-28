import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

const rootElement = document.getElementById('root');
if (!rootElement) {
  const msg = "FATAL ERROR: Could not find root element 'root' in index.html";
  console.error(msg);
  document.body.innerHTML = `<div style="color:red; padding:20px; font-size:20px;">${msg}</div>`;
  throw new Error(msg);
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);