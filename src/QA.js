export const testerCode = "QA123";
const flag = "shift-tester";
export function testerProfile(url, session, storage) {
  let enabled = false;
  try {
    if (url.searchParams.get("test") === testerCode) session.setItem(flag, "1");
    enabled = session.getItem(flag) === "1";
  } catch {
    enabled = url.searchParams.get("test") === testerCode;
  }
  if (!enabled) return { enabled, storage };
  return {
    enabled,
    storage: storage && {
      getItem: (key) => storage.getItem("qa-" + key) ?? storage.getItem(key),
      setItem: (key, value) => storage.setItem("qa-" + key, value),
      removeItem: (key) => storage.setItem("qa-" + key, "null"),
    },
  };
}
export function exitTester(session) {
  session.removeItem(flag);
}
