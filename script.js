document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('site-header');
  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileClose = document.getElementById('mobile-close');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileBackdrop = document.getElementById('mobile-backdrop');

  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const openDrawer = () => {
    mobileDrawer?.classList.add('open');
    mobileBackdrop?.classList.add('open');
    mobileToggle?.setAttribute('aria-expanded', 'true');
  };

  const closeDrawer = () => {
    mobileDrawer?.classList.remove('open');
    mobileBackdrop?.classList.remove('open');
    mobileToggle?.setAttribute('aria-expanded', 'false');
  };

  mobileToggle?.addEventListener('click', openDrawer);
  mobileClose?.addEventListener('click', closeDrawer);
  mobileBackdrop?.addEventListener('click', closeDrawer);
  document.querySelectorAll('#mobile-drawer a').forEach((a) => a.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  // Top 5 Most Viewed Hero Slider
  const heroSlider = document.getElementById('hero-slider');
  const heroSlides = document.querySelectorAll('#hero-slider-track .hero-slide');
  const heroDots = document.querySelectorAll('#hero-dots .hero-dot');
  const heroPrev = document.getElementById('hero-prev');
  const heroNext = document.getElementById('hero-next');

  if (heroSlider && heroSlides.length) {
    let currentSlide = 0;
    let timer = null;

    const showSlide = (idx) => {
      currentSlide = (idx + heroSlides.length) % heroSlides.length;
      heroSlides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
      heroDots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    };

    const startAuto = () => {
      stopAuto();
      timer = setInterval(() => showSlide(currentSlide + 1), 4500);
    };
    const stopAuto = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    heroPrev?.addEventListener('click', () => { showSlide(currentSlide - 1); startAuto(); });
    heroNext?.addEventListener('click', () => { showSlide(currentSlide + 1); startAuto(); });
    heroDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        showSlide(Number(dot.dataset.idx || 0));
        startAuto();
      });
    });

    heroSlider.addEventListener('mouseenter', stopAuto);
    heroSlider.addEventListener('mouseleave', startAuto);

    // Mouse drag & touch swipe support (forward & reverse)
    const sliderTrack = document.getElementById('hero-slider-track');
    if (sliderTrack) {
      let startX = 0;
      let isDragging = false;
      let didDrag = false;

      sliderTrack.addEventListener('dragstart', (e) => e.preventDefault());
      sliderTrack.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startX = e.clientX;
        isDragging = true;
        didDrag = false;
        stopAuto();
        sliderTrack.setPointerCapture?.(e.pointerId);
      });
      sliderTrack.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        if (Math.abs(e.clientX - startX) > 10) didDrag = true;
      });
      const finishSwipe = (e) => {
        if (!isDragging) return;
        isDragging = false;
        const deltaX = e.clientX - startX;
        if (Math.abs(deltaX) > 40) {
          showSlide(deltaX < 0 ? currentSlide + 1 : currentSlide - 1);
        }
        startAuto();
      };
      sliderTrack.addEventListener('pointerup', finishSwipe);
      sliderTrack.addEventListener('pointercancel', finishSwipe);
      sliderTrack.addEventListener('click', (e) => {
        if (didDrag) {
          e.preventDefault();
          didDrag = false;
        }
      });
    }

    startAuto();
  }

  // Trending Recipe Filter Tabs + Live AJAX Search Dropdown
  const filterTabs = document.querySelectorAll('.filter-tab');
  const trendingCards = document.querySelectorAll('#trending-grid .recipe-card');
  const searchInput = document.getElementById('recipe-search-input');
  const searchForm = document.getElementById('hero-search-form');
  const searchDropdown = document.getElementById('hero-search-results');
  const emptyMsg = document.getElementById('trending-empty');

  let activeCat = 'all';

  const getAllSearchableItems = () => {
    const seen = new Set();
    const items = [];
    document.querySelectorAll('.recipe-card').forEach((card) => {
      const url = card.getAttribute('href') || '#';
      const title = card.querySelector('h3')?.textContent.trim();
      if (!title || seen.has(url)) return;
      seen.add(url);
      items.push({
        title,
        url,
        img: card.querySelector('img')?.getAttribute('src') || 'assets/logo.png',
        cat: card.querySelector('.recipe-badge')?.textContent.trim() || 'Recipe',
      });
    });
    return items;
  };

  const renderSearchDropdown = (items, query) => {
    if (!searchDropdown) return;
    if (!query || query.length < 2) {
      searchDropdown.hidden = true;
      searchDropdown.innerHTML = '';
      return;
    }

    const q = query.toLowerCase();
    const matches = items.filter((it) => it.title.toLowerCase().includes(q) || it.cat.toLowerCase().includes(q)).slice(0, 6);

    searchDropdown.innerHTML = '';
    matches.forEach((m) => {
      const a = document.createElement('a');
      a.className = 'search-result-item';
      a.href = m.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = `
        <img class="search-result-thumb" src="${m.img}" alt="${m.title}" />
        <div class="search-result-info">
          <span class="search-result-cat">${m.cat}</span>
          <span class="search-result-title">${m.title}</span>
        </div>
        <span class="search-result-arrow">View &rarr;</span>
      `;
      searchDropdown.appendChild(a);
    });

    const footer = document.createElement('a');
    footer.className = 'search-dropdown-footer';
    footer.href = `https://trafficlightcook.com/?s=${encodeURIComponent(query)}`;
    footer.target = '_blank';
    footer.rel = 'noopener';
    footer.textContent = matches.length
      ? `See all results for "${query}" on TrafficLightCook.com →`
      : `Search "${query}" across all recipes on TrafficLightCook.com →`;
    searchDropdown.appendChild(footer);
    searchDropdown.hidden = false;
  };

  let searchDebounce = null;
  const runLiveSearch = () => {
    const q = (searchInput?.value || '').trim();
    const localItems = getAllSearchableItems();
    renderSearchDropdown(localItems, q);

    // When deployed on same-origin WordPress (trafficlightcook.com), also query WP REST API
    if (q.length >= 2 && window.location.hostname.includes('trafficlightcook.com')) {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(async () => {
        try {
          const res = await fetch(`/wp-json/wp/v2/posts?search=${encodeURIComponent(q)}&per_page=6&_embed`);
          if (!res.ok) return;
          const posts = await res.json();
          if (Array.isArray(posts) && posts.length) {
            const wpItems = posts.map((p) => ({
              title: p.title?.rendered?.replace(/<[^>]+>/g, '') || 'Recipe',
              url: p.link || '#',
              img: p._embedded?.['wp:featuredmedia']?.[0]?.source_url || 'assets/logo.png',
              cat: 'Recipe / Article',
            }));
            renderSearchDropdown(wpItems, q);
          }
        } catch (_) {
          // fallback already rendered above
        }
      }, 220);
    }
  };

  const applyFilter = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    let visibleCount = 0;

    trendingCards.forEach((card) => {
      const cats = (card.dataset.cats || '').split(',');
      const text = card.textContent.toLowerCase();
      const catMatch = activeCat === 'all' || cats.includes(activeCat);
      const queryMatch = !q || text.includes(q);
      const show = catMatch && queryMatch;
      card.classList.toggle('hidden', !show);
      if (show) visibleCount += 1;
    });

    if (emptyMsg) {
      emptyMsg.hidden = visibleCount > 0;
    }
  };

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeCat = tab.dataset.cat || 'all';
      applyFilter();
    });
  });

  searchInput?.addEventListener('input', () => {
    applyFilter();
    runLiveSearch();
  });
  searchInput?.addEventListener('focus', () => {
    if ((searchInput?.value || '').trim().length >= 2) runLiveSearch();
  });
  document.addEventListener('click', (e) => {
    if (searchDropdown && !e.target.closest('.hero-search-box')) {
      searchDropdown.hidden = true;
    }
  });
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    applyFilter();
    runLiveSearch();
  });

  // Interactive Traffic Light Method Cards -> activate matching filter
  document.querySelectorAll('[data-tl-filter]').forEach((card) => {
    card.addEventListener('click', () => {
      const cat = card.getAttribute('data-tl-filter');
      const targetTab = Array.from(filterTabs).find((t) => t.dataset.cat === cat);
      if (targetTab) {
        filterTabs.forEach((t) => t.classList.remove('active'));
        targetTab.classList.add('active');
        activeCat = cat || 'all';
        applyFilter();
      }
    });
  });

  // Back to Top floating button
  const backToTop = document.getElementById('back-to-top');
  const toggleBackTop = () => backToTop?.classList.toggle('show', window.scrollY > 480);
  window.addEventListener('scroll', toggleBackTop, { passive: true });
  toggleBackTop();
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Save / Bookmark Recipe Hearts + Interactive Saved Recipes Drawer
  const savedSet = new Set(JSON.parse(localStorage.getItem('tlc_saved_recipes') || '[]'));
  const savedCountEl = document.getElementById('saved-count');
  const savedFilterBtn = document.getElementById('saved-filter-btn');
  const savedDrawer = document.getElementById('saved-drawer');
  const savedBackdrop = document.getElementById('saved-backdrop');
  const savedClose = document.getElementById('saved-close');
  const savedList = document.getElementById('saved-list');
  const savedEmpty = document.getElementById('saved-empty');
  const savedFooter = document.getElementById('saved-footer');
  const savedClearBtn = document.getElementById('saved-clear-btn');

  const getRecipeCatalog = () => {
    const map = new Map();
    document.querySelectorAll('.save-heart-btn').forEach((btn) => {
      const id = btn.dataset.id;
      const card = btn.closest('.recipe-card');
      if (!id || !card || map.has(id)) return;
      map.set(id, {
        id,
        title: card.querySelector('h3')?.textContent.trim() || 'Recipe',
        url: card.getAttribute('href') || '#',
        img: card.querySelector('img')?.getAttribute('src') || '',
        cat: card.querySelector('.recipe-badge')?.textContent.trim() || 'Recipe',
      });
    });
    return map;
  };

  const renderSavedDrawer = () => {
    if (!savedList || !savedEmpty || !savedFooter) return;
    const catalog = getRecipeCatalog();
    savedList.innerHTML = '';
    const validIds = Array.from(savedSet).filter((id) => catalog.has(id));

    savedEmpty.hidden = validIds.length > 0;
    savedFooter.hidden = validIds.length === 0;

    validIds.forEach((id) => {
      const item = catalog.get(id);
      const row = document.createElement('div');
      row.className = 'saved-item';
      row.innerHTML = `
        <img class="saved-item-thumb" src="${item.img}" alt="${item.title}" />
        <div class="saved-item-info">
          <span class="saved-item-cat">${item.cat}</span>
          <a class="saved-item-title" href="${item.url}" target="_blank" rel="noopener">${item.title}</a>
        </div>
        <button class="saved-remove-btn" type="button" aria-label="Remove ${item.title}" data-remove-id="${item.id}">&times;</button>
      `;
      row.querySelector('.saved-remove-btn')?.addEventListener('click', () => {
        savedSet.delete(id);
        localStorage.setItem('tlc_saved_recipes', JSON.stringify(Array.from(savedSet)));
        syncSavedUI();
      });
      savedList.appendChild(row);
    });
  };

  const syncSavedUI = () => {
    if (savedCountEl) savedCountEl.textContent = String(savedSet.size);
    document.querySelectorAll('.save-heart-btn').forEach((btn) => {
      const id = btn.dataset.id;
      const isSaved = id && savedSet.has(id);
      btn.classList.toggle('saved', Boolean(isSaved));
      btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
    });
    renderSavedDrawer();
  };

  const openSavedDrawer = () => {
    renderSavedDrawer();
    savedDrawer?.classList.add('open');
    savedBackdrop?.classList.add('open');
  };

  const closeSavedDrawer = () => {
    savedDrawer?.classList.remove('open');
    savedBackdrop?.classList.remove('open');
  };

  document.querySelectorAll('.save-heart-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.id;
      if (!id) return;
      if (savedSet.has(id)) {
        savedSet.delete(id);
      } else {
        savedSet.add(id);
      }
      localStorage.setItem('tlc_saved_recipes', JSON.stringify(Array.from(savedSet)));
      syncSavedUI();
    });
  });
  syncSavedUI();

  savedFilterBtn?.addEventListener('click', openSavedDrawer);
  savedClose?.addEventListener('click', closeSavedDrawer);
  savedBackdrop?.addEventListener('click', closeSavedDrawer);
  savedClearBtn?.addEventListener('click', () => {
    savedSet.clear();
    localStorage.setItem('tlc_saved_recipes', '[]');
    syncSavedUI();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSavedDrawer();
  });

  // Newsletter form confirmation
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterStatus = document.getElementById('newsletter-status');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = newsletterForm.querySelector('input[type="email"]')?.value.trim();
    if (newsletterStatus && email) {
      newsletterStatus.textContent = `Welcome to Living Energized! ${email} is subscribed for weekly plant-based recipes & tiny health habits.`;
      newsletterStatus.hidden = false;
    }
    newsletterForm.reset();
  });

  // Subtle scroll-reveal fade-up
  const revealTargets = document.querySelectorAll('.tl-card, .recipe-card, .occasion-card, .newsletter-card');
  if (revealTargets.length && 'IntersectionObserver' in window) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      revealTargets.forEach((el) => el.classList.add('reveal-up'));
      const obs = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal-up')) : [];
            const idx = Math.max(0, siblings.indexOf(el));
            el.style.transitionDelay = `${Math.min(idx * 50, 150)}ms`;
            el.classList.add('is-visible');
            observer.unobserve(el);
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
      revealTargets.forEach((el) => obs.observe(el));
    }
  }
});
