'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import bookDataRaw from '../data/book.json';
import { PageRenderer } from '../components/Book/PageRenderer';
import { FaBars, FaTimes, FaSearch, FaArrowUp, FaBook, FaSun, FaMoon } from 'react-icons/fa';
import { useTheme } from '../context/ThemeContext';

const bookData = bookDataRaw as {
    toc: { title: string; pageId: string; blockId?: string; level: number }[];
    pages: { id: string; content: string }[];
};

export default function ReaderView() {
    const [isSidebarOpen, setSidebarOpen] = useState(false); // mobile
    const [isSidebarCollapsed, setSidebarCollapsed] = useState(false); // desktop
    const [searchQuery, setSearchQuery] = useState('');
    const [scrollProgress, setScrollProgress] = useState(0);
    const [activeChapter, setActiveChapter] = useState<string | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const { theme, setTheme } = useTheme();

    const filteredTOC = useMemo(() => {
        if (!searchQuery) return bookData.toc;
        return bookData.toc.filter(item =>
            item.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [searchQuery]);

    // Reading progress + active chapter tracking
    useEffect(() => {
        const scrollEl = scrollRef.current;
        if (!scrollEl) return;

        const handleScroll = () => {
            // Progress
            const { scrollTop, scrollHeight, clientHeight } = scrollEl;
            const progress = scrollHeight > clientHeight
                ? (scrollTop / (scrollHeight - clientHeight)) * 100
                : 0;
            setScrollProgress(Math.min(100, progress));

            // Active chapter detection — find which TOC page is visible
            const chapters = bookData.toc.filter(t => t.level === 1);
            let currentChapter: string | null = null;
            for (const ch of chapters) {
                const el = document.getElementById(ch.pageId);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    const containerRect = scrollEl.getBoundingClientRect();
                    if (rect.top <= containerRect.top + 200) {
                        currentChapter = ch.pageId;
                    }
                }
            }
            setActiveChapter(currentChapter);
        };

        scrollEl.addEventListener('scroll', handleScroll, { passive: true });
        return () => scrollEl.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToPage = useCallback((pageId: string) => {
        const el = document.getElementById(pageId);
        if (el && scrollRef.current) {
            const containerTop = scrollRef.current.getBoundingClientRect().top;
            const elTop = el.getBoundingClientRect().top;
            const offset = scrollRef.current.scrollTop + (elTop - containerTop) - 20;
            scrollRef.current.scrollTo({ top: offset, behavior: 'smooth' });
        }
        setSidebarOpen(false);
    }, []);

    const scrollToTop = useCallback(() => {
        scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const themeIcon = theme === 'light' ? '☀️' : theme === 'sepia' ? '📜' : '🌙';
    const nextTheme = theme === 'light' ? 'sepia' : theme === 'dark' ? 'light' : 'dark';

    return (
        <div className="app-shell">
            {/* Mobile overlay */}
            {isSidebarOpen && (
                <div className="app-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`app-sidebar ${isSidebarOpen ? 'open' : ''} ${isSidebarCollapsed ? 'collapsed' : ''}`}>
                <div className="app-sidebar-header">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h1 className="app-sidebar-title">ಬೃಹಜ್ಜಾತಕ</h1>
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="app-sidebar-close-btn"
                        >
                            <FaTimes />
                        </button>
                    </div>
                    <p className="app-sidebar-subtitle">Brihad Jataka — Varahamihira</p>
                </div>

                <div className="app-sidebar-search" style={{ position: 'relative' }}>
                    <FaSearch className="app-sidebar-search-icon" />
                    <input
                        type="text"
                        placeholder="Search chapters..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <nav className="app-sidebar-nav">
                    {filteredTOC.map((item, idx) => (
                        <button
                            key={idx}
                            onClick={() => scrollToPage(item.pageId)}
                            className={`toc-item ${item.level === 1 ? 'chapter' : 'section'} ${activeChapter === item.pageId ? 'active' : ''}`}
                        >
                            {item.title}
                        </button>
                    ))}
                    {filteredTOC.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'var(--color-sidebar-muted)', marginTop: 40 }}>
                            No chapters found
                        </div>
                    )}
                </nav>
            </aside>

            {/* Main */}
            <main className={`reader-main ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
                {/* Desktop Sidebar Toggle */}
                <button
                    className="sidebar-toggle-desktop"
                    onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
                    title={isSidebarCollapsed ? 'Show Sidebar' : 'Hide Sidebar'}
                >
                    {isSidebarCollapsed ? '☰' : '×'}
                </button>

                {/* Progress Bar */}
                <div className="reader-progress">
                    <div className="reader-progress-fill" style={{ width: `${scrollProgress}%` }} />
                </div>

                {/* Mobile Header */}
                <header className="reader-header">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        style={{ background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontSize: '1.2rem' }}
                    >
                        <FaBars />
                    </button>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FaBook style={{ color: 'var(--color-accent)' }} />
                        ಬೃಹಜ್ಜಾತಕ
                    </span>
                    <div style={{ width: 24 }} />
                </header>

                {/* Theme Toggle */}
                <div className="theme-toggle">
                    <button
                        className={`theme-toggle-btn ${theme === 'light' ? 'active' : ''}`}
                        onClick={() => setTheme('light')}
                        title="Light"
                    >
                        <FaSun />
                    </button>
                    <button
                        className={`theme-toggle-btn ${theme === 'sepia' ? 'active' : ''}`}
                        onClick={() => setTheme('sepia')}
                        title="Sepia"
                    >
                        📜
                    </button>
                    <button
                        className={`theme-toggle-btn ${theme === 'dark' ? 'active' : ''}`}
                        onClick={() => setTheme('dark')}
                        title="Dark"
                    >
                        <FaMoon />
                    </button>
                </div>

                {/* Reader */}
                <div className="reader-scroll" ref={scrollRef} id="reader-container">
                    <div className="book-wrapper">
                        <div className="book-content">
                            {bookData.pages.map((page, i) => (
                                <React.Fragment key={page.id}>
                                    <PageRenderer pageId={page.id} content={page.content} />
                                    {i < bookData.pages.length - 1 && <div className="page-divider" />}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>

                    <div style={{ height: 80 }} />
                </div>

                {/* Scroll to top */}
                <button className="scroll-top-btn" onClick={scrollToTop} title="Scroll to Top">
                    <FaArrowUp />
                </button>
            </main>
        </div>
    );
}
