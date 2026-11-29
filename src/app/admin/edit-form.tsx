"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteInquiry, updateInquiry } from "./actions";
import {
  MESSAGE_MAX,
  formatPhone,
  normalizeInquiry,
  validateInquiry,
  type InquiryErrors,
  type InquiryField,
  type InquiryValues,
} from "@/lib/inquiry";

const FIELDS: { id: Exclude<InquiryField, "message">; label: string; type: string }[] = [
  { id: "name", label: "이름", type: "text" },
  { id: "phone", label: "전화번호", type: "tel" },
  { id: "email", label: "이메일", type: "email" },
];

export default function EditForm({
  id,
  initial,
  onSaved,
  onDeleted,
  onCancel,
  onDirtyChange,
}: {
  id: number;
  initial: InquiryValues;
  onSaved?: () => void;
  onDeleted?: () => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const busy = saving || deleting;

  const dirty = (Object.keys(initial) as InquiryField[]).some((k) => values[k] !== initial[k]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  function update(field: InquiryField, value: string) {
    const next = { ...values, [field]: field === "phone" ? formatPhone(value) : value };
    setValues(next);
    setNotice(null);
    if (errors[field]) setErrors((e) => ({ ...e, [field]: validateInquiry(next)[field] }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const found = validateInquiry(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    startSave(async () => {
      try {
        const result = await updateInquiry(id, values);
        if (result.ok) {
          // 서버에 저장된 값(앞뒤 공백 제거)과 맞춰 둔다. 목록은 refresh()로 갱신된다.
          setValues(normalizeInquiry(values));
          if (onSaved) onSaved();
          else setNotice({ kind: "ok", text: "저장되었습니다." });
          return;
        }
        if (result.errors) setErrors(result.errors);
        if (result.message) setNotice({ kind: "error", text: result.message });
      } catch {
        setNotice({ kind: "error", text: "네트워크 오류로 저장하지 못했습니다." });
      }
    });
  }

  function handleDelete() {
    if (busy) return;
    if (!window.confirm(`문의 #${id}을(를) 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
    startDelete(async () => {
      try {
        const result = await deleteInquiry(id);
        if (result.ok) onDeleted?.();
        else setNotice({ kind: "error", text: result.message });
      } catch {
        setNotice({ kind: "error", text: "네트워크 오류로 삭제하지 못했습니다." });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-3">
        {FIELDS.map((f) => (
          <div key={f.id} className="flex flex-col gap-1.5">
            <label htmlFor={f.id} className="text-sm font-bold text-brand">
              {f.label}
            </label>
            <input
              id={f.id}
              type={f.type}
              value={values[f.id]}
              onChange={(e) => update(f.id, e.target.value)}
              aria-invalid={!!errors[f.id]}
              className={inputClass(!!errors[f.id])}
            />
            {errors[f.id] && <p className="text-xs text-red-600">{errors[f.id]}</p>}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm font-bold text-brand">
          문의내용
        </label>
        <textarea
          id="message"
          rows={10}
          maxLength={MESSAGE_MAX}
          value={values.message}
          onChange={(e) => update("message", e.target.value)}
          aria-invalid={!!errors.message}
          className={inputClass(!!errors.message) + " resize-y"}
        />
        <div className="flex justify-between text-xs">
          <span className="text-red-600">{errors.message}</span>
          <span className="text-warmgray">
            {values.message.length} / {MESSAGE_MAX}
          </span>
        </div>
      </div>

      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            "rounded-lg px-4 py-3 text-sm " +
            (notice.kind === "error" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand")
          }
        >
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
        >
          {deleting ? "삭제 중…" : "삭제"}
        </button>
        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="rounded-lg px-4 py-2.5 text-sm font-bold text-warmgray transition-colors hover:bg-cream disabled:opacity-50"
            >
              취소
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setValues(initial);
              setErrors({});
              setNotice(null);
            }}
            disabled={busy || !dirty}
            className="rounded-lg border border-silver px-4 py-2.5 text-sm font-bold text-warmgray transition-colors hover:bg-cream disabled:opacity-50"
          >
            되돌리기
          </button>
          <button
            type="submit"
            disabled={busy || !dirty}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? "저장 중…" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}

function inputClass(invalid: boolean) {
  return [
    "w-full rounded-lg border bg-white px-3.5 py-2.5 text-base outline-none transition-colors",
    "focus:ring-2",
    invalid
      ? "border-red-500 focus:ring-red-500/30"
      : "border-silver focus:border-brand focus:ring-brand/15",
  ].join(" ");
}
