import { createRoot } from 'react-dom/client';
import { createSession } from '../game/session';
import { createAudio } from '../game/view/audio';
import { App } from './App';
import '@fontsource-variable/anek-latin';
import './style.css';

const query = new URLSearchParams(location.search);
const number = (name: string) => (query.has(name) ? Number(query.get(name)) || undefined : undefined);
const session = createSession({ seed: number('seed'), duration: number('duration') });

Object.assign(window, { __finfinity: { snapshot: () => structuredClone(session.game) } });

createRoot(document.getElementById('root')!).render(<App session={session} audio={createAudio()} />);
