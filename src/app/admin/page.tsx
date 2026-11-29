import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { formatDate, listInquiries, parsePage } from "./data";
import InquiryRow from "./inquiry-row";

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-brand">상담 문의 목록</h1>
      <Suspense fallback={<p className="text-warmgray">불러오는 중…</p>}>
        <InquiryList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function InquiryList({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const { q, page: pageParam } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const { rows, total, page, pageCount } = await listInquiries(query, parsePage(pageParam));

  return (
    <>
      <Form action="/admin" className="flex gap-2">
        <input
          // 초기화·뒤로 가기 등으로 검색어가 바뀌면 입력창도 새 값으로 다시 그린다.
          key={query}
          name="q"
          defaultValue={query}
          placeholder="이름, 이메일, 전화번호, 내용 검색"
          aria-label="문의 검색"
          className="w-full max-w-sm rounded-lg border border-silver bg-white px-3.5 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
        />
        <button
          type="submit"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-700"
        >
          검색
        </button>
        {query && (
          <Link
            href="/admin"
            className="rounded-lg border border-silver px-4 py-2 text-sm font-bold text-warmgray transition-colors hover:bg-white"
          >
            초기화
          </Link>
        )}
      </Form>

      <p className="text-sm text-warmgray">
        {query ? `“${query}” 검색 결과 ` : "전체 "}
        {total}건
        {pageCount > 1 && ` · ${page} / ${pageCount} 페이지`}
      </p>

      {rows.length === 0 ? (
        <p className="rounded-lg bg-white px-4 py-12 text-center text-warmgray">
          {query ? "검색 결과가 없습니다." : "접수된 문의가 없습니다."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-brand/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand/10 bg-brand-50 text-brand">
              <tr>
                <th className="px-4 py-3 font-bold whitespace-nowrap">번호</th>
                <th className="px-4 py-3 font-bold whitespace-nowrap">접수일시</th>
                <th className="px-4 py-3 font-bold whitespace-nowrap">이름</th>
                <th className="px-4 py-3 font-bold whitespace-nowrap">연락처</th>
                <th className="px-4 py-3 font-bold">문의내용</th>
                <th className="px-4 py-3 text-right font-bold whitespace-nowrap">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand/5">
              {rows.map((r) => (
                <InquiryRow
                  key={r.id}
                  inquiry={{
                    id: r.id,
                    name: r.name,
                    email: r.email,
                    phone: r.phone,
                    message: r.message,
                    createdAtLabel: formatDate(r.createdAt),
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="페이지" className="flex items-center justify-center gap-2 text-sm">
          <PageLink query={query} page={page - 1} disabled={page <= 1}>
            ← 이전
          </PageLink>
          <span className="px-2 text-warmgray">
            {page} / {pageCount}
          </span>
          <PageLink query={query} page={page + 1} disabled={page >= pageCount}>
            다음 →
          </PageLink>
        </nav>
      )}
    </>
  );
}

function PageLink({
  query,
  page,
  disabled,
  children,
}: {
  query: string;
  page: number;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const className = "rounded-lg border border-silver px-3 py-1.5 font-bold";
  if (disabled) {
    return <span className={className + " text-silver"}>{children}</span>;
  }
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return (
    <Link
      href={qs ? `/admin?${qs}` : "/admin"}
      className={className + " text-brand transition-colors hover:bg-white"}
    >
      {children}
    </Link>
  );
}
