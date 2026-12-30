const navigation = [
    { key: "start", label: "Home" },
    { key: "movies", label: "Movies" },
    { key: "series", label: "Series" },
    { key: "live-tv", label: "Live TV" },
    { key: "categories", label: "Categories" },
    { key: "latest", label: "New & Popular" },
    { key: "my-list", label: "My List" }
];

const PROFILE_LIST_KEY = "filmex.profiles";
const ACTIVE_PROFILE_KEY = "filmex.active-profile";
const profileColors = ["coral", "violet", "blue", "green", "gold"];
const defaultProfiles = [
    { id: "alex", name: "Alex", color: "coral" },
    { id: "jordan", name: "Jordan", color: "blue" },
    { id: "kids", name: "Kids", color: "green" },
    { id: "guest", name: "Guest", color: "violet" }
];

function loadProfiles() {
    const savedProfiles = localStorage.getItem(PROFILE_LIST_KEY);
    if (!savedProfiles) return defaultProfiles.map(profile => ({ ...profile }));

    let parsedProfiles;
    try {
        parsedProfiles = JSON.parse(savedProfiles);
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        localStorage.removeItem(PROFILE_LIST_KEY);
        return defaultProfiles.map(profile => ({ ...profile }));
    }

    const validProfiles = Array.isArray(parsedProfiles)
        && parsedProfiles.length > 0
        && parsedProfiles.length <= 5
        && parsedProfiles.every(profile =>
            profile !== null
            && typeof profile === "object"
            && typeof profile.id === "string"
            && typeof profile.name === "string"
            && profile.name.trim().length > 0
            && profileColors.includes(profile.color)
        );

    if (!validProfiles) {
        localStorage.removeItem(PROFILE_LIST_KEY);
        return defaultProfiles.map(profile => ({ ...profile }));
    }
    return parsedProfiles;
}

const profiles = loadProfiles();
let activeProfileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
if (!profiles.some(profile => profile.id === activeProfileId)) {
    activeProfileId = null;
    localStorage.removeItem(ACTIVE_PROFILE_KEY);
}

const movies = [
    { title: "Neon Horizon", meta: "Sci-Fi · 2025", art: 1 },
    { title: "Last Summer", meta: "Drama · 2024", art: 2 },
    { title: "Deep Blue", meta: "Adventure · 2025", art: 3 },
    { title: "Red Line", meta: "Thriller · 2024", art: 4 },
    { title: "Wilderness", meta: "Adventure · 2023", art: 5 },
    { title: "Beyond the Stars", meta: "Sci-Fi · 2025", art: 6 },
    { title: "Golden Hours", meta: "Drama · 2022", art: 2 },
    { title: "After Dark", meta: "Thriller · 2024", art: 4 },
    { title: "Green Light", meta: "Comedy · 2024", art: 5 },
    { title: "City of Glass", meta: "Mystery · 2023", art: 1 },
    { title: "Orbit 9", meta: "Sci-Fi · 2025", art: 6 },
    { title: "The Long Way", meta: "Drama · 2025", art: 3 }
];

const series = [
    { title: "Orbit 9", meta: "Sci-Fi · 2 Seasons", art: 6 },
    { title: "City of Glass", meta: "Mystery · 1 Season", art: 1 },
    { title: "Red Line", meta: "Drama · 3 Seasons", art: 4 },
    { title: "Deep Blue", meta: "Adventure · 2 Seasons", art: 3 },
    { title: "Wilderness", meta: "Documentary · 1 Season", art: 5 },
    { title: "Golden Hours", meta: "Drama · 4 Seasons", art: 2 },
    { title: "The Long Way", meta: "Drama · 2 Seasons", art: 3 },
    { title: "Neon Horizon", meta: "Sci-Fi · 1 Season", art: 6 },
    { title: "The Last Signal", meta: "Mystery · 2 Seasons", art: 4 },
    { title: "Northbound", meta: "Drama · 1 Season", art: 5 }
];

const categories = [
    { title: "Thrillers", meta: "Edge-of-your-seat stories", art: 4 },
    { title: "Drama", meta: "Stories that stay with you", art: 2 },
    { title: "Science Fiction", meta: "Explore new worlds", art: 6 },
    { title: "Adventure", meta: "Go beyond the familiar", art: 5 },
    { title: "Mystery", meta: "Nothing is as it seems", art: 1 },
    { title: "Documentaries", meta: "Discover the real world", art: 3 }
];

