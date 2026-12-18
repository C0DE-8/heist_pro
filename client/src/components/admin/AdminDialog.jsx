import React, { useEffect, useRef, useState } from "react";
import { FaExclamationTriangle } from "react-icons/fa";
import Modal from "../ui/Modal";
import styles from "./AdminDialog.module.css";

export default function AdminDialog({ dialog, onCancel, onConfirm }) {
  if (!dialog) return null;

  return (
    <AdminDialogContent
      key={dialog.id}
      dialog={dialog}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function AdminDialogContent({ dialog, onCancel, onConfirm }) {
  const [value, setValue] = useState(dialog.initialValue ?? "");
  const holdTimer = useRef(null);
  const [holding, setHolding] = useState(false);

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  const isPrompt = dialog.kind === "prompt";
  const destructive = dialog.tone === "danger";

  const startHold = () => {
    if (!destructive) return;
    window.clearTimeout(holdTimer.current);
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      setHolding(false);
      onConfirm(true);
    }, 850);
  };

  const cancelHold = () => {
    window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  };

  return (
    <Modal
      open
      size="sm"
      title={dialog.title || (isPrompt ? "Enter details" : "Confirm action")}
      subtitle={dialog.subtitle}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className={styles.cancelBtn} onClick={onCancel}>
            {dialog.cancelLabel || "Cancel"}
          </button>
          <button
            type="button"
            className={destructive ? styles.dangerBtn : styles.confirmBtn}
            onClick={(event) => {
              if (!destructive || event.detail === 0) onConfirm(isPrompt ? value : true);
            }}
            onPointerDown={(event) => {
              if (!destructive) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              startHold();
            }}
            onPointerUp={cancelHold}
            onPointerCancel={cancelHold}
            onPointerLeave={cancelHold}
            disabled={isPrompt && dialog.required !== false && !String(value).trim()}
          >
            {dialog.confirmLabel || (destructive ? "Delete" : "Confirm")}
            {destructive ? <span className={`${styles.holdProgress} ${holding ? styles.holdProgressActive : ""}`} /> : null}
          </button>
        </>
      }
    >
      <div className={styles.content}>
        <div className={destructive ? styles.dangerIcon : styles.icon}>
          <FaExclamationTriangle />
        </div>
        <div>
          {dialog.message ? <p>{dialog.message}</p> : null}
          {destructive ? <small className={styles.holdHint}>Press and hold to confirm, or press Enter.</small> : null}
          {isPrompt ? (
            <label className={styles.field}>
              <span>{dialog.label || "Value"}</span>
              <input
                type={dialog.inputType || "text"}
                value={value}
                min={dialog.min}
                max={dialog.max}
                placeholder={dialog.placeholder || ""}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (dialog.required === false || String(value).trim())) {
                    event.preventDefault();
                    onConfirm(value);
                  }
                }}
                autoFocus
              />
            </label>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
