import { Geist, Geist_Mono, Poppins } from "next/font/google";
import "./globals.css";
import Providers from "@/components/share/provider";
import { Toaster } from "sonner";
import LayoutWrapper from "@/components/LayoutWrapper";
import DisableRightClick from "@/components/share/DisableRightClick";
import {
  siteDescription,
  siteName,
  siteOgImage,
  siteUrl,
} from "@/lib/siteConfig";
import MetaPixel from "@/components/share/MetaPixel";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const poppins = Poppins({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-poppins",
});

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName,
    title: siteName,
    description: siteDescription,
    images: [
      {
        url: siteOgImage,
        width: 1200,
        height: 630,
        alt: siteName,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: siteDescription,
    images: [siteOgImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${poppins.variable} ${geistMono.variable} antialiased `}
      >
        <Providers>
          {/* <DisableRightClick /> */}
         {/* <LayoutWrapper> */}
         <div>
            <div className="">
              <Toaster richColors position="top-center" />
              <main>{children}</main>
            </div>
          </div>
         {/* </LayoutWrapper> */}
        </Providers>
        <MetaPixel />
      </body>
    </html>
  );
}
