import { connection } from "next/server";
import { count, desc, ilike, like, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { inquiries } from "../../../drizzle/schema";

// 관리자 화면 조회용. 항상 요청 시점의 최신 데이터를 읽는다 (빌드 시 프리렌더 제외).

export const PAGE_SIZE = 50;

// ILIKE 패턴의 특수문자(%, _, \)를 문자 그대로 검색되도록 이스케이프
function likePattern(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

function searchWhere(q: string) {
  const query = q.trim();
  if (!query) return undefined;

  const conditions = [
    ilike(inquiries.name, likePattern(query)),
    ilike(inquiries.email, likePattern(query)),
    ilike(inquiries.phone, likePattern(query)),
    ilike(inquiries.message, likePattern(query)),
  ];
  // 전화번호는 하이픈 유무와 관계없이 숫자만 비교해서도 찾는다 (01012345678 ↔ 010-1234-5678).
  const digits = query.replace(/\D/g, "");
  if (digits.length >= 3) {
    conditions.push(
      like(sql`regexp_replace(${inquiries.phone}, '[^0-9]', '', 'g')`, `%${digits}%`),
    );
  }
  return or(...conditions);
}

export async function listInquiries(q: string, requestedPage: number) {
  await connection();
  const where = searchWhere(q);

  const [{ total }] = await db.select({ total: count() }).from(inquiries).where(where);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 삭제 등으로 마지막 페이지가 사라졌으면 남아 있는 마지막 페이지를 보여준다.
  const page = Math.min(Math.max(1, requestedPage), pageCount);

  const rows = await db
    .select()
    .from(inquiries)
    .where(where)
    .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return { rows, total, page, pageCount };
}

export function parsePage(value: unknown) {
  const n = typeof value === "string" ? Number(value) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : 1;
}

export function parseId(value: unknown) {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDate(d: Date) {
  return dateFormat.format(d);
}
