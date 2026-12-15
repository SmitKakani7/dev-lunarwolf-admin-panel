import { Toaster } from "sonner";
import "./globals.css";
import { Inter } from "next/font/google";
import StoreProvider from "@/store/StoreProvider";

export const metadata = {
  title: {
    default: "Lunar Wolf Admin Panel",
    template: "%s | Lunar Wolf Admin",
  },
  description: "Admin panel for Lunar Wolf",
};

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <StoreProvider>

          {children}
          <Toaster
            position="bottom-right"
            richColors
            theme="dark"
            visibleToasts={1}
            toastOptions={{
              style: {
                background: "var(--bg-elevated)",
                color: "var(--text-main)",
                border: "1px solid var(--border-strong)",
                borderRadius: "8px",
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
