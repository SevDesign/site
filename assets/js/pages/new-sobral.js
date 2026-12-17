// Demo NEW | Mobilidade Elétrica (demos/new-sobral/)
import { initStorefront } from '../storefront/index.js';
import { loadStoreConfig } from '../storefront/store-source.js';

initStorefront(await loadStoreConfig(() => import('../stores/new-sobral.js')));
