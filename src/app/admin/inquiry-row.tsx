"use client";

import { useCallback, useRef, useState, type MouseEvent } from "react";
import type { InquiryValues } from "@/lib/inquiry";
import EditForm from "./edit-form";

export type InquiryRowData = InquiryValues & { id: number; createdAtLabel: string };

// 목록의 한 줄. 줄을 누르거나 "수정" 버튼을 누르면 기존 값이 채워진 수정 모달이 열린다.
export default function InquiryRow({ inquiry }: { inquiry: InquiryRowData }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dirtyRef = useRef(false);
  // 우리가 직접 닫은 것인지(저장·삭제·확인 후 닫기) 브라우저가 닫은 것인지 구분
  const intentionalCloseRef = useRef(false);
  // 배경 클릭은 누른 지점과 뗀 지점이 모두 모달 바깥일 때만 인정한다.
  const pressedOutsideRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  // 열 때마다 key를 바꿔 이전에 입력하다 만 값 없이 현재 데이터로 폼을 새로 시작한다.
  const [openCount, setOpenCount] = useState(0);

  const onDirtyChange = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  function open() {
    if (dialogRef.current?.open) return;
    dirtyRef.current = false;
    setOpenCount((c) => c + 1);
    setIsOpen(true);
    dialogRef.current?.showModal();
  }

  function close() {
    intentionalCloseRef.current = true;
    dialogRef.current?.close();
  }

  function handleClose() {
    const dialog = dialogRef.current;
    if (!intentionalCloseRef.current && dirtyRef.current && dialog) {
      // ESC를 연달아 누르면 브라우저가 cancel을 막을 수 없게 하고 바로 닫아버린다.
      // 변경사항이 있으면 다시 열고 닫을지 묻는다.
      dialog.showModal();
      requestClose();
      return;
    }
    intentionalCloseRef.current = false;
    setIsOpen(false);
  }

  function isOutside(e: MouseEvent) {
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return false;
    // 모달 자체의 스크롤바·여백 클릭과 구분하려고 좌표로 판단한다.
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function requestClose() {
    if (dirtyRef.current && !window.confirm("저장하지 않은 변경사항이 있습니다. 닫을까요?")) return;
    close();
  }

  function handleRowClick(e: MouseEvent) {
    // 모달 안에서의 클릭도 React 트리상 이 줄로 전파되므로 무시한다.
    if (dialogRef.current?.contains(e.target as Node)) return;
    // 전화번호·이메일 등을 드래그로 복사하려는 경우에는 열지 않는다.
    if (window.getSelection()?.toString()) return;
    open();
  }

  const { id, createdAtLabel, ...values } = inquiry;

  return (
    <tr onClick={handleRowClick} className="cursor-pointer align-top transition-colors hover:bg-cream">
      <td className="px-4 py-3 text-warmgray">{id}</td>
      <td className="px-4 py-3 whitespace-nowrap text-warmgray">{createdAtLabel}</td>
      <td className="px-4 py-3 font-bold whitespace-nowrap text-brand">{values.name}</td>
      <td className="px-4 py-3 whitespace-nowrap">
        <div>{values.phone}</div>
        <div className="text-warmgray">{values.email}</div>
      </td>
      <td className="max-w-md px-4 py-3">
        <p className="line-clamp-2">{values.message}</p>
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={open}
          className="rounded-lg border border-brand/30 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-brand transition-colors hover:bg-brand-50"
        >
          수정
        </button>

        <dialog
          ref={dialogRef}
          aria-labelledby={`inquiry-${id}-title`}
          onClose={handleClose}
          onCancel={(e) => {
            // ESC: 변경사항이 있으면 확인 후 닫는다.
            e.preventDefault();
            requestClose();
          }}
          onMouseDown={(e) => {
            pressedOutsideRef.current = isOutside(e);
          }}
          onClick={(e) => {
            // 바깥(배경) 클릭. 안에서 드래그를 시작해 바깥에서 놓은 경우는 제외한다.
            if (pressedOutsideRef.current && isOutside(e)) requestClose();
            pressedOutsideRef.current = false;
          }}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl cursor-auto rounded-lg bg-white p-0 text-left text-base font-normal whitespace-normal text-ink shadow-xl backdrop:bg-ink/40"
        >
          {isOpen && (
            <div className="flex flex-col gap-5 p-5 sm:p-8">
              <div>
                <h2 id={`inquiry-${id}-title`} className="text-xl font-bold text-brand">
                  문의 #{id} 수정
                </h2>
                <p className="mt-1 text-sm text-warmgray">접수일시 {createdAtLabel}</p>
              </div>
              <EditForm
                key={openCount}
                id={id}
                initial={values}
                onSaved={close}
                onDeleted={close}
                onCancel={requestClose}
                onDirtyChange={onDirtyChange}
              />
            </div>
          )}
        </dialog>
      </td>
    </tr>
  );
}
