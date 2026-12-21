// Demo Sol Norte Energia | Energia solar (demos/solar-sobral/)
import { start } from '../shared/js/solar/index.js';

await start(() => import('./store.js'));
