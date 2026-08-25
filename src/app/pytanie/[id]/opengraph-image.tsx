import { ImageResponse } from "next/og";
import { getPublicQuestionById } from "@/server/queries";
import { truncate } from "@/lib/utils";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const question = await getPublicQuestionById(id);
  const answered = Boolean(question?.answerContent);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#fbfaf8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: "#23319e" }} />
          <span style={{ fontSize: 24, fontWeight: 700, color: "#0b1220" }}>TWÓJ PARLAMENT</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span
            style={{
              alignSelf: "flex-start",
              fontSize: 20,
              fontWeight: 700,
              color: answered ? "#157a5e" : "#a3690b",
              backgroundColor: answered ? "#e0f3ec" : "#fbedd6",
              padding: "8px 16px",
              borderRadius: 10,
              textTransform: "uppercase",
            }}
          >
            {answered ? `${question?.politicianFullName ?? ""} odpowiedział(a)` : "Pytanie oczekuje na odpowiedź"}
          </span>
          <span style={{ fontSize: 44, fontWeight: 700, color: "#0b1220", lineHeight: 1.2 }}>
            „{truncate(question?.content ?? "", 140)}”
          </span>
        </div>

        <div style={{ display: "flex", fontSize: 24, color: "#47536f" }}>Zobacz odpowiedź na TwojParlament.pl →</div>
      </div>
    ),
    { ...size },
  );
}
