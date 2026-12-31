
import { describe, it, expect, beforeEach } from "vitest";
import {
  saveData,
  loadData,
  removeData,
  type StorageAdapter,
} from "./storage";

function createMockStorage(): StorageAdapter {
  const data = new Map<string, string>();

  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe("Storage utilities", () => {
  let storage: StorageAdapter;

  beforeEach(() => {
    storage = createMockStorage();
  });

  it("saves and loads data", () => {
    const courses = [
      { id: "1", name: "Data Structures" },
      { id: "2", name: "Operating Systems" },
    ];

    saveData("courses", courses, storage);

    expect(loadData("courses", [], storage)).toEqual(courses);
  });

  it("returns fallback when data does not exist", () => {
    expect(loadData("missing", [], storage)).toEqual([]);
  });

  it("removes stored data", () => {
    saveData("test", { value: 10 }, storage);
    removeData("test", storage);

    expect(loadData("test", null, storage)).toBeNull();
  });

  it("returns fallback when stored JSON is corrupted", () => {
    storage.setItem("broken", "{invalid json");

    expect(loadData("broken", [], storage)).toEqual([]);
  });
});
