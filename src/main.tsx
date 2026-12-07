import 'pixi.js/unsafe-eval';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/main.css';
import { ART_URL } from './render/art';
import { App } from './ui/App';

document.documentElement.style.setProperty('--art-chest', `url(${ART_URL.eChest})`);
document.documentElement.style.setProperty('--art-table', `url(${ART_URL.eStreet})`);

document.documentElement.style.setProperty('--art-spin', `url(${ART_URL.eSpin})`);
document.documentElement.style.setProperty('--art-chance', `url(${ART_URL.eChance})`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
