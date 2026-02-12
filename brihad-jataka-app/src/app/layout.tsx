import type { Metadata } from "next";
import "./globals.css";
import { UserDataProvider } from "../context/UserDataContext";
import { ThemeProvider } from "../context/ThemeContext";

export const metadata: Metadata = {
    title: "ಬೃಹಜ್ಜಾತಕ — Brihad Jataka Reader",
    description: "A digital reader for Brihad Jataka by Varahamihira with notes and bookmarks",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="kn" suppressHydrationWarning>
            <body>
                <ThemeProvider>
                    <UserDataProvider>
                        {children}
                    </UserDataProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
