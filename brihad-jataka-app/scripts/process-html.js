
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const crypto = require('crypto');

const SOURCE_FILE = '../../Brihad Jataka - Varahamihira, Kadri Srinivasa Sharma.html';
const OUTPUT_FILE = '../src/data/book.json';

function generateHash(content) {
    return crypto.createHash('md5').update(content).digest('hex').substring(0, 8);
}

/**
 * Detect if a paragraph is a Shloka (verse).
 * Shlokas end with ||N|| pattern (Kannada or Arabic numerals).
 */
function isShloka(text) {
    // Match endings like ||೬|| or ||6|| or ||೧೨|| or just || at end
    return /\|\|\s*[೧-೯೦0-9]*\s*\|\|\s*$/.test(text.trim());
}

/**
 * Detect if text is a section heading (enclosed in ॥ ... ॥)
 */
function isSectionHeading(text) {
    const trimmed = text.trim();
    return /^॥\s*.+\s*॥$/.test(trimmed) || /^\|\|\s*.+\s*\|\|$/.test(trimmed);
}

/**
 * Detect if text is a chapter marker (ಅಧ್ಯಾಯ N)
 */
function isChapterMarker(text) {
    return /ಅಧ್ಯಾಯ\s*[೧-೯0-9]/.test(text);
}