const livePrograms = [
    { title: "FilmeX Premiere", meta: "Now · Movie Night", art: 4 },
    { title: "Discover the World", meta: "Now · Documentary", art: 3 },
    { title: "Wild Planet", meta: "Up Next · Nature", art: 5 },
    { title: "Series Marathon", meta: "Now · Series", art: 1 },
    { title: "Feel-Good Cinema", meta: "Up Next · Comedy", art: 2 },
    { title: "Space & Science", meta: "Now · Science", art: 6 }
];

const latest = [
    { ...movies[0], badge: "New · Movie placeholder" },
    { ...movies[2], badge: "New · Movie placeholder" },
    { ...series[0], badge: "New · Series placeholder" },
    { ...movies[4], badge: "Popular · Movie placeholder" },
    { ...movies[3], badge: "Popular · Movie placeholder" },
    { ...series[1], badge: "New · Series placeholder" },
    { ...movies[5], badge: "New · Movie placeholder" },
    { ...movies[6], badge: "Popular · Movie placeholder" }
];

function getCurrentRoute() {
    const params = new URLSearchParams(window.location.search);
    return navigation.find(({ key }) => params.has(key)) || navigation[0];
}

function renderCard(item, { link, label = "Movie placeholder", rank } = {}) {
    const tag = link ? "a" : "article";
    const href = link ? ` href="${link}"` : "";
    const badge = item.badge || label;
    const rankedClass = rank ? " movie-card--ranked" : "";
    const ranking = rank ? `<span class="ranking-number" aria-hidden="true">${rank}</span>` : "";
    return `<${tag} class="movie-card${rankedClass}"${href}>
        ${ranking}
        <div class="poster poster--${item.art}"><span class="poster-label">${badge}</span></div>
        <h3>${item.title}</h3>
        <span class="movie-meta">${item.meta}</span>
    </${tag}>`;
}

function renderGrid(items, options = {}) {
    return `<div class="movie-grid">${items.map(item => renderCard(item, options)).join("")}</div>`;
}

function renderStrip(items, options = {}) {
    const cards = items.map((item, index) => renderCard(item, {
        ...options,
        rank: options.ranked ? index + 1 : undefined
    })).join("");
    const rankedClass = options.ranked ? " movie-strip--ranked" : "";
    return `<div class="movie-strip${rankedClass}">${cards}</div>`;
}

function renderHome() {
    const homeRows = [
        { id: "daily-show", title: "A Show a Day Keeps the Boredom Away", items: series.slice(0, 6), route: "series" },
        { id: "gen-z", title: "Shows Gen Z Loves to Rewatch", items: [series[7], movies[0], series[0], movies[8], series[2], movies[5]], route: "series" },
        { id: "workplace", title: "U.S. Workplace Series", items: series.slice(1, 7), route: "series" },
        { id: "winter", title: "Cozy Winter Watches", items: [movies[1], movies[6], movies[8], movies[11], movies[4], movies[5]], route: "movies" },
        { id: "international", title: "International Series", items: series.slice(0, 6), route: "series" },
        { id: "primetime", title: "Primetime Series, Anytime", items: [series[2], series[5], series[0], series[7], series[4], series[1]], route: "series" },
        { id: "top-ten", title: "Top 10 Series in the U.S. Today", items: series.slice(0, 10), route: "series", ranked: true, label: "Series placeholder" },
        { id: "continue-watching", title: `Continue Watching as ${escapeHTML(getActiveProfile().name)}`, items: [movies[0], series[0], movies[2], series[2], movies[7], series[4]], route: "series", profileTitle: true },
        { id: "top-picks", title: "Today's Top Picks for You", items: latest.slice(0, 6), route: "latest" },
        { id: "new-on-filmex", title: "New on FilmeX", items: latest.slice(0, 6), route: "latest" },
        { id: "talked-about", title: "Series Everyone's Talking About", items: [series[0], series[2], series[7], series[1], series[3], series[5]], route: "series" },
        { id: "holiday", title: "Holiday Family Favorites", items: [movies[8], movies[6], movies[4], series[4], movies[11], movies[1]], route: "movies" },
        { id: "acclaimed", title: "Critically Acclaimed Series", items: [series[1], series[5], series[2], series[4], series[6], series[0]], route: "series" }
    ];

    return `<section class="hero" aria-labelledby="hero-title">
        <div class="hero-content">
            <span class="eyebrow">A FilmeX Original · Placeholder</span>
            <h1 id="hero-title">Stories<br>that stay with you.</h1>
            <p class="hero-copy">Your next favorite is one click away. Explore bold stories, new worlds, and timeless classics.</p>
            <div class="hero-actions">
                <a class="action-button" href="?movies"><span aria-hidden="true">&#9654;</span> Explore movies</a>
                <a class="action-button action-button--secondary" href="?latest"><span aria-hidden="true">&#9432;</span> What's new</a>
            </div>
        </div>
    </section>
    <section class="catalog" id="recommendations" aria-label="Discover movies and series">
        ${homeRows.map(row => `<section class="movie-row" aria-labelledby="row-${row.id}">
            <div class="row-heading">
                <h2 id="row-${row.id}"${row.profileTitle ? ' data-profile-row-title' : ""}>${row.title}</h2>
                <a href="?${row.route}">View all &rsaquo;</a>
            </div>
            ${renderStrip(row.items, {
                link: `?${row.route}`,
                ranked: row.ranked,
                label: row.label || "Show placeholder"
            })}
        </section>`).join("")}
    </section>`;
}

