// ==UserScript==
// @name         Canvas Dashboard — layout & style overrides
// @namespace    https://github.com/local/canvas-overrides
// @version      0.6.4
// @description  Dashboard focus: large cards, modern global nav, native light/dark theme (no Dark Reader).
// @author       you
// @match        https://silverfallsschools.instructure.com/*
// @match        https://*.instructure.com/*
// For Five Server / local HTML testing, uncomment (Tampermonkey: allow file access):
// @match        file:///*
// @match        http://127.0.0.1/*
// @match        http://localhost/*
// @icon         https://www.instructure.com/favicon.ico
// @grant        none
// @run-at       document-idle
// ==/UserScript==

/**
 * Dashboard reference: #dashboard.ic-dashboard-app, #DashboardCard_Container, #right-side-wrapper,
 * #footer.ic-app-footer. React may re-render; class names are stable.
 *
 * All OPTION_* defaults favor a quieter, more modern dashboard. Flip to false if you miss a feature.
 */

(function () {
	'use strict';

	const STORAGE_SIDEBAR = 'canvas-dash-rightpanel-open';

	/** Canvas footer: Instructure logo + Privacy / socials — hidden on every page this script runs. */
	const OPTION_HIDE_INSTRUCTURE_FOOTER = true;

	/** Right column (To Do, recent feedback) starts collapsed; use the floating button to open. */
	const OPTION_SIDEBAR_COLLAPSED_BY_DEFAULT = true;

	/** Remember sidebar open/closed across visits (localStorage). */
	const OPTION_PERSIST_SIDEBAR = true;

	/** Render sidebar as a floating drawer instead of shifting dashboard columns. */
	const OPTION_FLOATING_SIDEBAR_DRAWER = true;

	/** Remove the icon row on each course card (announcements, assignments, discussions, files). */
	const OPTION_HIDE_CARD_QUICK_ACTIONS = true;

	/** Hide the “…” menu on each card (color / nickname / reorder). */
	const OPTION_HIDE_CARD_OVERFLOW_MENU = true;

	/** Hide per-item dismiss (X) on To Do rows — quieter list; you can still open tasks from the course. */
	const OPTION_HIDE_TODO_DISMISS_BUTTONS = true;

	/** Hide the entire “Recent feedback” block in the sidebar (long and noisy on dashboard). */
	const OPTION_HIDE_RECENT_FEEDBACK_BLOCK = true;

	/** Hide long subtitle + term lines on cards (section codes, terms). */
	const OPTION_MINIMAL_CARD_HEADERS = true;

	/** Card grid + “modern” chrome (radius, border, type). */
	const OPTION_MODERN_CARD_LAYOUT = true;

	/** Balanced card height: roomy hero/image band + text (not one giant text block). */
	const OPTION_TALLER_CARDS = true;

	/** Hide the dashboard strip: “Dashboard” title, options ⋮, and its divider. */
	const OPTION_HIDE_DASHBOARD_TITLEBAR = true;

	/** Height of the color strip on cards with no course image. */
	const CARD_HERO_COLOR_MIN_HEIGHT = '13.5rem';

	/** Min height of the course image banner (background-image on .ic-DashboardCard__header_image). */
	const CARD_IMAGE_BANNER_MIN_HEIGHT = '14rem';

	/**
	 * When true, swap course card hero art via JS (Canvas inline background-image is often low-quality).
	 * Edit CUSTOM_CARD_IMAGES_BY_COURSE_ID and/or CUSTOM_CARD_IMAGE_TITLE_RULES below.
	 */
	const OPTION_CUSTOM_CARD_IMAGES = true;

	/**
	 * Optional: URL used when no course id or title rule matches (null = keep Canvas image).
	 */
	const CUSTOM_CARD_IMAGES_DEFAULT = null;

	/**
	 * Per-course overrides: Canvas course id as string → image URL (from /courses/####).
	 * Example: '22065': 'https://example.com/my-banner.jpg'
	 */
	const CUSTOM_CARD_IMAGES_BY_COURSE_ID = {
		// '22065': 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
	};

	/**
	 * Title rules: first rule where any keyword appears in the card title (or aria-label) wins.
	 * Keywords are matched case-insensitively. Handy when you don’t want to look up course ids.
	 */
	const CUSTOM_CARD_IMAGE_TITLE_RULES = [
		{
			keywords: ['physical sci', 'adv. science', 'science'],
			url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
		},
		{
			keywords: ['algebra', 'geometry', 'calculus', 'math'],
			url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=80',
		},
		{
			keywords: ['english', 'literature', 'writing'],
			url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
		},
		{
			keywords: ['engineering', 'stem', 'robot'],
			url: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80',
		},
		{
			keywords: ['mech tech', 'mechanical', 'manufactur', 'automot', 'auto shop', 'vehicle'],
			url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80',
		},
		{
			keywords: ['agricultur', 'freshmen ag', 'ffa', 'horticult'],
			url: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80',
		},
	];

	/**
	 * When true, keep global nav icon-only (narrow) and hide the expand/collapse control.
	 * Also tries Canvas collapsed classes in JS when present.
	 */
	const OPTION_FORCE_COLLAPSED_GLOBAL_NAV = true;

	/**
	 * Native page theme (own palette — does not use Dark Reader or Canvas “Canvas/CanvasText”).
	 * dark | light | system (follows prefers-color-scheme)
	 */
	const OPTION_NATIVE_THEME = 'dark';

	/** Restyle the left global nav rail on the dashboard (glass + hover states). */
	const OPTION_MODERN_GLOBAL_NAV = true;

	const FLAG = 'data-canvas-dash-overrides';
	const FLAG_BTN = 'data-canvas-dash-sidebar-toggle';
	/** Set on the node that received a custom background-image (for debugging / future CSS). */
	const FLAG_CUSTOM_CARD_ART = 'data-canvas-dash-custom-art';

	/** Extra dashboard tile + Studio nav → Hotwire. Set false to restore Canvas Studio. */
	const OPTION_HOTWIRE_EXTRAS = true;

	const HOTWIRE_SITE_URL = 'https://hotwirerobotics.com';

	/**
	 * Fallback if *_OVERRIDE below is cleared: Google Drive file ids (thumbnail API only — Drive often hangs for embeds).
	 */
	const HOTWIRE_DRIVE_CARD_FILE_ID = '1d2gGc8IBGY2NIu8LUCsZ_SJpRwUeRWwI';
	const HOTWIRE_DRIVE_NAV_FILE_ID = '102exhKGrtLwP4FSpGS5BlJI4X6pgaoNn';

	const HOTWIRE_DRIVE_THUMBNAIL_MAX = 2000;

	/** Hotlink-friendly direct URLs (imgbb `i.ibb.co` — use “direct link”, not the ibb.co gallery page). */
	const HOTWIRE_DASHBOARD_CARD_IMAGE_OVERRIDE = 'https://i.ibb.co/TBkLz3HW/hotwire.jpg';

	/** Nav rail icon (PNG you uploaded; imgbb serves it as raster, not SVG). */
	const HOTWIRE_NAV_ICON_IMAGE_OVERRIDE =
		'https://i.ibb.co/7dP9ByKS/456274205-2390627811140223-1473850446335474069-n.png';

	/**
	 * Builds a Drive thumbnail URL (generally works better than uc?export=view for <img> / background-image).
	 */
	function hotwireDriveThumbnailUrl(fileId) {
		const id = String(fileId || '').trim();
		if (!id) {
			return '';
		}
		return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${HOTWIRE_DRIVE_THUMBNAIL_MAX}`;
	}

	const HOTWIRE_DASHBOARD_CARD_IMAGE =
		(String(HOTWIRE_DASHBOARD_CARD_IMAGE_OVERRIDE || '').trim()) ||
		hotwireDriveThumbnailUrl(HOTWIRE_DRIVE_CARD_FILE_ID);

	const HOTWIRE_NAV_ICON_IMAGE =
		(String(HOTWIRE_NAV_ICON_IMAGE_OVERRIDE || '').trim()) ||
		hotwireDriveThumbnailUrl(HOTWIRE_DRIVE_NAV_FILE_ID);

	const HOTWIRE_CARD_TITLE = 'Hotwire Robotics';

	/** Label under the custom icon in the left rail */
	const HOTWIRE_NAV_LABEL = 'Hotwire';

	const FLAG_HOTWIRE_CARD = 'data-canvas-dash-hotwire-card';

	const THEME_VARS_DARK = `
		/* Warm crimson + charcoal — stronger separation: page vs rail vs cards */
		--dash-accent: #fb7185;
		--dash-accent-deep: #be123c;
		--dash-accent-soft: rgba(251, 113, 133, 0.22);
		--dash-page-bg: #030203;
		--dash-main-bg: transparent;
		--dash-card-bg: #1c1317;
		--dash-card-body-bg: #2a1e23;
		--dash-card-border: rgba(251, 113, 133, 0.28);
		--dash-card-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.35),
			0 4px 16px rgba(0, 0, 0, 0.55),
			0 12px 40px rgba(190, 18, 60, 0.08);
		--dash-card-hover-shadow:
			0 0 0 1px color-mix(in srgb, var(--dash-accent) 45%, transparent),
			0 22px 52px rgba(190, 18, 60, 0.2),
			0 8px 28px rgba(0, 0, 0, 0.55);
		--dash-card-hover-y: -4px;
		--dash-text: #fff5f7;
		--dash-text-muted: #c4b4b8;
		--dash-nav-bg: linear-gradient(200deg, #140d10 0%, #0c080a 55%, #080506 100%);
		--dash-nav-border: rgba(251, 113, 133, 0.35);
		--dash-nav-shadow:
			4px 0 0 rgba(0, 0, 0, 0.45),
			12px 0 56px rgba(0, 0, 0, 0.65),
			inset -1px 0 0 rgba(251, 113, 133, 0.12);
		--dash-nav-item-hover: rgba(251, 113, 133, 0.18);
		--dash-nav-item-active: rgba(190, 18, 60, 0.35);
		--dash-nav-active-bar: #fb7185;
		--dash-nav-icon: #ffffff;
		--dash-drawer-bg: rgba(23, 16, 18, 0.98);
		--dash-drawer-border: rgba(251, 113, 133, 0.28);
		--dash-fab-bg: rgba(28, 18, 22, 0.96);
		--dash-fab-border: rgba(251, 113, 133, 0.45);
		--dash-fab-shadow: 0 8px 28px rgba(0, 0, 0, 0.52);
		--dash-bg-image:
			radial-gradient(ellipse 120% 70% at 8% -20%, color-mix(in srgb, var(--dash-accent) 32%, transparent), transparent 55%),
			radial-gradient(ellipse 100% 65% at 95% 110%, color-mix(in srgb, var(--dash-accent-deep) 26%, transparent), transparent 52%),
			radial-gradient(ellipse 50% 45% at 5% 95%, color-mix(in srgb, var(--dash-accent-deep) 14%, transparent), transparent 58%),
			radial-gradient(ellipse 80% 55% at 50% 35%, rgba(80, 20, 35, 0.15), transparent 62%),
			repeating-linear-gradient(
				125deg,
				rgba(255, 255, 255, 0.018) 0px,
				transparent 1px,
				transparent 4px
			),
			linear-gradient(168deg, #020102 0%, var(--dash-page-bg) 38%, #0f0609 72%, #040203 100%);
	`;

	const THEME_VARS_LIGHT = `
		--dash-accent: #e11d48;
		--dash-accent-deep: #9f1239;
		--dash-accent-soft: rgba(225, 29, 72, 0.12);
		--dash-page-bg: #f5efef;
		--dash-main-bg: transparent;
		--dash-card-bg: #ffffff;
		--dash-card-body-bg: #fff5f5;
		--dash-card-border: rgba(225, 29, 72, 0.12);
		--dash-card-shadow: 0 2px 10px rgba(60, 20, 30, 0.06);
		--dash-card-hover-shadow: 0 18px 40px rgba(225, 29, 72, 0.12), 0 4px 14px rgba(60, 20, 30, 0.06);
		--dash-card-hover-y: -4px;
		--dash-text: #1c1416;
		--dash-text-muted: #6b5c60;
		--dash-nav-bg: linear-gradient(195deg, #ffffff 0%, #fff5f5 50%, #f5efef 100%);
		--dash-nav-border: rgba(225, 29, 72, 0.14);
		--dash-nav-shadow: 8px 0 32px rgba(60, 20, 30, 0.07);
		--dash-nav-item-hover: rgba(225, 29, 72, 0.08);
		--dash-nav-item-active: rgba(225, 29, 72, 0.16);
		--dash-nav-active-bar: #e11d48;
		--dash-nav-icon: #4a3538;
		--dash-drawer-bg: rgba(255, 252, 252, 0.98);
		--dash-drawer-border: rgba(225, 29, 72, 0.14);
		--dash-fab-bg: rgba(255, 255, 255, 0.96);
		--dash-fab-border: rgba(225, 29, 72, 0.28);
		--dash-fab-shadow: 0 8px 28px rgba(60, 20, 30, 0.1);
		--dash-bg-image:
			radial-gradient(ellipse 100% 55% at 12% -8%, rgba(225, 29, 72, 0.1), transparent 58%),
			radial-gradient(ellipse 85% 50% at 88% 105%, rgba(225, 29, 72, 0.07), transparent 52%),
			linear-gradient(180deg, #ffffff 0%, var(--dash-page-bg) 45%, #efe4e4 100%);
	`;

	function buildNativeThemeCss() {
		return `
			body.canvas-dash-on-dashboard.canvas-dash-theme-dark {
				${THEME_VARS_DARK}
			}
			body.canvas-dash-on-dashboard.canvas-dash-theme-light {
				${THEME_VARS_LIGHT}
			}
			@media (prefers-color-scheme: dark) {
				body.canvas-dash-on-dashboard.canvas-dash-theme-system {
					${THEME_VARS_DARK}
				}
			}
			@media (prefers-color-scheme: light) {
				body.canvas-dash-on-dashboard.canvas-dash-theme-system {
					${THEME_VARS_LIGHT}
				}
			}

			/* One vertical scroll on the window; hide horizontal junk from full-width layout */
			html:has(body.canvas-dash-on-dashboard) {
				overflow-x: hidden;
			}

			body.canvas-dash-on-dashboard {
				color: var(--dash-text);
				background-color: var(--dash-page-bg) !important;
				background-image: var(--dash-bg-image) !important;
				background-attachment: fixed;
				position: relative;
				overflow-x: hidden !important;
			}

			body.canvas-dash-on-dashboard #application.ic-app {
				overflow-x: clip !important;
			}

			body.canvas-dash-on-dashboard #wrapper.ic-Layout-wrapper,
			body.canvas-dash-on-dashboard #main.ic-Layout-columns,
			body.canvas-dash-on-dashboard #not_right_side.ic-app-main-content {
				overflow-x: hidden !important;
			}

			/* Avoid a second vertical scrollbar on the main column (Canvas often sets overflow: auto here). */
			body.canvas-dash-on-dashboard #not_right_side.ic-app-main-content,
			body.canvas-dash-on-dashboard #content-wrapper.ic-Layout-contentWrapper,
			body.canvas-dash-on-dashboard #content.ic-Layout-contentMain {
				overflow-y: visible !important;
			}

			/* Subtle grain so the backdrop isn’t a flat wash */
			body.canvas-dash-on-dashboard::before {
				content: "";
				position: fixed;
				inset: 0;
				pointer-events: none;
				z-index: 0;
				opacity: 0.045;
				mix-blend-mode: overlay;
				background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23a)'/%3E%3C/svg%3E");
			}

			body.canvas-dash-on-dashboard .ic-Layout-watermark {
				opacity: 0 !important;
			}

			body.canvas-dash-on-dashboard #application.ic-app,
			body.canvas-dash-on-dashboard #wrapper.ic-Layout-wrapper,
			body.canvas-dash-on-dashboard #main.ic-Layout-columns,
			body.canvas-dash-on-dashboard #not_right_side,
			body.canvas-dash-on-dashboard .ic-app-main-content,
			body.canvas-dash-on-dashboard #content-wrapper,
			body.canvas-dash-on-dashboard #content.ic-Layout-contentMain,
			body.canvas-dash-on-dashboard #dashboard.ic-dashboard-app {
				background: transparent !important;
				background-color: transparent !important;
				color: var(--dash-text);
			}

			body.canvas-dash-on-dashboard #application.ic-app {
				position: relative;
				z-index: 1;
			}

			/* Canvas often caps content width — unlock full viewport for the dashboard grid */
			body.canvas-dash-on-dashboard #wrapper.ic-Layout-wrapper,
			body.canvas-dash-on-dashboard #main.ic-Layout-columns,
			body.canvas-dash-on-dashboard #not_right_side.ic-app-main-content,
			body.canvas-dash-on-dashboard .ic-app-main-content__inner,
			body.canvas-dash-on-dashboard #content-wrapper.ic-Layout-contentWrapper,
			body.canvas-dash-on-dashboard #content.ic-Layout-contentMain,
			body.canvas-dash-on-dashboard .ic-Layout-contentMinWidth,
			body.canvas-dash-on-dashboard .ic-Layout-contentMaxWidth {
				max-width: none !important;
				width: 100% !important;
			}

			body.canvas-dash-on-dashboard #not_right_side.ic-app-main-content,
			body.canvas-dash-on-dashboard #content-wrapper.ic-Layout-contentWrapper,
			body.canvas-dash-on-dashboard #content.ic-Layout-contentMain {
				padding-left: clamp(0.35rem, 1.2vw, 1rem) !important;
				padding-right: clamp(0.35rem, 1.2vw, 1rem) !important;
				box-sizing: border-box;
			}

			body.canvas-dash-on-dashboard #dashboard.ic-dashboard-app {
				display: flex;
				flex-direction: column;
				justify-content: flex-start;
				padding: clamp(1rem, 2.5vh, 2rem) clamp(0.35rem, 1vw, 0.85rem);
				min-height: auto;
				box-sizing: border-box;
				width: 100%;
				max-width: none !important;
				overflow-x: hidden;
			}

			body.canvas-dash-on-dashboard #DashboardCard_Container {
				flex: 0 0 auto;
				width: 100%;
				max-width: none;
			}

			body.canvas-dash-on-dashboard #DashboardCard_Container .ic-DashboardCard__box {
				width: 100%;
				max-width: none;
			}

			body.canvas-dash-on-dashboard #mobile-header {
				background: var(--dash-nav-bg) !important;
				border-bottom: 1px solid var(--dash-nav-border);
				box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
			}

			body.canvas-dash-on-dashboard #mobile-header .mobile-header-title {
				color: var(--dash-text);
			}
		`;
	}

	/**
	 * Keeps the Canvas global nav in the narrow (icon) mode and hides the expand control.
	 * Uses our `canvas-dash-nav-collapsed` class + optional Canvas classes when they exist.
	 */
	function applyCollapsedNavBehavior() {
		if (!OPTION_FORCE_COLLAPSED_GLOBAL_NAV) {
			document.body.classList.remove('canvas-dash-nav-collapsed');
			document.getElementById('header')?.classList.remove('ic-app-header--collapsed');
			document.getElementById('application')?.classList.remove('ic-app-header--collapsed');
			return;
		}
		document.body.classList.add('canvas-dash-nav-collapsed');
		const header = document.getElementById('header');
		const app = document.getElementById('application');
		if (header) {
			header.classList.add('ic-app-header--collapsed');
		}
		if (app) {
			app.classList.add('ic-app-header--collapsed');
		}
	}

	function syncDashboardThemeClass() {
		document.body.classList.remove(
			'canvas-dash-theme-dark',
			'canvas-dash-theme-light',
			'canvas-dash-theme-system'
		);
		const mode = String(OPTION_NATIVE_THEME || 'dark').toLowerCase();
		if (mode === 'system') {
			document.body.classList.add('canvas-dash-theme-system');
		} else if (mode === 'light') {
			document.body.classList.add('canvas-dash-theme-light');
		} else {
			document.body.classList.add('canvas-dash-theme-dark');
		}
	}

	function readSidebarOpen() {
		if (!OPTION_PERSIST_SIDEBAR) {
			return !OPTION_SIDEBAR_COLLAPSED_BY_DEFAULT;
		}
		const v = localStorage.getItem(STORAGE_SIDEBAR);
		if (v === null) {
			return !OPTION_SIDEBAR_COLLAPSED_BY_DEFAULT;
		}
		return v === '1';
	}

	function writeSidebarOpen(open) {
		if (OPTION_PERSIST_SIDEBAR) {
			localStorage.setItem(STORAGE_SIDEBAR, open ? '1' : '0');
		}
	}

	function applySidebarState(open) {
		document.body.classList.toggle('canvas-dash-rightpanel-open', open);
		document.body.classList.toggle('canvas-dash-rightpanel-closed', !open);
		const btn = document.querySelector(`[${FLAG_BTN}]`);
		if (btn) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		}
	}

	/**
	 * Injects the floating toggle; safe to call once when the dashboard is present.
	 */
	function installSidebarToggle() {
		if (document.querySelector(`[${FLAG_BTN}]`)) {
			return;
		}
		const wrap = document.createElement('div');
		wrap.setAttribute(FLAG_BTN, '1');
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.textContent = 'To-do';
		btn.title = 'Show or hide the To Do sidebar';
		btn.setAttribute('aria-controls', 'right-side-wrapper');
		btn.className = 'canvas-dash-sidebar-fab';

		btn.addEventListener('click', () => {
			const next = !document.body.classList.contains('canvas-dash-rightpanel-open');
			writeSidebarOpen(next);
			applySidebarState(next);
		});

		wrap.appendChild(btn);
		document.body.appendChild(wrap);

		const initial = readSidebarOpen();
		applySidebarState(initial);
	}

	function buildCss() {
		const parts = [];

		parts.push(buildNativeThemeCss());

		if (OPTION_MODERN_GLOBAL_NAV) {
			parts.push(`
				body.canvas-dash-on-dashboard #header.ic-app-header.no-print {
					background: var(--dash-nav-bg) !important;
					background-color: transparent !important;
					border-right: 1px solid var(--dash-nav-border) !important;
					box-shadow: var(--dash-nav-shadow) !important;
					backdrop-filter: blur(14px);
					-webkit-backdrop-filter: blur(14px);
					padding-inline: 0.2rem 0.15rem;
					box-sizing: border-box;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .ic-app-header__menu-list-link {
					border-radius: 12px;
					margin: 4px 0.2rem;
					padding: 0.45rem 0.35rem;
					min-height: 2.75rem;
					box-sizing: border-box;
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					gap: 0.2rem;
					transition:
						background 0.16s ease,
						color 0.16s ease,
						transform 0.14s ease,
						box-shadow 0.16s ease;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .menu-item-icon-container {
					transform: scale(1.08);
					transform-origin: center center;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .ic-avatar {
					transform: scale(1.05);
					transform-origin: center center;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .ic-app-header__menu-list-link:hover {
					background: var(--dash-nav-item-hover) !important;
					transform: scale(1.06);
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .ic-app-header__menu-list-item--active .ic-app-header__menu-list-link {
					background: var(--dash-nav-item-active) !important;
					box-shadow: inset 3px 0 0 0 var(--dash-nav-active-bar);
				}

				body.canvas-dash-on-dashboard.canvas-dash-nav-collapsed #header.ic-app-header.no-print {
					width: 3.85rem !important;
					min-width: 3.85rem !important;
					max-width: 3.85rem !important;
				}

				body.canvas-dash-on-dashboard.canvas-dash-nav-collapsed #header.ic-app-header .menu-item__text {
					display: none !important;
				}

				body.canvas-dash-on-dashboard #header #menu.ic-app-header__menu-list,
				body.canvas-dash-on-dashboard #header .ic-app-header__secondary-navigation .ic-app-header__menu-list {
					align-items: center;
					width: 100%;
				}

				body.canvas-dash-on-dashboard #header .ic-app-header__menu-list-item {
					display: flex;
					justify-content: center;
					width: 100%;
				}

				body.canvas-dash-on-dashboard #primaryNavToggle,
				body.canvas-dash-on-dashboard li:has(#primaryNavToggle) {
					display: none !important;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .menu-item__text {
					color: var(--dash-text-muted);
					font-weight: 500;
					font-size: 0.8rem;
					letter-spacing: 0.02em;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .ic-app-header__menu-list-item--active .menu-item__text {
					color: var(--dash-text);
					font-weight: 600;
				}

				body.canvas-dash-on-dashboard #header.ic-app-header .menu-item-icon-container .ic-icon-svg,
				body.canvas-dash-on-dashboard #header.ic-app-header .menu-item-icon-container svg,
				body.canvas-dash-on-dashboard #header.ic-app-header .menu-item__icon {
					color: var(--dash-nav-icon);
					opacity: 0.95;
				}

				body.canvas-dash-on-dashboard #header .ic-avatar img {
					border-radius: 50%;
					box-shadow:
						0 0 0 2px var(--dash-card-border),
						0 4px 12px rgba(0, 0, 0, 0.25);
				}

				/* Global nav trays (Account/Courses/Calendar/etc.) */
				body.canvas-dash-on-dashboard #global_nav_tray_container,
				body.canvas-dash-on-dashboard #nav-tray-portal,
				body.canvas-dash-on-dashboard #StudentTray__Container {
					color: var(--dash-text);
				}

				body.canvas-dash-on-dashboard #global_nav_tray_container [role="dialog"],
				body.canvas-dash-on-dashboard #nav-tray-portal [role="dialog"],
				body.canvas-dash-on-dashboard #StudentTray__Container [role="dialog"],
				body.canvas-dash-on-dashboard #global_nav_tray_container .ic-NavMenu__Tray,
				body.canvas-dash-on-dashboard #nav-tray-portal .ic-NavMenu__Tray,
				body.canvas-dash-on-dashboard #StudentTray__Container .ic-NavMenu__Tray,
				body.canvas-dash-on-dashboard #global_nav_tray_container .ic-tray,
				body.canvas-dash-on-dashboard #nav-tray-portal .ic-tray,
				body.canvas-dash-on-dashboard #StudentTray__Container .ic-tray {
					background: var(--dash-drawer-bg) !important;
					border: 1px solid var(--dash-drawer-border) !important;
					box-shadow: var(--dash-card-hover-shadow) !important;
					backdrop-filter: blur(14px);
					-webkit-backdrop-filter: blur(14px);
				}

				body.canvas-dash-on-dashboard #global_nav_tray_container a,
				body.canvas-dash-on-dashboard #nav-tray-portal a,
				body.canvas-dash-on-dashboard #StudentTray__Container a {
					color: var(--dash-text) !important;
				}

				body.canvas-dash-on-dashboard #global_nav_tray_container a:hover,
				body.canvas-dash-on-dashboard #nav-tray-portal a:hover,
				body.canvas-dash-on-dashboard #StudentTray__Container a:hover {
					color: var(--dash-accent) !important;
				}

				body.canvas-dash-on-dashboard #global_nav_tray_container button,
				body.canvas-dash-on-dashboard #nav-tray-portal button,
				body.canvas-dash-on-dashboard #StudentTray__Container button,
				body.canvas-dash-on-dashboard #global_nav_tray_container [role="button"],
				body.canvas-dash-on-dashboard #nav-tray-portal [role="button"],
				body.canvas-dash-on-dashboard #StudentTray__Container [role="button"] {
					background: transparent !important;
					color: var(--dash-text) !important;
					border-color: var(--dash-drawer-border) !important;
				}

				body.canvas-dash-on-dashboard #global_nav_tray_container input,
				body.canvas-dash-on-dashboard #global_nav_tray_container textarea,
				body.canvas-dash-on-dashboard #nav-tray-portal input,
				body.canvas-dash-on-dashboard #nav-tray-portal textarea,
				body.canvas-dash-on-dashboard #StudentTray__Container input,
				body.canvas-dash-on-dashboard #StudentTray__Container textarea {
					background: color-mix(in srgb, var(--dash-card-bg) 78%, transparent) !important;
					color: var(--dash-text) !important;
					border: 1px solid var(--dash-drawer-border) !important;
				}
			`);
		}

		/* Footer is injected globally via runGlobalFooterOnly so course pages hide it too. */

		/* ---- Dashboard-only layout & cards ---- */
		if (OPTION_FLOATING_SIDEBAR_DRAWER) {
			parts.push(`
				body.canvas-dash-on-dashboard #right-side-wrapper {
					position: fixed !important;
					top: 1rem;
					right: 0.9rem;
					width: min(21rem, calc(100vw - 5rem));
					max-height: calc(100vh - 2rem);
					z-index: 9999;
					overflow-x: hidden;
					overflow-y: auto;
					border-radius: 16px;
					border: 1px solid var(--dash-drawer-border);
					background: var(--dash-drawer-bg);
					box-shadow: var(--dash-card-hover-shadow);
					backdrop-filter: blur(12px);
					-webkit-backdrop-filter: blur(12px);
					transition: transform 0.2s ease, opacity 0.2s ease;
				}

				body.canvas-dash-on-dashboard.canvas-dash-rightpanel-closed #right-side-wrapper {
					transform: translateX(calc(100% + 1.25rem));
					opacity: 0;
					pointer-events: none;
				}

				body.canvas-dash-on-dashboard.canvas-dash-rightpanel-open #right-side-wrapper {
					transform: translateX(0);
					opacity: 1;
					pointer-events: auto;
				}
			`);
		} else {
			parts.push(`
				body.canvas-dash-on-dashboard.canvas-dash-rightpanel-closed #right-side-wrapper {
					flex: 0 0 0 !important;
					width: 0 !important;
					min-width: 0 !important;
					max-width: 0 !important;
					overflow: hidden !important;
					opacity: 0 !important;
					margin: 0 !important;
					padding: 0 !important;
					border: none !important;
					pointer-events: none !important;
				}

				body.canvas-dash-on-dashboard.canvas-dash-rightpanel-open #right-side-wrapper {
					flex: 0 0 18.5rem;
					max-width: 18.5rem;
					opacity: 1;
					pointer-events: auto;
					transition: opacity 0.2s ease, flex-basis 0.22s ease, max-width 0.22s ease;
				}
			`);
		}

		if (OPTION_HIDE_CARD_QUICK_ACTIONS) {
			parts.push(`
				body.canvas-dash-on-dashboard .ic-DashboardCard__action-container {
					display: none !important;
				}
			`);
		}

		if (OPTION_HIDE_CARD_OVERFLOW_MENU) {
			parts.push(`
				body.canvas-dash-on-dashboard .ic-DashboardCard__header .ic-DashboardCard__header-button,
				body.canvas-dash-on-dashboard .ic-DashboardCard__header-button-bg {
					display: none !important;
				}
			`);
		}

		if (OPTION_MINIMAL_CARD_HEADERS) {
			parts.push(`
				body.canvas-dash-on-dashboard .ic-DashboardCard__header-subtitle,
				body.canvas-dash-on-dashboard .ic-DashboardCard__header-term {
					display: none !important;
				}
			`);
		}

		if (OPTION_HIDE_TODO_DISMISS_BUTTONS) {
			parts.push(`
				body.canvas-dash-on-dashboard .ToDoSidebarItem__Close,
				body.canvas-dash-on-dashboard [data-testid="todo-sidebar-item-close"] {
					display: none !important;
				}
			`);
		}

		if (OPTION_HIDE_RECENT_FEEDBACK_BLOCK) {
			parts.push(`
				body.canvas-dash-on-dashboard .events_list.recent_feedback {
					display: none !important;
				}
			`);
		}

		if (OPTION_HIDE_DASHBOARD_TITLEBAR) {
			parts.push(`
				body.canvas-dash-on-dashboard #dashboard_header_container.ic-Dashboard-header {
					display: none !important;
				}
			`);
		}

		if (OPTION_MODERN_CARD_LAYOUT) {
			parts.push(`
				/* Narrower cards: more columns when there’s room (avoids ultra-wide squat tiles) */
				body.canvas-dash-on-dashboard #DashboardCard_Container .ic-DashboardCard__box__container {
					display: grid !important;
					grid-template-columns: repeat(auto-fill, minmax(17.5rem, 1fr));
					gap: clamp(1.05rem, 1.65vw, 1.75rem);
					align-items: stretch;
					align-content: start;
					justify-content: stretch;
					width: 100%;
					max-width: min(100%, 108rem);
					margin-inline: auto;
				}

				@media (max-width: 22rem) {
					body.canvas-dash-on-dashboard #DashboardCard_Container .ic-DashboardCard__box__container {
						grid-template-columns: 1fr;
					}
				}

				body.canvas-dash-on-dashboard #DashboardCard_Container .ic-DashboardCard__box__container .ic-DashboardCard {
					width: 100% !important;
					max-width: none;
					max-height: none !important;
					margin: 0 !important;
					border-radius: 18px;
					overflow: hidden;
					border: 1px solid var(--dash-card-border);
					background: var(--dash-card-bg) !important;
					background-color: var(--dash-card-bg) !important;
					box-shadow: var(--dash-card-shadow);
					transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
					display: flex !important;
					flex-direction: column !important;
					height: 100%;
					min-height: 0;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard:hover {
					transform: translateY(var(--dash-card-hover-y));
					box-shadow: var(--dash-card-hover-shadow);
					border-color: var(--dash-accent);
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header {
					position: relative;
					display: flex;
					flex-direction: column;
					align-items: stretch;
					flex: 1 1 auto;
					min-height: 0;
					max-height: none !important;
				}

				/* Course image cards: fixed 4/3 band from track width (same every card); Hotwire overrides below */
				body.canvas-dash-on-dashboard .ic-DashboardCard__header_image {
					width: 100%;
					min-height: 0 !important;
					aspect-ratio: 4 / 3;
					max-height: none !important;
					flex: 0 0 auto !important;
					background-size: cover;
					background-position: center;
					background-repeat: no-repeat;
					position: relative;
					isolation: isolate;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header_image::after {
					content: "";
					position: absolute;
					inset: 0;
					background: linear-gradient(
						180deg,
						rgba(0, 0, 0, 0) 0%,
						rgba(0, 0, 0, 0.18) 72%,
						rgba(0, 0, 0, 0.38) 100%
					);
					pointer-events: none;
					z-index: 1;
					border-radius: inherit;
				}

				/* Color-only cards: match image cards — same 4/3 band per column */
				body.canvas-dash-on-dashboard .ic-DashboardCard__header > .ic-DashboardCard__header_hero {
					width: 100%;
					min-height: 0 !important;
					aspect-ratio: 4 / 3 !important;
					height: auto !important;
					flex: 0 0 auto !important;
					position: relative;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header > .ic-DashboardCard__header_hero::after {
					content: "";
					position: absolute;
					inset: 0;
					background: linear-gradient(
						180deg,
						rgba(255, 255, 255, 0.06) 0%,
						rgba(0, 0, 0, 0.22) 100%
					);
					pointer-events: none;
				}

				/* Hero inside image stack stays overlay-sized */
				body.canvas-dash-on-dashboard .ic-DashboardCard__header_image .ic-DashboardCard__header_hero {
					min-height: 0 !important;
					height: 100% !important;
					aspect-ratio: unset !important;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header_content {
					padding: 0.45rem 0.75rem 0.55rem;
					flex: 0 0 auto;
					min-height: 0;
					background: var(--dash-card-body-bg) !important;
					background-color: var(--dash-card-body-bg) !important;
					display: flex;
					flex-direction: column;
					gap: 0.15rem;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header > .ic-DashboardCard__link {
					display: flex;
					flex-direction: column;
					flex: 0 0 auto;
					min-height: 0;
					text-decoration: none;
					color: inherit;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header-title {
					font-size: 0.9375rem !important;
					font-weight: 600 !important;
					line-height: 1.25 !important;
					letter-spacing: -0.02em;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header-title,
				body.canvas-dash-on-dashboard .ic-DashboardCard__header-title span,
				body.canvas-dash-on-dashboard .ic-DashboardCard__header-title a {
					color: var(--dash-text) !important;
				}

				/* Course cards only: same hero + title block; header fills stretched cell with content top-aligned */
				body.canvas-dash-on-dashboard
					#DashboardCard_Container
					.ic-DashboardCard:not(.canvas-dash-hotwire-card)
					.ic-DashboardCard__header {
					flex: 1 1 auto !important;
					justify-content: flex-start !important;
					min-height: 0 !important;
				}

				body.canvas-dash-on-dashboard
					#DashboardCard_Container
					.ic-DashboardCard:not(.canvas-dash-hotwire-card)
					.ic-DashboardCard__header_content {
					flex: 0 0 auto !important;
					min-height: 2.85rem !important;
				}

				body.canvas-dash-on-dashboard
					#DashboardCard_Container
					.ic-DashboardCard:not(.canvas-dash-hotwire-card)
					.ic-DashboardCard__header-title {
					display: -webkit-box !important;
					-webkit-box-orient: vertical !important;
					-webkit-line-clamp: 2 !important;
					overflow: hidden !important;
					min-height: 2.5rem !important;
				}

				/*
				 * Hotwire spans 2 columns. Same hero *height* as one normal card: they use 4/3 at one track width;
				 * at ~2× width use 8/3 so (2W)×(3/8)=3W/4 — matches one tile’s (W)×(3/4).
				 */
				body.canvas-dash-on-dashboard .canvas-dash-hotwire-card {
					grid-column: span 2;
					width: 100% !important;
				}

				body.canvas-dash-on-dashboard .canvas-dash-hotwire-card .ic-DashboardCard__header {
					justify-content: flex-start !important;
					min-height: 0 !important;
				}

				body.canvas-dash-on-dashboard .canvas-dash-hotwire-card .ic-DashboardCard__header_content {
					min-height: 2.85rem !important;
				}

				body.canvas-dash-on-dashboard .canvas-dash-hotwire-card .ic-DashboardCard__header_image {
					min-height: 0 !important;
					aspect-ratio: 8 / 3 !important;
					flex: 0 0 auto !important;
					background-color: #000000 !important;
					background-size: contain !important;
					background-position: center !important;
					background-repeat: no-repeat !important;
				}

				body.canvas-dash-on-dashboard .canvas-dash-hotwire-card .ic-DashboardCard__header_image::after {
					display: none !important;
				}

				@media (max-width: 22rem) {
					body.canvas-dash-on-dashboard .canvas-dash-hotwire-card {
						grid-column: 1 / -1 !important;
					}

					body.canvas-dash-on-dashboard .canvas-dash-hotwire-card .ic-DashboardCard__header_image {
						aspect-ratio: 4 / 3 !important;
					}
				}

			`);
		}

		if (OPTION_TALLER_CARDS) {
			parts.push(`
				/* Height comes from hero + compact label — no forced floor that swells the title band */
				body.canvas-dash-on-dashboard .ic-DashboardCard {
					min-height: auto !important;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header_content {
					justify-content: flex-start;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header-subtitle {
					margin-top: 0.15rem;
					color: var(--dash-text-muted) !important;
					font-size: 0.9375rem;
					line-height: 1.48;
					opacity: 1;
					max-width: 100%;
					overflow-wrap: anywhere;
				}

				body.canvas-dash-on-dashboard .ic-DashboardCard__header-term {
					font-size: 0.875rem;
					color: var(--dash-text-muted) !important;
					margin-top: 0.1rem;
					opacity: 0.95;
					line-height: 1.4;
				}
			`);
		}

		/* Calmer sidebar when open */
		parts.push(`
			body.canvas-dash-on-dashboard #right-side {
				font-size: 0.875rem;
				line-height: 1.35;
				padding-top: 0.25rem;
			}

			body.canvas-dash-on-dashboard #right-side .todo-list-header {
				font-size: 0.8rem !important;
				font-weight: 600 !important;
				text-transform: uppercase;
				letter-spacing: 0.06em;
				opacity: 0.75;
				margin-bottom: 0.5rem !important;
			}

			body.canvas-dash-on-dashboard .ToDoSidebarItem {
				display: flex;
				gap: 0.5rem;
				align-items: flex-start;
				padding: 0.45rem 0.35rem;
				border-radius: 10px;
				border: 1px solid transparent;
			}

			body.canvas-dash-on-dashboard .ToDoSidebarItem__Icon {
				width: 1.1rem !important;
				height: 1.1rem !important;
				flex-shrink: 0;
				margin-top: 0.15rem;
				opacity: 0.55;
			}

			body.canvas-dash-on-dashboard .ToDoSidebarItem:hover {
				background: var(--dash-nav-item-hover);
				border-color: var(--dash-drawer-border);
			}

			body.canvas-dash-on-dashboard #right-side,
			body.canvas-dash-on-dashboard #right-side a {
				color: var(--dash-text);
			}

			body.canvas-dash-on-dashboard #right-side [class*="text"] {
				color: inherit;
			}

			body.canvas-dash-on-dashboard #right-side .Button.button-sidebar-wide {
				margin-top: 0.75rem;
				font-size: 0.8rem;
			}

			/* To-do drawer: ensure nothing falls back to white buttons/links */
			body.canvas-dash-on-dashboard #right-side-wrapper button,
			body.canvas-dash-on-dashboard #right-side-wrapper [role="button"],
			body.canvas-dash-on-dashboard #right-side-wrapper .Button,
			body.canvas-dash-on-dashboard #right-side-wrapper .css-66nvto-view--inlineBlock-baseButton,
			body.canvas-dash-on-dashboard #right-side-wrapper .css-h9jdn0-view-link {
				color: var(--dash-text) !important;
				background: transparent !important;
			}

			body.canvas-dash-on-dashboard #right-side-wrapper .Button,
			body.canvas-dash-on-dashboard #right-side-wrapper button {
				border: 1px solid var(--dash-drawer-border) !important;
				border-radius: 12px !important;
			}

			body.canvas-dash-on-dashboard #right-side-wrapper button:hover,
			body.canvas-dash-on-dashboard #right-side-wrapper .Button:hover {
				background: var(--dash-nav-item-hover) !important;
			}

			body.canvas-dash-on-dashboard #right-side-wrapper a:hover {
				color: var(--dash-accent) !important;
			}
		`);

		/* Floating sidebar control */
		parts.push(`
			body.canvas-dash-on-dashboard .canvas-dash-sidebar-fab {
				position: fixed;
				top: 0.85rem;
				right: 1.1rem;
				z-index: 99999;
				padding: 0.55rem 1.1rem;
				border-radius: 999px;
				border: 1px solid var(--dash-fab-border);
				background: var(--dash-fab-bg);
				color: var(--dash-text);
				font-size: 0.8125rem;
				font-weight: 600;
				letter-spacing: 0.03em;
				cursor: pointer;
				box-shadow: var(--dash-fab-shadow);
				backdrop-filter: blur(10px);
				-webkit-backdrop-filter: blur(10px);
				transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
			}

			body.canvas-dash-on-dashboard .canvas-dash-sidebar-fab:hover {
				transform: translateY(-2px);
				border-color: var(--dash-accent);
			}

			body.canvas-dash-on-dashboard.canvas-dash-rightpanel-open .canvas-dash-sidebar-fab {
				border-color: var(--dash-accent);
				box-shadow:
					0 0 0 2px var(--dash-accent-soft),
					var(--dash-fab-shadow);
			}
		`);

		return parts.join('\n');
	}

	/**
	 * Builds a quoted URL safe for use inside `url(...)` in a CSS background value.
	 */
	function cssEscapeUrlForBackground(url) {
		const u = String(url).trim();
		if (!u) {
			return '';
		}
		return `"${u.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
	}

	/**
	 * Concatenates visible card labels so keyword rules can match nicknames or section titles.
	 */
	function getDashboardCardTitleBlob(card) {
		const bits = [];
		const aria = card?.getAttribute('aria-label');
		if (aria) {
			bits.push(aria);
		}
		const titleEl = card?.querySelector('.ic-DashboardCard__header-title');
		if (titleEl) {
			bits.push(titleEl.textContent || '');
			const t = titleEl.getAttribute('title');
			if (t) {
				bits.push(t);
			}
		}
		return bits.join(' ').toLowerCase();
	}

	/**
	 * Picks a custom image URL: course id map, then first matching title rule, then default.
	 */
	function resolveCustomCardImageUrl(courseId, titleBlob) {
		if (courseId && CUSTOM_CARD_IMAGES_BY_COURSE_ID[courseId]) {
			return CUSTOM_CARD_IMAGES_BY_COURSE_ID[courseId];
		}
		for (let i = 0; i < CUSTOM_CARD_IMAGE_TITLE_RULES.length; i++) {
			const rule = CUSTOM_CARD_IMAGE_TITLE_RULES[i];
			const kws = rule.keywords || [];
			for (let j = 0; j < kws.length; j++) {
				const kw = String(kws[j]).toLowerCase();
				if (kw && titleBlob.includes(kw)) {
					return rule.url;
				}
			}
		}
		return CUSTOM_CARD_IMAGES_DEFAULT;
	}

	/**
	 * Replaces course card hero backgrounds with your URLs (Canvas often serves tiny WebP thumbnails).
	 */
	function applyCustomCourseCardImages() {
		if (!OPTION_CUSTOM_CARD_IMAGES) {
			return;
		}
		const container = document.querySelector('#DashboardCard_Container');
		if (!container) {
			return;
		}
		container.querySelectorAll('.ic-DashboardCard').forEach((card) => {
			const link = card.querySelector('a.ic-DashboardCard__link[href*="/courses/"]');
			if (!link) {
				return;
			}
			const href = link.getAttribute('href') || '';
			const m = href.match(/\/courses\/(\d+)/);
			const courseId = m ? m[1] : '';
			const titleBlob = getDashboardCardTitleBlob(card);
			const url = resolveCustomCardImageUrl(courseId, titleBlob);
			if (!url) {
				return;
			}
			const headerImage = card.querySelector('.ic-DashboardCard__header_image');
			const heroDirect = card.querySelector('.ic-DashboardCard__header > .ic-DashboardCard__header_hero');
			const target = headerImage || heroDirect;
			if (!target) {
				return;
			}
			const safe = cssEscapeUrlForBackground(url);
			target.style.setProperty('background-image', `url(${safe})`, 'important');
			target.style.setProperty('background-size', 'cover', 'important');
			target.style.setProperty('background-position', 'center', 'important');
			target.style.setProperty('background-repeat', 'no-repeat', 'important');
			target.setAttribute(FLAG_CUSTOM_CARD_ART, url);
		});
	}

	const HOTWIRE_STYLE_ID = 'canvas-dash-hotwire-global-style';

	/**
	 * Icon size for the custom image in the left rail (Studio slot).
	 */
	function ensureHotwireGlobalStyles() {
		if (!OPTION_HOTWIRE_EXTRAS) {
			return;
		}
		if (document.getElementById(HOTWIRE_STYLE_ID)) {
			return;
		}
		const el = document.createElement('style');
		el.id = HOTWIRE_STYLE_ID;
		el.textContent = `
			#header.ic-app-header .ic-app-header__menu-list-link .canvas-dash-studio-custom-icon {
				width: 2.35rem !important;
				height: 2.35rem !important;
				max-width: 100%;
				object-fit: contain !important;
				display: block !important;
				flex-shrink: 0;
				margin-inline: auto;
			}
		`;
		(document.head || document.documentElement).appendChild(el);
	}

	/**
	 * Canvas Studio entry: li[data-tool-id^="studio-"] or external_tools link containing "studio".
	 */
	function findStudioNavLink() {
		const byLi = document.querySelector(
			'#header li[data-tool-id^="studio-"] a.ic-app-header__menu-list-link'
		);
		if (byLi) {
			return byLi;
		}
		return document.querySelector(
			'#header a.ic-app-header__menu-list-link[href*="/external_tools/"][href*="studio"]'
		);
	}

	/**
	 * Points the Studio nav item at Hotwire and swaps in your PNG (Drive uc URL).
	 */
	function patchStudioNavToHotwire() {
		if (!OPTION_HOTWIRE_EXTRAS) {
			return;
		}
		const link = findStudioNavLink();
		if (!link) {
			return;
		}
		if (link.getAttribute('href') !== HOTWIRE_SITE_URL) {
			link.setAttribute('href', HOTWIRE_SITE_URL);
		}
		if (link.getAttribute('target') !== '_blank') {
			link.setAttribute('target', '_blank');
		}
		if (link.getAttribute('rel') !== 'noopener noreferrer') {
			link.setAttribute('rel', 'noopener noreferrer');
		}
		if (link.hasAttribute('role')) {
			link.removeAttribute('role');
		}
		link.querySelectorAll('svg').forEach((svg) => {
			if (svg.getAttribute('aria-hidden') !== 'true') {
				svg.setAttribute('aria-hidden', 'true');
			}
			if (svg.style.getPropertyValue('display') !== 'none') {
				svg.style.setProperty('display', 'none', 'important');
			}
		});
		let img = link.querySelector('img.canvas-dash-studio-custom-icon');
		if (!img) {
			img = document.createElement('img');
			img.className = 'canvas-dash-studio-custom-icon';
			img.decoding = 'async';
			img.alt = HOTWIRE_NAV_LABEL;
			link.insertBefore(img, link.firstChild);
		}
		if (img.getAttribute('src') !== HOTWIRE_NAV_ICON_IMAGE) {
			img.setAttribute('src', HOTWIRE_NAV_ICON_IMAGE);
		}
		const label = link.querySelector('.menu-item__text');
		if (label && label.textContent !== HOTWIRE_NAV_LABEL) {
			label.textContent = HOTWIRE_NAV_LABEL;
		}
	}

	/**
	 * Synthetic course-style tile so Hotwire appears in the dashboard grid.
	 */
	function buildHotwireDashboardCard() {
		const card = document.createElement('div');
		card.className = 'ic-DashboardCard canvas-dash-hotwire-card';
		card.setAttribute(FLAG_HOTWIRE_CARD, '1');
		card.setAttribute('aria-label', HOTWIRE_CARD_TITLE);

		const header = document.createElement('div');
		header.className = 'ic-DashboardCard__header';

		const image = document.createElement('div');
		image.className = 'ic-DashboardCard__header_image';
		const safeImg = cssEscapeUrlForBackground(HOTWIRE_DASHBOARD_CARD_IMAGE);
		image.style.setProperty('background-image', `url(${safeImg})`, 'important');

		const a = document.createElement('a');
		a.className = 'ic-DashboardCard__link';
		a.href = HOTWIRE_SITE_URL;
		a.target = '_blank';
		a.rel = 'noopener noreferrer';

		const content = document.createElement('div');
		content.className = 'ic-DashboardCard__header_content';
		const h2 = document.createElement('h2');
		h2.className = 'ic-DashboardCard__header-title ellipsis';
		const span = document.createElement('span');
		span.textContent = HOTWIRE_CARD_TITLE;
		h2.appendChild(span);
		content.appendChild(h2);
		a.appendChild(content);

		header.appendChild(image);
		header.appendChild(a);
		card.appendChild(header);
		return card;
	}

	/**
	 * Re-appends the Hotwire tile if Canvas wiped the grid (React).
	 * Stays last in the grid so it flows immediately after the last course card (no forced corner placement).
	 */
	function ensureHotwireDashboardCard() {
		if (!OPTION_HOTWIRE_EXTRAS) {
			return;
		}
		if (!document.querySelector('#dashboard.ic-dashboard-app')) {
			return;
		}
		const grid = document.querySelector('#DashboardCard_Container .ic-DashboardCard__box__container');
		if (!grid) {
			return;
		}
		let hotwire = grid.querySelector(`[${FLAG_HOTWIRE_CARD}]`);
		if (!hotwire) {
			hotwire = buildHotwireDashboardCard();
			grid.appendChild(hotwire);
		} else {
			hotwire.style.removeProperty('grid-row-start');
			hotwire.style.removeProperty('grid-row-end');
			hotwire.style.removeProperty('grid-column');
			hotwire.removeAttribute('data-canvas-dash-grid-pos');
			if (hotwire !== grid.lastElementChild) {
				grid.appendChild(hotwire);
			}
		}
	}

	/**
	 * Studio → Hotwire nav + optional dashboard card (runs on all matched Canvas pages).
	 */
	function runHotwireExtras() {
		if (!OPTION_HOTWIRE_EXTRAS) {
			return;
		}
		ensureHotwireGlobalStyles();
		patchStudioNavToHotwire();
		ensureHotwireDashboardCard();
	}

	function injectStyle(css) {
		const el = document.createElement('style');
		el.setAttribute(FLAG, '1');
		el.textContent = css;
		(document.head || document.documentElement).appendChild(el);
	}

	function runDashboard() {
		const dash = document.querySelector('#dashboard.ic-dashboard-app');
		if (!dash) {
			document.body.classList.remove(
				'canvas-dash-on-dashboard',
				'canvas-dash-nav-collapsed',
				'canvas-dash-theme-dark',
				'canvas-dash-theme-light',
				'canvas-dash-theme-system',
				'canvas-dash-rightpanel-open',
				'canvas-dash-rightpanel-closed'
			);
			document.getElementById('header')?.classList.remove('ic-app-header--collapsed');
			document.getElementById('application')?.classList.remove('ic-app-header--collapsed');
			const fab = document.querySelector(`[${FLAG_BTN}]`);
			if (fab) {
				fab.remove();
			}
			return;
		}
		document.body.classList.add('canvas-dash-on-dashboard');
		syncDashboardThemeClass();
		applyCollapsedNavBehavior();

		if (!document.querySelector(`style[${FLAG}]`)) {
			injectStyle(buildCss());
		}
		installSidebarToggle();
		const open = readSidebarOpen();
		applySidebarState(open);
		applyCustomCourseCardImages();
	}

	function runGlobalFooterOnly() {
		if (!OPTION_HIDE_INSTRUCTURE_FOOTER) {
			return;
		}
		const id = 'canvas-dash-footer-hide';
		if (document.getElementById(id)) {
			return;
		}
		const el = document.createElement('style');
		el.id = id;
		el.textContent = `
			footer#footer.ic-app-footer,
			.ic-app-footer { display: none !important; }
		`;
		(document.head || document.documentElement).appendChild(el);
	}

	function boot() {
		runGlobalFooterOnly();
		runDashboard();
		runHotwireExtras();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot, { once: true });
	} else {
		boot();
	}

	/**
	 * Canvas/React mutates the DOM constantly. Running our full patch on every mutation freezes the tab.
	 * Debounce coalesces thousands of callbacks into occasional batches.
	 */
	const CANVAS_DASH_MO_DEBOUNCE_MS = 150;
	let canvasDashMoTimer = null;

	function scheduleCanvasDashMutationBatch() {
		if (canvasDashMoTimer !== null) {
			clearTimeout(canvasDashMoTimer);
		}
		canvasDashMoTimer = setTimeout(() => {
			canvasDashMoTimer = null;
			runGlobalFooterOnly();
			runDashboard();
			runHotwireExtras();
		}, CANVAS_DASH_MO_DEBOUNCE_MS);
	}

	const root = document.documentElement;
	const mo = new MutationObserver(() => {
		scheduleCanvasDashMutationBatch();
	});
	mo.observe(root, { childList: true, subtree: true });
	/* Stop observing after load settles; debounce already limits work if this runs long. */
	setTimeout(() => {
		if (canvasDashMoTimer !== null) {
			clearTimeout(canvasDashMoTimer);
			canvasDashMoTimer = null;
		}
		mo.disconnect();
	}, 60000);
})();
