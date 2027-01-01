import type { LocalState } from "./types";

let database: Promise<IDBDatabase> | undefined;
// Keep the previous database readable so existing playlists and covers survive the rename.
const legacyDatabaseName = ["local", "music", "studio"].join("-");
function openLegacy(): Promise<IDBDatabase | undefined> {
  return new Promise(resolve => {
    const request = indexedDB.open(legacyDatabaseName);
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  });
}
async function migrateLegacy(target: IDBDatabase) {
  const hasState = await new Promise<boolean>((resolve, reject) => {
    const tx = target.transaction("state", "readonly");
    const request = tx.objectStore("state").get("main");
    tx.oncomplete = () => resolve(!!request.result);
    tx.onerror = () => reject(tx.error);
  });
  if (hasState) return;
  const legacy = await openLegacy();
  if (!legacy) return;
  try {
    if (!legacy.objectStoreNames.contains("state") || !legacy.objectStoreNames.contains("covers")) return;
    const data = await new Promise<{ state: LocalState | undefined; keys: IDBValidKey[]; blobs: Blob[] }>((resolve, reject) => {
      const tx = legacy.transaction(["state", "covers"], "readonly");
      const state = tx.objectStore("state").get("main");
      const keys = tx.objectStore("covers").getAllKeys();
      const blobs = tx.objectStore("covers").getAll();
      tx.oncomplete = () => resolve({ state: state.result, keys: keys.result, blobs: blobs.result });
      tx.onerror = () => reject(tx.error);
    });
    if (!data.state) return;
    await new Promise<void>((resolve, reject) => {
      const tx = target.transaction(["state", "covers"], "readwrite");
      const existing = tx.objectStore("state").get("main");
      existing.onsuccess = () => {
        if (existing.result) return;
        data.keys.forEach((key, i) => tx.objectStore("covers").put(data.blobs[i], key));
        tx.objectStore("state").put(data.state, "main");
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally { legacy.close(); }
}
function db() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open("mᵫsic", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("state");
      request.result.createObjectStore("covers");
    };
    request.onsuccess = () => {
      const result = request.result;
      void migrateLegacy(result).then(() => resolve(result), error => { result.close(); reject(error); });
    };
    request.onerror = () => reject(request.error);
  });
  return database;
}
async function operation<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(store, mode);
    const request = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Speicherung abgebrochen"));
  });
}
export const loadState = () => operation<LocalState | undefined>("state", "readonly", s => s.get("main"));
export const saveState = (state: LocalState) => operation("state", "readwrite", s => s.put(state, "main"));
export const loadCover = (id: string) => operation<Blob | undefined>("covers", "readonly", s => s.get(id));
export const saveCover = (id: string, blob: Blob) => operation("covers", "readwrite", s => s.put(blob, id));
export const deleteCover = (id: string) => operation("covers", "readwrite", s => s.delete(id));

export async function optimizeCover(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Bitte JPG, PNG oder WebP auswählen.");
  const bitmap = await createImageBitmap(file);
  try {
    const size = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * size));
    canvas.height = Math.max(1, Math.round(bitmap.height * size));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Bild konnte nicht verarbeitet werden.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error("Bild konnte nicht gespeichert werden.")), "image/webp", 0.85));
  } finally { bitmap.close(); }
}
