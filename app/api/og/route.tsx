import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const GET = (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);

    const title = searchParams.get("title") ?? "Lensocraft 资源站";
    const description =
      searchParams.get("description") ?? "模组、整合包、材质、光影与服务端插件";

    return new ImageResponse(
      <div
        style={{
          alignItems: "center",
          backgroundColor: "#fff",
          backgroundImage:
            "radial-gradient(circle at 25px 25px, lightgray 2%, transparent 0%), radial-gradient(circle at 75px 75px, lightgray 2%, transparent 0%)",
          backgroundSize: "100px 100px",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            maxWidth: "1000px",
            padding: "80px",
          }}
        >
          <div
            style={{
              background: "linear-gradient(to bottom right, #000, #666)",
              backgroundClip: "text",
              color: "transparent",
              fontSize: 72,
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: 20,
              textAlign: "center",
            }}
          >
            {title}
          </div>
          <div
            style={{
              color: "#666",
              fontSize: 32,
              marginBottom: 40,
              textAlign: "center",
            }}
          >
            {description}
          </div>
          <div
            style={{
              alignItems: "center",
              display: "flex",
              gap: 12,
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                borderRadius: "50%",
                height: 40,
                width: 40,
              }}
            />
            <div
              style={{
                color: "#333",
                fontSize: 24,
                fontWeight: 600,
              }}
            >
              Lensocraft
            </div>
          </div>
        </div>
      </div>,
      {
        height: 630,
        width: 1200,
      }
    );
  } catch {
    return new Response("Failed to generate image", {
      status: 500,
    });
  }
};
