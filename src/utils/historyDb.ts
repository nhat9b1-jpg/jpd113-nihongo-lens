import type { AnkiCard, BackupPayload, HistoryEntry } from '../types';

const DB_NAME = 'jpd113_nihongo_lens_db';
const DB_VERSION = 1;
const STORE_NAME = 'history';

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không mở được IndexedDB.'));
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openHistoryDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const req = action(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Lỗi truy vấn IndexedDB.'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Transaction IndexedDB thất bại.'));
        };
      }),
  );
}

export async function getAllHistoryEntries(): Promise<HistoryEntry[]> {
  try {
    const items = await runTransaction<HistoryEntry[]>('readonly', (store) => store.getAll());
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveHistoryEntry(entry: HistoryEntry): Promise<void> {
  await runTransaction('readwrite', (store) => store.put(entry));
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(id));
}

export async function clearAllHistoryEntries(): Promise<void> {
  await runTransaction('readwrite', (store) => store.clear());
}

export async function putManyHistoryEntries(entries: HistoryEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const db = await openHistoryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể nhập lịch sử vào IndexedDB.'));
    };
  });
}

/**
 * Tải file JSON sao lưu lịch sử & Giỏ Anki (KHÔNG bao gồm Gemini API Key).
 */
export function downloadBackupJson(
  lessonSource: string,
  basket: AnkiCard[],
  history: HistoryEntry[],
): void {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    lessonSource,
    basket,
    history,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const a = document.createElement('a');
  a.href = url;
  a.download = `JPD113_Backup_${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Kiểm tra cấu trúc tối thiểu của file JSON sao lưu trước khi khôi phục.
 */
export function parseBackupJson(rawText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File không phải định dạng JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cấu trúc file sao lưu không hợp lệ.');
  }

  const obj = parsed as Partial<BackupPayload>;
  const basket = Array.isArray(obj.basket) ? obj.basket : [];
  const history = Array.isArray(obj.history)
    ? obj.history.filter(
        (h): h is HistoryEntry =>
          Boolean(
            h &&
              typeof h.id === 'string' &&
              typeof h.createdAt === 'string' &&
              h.result &&
              Array.isArray(h.result.dialogues) &&
              Array.isArray(h.result.grammar) &&
              Array.isArray(h.result.ankiCards),
          ),
      )
    : [];

  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    lessonSource: typeof obj.lessonSource === 'string' ? obj.lessonSource : '',
    basket,
    history,
  };
}
