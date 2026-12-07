import { describe, expect, test } from "vitest";
import { addRecent, getRecent } from "./recent";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
}

describe("recent players", () => {
  test("starts empty", () => {
    expect(getRecent(memoryStorage())).toEqual([]);
  });

  test("newest first, without duplicates, at most 5", () => {
    const s = memoryStorage();
    for (const name of ["a", "b", "c", "a", "d", "e", "f"]) addRecent(name, s);
    expect(getRecent(s)).toEqual(["f", "e", "d", "a", "c"]);
  });

  test("ignores corrupt stored data", () => {
    const s = memoryStorage();
    s.setItem("satranc:recent", "{not json");
    expect(getRecent(s)).toEqual([]);
    s.setItem("satranc:recent", JSON.stringify([1, "ok", null]));
    expect(getRecent(s)).toEqual(["ok"]);
  });

  test("storage that throws is treated as empty", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    } as unknown as Storage;
    expect(getRecent(broken)).toEqual([]);
    expect(() => addRecent("x", broken)).not.toThrow();
  });
});
