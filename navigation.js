/* =========================================
   HEALTHY LIFE - ONE SHARED NAVIGATION
========================================= */

(function () {
"use strict";

if (window.HEALTHY_LIFE_NAV_LOADED) return;
window.HEALTHY_LIFE_NAV_LOADED = true;

function startNavigation() {

    /* REMOVE OLD NAVIGATION */
    document.querySelectorAll(
        ".bottom-navigation, .bottom-nav"
    ).forEach(el => el.remove());

    /* DEFAULT COLORS */
    const defaults = {
        background: "#fffdf8",
        icon: "#795438",
        active: "#37835c"
    };

    /* WEBSITE BASE URL */
    const baseURL = "/healthy-life/";

    /* CREATE NAVIGATION */
    const nav = document.createElement("nav");
    nav.className = "bottom-navigation";

    nav.innerHTML = `
        <a href="${baseURL}index.html#home"
           class="bottom-nav-item" data-page="home">
            <svg viewBox="0 0 24 24">
                <path d="m3 10 9-7 9 7"/>
                <path d="M5 9v12h14V9"/>
                <path d="M9 21v-7h6v7"/>
            </svg>
            <span>HOME</span>
        </a>

        <button type="button"
                class="bottom-nav-item"
                id="bottomSearch">
            <svg viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.8"/>
                <path d="m16 16 5 5"/>
            </svg>
            <span>SEARCH</span>
        </button>

        <button type="button"
                class="bottom-nav-item bottom-nav-cart"
                id="bottomOpenCart">
            <div class="cart-circle">
                <svg viewBox="0 0 24 24">
                    <path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6"/>
                    <circle cx="10" cy="20" r="1.4"/>
                    <circle cx="18" cy="20" r="1.4"/>
                </svg>
                <span class="bottom-cart-count"
                      id="bottomCartCount">০</span>
            </div>
        </button>

        <a href="${baseURL}menu.html"
           class="bottom-nav-item bottom-nav-menu" data-page="menu">
            <svg viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
            </svg>
            <span>MENU</span>
        </a>

        <a href="${baseURL}account.html"
           class="bottom-nav-item"
           id="bottomAccount"
           data-page="account">
            <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4"/>
                <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/>
            </svg>
            <span>ACCOUNT</span>
        </a>
    `;

    /* NAVIGATION STYLE */
    const style = document.createElement("style");
    style.id = "healthySharedNavigationStyle";

    style.textContent = `
    .bottom-navigation {
        --nav-bg:#fffdf8;
        --nav-icon:#795438;
        --nav-active:#37835c;

        position:fixed!important;
        bottom:0!important;
        left:50%!important;
        transform:translateX(-50%)!important;

        width:100%!important;
        max-width:720px!important;
        height:58px!important;
        min-height:58px!important;

        display:grid!important;
        grid-template-columns:repeat(5,minmax(0,1fr))!important;
        align-items:center!important;

        padding:0 5px!important;
        box-sizing:border-box!important;

        background:var(--nav-bg)!important;
        border:none!important;
        box-shadow:0 -5px 22px rgba(73,48,29,.12)!important;

        z-index:999999!important;
    }

    .bottom-navigation .bottom-nav-item {
        position:relative!important;
        width:100%!important;
        height:58px!important;

        display:flex!important;
        flex-direction:column!important;
        align-items:center!important;
        justify-content:center!important;
        gap:4px!important;

        margin:0!important;
        padding:0!important;
        border:0!important;
        outline:0!important;
        background:transparent!important;

        color:var(--nav-icon)!important;
        text-decoration:none!important;

        font-family:Roboto,'Hind Siliguri',sans-serif!important;
        font-size:10px!important;
        font-weight:600!important;

        cursor:pointer!important;
        -webkit-tap-highlight-color:transparent;
        touch-action:manipulation;
    }

    .bottom-navigation .bottom-nav-item > svg {
        width:22px!important;
        height:22px!important;
        fill:none!important;
        stroke:currentColor!important;
        stroke-width:1.8!important;
        stroke-linecap:round!important;
        stroke-linejoin:round!important;
        pointer-events:none!important;
    }

    .bottom-navigation .bottom-nav-item span {
        pointer-events:none!important;
    }

    .bottom-navigation .bottom-nav-item.active {
        color:var(--nav-active)!important;
    }

    .bottom-navigation .bottom-nav-cart {
        overflow:visible!important;
        color:#fff!important;
    }

    .bottom-navigation .cart-circle {
        position:absolute!important;
        top:50%!important;
        left:50%!important;
        transform:translate(-50%,-50%)!important;

        width:48px!important;
        height:48px!important;
        border:4px solid #fff!important;
        box-sizing:border-box!important;
        border-radius:50%!important;

        display:flex!important;
        align-items:center!important;
        justify-content:center!important;

        background:linear-gradient(145deg,#9b7048,#59351f)!important;

        box-shadow:
            0 5px 13px rgba(73,48,29,.28),
            inset 0 1px 3px rgba(255,255,255,.25)!important;
    }

    .bottom-navigation .cart-circle svg {
        width:23px!important;
        height:23px!important;
        stroke:#fff!important;
    }

    .bottom-navigation .bottom-cart-count {
        position:absolute!important;
        top:-3px!important;
        right:-5px!important;

        min-width:19px!important;
        height:19px!important;
        padding:0 4px!important;

        display:flex!important;
        align-items:center!important;
        justify-content:center!important;

        background:#c58a48!important;
        color:#fff!important;
        border:2px solid var(--nav-bg)!important;
        border-radius:50px!important;

        font-size:10px!important;
        font-weight:700!important;
    }

    body {
        padding-bottom:75px!important;
    }
    `;

    document.head.appendChild(style);
    document.body.appendChild(nav);

    /* LOAD ADMIN COLORS */
    async function loadColors() {
        try {
            const cfg = window.HEALTHY_LIFE_CONFIG || {};

            if (
                !window.supabase ||
                !cfg.supabaseUrl ||
                !cfg.supabaseAnonKey
            ) {
                applyColors(defaults);
                return;
            }

            const db = window.supabase.createClient(
                cfg.supabaseUrl,
                cfg.supabaseAnonKey
            );

            const {data,error} = await db
                .from("settings")
                .select("settings")
                .eq("id",1)
                .maybeSingle();

            if (error) throw error;

            const saved = data?.settings?.navigation_bar || {};

            applyColors({
                background:saved.background || defaults.background,
                icon:saved.icon || defaults.icon,
                active:saved.active || defaults.active
            });

        } catch (error) {
            console.error("Navigation colors:",error);
            applyColors(defaults);
        }
    }

    function applyColors(colors) {
        nav.style.setProperty("--nav-bg",colors.background);
        nav.style.setProperty("--nav-icon",colors.icon);
        nav.style.setProperty("--nav-active",colors.active);
    }

    loadColors();

    /* ACTIVE PAGE */
    const page = location.pathname.split("/").pop() || "index.html";

    if (page === "account.html") {
        nav.querySelector('[data-page="account"]')
            .classList.add("active");

    } else if (page === "menu.html") {
        nav.querySelector('[data-page="menu"]')
            .classList.add("active");

    } else if (page === "checkout.html") {
        nav.querySelector("#bottomOpenCart")
            .classList.add("active");

    } else {
        nav.querySelector('[data-page="home"]')
            .classList.add("active");
    }

    /* SEARCH BUTTON */
    const searchButton = nav.querySelector("#bottomSearch");

    searchButton.addEventListener("click", function(event) {
        event.preventDefault();

        window.location.href =
            baseURL + "index.html?openSearch=1";
    });

    /* ACCOUNT BUTTON */
    const accountButton = nav.querySelector("#bottomAccount");

    accountButton.addEventListener("click", function(event) {
        event.preventDefault();

        window.location.href =
            baseURL + "account.html";
    });

    /* CART BUTTON */
    nav.querySelector("#bottomOpenCart")
        .addEventListener("click", function(event) {
            event.preventDefault();

            const cartButton = document.querySelector("#openCart");

            if (cartButton) {
                cartButton.click();
            } else {
                console.warn("Header cart button #openCart not found.");
            }
        });

    /* CART COUNT */
    function updateCartCount() {
        const badge = nav.querySelector("#bottomCartCount");

        try {
            const saved = localStorage.getItem(
                "healthy_life_cart_v1"
            );

            const data = saved ? JSON.parse(saved) : [];

            let items = [];

            if (Array.isArray(data)) {
                items = data;
            } else if (Array.isArray(data.items)) {
                items = data.items;
            } else if (Array.isArray(data.cart)) {
                items = data.cart;
            }

            const total = items.reduce((sum,item) => {
                return sum + Number(
                    item.quantity || item.qty || 1
                );
            },0);

            badge.textContent =
                total.toLocaleString("bn-BD");

        } catch(error) {
            badge.textContent = "০";
        }
    }

    updateCartCount();
    window.addEventListener("storage",updateCartCount);
}

/* START NAVIGATION */
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startNavigation
    );
} else {
    startNavigation();
}

})();
