/**
 * The state layer's public surface. Since spec 0014 Phase 6 it holds only the
 * mode choice in browser storage; the member's real data lives in Supabase.
 */

export {
  isModeChoice,
  MODE_CHOICES,
  MODE_STORAGE_KEY,
  readChoice,
  validateMode,
  writeChoice,
  type ModeChoice,
  type StoredMode,
} from '@/state/mode'
export { parseJson, STORE_VERSION } from '@/state/shapes'
export { createBrowserStorage, createMemoryStorage, type StorageAdapter } from '@/state/storage'
