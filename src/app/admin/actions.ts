"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { inquiries } from "../../../drizzle/schema";
import {
  normalizeInquiry,
  validateInquiry,
  type InquiryErrors,
  type InquiryValues,
} from "@/lib/inquiry";
import { parseId } from "./data";

// 주의: 인증이 없으므로 이 액션들은 누구나 호출할 수 있다.

export type UpdateInquiryResult =
  | { ok: true }
  | { ok: false; errors?: InquiryErrors; message?: string };

function asString(v: unknown) {
  return typeof v === "string" ? v : "";
}

export async function updateInquiry(rawId: unknown, input: unknown): Promise<UpdateInquiryResult> {
  const id = parseId(rawId);
  if (id === null) return { ok: false, message: "잘못된 문의 번호입니다." };

  const obj = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const raw: InquiryValues = {
    name: asString(obj.name),
    email: asString(obj.email),
    phone: asString(obj.phone),
    message: asString(obj.message),
  };

  const errors = validateInquiry(raw);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  try {
    const updated = await db
      .update(inquiries)
      .set(normalizeInquiry(raw))
      .where(eq(inquiries.id, id))
      .returning({ id: inquiries.id });
    if (updated.length === 0) return { ok: false, message: "이미 삭제된 문의입니다." };
  } catch (err) {
    console.error("[updateInquiry] 문의 수정 실패", err);
    return { ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { ok: true };
}

export type DeleteInquiryResult = { ok: true } | { ok: false; message: string };

export async function deleteInquiry(rawId: unknown): Promise<DeleteInquiryResult> {
  const id = parseId(rawId);
  if (id === null) return { ok: false, message: "잘못된 문의 번호입니다." };

  try {
    await db.delete(inquiries).where(eq(inquiries.id, id));
  } catch (err) {
    console.error("[deleteInquiry] 문의 삭제 실패", err);
    return { ok: false, message: "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { ok: true };
}
