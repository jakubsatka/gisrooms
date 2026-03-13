import {ThemeProvider} from '@sqlrooms/ui';
import {createRoot} from 'react-dom/client';
import './index.css';
import {Room} from './room';

import {configureMonacoLoader} from '@sqlrooms/monaco-editor';
import * as monaco from 'monaco-editor';

import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
configureMonacoLoader({monaco, workers: {default: editorWorker}});

// StrictMode omitted: Monaco editor always-mounted in the layout crashes
// with "InstantiationService has been disposed" under React 19 StrictMode.
createRoot(document.getElementById('root')!).render(
  <ThemeProvider defaultTheme="dark" storageKey="gis-analyst-ui-theme">
    <Room />
  </ThemeProvider>,
);
