import { Toaster } from "sonner";
import "./globals.css";
import { Inter_Tight } from "next/font/google";
import StoreProvider from "@/store/StoreProvider";

export const metadata = {
  title: "Trader Master Admin Panel",
  description: "Admin panel for Trader Master courses and trading bots",
  icons: {
    icon: "/favicon.ico",
  },
};

const interTight = Inter_Tight({
  variable: "--inter-tight",
  subsets: ["latin"],
  weight: ["100", "300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${interTight.variable}`}>
        <StoreProvider>

          {children}
          <Toaster
            position="bottom-right"
            richColors
            theme="dark"
            visibleToasts={1}
            toastOptions={{
              style: {
                background: "#1a1a1a",
                color: "#fff",
                border: "1px solid #333",
                borderRadius: "8px",
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
