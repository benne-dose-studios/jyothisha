'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUserData } from '../../context/UserDataContext';
import { FaBookmark, FaStickyNote, FaTrash, FaCopy, FaChevronDown, FaChevronUp } from 'react-icons/fa';

interface PageRendererProps {
    pageId: string;
    content: string;
}

export const PageRenderer: React.FC<PageRendererProps> = ({ pageId, content }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const { notes, reread, addNote, removeNote, toggleReread } = useUserData();
    const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
    const [toolbarPos, setToolbarPos] = useState<{ top: number; left: number } | null>(null);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const [noteDraft, setNoteDraft] = useState('');
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Apply visual markers via CSS classes
    useEffect(() => {
        if (!containerRef.current) return;
        const blocks = containerRef.current.querySelectorAll('[data-id]');
        blocks.forEach((block) => {
            const id = block.getAttribute('data-id');
            if (!id) return;

            // Reset
            block.classList.remove('reread-marked', 'note-marked');

            // Apply
            if (reread.has(id)) block.classList.add('reread-marked');
            if (notes[id]) {
                block.classList.add('note-marked');
                block.setAttribute('title', `📝 ${notes[id]}`);
            } else {
                block.removeAttribute('title');
            }
        });
    }, [content, reread, notes]);

    // Shloka card interactions — commentary toggle & copy
    useEffect(() => {
        if (!containerRef.current) return;

        // Add toggle buttons for shloka commentary
        const shlokaCards = containerRef.current.querySelectorAll('.shloka-card');
        shlokaCards.forEach((card) => {
            // Skip if already has actions
            if (card.querySelector('.shloka-actions')) return;

            const commentary = card.querySelector('.shloka-commentary');
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'shloka-actions';

            // Copy button
            const copyBtn = document.createElement('button');
            copyBtn.className = 'shloka-action-btn';
            copyBtn.innerHTML = '📋 Copy';
            copyBtn.onclick = (e) => {
                e.stopPropagation();
                const verse = card.querySelector('.shloka-verse');
                const text = verse ? verse.textContent : card.textContent;
                if (text) {
                    navigator.clipboard.writeText(text.trim()).then(() => {
                        showToast('Shloka copied!');
                    });
                }
            };
            actionsDiv.appendChild(copyBtn);

            // Toggle commentary button (only if commentary exists)
            if (commentary) {
                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'shloka-action-btn';
                toggleBtn.innerHTML = '📖 Toggle Commentary';
                toggleBtn.onclick = (e) => {
                    e.stopPropagation();
                    commentary.classList.toggle('collapsed');
                    toggleBtn.innerHTML = commentary.classList.contains('collapsed')
                        ? '📖 Show Commentary'
                        : '📖 Hide Commentary';
                };
                actionsDiv.appendChild(toggleBtn);
            }

            card.appendChild(actionsDiv);
        });
    }, [content]);

    const showToast = useCallback((message: string) => {
        setToastMessage(message);
        setTimeout(() => setToastMessage(null), 2000);
    }, []);

    const handleClick = useCallback((e: React.MouseEvent) => {
        const target = e.target as HTMLElement;

        // Don't trigger toolbar on shloka action buttons
        if (target.closest('.shloka-actions') || target.closest('.shloka-action-btn')) {
            return;
        }

        const block = target.closest('[data-id]');

        if (block) {
            const id = block.getAttribute('data-id');
            if (id) {
                setActiveBlockId(id);
                const rect = block.getBoundingClientRect();
                setToolbarPos({
                    top: rect.top - 50,
                    left: rect.left + rect.width / 2 - 50,
                });
            }
        } else {
            setToolbarPos(null);
        }
    }, []);

    // Close toolbar on scroll
    useEffect(() => {
        const handler = () => setToolbarPos(null);
        const scrollEl = document.getElementById('reader-container');
        scrollEl?.addEventListener('scroll', handler, { passive: true });
        return () => scrollEl?.removeEventListener('scroll', handler);
    }, []);

    const onMarkReread = () => {
        if (activeBlockId) {
            toggleReread(activeBlockId);
            setToolbarPos(null);
        }
    };

    const onAddNote = () => {
        if (activeBlockId) {
            setNoteDraft(notes[activeBlockId] || '');
            setIsNoteModalOpen(true);
            setToolbarPos(null);
        }
    };

    const saveNote = () => {
        if (activeBlockId) {
            if (noteDraft.trim()) {
                addNote(activeBlockId, noteDraft);
            } else {
                removeNote(activeBlockId);
            }
        }
        setIsNoteModalOpen(false);
    };

    return (
        <>
            {/* Toolbar */}
            {toolbarPos && (
                <div className="block-toolbar" style={{ top: toolbarPos.top, left: toolbarPos.left }}>
                    <button className="toolbar-btn reread" onClick={onMarkReread} title="Mark for Reread">
                        <FaBookmark />
                    </button>
                    <button className="toolbar-btn note" onClick={onAddNote} title="Add Note">
                        <FaStickyNote />
                    </button>
                </div>
            )}

            {/* Note Modal */}
            {isNoteModalOpen && (
                <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setIsNoteModalOpen(false); }}>
                    <div className="modal-card">
                        <h3 className="modal-title">Add Note</h3>
                        <textarea
                            className="modal-textarea"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Type your note here..."
                            autoFocus
                        />
                        <div className="modal-actions">
                            <button className="btn btn-ghost" onClick={() => setIsNoteModalOpen(false)}>Cancel</button>
                            <button
                                className="btn btn-danger"
                                onClick={() => {
                                    if (activeBlockId) removeNote(activeBlockId);
                                    setIsNoteModalOpen(false);
                                }}
                            >
                                <FaTrash style={{ marginRight: 4, fontSize: '0.7rem' }} /> Delete
                            </button>
                            <button className="btn btn-primary" onClick={saveNote}>Save</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toastMessage && (
                <div className="toast">{toastMessage}</div>
            )}

            {/* Page Content */}
            <div
                ref={containerRef}
                id={pageId}
                dangerouslySetInnerHTML={{ __html: content }}
                onClick={handleClick}
            />
        </>
    );
};