function renderCatalog({ eyebrow, title, description, items, label, link }) {
    return `<section class="page-content">
        <div class="catalog-intro">
            <div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${description}</p></div>
        </div>
        ${renderGrid(items, { label, link })}
    </section>`;
}

function renderMyList() {
    return `<section class="page-content">
        <div class="catalog-intro">
            <div><span class="eyebrow">Save for later</span><h1>My List</h1><p>Your personal watchlist will live here.</p></div>
        </div>
        <div class="empty-state">
            <h2>Your list is ready for its first title</h2>
            <p>Explore movies and series to start building your watchlist.</p>
            <a class="action-button" href="?movies">Browse movies</a>
        </div>
    </section>
    <section class="catalog" aria-labelledby="list-recommendations">
        <section class="movie-row">
            <div class="row-heading"><h2 id="list-recommendations">You might also like</h2><a href="?latest">Discover more &rsaquo;</a></div>
            ${renderStrip(movies.slice(0, 6), { link: "?movies" })}
        </section>
    </section>`;
}

function renderPage(route) {
    const views = {
        start: renderHome,
        movies: () => renderCatalog({
            eyebrow: "Your home theater",
            title: "Movies",
            description: "Big emotions, unexpected turns, and new worlds. Find your next favorite movie.",
            items: movies
        }),
        series: () => renderCatalog({
            eyebrow: "One more episode",
            title: "Series",
            description: "Compelling worlds and characters worth spending time with.",
            items: series,
            label: "Series placeholder"
        }),
        "live-tv": () => renderCatalog({
            eyebrow: "On right now",
            title: "Live TV",
            description: "Live programming and featured picks. Channels and shows are placeholders.",
            items: livePrograms,
            label: "LIVE · Placeholder"
        }),
        categories: () => renderCatalog({
            eyebrow: "Find your mood",
            title: "Categories",
            description: "From edge-of-your-seat thrillers to feel-good favorites, find a story for every mood.",
            items: categories,
            label: "Genre",
            link: "?movies"
        }),
        latest: () => renderCatalog({
            eyebrow: "Fresh picks",
            title: "New & Popular",
            description: "The latest discoveries and the titles everyone is talking about.",
            items: latest
        }),
        "my-list": renderMyList
    };
    return views[route.key]();
}

