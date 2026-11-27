import { useLayoutEffect, useState } from "react";

export type UiVersion = "v1" | "v2";
export const uiVersionKey = "rebalance-advisor.uiVersion";

export function loadUiVersion(): UiVersion {
  try {
    return window.localStorage.getItem(uiVersionKey) === "v2" ? "v2" : "v1";
  } catch {
    return "v1";
  }
}

export function saveUiVersion(version: UiVersion): boolean {
  try {
    window.localStorage.setItem(uiVersionKey, version);
    return true;
  } catch {
    return false;
  }
}

export function useUiPreference() {
  const [version, setVersion] = useState<UiVersion>(loadUiVersion);
  const [message, setMessage] = useState("");

  useLayoutEffect(() => {
    document.documentElement.dataset["uiVersion"] = version;
    return () => { delete document.documentElement.dataset["uiVersion"]; };
  }, [version]);

  const applyVersion = (next: UiVersion) => {
    const saved = saveUiVersion(next);
    setVersion(next);
    setMessage(`${next} 화면을 적용했습니다.${saved ? "" : " 이 브라우저에서는 설정을 저장할 수 없어 다음 접속 시 초기화될 수 있습니다."}`);
  };

  return { version, applyVersion, message };
}
