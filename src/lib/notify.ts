import { Resend } from "resend";
import type { InquiryValues } from "@/lib/inquiry";

// 상담 문의가 접수되면 관리자에게 Resend로 알림 메일을 보낸다.
// 환경변수가 없으면 메일 없이 넘어간다(문의 저장은 그대로 성공).
const apiKey = process.env.RESEND_API_KEY;
const to = process.env.INQUIRY_NOTIFY_TO;
const from = process.env.RESEND_FROM ?? "프랜시스파커 동탄 <onboarding@resend.dev>";

const resend = apiKey ? new Resend(apiKey) : null;

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function notifyNewInquiry(data: InquiryValues) {
  if (!resend || !to) {
    console.warn("[notifyNewInquiry] RESEND_API_KEY 또는 INQUIRY_NOTIFY_TO 가 없어 알림 메일을 건너뜁니다.");
    return;
  }

  const receivedAt = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
  const rows: [string, string][] = [
    ["이름", data.name],
    ["이메일", data.email],
    ["전화번호", data.phone],
    ["접수 시각", receivedAt],
  ];

  const html = `
<div style="font-family:sans-serif;font-size:14px;color:#222;line-height:1.6">
  <h2 style="margin:0 0 16px">새 상담 문의가 접수되었습니다</h2>
  <table style="border-collapse:collapse">
    ${rows
      .map(
        ([k, v]) =>
          `<tr><th align="left" style="padding:4px 16px 4px 0;color:#666;font-weight:normal">${k}</th><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
      )
      .join("")}
  </table>
  <h3 style="margin:24px 0 8px">문의 내용</h3>
  <div style="white-space:pre-wrap;padding:12px;background:#f6f6f6;border-radius:6px">${escapeHtml(data.message)}</div>
</div>`;

  const text = [
    "새 상담 문의가 접수되었습니다.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "[문의 내용]",
    data.message,
  ].join("\n");

  const { error } = await resend.emails.send({
    from,
    to: to.split(",").map((s) => s.trim()).filter(Boolean),
    replyTo: data.email, // 관리자가 '답장'하면 문의자에게 바로 간다
    subject: `[상담 문의] ${data.name.replace(/[\r\n]+/g, " ")}님`,
    html,
    text,
  });

  if (error) console.error("[notifyNewInquiry] 알림 메일 발송 실패", error);
}
