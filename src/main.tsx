import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import outputs from '../amplify_outputs.json';
import App from './App';
import '@aws-amplify/ui-react/styles.css';
import './styles.css';

Amplify.configure(outputs);

const root = createRoot(document.getElementById('root')!);
const preview = import.meta.env.DEV ? new URLSearchParams(location.search).get('preview') : null;

if (preview) {
  // Development-only gallery of screens with sample data.
  import('./Preview').then(({ default: Preview }) => root.render(<Preview view={preview} />));
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
