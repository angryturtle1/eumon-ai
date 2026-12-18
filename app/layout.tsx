import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EUMEON 다 이음 & Beyond",
  description: "어르신 요청을 공식 복지서비스와 인증 도움자로 잇는 시제품",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
