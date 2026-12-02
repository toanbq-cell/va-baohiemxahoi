import { createFileRoute, redirect } from "@tanstack/react-router";

// The app has no public surface: "/" hands over to the signed-in app, whose gate sends
// signed-out visitors to /auth.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quản lý BHXH" },
      {
        name: "description",
        content:
          "Hệ thống quản lý Bảo hiểm xã hội, Công đoàn, Biến động tăng/giảm, Truy thu - Thoái thu và Báo cáo BHXH.",
      },
      { property: "og:title", content: "Quản lý BHXH" },
      {
        property: "og:description",
        content:
          "Hệ thống quản lý Bảo hiểm xã hội, Công đoàn, Biến động tăng/giảm, Truy thu - Thoái thu và Báo cáo BHXH.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/app" });
  },
});
