import { render } from 'preact';
import './styles/themes.css';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import { App } from './App';
import { loadSettings } from './state/settings';

// The settings first: the first picture already has the theme, the language and the title bar.
// Until then the window shows the ground of the theme, which the Rust side gave it.
const start = () => render(<App />, document.getElementById('app')!);
loadSettings().then(start, start);