function renderHeader(route) {
    const profile = getActiveProfile();
    const links = navigation.map(item => {
        const current = item.key === route.key ? ' aria-current="page"' : "";
        return `<a href="?${item.key}"${current}>${item.label}</a>`;
    }).join("");

    document.querySelector("#site-header").innerHTML = `<header class="header">
        <a class="header_hero" href="?start" aria-label="FilmeX home"><span>Filme</span><span>X</span></a>
        <nav class="navbar" aria-label="Main navigation">${links}</nav>
        <div class="header-tools">
            <input class="search-box" type="search" aria-label="Search movies and series" placeholder="Search titles">
            <div class="account-area">
                <button class="account-trigger" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="account-menu" data-account-trigger>
                    ${renderAvatar(profile, "profile-mark")}
                    <span class="account-profile-name">${escapeHTML(profile.name)}</span>
                    <span class="account-chevron" aria-hidden="true">&#9662;</span>
                </button>
                <div class="account-menu" id="account-menu" role="menu" hidden>
                    <div class="account-menu-identity">
                        ${renderAvatar(profile, "account-menu-avatar")}
                        <div><strong>${escapeHTML(profile.name)}</strong><span>FilmeX profile</span></div>
                    </div>
                    <div class="account-menu-actions">
                        <button type="button" role="menuitem" data-account-action="switch">Switch Profiles</button>
                        <button type="button" role="menuitem" data-account-action="manage">Manage Profiles</button>
                        <button type="button" role="menuitem" data-account-action="account">Account</button>
                        <button type="button" role="menuitem" data-account-action="help">Help Center</button>
                        <button type="button" role="menuitem" data-account-action="sign-out">Sign Out</button>
                    </div>
                </div>
            </div>
        </div>
    </header>`;
    updateHeaderOffset();
}

