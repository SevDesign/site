// Demo NEW | Mobilidade Elétrica (demos/new-sobral/)
import { initStorefront } from '../shared/js/index.js';
import { loadStoreConfig } from '../shared/js/store-source.js';

initStorefront(await loadStoreConfig(() => import('./store.js')));
