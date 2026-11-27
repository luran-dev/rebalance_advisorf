import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { UiVersion } from "../useUiPreference";

export function UiSettingsDialog({ version, onApply, onClose }: {
  readonly version: UiVersion;
  readonly onApply: (version: UiVersion) => void;
  readonly onClose: () => void;
}) {
  const [draft, setDraft] = useState(version);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected && trigger.getClientRects().length > 0) {
        trigger.focus();
      } else {
        document.getElementById("v2-menu-toggle")?.focus();
      }
    };
  }, []);

  return (
    <dialog ref={dialogRef} className="ui-settings-dialog" aria-labelledby="ui-settings-title"
      aria-describedby="ui-settings-description" onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, input:checked');
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }}>
      <form onSubmit={(event) => { event.preventDefault(); onApply(draft); onClose(); }}>
        <div className="panel-heading">
          <h2 id="ui-settings-title">사용자 설정</h2>
          <button type="button" className="icon-command" aria-label="사용자 설정 닫기" onClick={onClose}>
            <X size={16} aria-hidden="true" />닫기
          </button>
        </div>
        <div className="ui-settings-body">
          <p id="ui-settings-description">데이터와 계산 결과는 동일하며, 화면 구성과 스타일이 변경됩니다.</p>
          <fieldset>
            <legend>화면 버전</legend>
            {(["v1", "v2"] as const).map((option) => (
              <label className="ui-version-option" key={option}>
                <input type="radio" name="ui-version" value={option} checked={draft === option}
                  onChange={() => setDraft(option)} />
                <span>{option === "v1" ? "v1 · 기존 UI" : "v2 · 개선 UI"}</span>
              </label>
            ))}
          </fieldset>
          <p className="ui-settings-scope">이 브라우저에 저장되며, 같은 브라우저의 모든 로그인 계정에 적용됩니다. 다른 기기와 동기화되지 않습니다.</p>
          <div className="ui-settings-actions">
            <button type="button" className="command" onClick={onClose}>취소</button>
            <button type="submit" className="command command-primary">적용</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