function updateHeaderOffset() {
    const header = document.querySelector(".header");
    if (header) {
        document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`);
    }
}

function renderFooter() {
    const footerLinks = navigation.slice(1).map(item =>
        `<a href="?${item.key}">${item.label}</a>`
    ).join("");

    document.querySelector("#site-footer").innerHTML = `<footer class="footer">
        <div class="footer-links">${footerLinks}</div>
        <span>Copyright &copy; ${new Date().getFullYear()} FilmeX | all rights reserved | All titles and artwork are placeholders. | V1.0.0</span>
    </footer>`;
}

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, character => ({ 
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getActiveProfile() {
    return profiles.find(profile => profile.id === activeProfileId) || profiles[0];
}

function renderAvatar(profile, className) {
    const initial = escapeHTML(profile.name.trim().charAt(0).toUpperCase());
    return `<span class="${className} profile-avatar--${profile.color}" aria-hidden="true">${initial}</span>`;
}

function saveProfiles() {
    localStorage.setItem(PROFILE_LIST_KEY, JSON.stringify(profiles));
}

function setAppInert(isInert) {
    document.body.classList.toggle("has-account-overlay", isInert);
    ["#site-header", "#app", "#site-footer"].forEach(selector => {
        const element = document.querySelector(selector);
        element.inert = isInert;
        element.setAttribute("aria-hidden", String(isInert));
    });
}

const accountOverlay = document.createElement("div");
accountOverlay.className = "account-overlay";
accountOverlay.id = "account-overlay";
accountOverlay.setAttribute("aria-hidden", "true");
document.body.append(accountOverlay);

let overlayCloseTimer;
let overlayFocusReturn;

function showOverlay(content, view, canDismiss) {
    window.clearTimeout(overlayCloseTimer);
    accountOverlay.innerHTML = content;
    accountOverlay.dataset.view = view;
    accountOverlay.dataset.canDismiss = String(canDismiss);
    accountOverlay.setAttribute("aria-hidden", "false");
    setAppInert(true);
    window.requestAnimationFrame(() => {
        accountOverlay.classList.add("is-open");
        accountOverlay.querySelector("[data-overlay-focus]")?.focus();
    });
}

function closeOverlay() {
    accountOverlay.classList.remove("is-open");
    accountOverlay.setAttribute("aria-hidden", "true");
    overlayCloseTimer = window.setTimeout(() => {
        if (accountOverlay.classList.contains("is-open")) return;
        accountOverlay.replaceChildren();
        setAppInert(false);
        overlayFocusReturn?.focus();
    }, 420);
}

function updateProfileRowTitle() {
    const title = document.querySelector("[data-profile-row-title]");
    if (title) title.textContent = `Continue Watching as ${getActiveProfile().name}`;
}

function renderProfilePicker(manageMode, canDismiss) {
    const profileCards = profiles.map((profile, index) => {
        const safeId = escapeHTML(profile.id);
        const safeName = escapeHTML(profile.name);
        if (manageMode) {
            return `<article class="profile-choice profile-choice--managed" style="--profile-order:${index}">
                ${renderAvatar(profile, "profile-choice-avatar")}
                <span class="profile-choice-name">${safeName}</span>
                <button class="profile-edit-button" type="button" data-profile-edit="${safeId}">Edit</button>
            </article>`;
        }
        return `<button class="profile-choice" type="button" data-profile-choice="${safeId}" style="--profile-order:${index}" aria-label="Select ${safeName} profile">
            ${renderAvatar(profile, "profile-choice-avatar")}
            <span class="profile-choice-name">${safeName}</span>
        </button>`;
    }).join("");

    const title = manageMode ? "Manage Profiles" : "Who's watching?";
    const description = manageMode
        ? "Edit profile names or add a new profile."
        : "Choose a profile to start watching.";
    const actions = manageMode
        ? `<div class="profile-picker-actions">
            <button class="action-button action-button--secondary" type="button" data-profile-add${profiles.length >= 5 ? " disabled" : ""}>Add Profile</button>
            <button class="action-button" type="button" data-profile-done>Done</button>
        </div>`
        : `<div class="profile-picker-actions">
            <button class="manage-profiles-button" type="button" data-profile-manage>Manage Profiles</button>
            ${canDismiss ? '<button class="manage-profiles-button" type="button" data-overlay-close>Back</button>' : ""}
        </div>`;

    showOverlay(`<section class="account-overlay-panel profile-picker" role="dialog" aria-modal="true" aria-labelledby="profile-picker-title">
        ${canDismiss ? '<button class="overlay-close" type="button" aria-label="Close" data-overlay-close>&times;</button>' : ""}
        <span class="eyebrow">FilmeX profiles</span>
        <h1 id="profile-picker-title" data-overlay-focus tabindex="-1">${title}</h1>
        <p class="overlay-description">${description}</p>
        <div class="profile-grid">${profileCards}</div>
        ${manageMode && profiles.length >= 5 ? '<p class="profile-limit">You can have up to five profiles.</p>' : ""}
        ${actions}
    </section>`, "profiles", canDismiss);
}

function renderProfileEditor(profileId, isNew, canDismiss) {
    const profile = profiles.find(item => item.id === profileId);
    if (!profile) return renderProfilePicker(true, canDismiss);
    const removeButton = profiles.length > 1
        ? `<button class="profile-delete-button" type="button" data-profile-delete="${escapeHTML(profile.id)}">Delete Profile</button>`
        : "";

    showOverlay(`<section class="account-overlay-panel profile-editor" role="dialog" aria-modal="true" aria-labelledby="profile-editor-title">
        <span class="eyebrow">Profile settings</span>
        <h1 id="profile-editor-title" data-overlay-focus tabindex="-1">${isNew ? "Create a Profile" : "Edit Profile"}</h1>
        <form class="profile-editor-form" data-profile-id="${escapeHTML(profile.id)}" data-new-profile="${isNew}">
            <label for="profile-name">Profile name</label>
            <input id="profile-name" name="profileName" type="text" value="${escapeHTML(profile.name)}" maxlength="24" required autocomplete="off">
            <div class="profile-editor-actions">
                ${removeButton}
                <button class="manage-profiles-button" type="button" data-profile-cancel>Cancel</button>
                <button class="action-button" type="submit">Save</button>
            </div>
        </form>
    </section>`, "profile-editor", canDismiss);
    window.requestAnimationFrame(() => document.querySelector("#profile-name")?.focus());
}

function renderAccountInfo(kind, canDismiss = true) {
    const profile = getActiveProfile();
    const isAccount = kind === "account";
    const title = isAccount ? "Account" : "Help Center";
    const details = isAccount
        ? `<div class="account-info-row"><span>Current profile</span><strong>${escapeHTML(profile.name)}</strong></div>
           <div class="account-info-row"><span>Membership</span><strong>FilmeX Preview</strong></div>
           <p>Profile settings are saved in this browser. This preview is not connected to a streaming account.</p>`
        : `<p>Need help? You can switch or edit profiles from the account menu. Your profile settings stay on this device.</p>
           <p>This FilmeX preview does not connect to a streaming service.</p>`;

    showOverlay(`<section class="account-overlay-panel account-info-panel" role="dialog" aria-modal="true" aria-labelledby="account-info-title">
        <button class="overlay-close" type="button" aria-label="Close" data-overlay-close>&times;</button>
        <span class="eyebrow">FilmeX</span>
        <h1 id="account-info-title" data-overlay-focus tabindex="-1">${title}</h1>
        ${details}
        <div class="profile-picker-actions">
            ${isAccount ? '<button class="action-button action-button--secondary" type="button" data-account-action="manage">Manage Profiles</button>' : ""}
            <button class="action-button" type="button" data-overlay-close>Done</button>
        </div>
    </section>`, kind, canDismiss);
}

function hideAccountMenu() {
    const menu = document.querySelector("#account-menu");
    const trigger = document.querySelector("[data-account-trigger]");
    if (!menu || menu.hidden) return;
    menu.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
    window.setTimeout(() => {
        if (!menu.classList.contains("is-open")) menu.hidden = true;
    }, 220);
}

function cancelProfileEditor() {
    const form = document.querySelector(".profile-editor-form");
    if (form?.dataset.newProfile === "true") {
        const index = profiles.findIndex(profile => profile.id === form.dataset.profileId);
        if (index >= 0) profiles.splice(index, 1);
    }
    renderProfilePicker(true, accountOverlay.dataset.canDismiss === "true");
}

function toggleAccountMenu() {
    const menu = document.querySelector("#account-menu");
    const trigger = document.querySelector("[data-account-trigger]");
    if (menu.hidden) {
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        window.requestAnimationFrame(() => menu.classList.add("is-open"));
        menu.querySelector("button")?.focus();
        return;
    }
    hideAccountMenu();
}

function selectProfile(profileId) {
    if (!profiles.some(profile => profile.id === profileId)) return;
    activeProfileId = profileId;
    localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);
    renderHeader(currentRoute);
    updateProfileRowTitle();
    overlayFocusReturn = document.querySelector("[data-account-trigger]");
    closeOverlay();
}

function handleAccountAction(action) {
    hideAccountMenu();
    if (action === "switch") {
        overlayFocusReturn = document.querySelector("[data-account-trigger]");
        renderProfilePicker(false, true);
    } else if (action === "manage") {
        overlayFocusReturn = document.querySelector("[data-account-trigger]");
        renderProfilePicker(true, true);
    } else if (action === "account" || action === "help") {
        overlayFocusReturn = document.querySelector("[data-account-trigger]");
        renderAccountInfo(action);
    } else if (action === "sign-out") {
        activeProfileId = null;
        localStorage.removeItem(ACTIVE_PROFILE_KEY);
        renderHeader(currentRoute);
        overlayFocusReturn = null;
        renderProfilePicker(false, false);
    }
}

function handleAccountClick(event) {
    const actionButton = event.target.closest("[data-account-action]");
    if (actionButton) {
        handleAccountAction(actionButton.dataset.accountAction);
        return;
    }

    if (event.target.closest("[data-account-trigger]")) {
        toggleAccountMenu();
        return;
    }

    const choice = event.target.closest("[data-profile-choice]");
    if (choice) {
        selectProfile(choice.dataset.profileChoice);
        return;
    }

    if (event.target.closest("[data-profile-manage]")) {
        renderProfilePicker(true, accountOverlay.dataset.canDismiss === "true");
        return;
    }

    if (event.target.closest("[data-profile-done]")) {
        if (!activeProfileId) renderProfilePicker(false, false);
        else closeOverlay();
        return;
    }

    const editButton = event.target.closest("[data-profile-edit]");
    if (editButton) {
        renderProfileEditor(editButton.dataset.profileEdit, false, accountOverlay.dataset.canDismiss === "true");
        return;
    }

    if (event.target.closest("[data-profile-add]")) {
        const newProfile = {
            id: `profile-${Date.now()}`,
            name: "New Profile",
            color: profileColors[profiles.length % profileColors.length]
        };
        profiles.push(newProfile);
        renderProfileEditor(newProfile.id, true, accountOverlay.dataset.canDismiss === "true");
        return;
    }

    if (event.target.closest("[data-profile-cancel]")) {
        cancelProfileEditor();
        return;
    }

    const deleteButton = event.target.closest("[data-profile-delete]");
    if (deleteButton) {
        const deletedId = deleteButton.dataset.profileDelete;
        const index = profiles.findIndex(profile => profile.id === deletedId);
        if (index >= 0) profiles.splice(index, 1);
        if (activeProfileId === deletedId) {
            activeProfileId = profiles[0]?.id || null;
            if (activeProfileId) localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);
            else localStorage.removeItem(ACTIVE_PROFILE_KEY);
        }
        saveProfiles();
        renderHeader(currentRoute);
        updateProfileRowTitle();
        renderProfilePicker(true, accountOverlay.dataset.canDismiss === "true");
        return;
    }

    if (event.target.closest("[data-overlay-close]")) {
        closeOverlay();
        return;
    }

    if (event.target === accountOverlay && accountOverlay.dataset.canDismiss === "true") {
        closeOverlay();
        return;
    }

    if (!event.target.closest(".account-area")) hideAccountMenu();
}

function handleProfileSubmit(event) {
    const form = event.target.closest(".profile-editor-form");
    if (!form) return;
    event.preventDefault();

    const name = form.elements.profileName.value.trim();
    if (!name) {
        form.elements.profileName.focus();
        return;
    }
    const profile = profiles.find(item => item.id === form.dataset.profileId);
    if (!profile) return;
    profile.name = name;
    saveProfiles();
    if (activeProfileId === profile.id) {
        renderHeader(currentRoute);
        updateProfileRowTitle();
    }
    renderProfilePicker(true, accountOverlay.dataset.canDismiss === "true");
}

function handleAccountKeyboard(event) {
    if (event.key === "Escape") {
        if (accountOverlay.classList.contains("is-open")) {
            if (accountOverlay.dataset.view === "profile-editor") {
                cancelProfileEditor();
            } else if (accountOverlay.dataset.canDismiss === "true") {
                closeOverlay();
            }
        } else {
            hideAccountMenu();
            document.querySelector("[data-account-trigger]")?.focus();
        }
    }

    if (event.key !== "Tab" || !accountOverlay.classList.contains("is-open")) return;
    const focusable = [...accountOverlay.querySelectorAll("button:not([disabled]), input:not([disabled])")];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !focusable.includes(document.activeElement))) {
        event.preventDefault();
        first.focus();
    }
}

function enableSearch() {
    const app = document.querySelector("#app");
    let emptyMessage = app.querySelector(".search-empty");
    if (!emptyMessage) {
        emptyMessage = document.createElement("p");
        emptyMessage.className = "search-empty";
        emptyMessage.setAttribute("aria-live", "polite");
        emptyMessage.hidden = true;
        emptyMessage.textContent = "No titles match your search.";
        app.append(emptyMessage);
    }

    document.addEventListener("input", event => {
        if (!event.target.matches(".search-box")) return;
        const query = event.target.value.trim().toLocaleLowerCase("en-US");
        const cards = [...app.querySelectorAll(".movie-card")];
        let visibleCount = 0;

        cards.forEach(card => {
            const matches = card.textContent.toLocaleLowerCase("en-US").includes(query);
            card.hidden = !matches;
            if (matches) visibleCount += 1;
        });

        app.querySelectorAll(".movie-row").forEach(row => {
            row.hidden = !row.querySelector(".movie-card:not([hidden])");
        });
        emptyMessage.hidden = query.length === 0 || visibleCount > 0;
    });
}

const currentRoute = getCurrentRoute();
renderHeader(currentRoute);
document.querySelector("#app").innerHTML = renderPage(currentRoute);
renderFooter();
document.title = `FilmeX | ${currentRoute.label}`;
enableSearch();
document.addEventListener("click", handleAccountClick);
document.addEventListener("submit", handleProfileSubmit);
document.addEventListener("keydown", handleAccountKeyboard);
window.addEventListener("resize", updateHeaderOffset);

if (!activeProfileId) renderProfilePicker(false, false);
