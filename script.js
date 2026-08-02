document.addEventListener('DOMContentLoaded', () => {
    // 66 Tamil Bible Books list
    const TAMIL_BOOKS = [
        "ஆதியாகமம்", "யாத்திராகமம்", "லேவியராகமம்", "எண்ணாகமம்", "உபாகமம்", "யோசுவா", "நியாயாதிபதிகள்", "ரூத்", "1 சாமுவேல்", "2 சாமுவேல்", 
        "1 இராஜாக்கள்", "2 இராஜாக்கள்", "1 நாளாகமம்", "2 நாளாகமம்", "எஸ்றா", "நெகேமியா", "எஸ்தர்", "யோபு", "சங்கீதம்", "நீதிமொழிகள்", 
        "பிரசங்கி", "உன்னதப்பாட்டு", "ஏசாயா", "எரேமியா", "புலம்பல்", "எசேக்கியேல்", "தானியேல்", "ஓசியா", "யோவேல்", "ஆமோஸ்", 
        "ஒபதியா", "யோனா", "மீகா", "நாகூம்", "ஆபகூக்", "செப்பனியா", "ஆகாய்", "சகரியா", "மல்கியா", 
        "மத்தேயு", "மாற்கு", "லூக்கா", "யோவான்", "அப்போஸ்தலர் நடபடிகள்", "ரோமர்", "1 கொரிந்தியர்", "2 கொரிந்தியர்", "கலாத்தியர்", "எபேசியர்", "பிலிப்பியர்", 
        "கொலோசெயர்", "1 தெசலோனிக்கேயர்", "2 தெசலோனிக்கேயர்", "1 தீமோத்தேயு", "2 தீமோத்தேயு", "தீத்து", "பிலேமோன்", "எபிரெயர்", "யாக்கோபு", "1 பேதுரு", 
        "2 பேதுரு", "1 யோவான்", "2 யோவான்", "3 யோவான்", "யூதா", "வெளிப்படுத்தின விசேஷம்"
    ];

    // State Variables
    let bibleData = null;
    let currentBookIndex = 0;
    let currentChapterIndex = 0;
    let bookmarks = JSON.parse(localStorage.getItem('tamilBibleBookmarks')) || [];
    let fontSize = parseInt(localStorage.getItem('tamilBibleFontSize')) || 18;

    // DOM Elements References
    const elements = {
        bookSelect: document.getElementById('bookSelect'),
        chapterSelect: document.getElementById('chapterSelect'),
        loader: document.getElementById('loader'),
        contentArea: document.getElementById('contentArea'),
        chapterTitle: document.getElementById('chapterTitle'),
        versesContainer: document.getElementById('versesContainer'),
        prevChapterBtn: document.getElementById('prevChapter'),
        nextChapterBtn: document.getElementById('nextChapter'),
        
        searchInput: document.getElementById('searchInput'),
        advSearchToggle: document.getElementById('advSearchToggle'),
        advSearchPanel: document.getElementById('advSearchPanel'),
        exactPhrase: document.getElementById('exactPhrase'),
        caseSensitive: document.getElementById('caseSensitive'),
        currentBookOnly: document.getElementById('currentBookOnly'),
        searchResultsArea: document.getElementById('searchResultsArea'),
        searchResultsContainer: document.getElementById('searchResultsContainer'),
        resultCount: document.getElementById('resultCount'),
        closeSearchBtn: document.getElementById('closeSearchBtn'),

        bookmarksToggle: document.getElementById('bookmarksToggle'),
        bookmarksOverlay: document.getElementById('bookmarksOverlay'),
        closeBookmarksBtn: document.getElementById('closeBookmarksBtn'),
        bookmarksList: document.getElementById('bookmarksList'),

        themeToggle: document.getElementById('themeToggle'),
        fontIncrease: document.getElementById('fontIncrease'),
        fontDecrease: document.getElementById('fontDecrease'),
        body: document.body,
        
        sidebarToggle: document.getElementById('sidebarToggle'),
        closeSidebarBtn: document.getElementById('closeSidebarBtn'),
        sidebarOverlay: document.getElementById('sidebarOverlay'),
        controlsSidebar: document.getElementById('controlsSidebar'),
        
        scrollTopBtn: document.getElementById('scrollTopBtn'),
        toast: document.getElementById('toast')
    };

    init();

    async function init() {
        applyTheme();
        applyFontSize();
        setupEventListeners();
        
        try {
            // Load from bible.js variable instead of fetch()
            if (typeof bibleDataRaw === 'undefined') {
                throw new Error("bible.js not loaded properly.");
            }
            bibleData = bibleDataRaw.Book; // Root array is Book
            
            elements.loader.classList.add('hidden');
            elements.contentArea.classList.remove('hidden');
            
            populateBooks();
            loadChapter(currentBookIndex, currentChapterIndex);
        } catch (error) {
            console.error("Error loading Bible data:", error);
            elements.loader.innerHTML = `<p style="color:var(--primary-color)">பிழை: வேதாகமம் தரவு ஏற்ற முடியவில்லை.</p>`;
        }
    }

    function setupEventListeners() {
        // Navigation Changes
        elements.bookSelect.addEventListener('change', (e) => {
            currentBookIndex = parseInt(e.target.value);
            currentChapterIndex = 0;
            populateChapters();
            loadChapter(currentBookIndex, currentChapterIndex);
        });

        elements.chapterSelect.addEventListener('change', (e) => {
            currentChapterIndex = parseInt(e.target.value);
            loadChapter(currentBookIndex, currentChapterIndex);
        });

        elements.prevChapterBtn.addEventListener('click', navigatePrevChapter);
        elements.nextChapterBtn.addEventListener('click', navigateNextChapter);

        // Search Events (Real-time with Debounce)
        let debounceTimer;
        elements.searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            const query = e.target.value.trim();
            
            // Revert to current chapter view if search is totally cleared
            if (!query) {
                elements.searchResultsArea.classList.add('hidden');
                elements.contentArea.classList.remove('hidden');
                return;
            }
            
            debounceTimer = setTimeout(() => {
                performSearch();
            }, 400); // 400ms delay to wait for user to finish typing
        });
        
        elements.advSearchToggle.addEventListener('click', () => {
            elements.advSearchPanel.classList.toggle('hidden');
        });
        elements.closeSearchBtn.addEventListener('click', () => {
            elements.searchResultsArea.classList.add('hidden');
            elements.contentArea.classList.remove('hidden');
            elements.searchInput.value = '';
        });

        // Bookmarks UI
        elements.bookmarksToggle.addEventListener('click', openBookmarks);
        elements.closeBookmarksBtn.addEventListener('click', closeBookmarks);
        elements.bookmarksOverlay.addEventListener('click', (e) => {
            if (e.target === elements.bookmarksOverlay) closeBookmarks();
        });

        // Preferences
        elements.themeToggle.addEventListener('click', toggleTheme);
        elements.fontIncrease.addEventListener('click', () => adjustFontSize(1));
        elements.fontDecrease.addEventListener('click', () => adjustFontSize(-1));

        // Mobile Sidebar Drawer
        if(elements.sidebarToggle) {
            elements.sidebarToggle.addEventListener('click', openMobileSidebar);
            elements.closeSidebarBtn.addEventListener('click', closeMobileSidebar);
            elements.sidebarOverlay.addEventListener('click', closeMobileSidebar);
        }

        // Scroll
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                elements.scrollTopBtn.classList.add('visible');
            } else {
                elements.scrollTopBtn.classList.remove('visible');
            }
        });
        
        elements.scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        // Global Event Delegation for Dynamic Elements
        elements.versesContainer.addEventListener('click', delegateActions);
        elements.searchResultsContainer.addEventListener('click', delegateActions);
        elements.bookmarksList.addEventListener('click', delegateActions);
    }

    function populateBooks() {
        elements.bookSelect.innerHTML = '';
        TAMIL_BOOKS.forEach((bookName, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = bookName;
            elements.bookSelect.appendChild(option);
        });
        populateChapters();
    }

    function populateChapters() {
        if (!bibleData) return;
        const book = bibleData[currentBookIndex];
        const numChapters = book.Chapter.length;
        
        elements.chapterSelect.innerHTML = '';
        for (let i = 0; i < numChapters; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = `அதிகாரம் ${i + 1}`;
            elements.chapterSelect.appendChild(option);
        }
        elements.chapterSelect.value = currentChapterIndex;
    }

    function loadChapter(bIndex, cIndex) {
        if (!bibleData) return;
        
        // Sync Dropdowns
        elements.bookSelect.value = bIndex;
        populateChapters(); 
        elements.chapterSelect.value = cIndex;

        const verses = bibleData[bIndex].Chapter[cIndex].Verse;
        const bookName = TAMIL_BOOKS[bIndex];
        
        elements.chapterTitle.textContent = `${bookName} ${cIndex + 1}`;
        
        // Close search layer if open
        elements.searchResultsArea.classList.add('hidden');
        elements.contentArea.classList.remove('hidden');

        renderVerses(verses, elements.versesContainer, bIndex, cIndex);
        updateNavButtons();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function renderVerses(verses, container, bIndex, cIndex, isSearch = false, highlightKeyword = "") {
        container.innerHTML = '';
        
        const fragment = document.createDocumentFragment();
        
        verses.forEach((v, idx) => {
            const actualBIndex = isSearch ? v.bIndex : bIndex;
            const actualCIndex = isSearch ? v.cIndex : cIndex;
            const actualVIndex = isSearch ? v.vIndex : idx;
            
            const uniqueId = `${actualBIndex}-${actualCIndex}-${actualVIndex}`;
            const isBookmarked = bookmarks.some(b => b.id === uniqueId);
            
            let displayText = v.Verse;
            
            // Highlighting feature
            if (isSearch && highlightKeyword) {
                const safeKeyword = escapeRegExp(highlightKeyword);
                const regex = elements.caseSensitive.checked ? new RegExp(safeKeyword, 'g') : new RegExp(safeKeyword, 'gi');
                displayText = displayText.replace(regex, match => `<span class="highlight">${match}</span>`);
            }
            
            let searchHeader = '';
            if (isSearch) {
                searchHeader = `<div style="font-size:0.85rem; color:var(--text-secondary); margin-bottom: 0.5rem; font-weight:700; cursor:pointer;" class="search-ref" data-b="${actualBIndex}" data-c="${actualCIndex}">
                    ${TAMIL_BOOKS[actualBIndex]} ${actualCIndex + 1}:${actualVIndex + 1}
                </div>`;
            }

            const card = document.createElement('div');
            card.className = 'verse-card';
            card.innerHTML = `
                <div class="verse-number">${actualVIndex + 1}.</div>
                <div class="verse-text">
                    ${searchHeader}
                    <p>${displayText}</p>
                </div>
                <div class="verse-actions">
                    <button class="action-btn copy-btn" title="Copy Verse" data-text="${TAMIL_BOOKS[actualBIndex]} ${actualCIndex + 1}:${actualVIndex + 1}\n${v.Verse}">
                        <i class='bx bx-copy'></i>
                    </button>
                    <button class="action-btn bookmark-btn ${isBookmarked ? 'active' : ''}" title="Bookmark Verse" data-id="${uniqueId}" data-b="${actualBIndex}" data-c="${actualCIndex}" data-v="${actualVIndex}" data-text="${v.Verse}">
                        <i class='bx ${isBookmarked ? 'bxs-bookmark' : 'bx-bookmark'}'></i>
                    </button>
                    <button class="action-btn share-btn" title="Share Verse" data-text="${TAMIL_BOOKS[actualBIndex]} ${actualCIndex + 1}:${actualVIndex + 1}\n${v.Verse}">
                        <i class='bx bx-share-alt'></i>
                    </button>
                </div>
            `;
            fragment.appendChild(card);
        });
        
        container.appendChild(fragment);
    }

    function delegateActions(e) {
        // Find the closest button or actionable container
        const target = e.target.closest('.action-btn, .search-ref, .bookmark-item, .remove-bookmark-btn');
        if (!target) return;

        if (target.classList.contains('copy-btn')) {
            const text = target.getAttribute('data-text');
            navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard'));
        } 
        else if (target.classList.contains('share-btn')) {
            const text = target.getAttribute('data-text');
            if (navigator.share) {
                navigator.share({
                    title: 'Tamil Bible Verse',
                    text: text
                }).catch(err => console.log('Share failed', err));
            } else {
                navigator.clipboard.writeText(text).then(() => showToast('Link copied to clipboard (sharing unavailable)'));
            }
        }
        else if (target.classList.contains('bookmark-btn')) {
            const id = target.getAttribute('data-id');
            const toggle = toggleBookmark({
                id,
                b: parseInt(target.getAttribute('data-b')),
                c: parseInt(target.getAttribute('data-c')),
                v: parseInt(target.getAttribute('data-v')),
                text: target.getAttribute('data-text')
            });
            
            // Visual Update Toggle icon
            const icon = target.querySelector('i');
            if (toggle) {
                target.classList.add('active');
                icon.className = 'bx bxs-bookmark';
                showToast('Bookmark Added');
            } else {
                target.classList.remove('active');
                icon.className = 'bx bx-bookmark';
                showToast('Bookmark Removed');
            }
            renderBookmarksList();
        }
        else if (target.classList.contains('remove-bookmark-btn')) {
            e.stopPropagation();
            const id = target.getAttribute('data-id');
            const index = bookmarks.findIndex(bk => bk.id === id);
            if (index > -1) {
                bookmarks.splice(index, 1);
                saveBookmarks();
                renderBookmarksList();
                
                // Refresh heart icon in DOM if open
                const activeBtn = document.querySelector(`.bookmark-btn[data-id="${id}"]`);
                if(activeBtn) {
                    activeBtn.classList.remove('active');
                    activeBtn.querySelector('i').className = 'bx bx-bookmark';
                }
                showToast('Bookmark Removed');
            }
        }
        else if (target.classList.contains('search-ref')) {
            const b = parseInt(target.getAttribute('data-b'));
            const c = parseInt(target.getAttribute('data-c'));
            currentBookIndex = b;
            currentChapterIndex = c;
            loadChapter(b, c);
        }
        else if (target.classList.contains('bookmark-item')) {
            const b = parseInt(target.getAttribute('data-b'));
            const c = parseInt(target.getAttribute('data-c'));
            currentBookIndex = b;
            currentChapterIndex = c;
            loadChapter(b, c);
            closeBookmarks();
        }
    }

    function navigatePrevChapter() {
        if (currentChapterIndex > 0) {
            currentChapterIndex--;
            loadChapter(currentBookIndex, currentChapterIndex);
        } else if (currentBookIndex > 0) {
            currentBookIndex--;
            currentChapterIndex = bibleData[currentBookIndex].Chapter.length - 1;
            loadChapter(currentBookIndex, currentChapterIndex);
        }
    }

    function navigateNextChapter() {
        const numChapters = bibleData[currentBookIndex].Chapter.length;
        if (currentChapterIndex < numChapters - 1) {
            currentChapterIndex++;
            loadChapter(currentBookIndex, currentChapterIndex);
        } else if (currentBookIndex < bibleData.length - 1) {
            currentBookIndex++;
            currentChapterIndex = 0;
            loadChapter(currentBookIndex, currentChapterIndex);
        }
    }

    function updateNavButtons() {
        if (currentBookIndex === 0 && currentChapterIndex === 0) {
            elements.prevChapterBtn.disabled = true;
        } else {
            elements.prevChapterBtn.disabled = false;
        }

        if (currentBookIndex === bibleData.length - 1 && currentChapterIndex === bibleData[65].Chapter.length - 1) {
            elements.nextChapterBtn.disabled = true;
        } else {
            elements.nextChapterBtn.disabled = false;
        }
    }

    function performSearch() {
        const query = elements.searchInput.value.trim();
        if (!query) return;

        const exact = elements.exactPhrase.checked;
        const caseSens = elements.caseSensitive.checked;
        const currentOnly = elements.currentBookOnly.checked;

        let results = [];
        
        elements.contentArea.classList.add('hidden');
        elements.searchResultsArea.classList.remove('hidden');
        elements.searchResultsContainer.innerHTML = '<div class="loader"><div class="spinner"></div><p>Searching...</p></div>';

        // Timer frees UI thread
        setTimeout(() => {
            const q = caseSens ? query : query.toLowerCase();

            for (let b = 0; b < bibleData.length; b++) {
                if (currentOnly && b !== currentBookIndex) continue;
                
                const bookInfo = bibleData[b];
                for (let c = 0; c < bookInfo.Chapter.length; c++) {
                    const verses = bookInfo.Chapter[c].Verse;
                    for (let v = 0; v < verses.length; v++) {
                        const verseObj = verses[v];
                        const text = caseSens ? verseObj.Verse : verseObj.Verse.toLowerCase();
                        const vid = verseObj.Verseid; // For exact verse ID searching

                        let match = false;
                        if (exact) {
                            if (text.includes(q)) match = true;
                        } else {
                            const words = q.split(/\s+/);
                            match = words.every(w => text.includes(w) || vid.includes(w));
                        }

                        if (match) {
                            results.push({
                                bIndex: b,
                                cIndex: c,
                                vIndex: v,
                                Verse: verseObj.Verse,
                                Verseid: vid
                            });
                        }
                    }
                }
            }

            elements.resultCount.textContent = results.length;
            if (results.length > 0) {
                // Return a max of 500 records to prevent extreme DOM sluggishness
                let displayResults = results.slice(0, 500);
                const highlighterToken = exact ? query : query.split(/\s+/)[0]; 
                
                renderVerses(displayResults, elements.searchResultsContainer, 0, 0, true, highlighterToken);
                
                if(results.length > 500) {
                    const notice = document.createElement('p');
                    notice.style.textAlign = 'center';
                    notice.style.marginTop = '1rem';
                    notice.style.color = 'var(--text-secondary)';
                    notice.style.fontWeight = 'bold';
                    notice.textContent = `Showing first 500 of ${results.length} matched results. Add more words to refine your search.`;
                    elements.searchResultsContainer.appendChild(notice);
                }
            } else {
                elements.searchResultsContainer.innerHTML = '<p style="text-align:center; padding: 3rem; font-size:1.1rem">No verses found.</p>';
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30); // 30ms timeout helps repaint the loader slightly before locking thread
    }

    function toggleBookmark(bObj) {
        const index = bookmarks.findIndex(b => b.id === bObj.id);
        if (index > -1) {
            bookmarks.splice(index, 1);
            return false;
        } else {
            bookmarks.push(bObj);
            return true;
        }
    }

    function saveBookmarks() {
        localStorage.setItem('tamilBibleBookmarks', JSON.stringify(bookmarks));
    }

    function openBookmarks() {
        renderBookmarksList();
        elements.bookmarksOverlay.classList.add('active');
    }

    function closeBookmarks() {
        elements.bookmarksOverlay.classList.remove('active');
    }

    function renderBookmarksList() {
        elements.bookmarksList.innerHTML = '';
        if (bookmarks.length === 0) {
            elements.bookmarksList.innerHTML = '<p style="color:var(--text-secondary); text-align:center; padding-top: 2rem;">No bookmarks saved yet.</p>';
            return;
        }

        bookmarks.forEach(b => {
            const item = document.createElement('div');
            item.className = 'bookmark-item';
            item.setAttribute('data-b', b.b);
            item.setAttribute('data-c', b.c);
            item.innerHTML = `
                <div class="bookmark-ref">
                    <span>${TAMIL_BOOKS[b.b]} ${b.c + 1}:${b.v + 1}</span>
                    <button class="remove-bookmark-btn" title="Remove Bookmark" data-id="${b.id}">
                        <i class='bx bxs-trash'></i>
                    </button>
                </div>
                <div class="bookmark-text">${b.text}</div>
            `;
            elements.bookmarksList.appendChild(item);
        });
    }

    function toggleTheme() {
        const currentTheme = elements.body.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        elements.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('tamilBibleTheme', newTheme);
        elements.themeToggle.innerHTML = newTheme === 'light' ? "<i class='bx bx-moon'></i>" : "<i class='bx bx-sun'></i>";
    }

    function applyTheme() {
        const savedTheme = localStorage.getItem('tamilBibleTheme');
        if (savedTheme) {
            elements.body.setAttribute('data-theme', savedTheme);
            elements.themeToggle.innerHTML = savedTheme === 'light' ? "<i class='bx bx-moon'></i>" : "<i class='bx bx-sun'></i>";
        } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            elements.body.setAttribute('data-theme', 'dark');
            elements.themeToggle.innerHTML = "<i class='bx bx-sun'></i>";
        }
    }

    function adjustFontSize(delta) {
        fontSize += delta * 2;
        if (fontSize < 12) fontSize = 12;
        if (fontSize > 32) fontSize = 32;
        applyFontSize();
        localStorage.setItem('tamilBibleFontSize', fontSize);
    }

    function applyFontSize() {
        document.documentElement.style.setProperty('--font-base', `${fontSize}px`);
    }

    function openMobileSidebar() {
        elements.controlsSidebar.classList.add('active');
        elements.sidebarOverlay.classList.add('active');
        elements.sidebarOverlay.classList.remove('hidden');
    }

    function closeMobileSidebar() {
        elements.controlsSidebar.classList.remove('active');
        elements.sidebarOverlay.classList.remove('active');
        setTimeout(() => elements.sidebarOverlay.classList.add('hidden'), 300);
    }

    function showToast(message) {
        elements.toast.textContent = message;
        elements.toast.classList.add('visible');
        setTimeout(() => {
            elements.toast.classList.remove('visible');
        }, 3000);
    }
});
