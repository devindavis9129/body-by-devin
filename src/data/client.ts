/**
 * Creates the single storage backend the app uses.
 *
 * To switch to a cloud database later: build a class that implements
 * DataStore (see ./store.ts) and create it here instead of IndexedDbStore.
 */
import { IndexedDbStore } from './indexedDbStore';
import { LOCAL_USER_ID } from './defaults';
import type { DataStore } from './store';

export const data: DataStore = new IndexedDbStore(LOCAL_USER_ID);