function processHtml() {
    console.log('Reading HTML file...');
    const html = fs.readFileSync(path.resolve(__dirname, SOURCE_FILE), 'utf-8');
    const $ = cheerio.load(html);

    const bookData = {
        toc: [],
        pages: []
    };

    // NOTE: We intentionally do NOT extract <style> tags anymore.
    // All styling is handled by our own CSS design system in globals.css.
    // The injected book styles caused class name conflicts (e.g. .sidebar).
    console.log('Skipping style extraction (using custom CSS design system)...');

    // Process Pages
    console.log('Processing pages...');
    const pageContainers = $('.page-body-container');

    // Track seen chapter titles to avoid duplicates
    const seenTitles = new Set();

    // Pre-processing: Remove "Indological Truths" artifacts
    // We target common block and inline elements. We check length to avoid removing 
    // huge wrapper divs that might technically "contain" the text in their descendants.
    $('p, div, span, h1, h2, h3, h4, h5, h6, li, aside, b, i, strong, em, small').each((i, el) => {
        // Get text of this element (including children, but we rely on length check)
        const text = $(el).text().trim();
        // If it contains the target string and is relatively short (likely a header/footer line)
        if (text.includes('Indological Truths') && text.length < 100) {
            $(el).remove();
        }
    });

    let shlokaCounter = 0;

    pageContainers.each((pageIndex, pageEl) => {
        const pageId = `page-${pageIndex + 1}`;
        const $page = $(pageEl);

        // ================================================================
        // STEP 1: Inject data-id attributes for interactivity
        // ================================================================
        $page.find('*').each((i, el) => {
            const $el = $(el);
            const tagName = el.tagName.toLowerCase();
            if (['p', 'div', 'h1', 'h2', 'h3', 'h4', 'table', 'img', 'li', 'aside'].includes(tagName)) {
                const text = $el.text().trim() || $el.html().trim();
                if (text.length > 0) {
                    const hash = generateHash(`${pageId}-${i}-${text.substring(0, 20)}`);
                    $el.attr('data-id', hash);
                }
            }
        });

        // ================================================================
        // STEP 2: Semantic classification — wrap content types
        // ================================================================

        // 2a. Classify paragraphs as Shloka or Prose
        $page.find('p.paragraph, .paragraph').each((i, el) => {
            const $el = $(el);
            const text = $el.text().trim();

            if (isShloka(text)) {
                shlokaCounter++;
                // Extract shloka number if present
                const numMatch = text.match(/\|\|\s*([೧-೯೦0-9]+)\s*\|\|\s*$/);
                const shlokaNum = numMatch ? numMatch[1] : String(shlokaCounter);

                $el.addClass('shloka-verse');
                $el.attr('data-shloka-num', shlokaNum);

                // If not already wrapped in a shloka-card, wrap it
                if (!$el.parent().hasClass('shloka-card')) {
                    $el.wrap(`<div class="shloka-card" data-shloka="${shlokaNum}"></div>`);
                }
            } else if (text.length > 0) {
                // Regular prose — check if it immediately follows a shloka-card
                // If so, append it into the card as commentary
                const $prev = $el.prev();
                if ($prev.length && $prev.hasClass('shloka-card')) {
                    // Move this prose into the shloka card as commentary
                    $el.addClass('shloka-commentary');
                    $prev.append($el.clone());
                    $el.remove();
                } else {
                    $el.addClass('prose-block');
                }
            }
        });

        // 2b. Classify headings
        $page.find('.centered-block .header, h1.chapter-title, h2.section-title, h2.headline').each((i, el) => {
            const $el = $(el);
            const text = $el.text().trim();

            if (isChapterMarker(text)) {
                $el.addClass('chapter-heading');
            } else if (isSectionHeading(text)) {
                $el.addClass('section-heading');
            }
        });

        // 2c. Wrap tables with scrollable container class
        $page.find('.table').each((i, el) => {
            $(el).addClass('data-table-wrapper');
        });

        // 2d. Classify footnotes
        $page.find('.footnote, aside.footnote').each((i, el) => {
            $(el).addClass('footnote-block');
        });

        // 2e. Ensure figures have proper classes
        $page.find('figure.image, .image').each((i, el) => {
            $(el).addClass('book-figure');
        });

        // ================================================================
        // STEP 3: Extract TOC entries — SMART FILTERING
        // ================================================================
        $page.find('h1, h2, .header, .chapter-title, .section-heading, .chapter-heading').each((i, el) => {
            const text = $(el).text().trim();
            const tag = el.tagName.toLowerCase();

            // Skip empty or very short
            if (!text || text.length < 3) return;

            // Skip common page headers/footers
            if (text.includes('Indological Truths')) return;

            // Only include meaningful chapter entries:
            const isChap = isChapterMarker(text);
            const isTitle = isSectionHeading(text);
            const isH1 = tag === 'h1';
            const isNivedana = text.includes('ನಿವೇದನ') || text.includes('ಮುನ್ನುಡಿ') || text.includes('ಪರಿವಿಡಿ');
            const isEnglishSection = /^[A-Z]/.test(text) && text.length > 5;

            // Skip page-number style headers
            const isPageHeader = /^[೧-೯0-9]+\s+ಬೃಹಜ್ಜಾತಕ/.test(text) || /ಬೃಹಜ್ಜಾತಕ\s+[೧-೯0-9]+$/.test(text);
            if (isPageHeader) return;

            if (isChap || isTitle || isH1 || isNivedana || isEnglishSection) {
                // Deduplicate
                const normalizedTitle = text.replace(/\s+/g, ' ').trim();
                if (seenTitles.has(normalizedTitle)) return;
                seenTitles.add(normalizedTitle);

                const level = (isChap || isH1) ? 1 : 2;

                bookData.toc.push({
                    title: normalizedTitle,
                    pageId: pageId,
                    blockId: $(el).attr('data-id'),
                    level: level
                });
            }
        });

        bookData.pages.push({
            id: pageId,
            content: $page.html()
        });
    });

    console.log(`Processed ${bookData.pages.length} pages.`);
    console.log(`Found ${bookData.toc.length} TOC entries.`);
    console.log(`Classified ${shlokaCounter} shlokas.`);

    // Write to file
    const outputDir = path.dirname(path.resolve(__dirname, OUTPUT_FILE));
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(path.resolve(__dirname, OUTPUT_FILE), JSON.stringify(bookData, null, 2));
    console.log('Book data saved to ' + OUTPUT_FILE);
}

processHtml();
