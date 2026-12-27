import './src/styles/tokens.css';
import './src/styles/os.css';
import './src/styles/tools.css';
import './style.css';
import { createRoot } from 'react-dom/client';
import { OsShell } from './src/shell/OsShell';

createRoot(document.getElementById('root')!).render(<OsShell />);
