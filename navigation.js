/* =========================================
   HEALTHY LIFE - SHARED BOTTOM NAVIGATION
   Admin Color Settings Connected
========================================= */

(function () {
"use strict";



/* REMOVE OLD ACCOUNT NAVIGATION */
document.querySelector(".bottom-nav")?.remove();

/* DEFAULT COLORS */
const defaultColors = {
    background: "#fffdf8",
    icon: "#795438",
    active: "#37835c"
};
/* FIND OR CREATE NAVIGATION */
let nav = document.querySelector(".bottom-navigation");

if (!nav) {
    nav = document.createElement("nav");
    nav.className = "bottom-navigation";
    nav.setAttribute("aria-label", "মোবাইল নেভিগেশন");

    nav.innerHTML = `
        <a href="index.html#home" class="bottom-nav-item" data-nav="home">
            <span>HOME</span>
        </a>

        <button type="button" class="bottom-nav-item" id="bottomSearch">
            <span>SEARCH</span>
        </button>

        <button type="button" class="bottom-nav-item bottom-nav-cart" id="bottomOpenCart">
            <span>CART</span>
        </button>

        <a href="index.html#products" class="bottom-nav-item bottom-nav-menu" data-nav="menu">
            <span>MENU</span>
        </a>

        <a href="account.html" class="bottom-nav-item" id="bottomAccount">
            <span>ACCOUNT</span>
        </a>
    `;

    document.body.appendChild(nav);
}


/* NAVIGATION CSS */
const style = document.createElement("style");

style.id = "healthySharedNavigationStyle";

style.textContent = `
.bottom-navigation {
    --nav-bg: #fffdf8;
    --nav-icon: #795438;
    --nav-active: #37835c;

    position:fixed !important;
    bottom:0 !important;
    left:50% !important;
    transform:translateX(-50%) !important;

    width:100% !important;
    max-width:720px !important;
    height:58px !important;
    min-height:58px !important;

    padding:0 5px !important;
    box-sizing:border-box !important;

    display:grid !important;
    grid-template-columns:repeat(5,minmax(0,1fr)) !important;
    align-items:center !important;

    background:var(--nav-bg) !important;

    border:none !important;
    box-shadow:0 -5px 22px rgba(73,48,29,.12) !important;

    z-index:99999 !important;
}

.bottom-navigation .bottom-nav-item {
    position:relative !important;
    width:100% !important;
    height:58px !important;

    display:flex !important;
    flex-direction:column !important;
    align-items:center !important;
    justify-content:center !important;

    gap:4px !important;
    padding:0 !important;
    margin:0 !important;

    border:0 !important;
    outline:0 !important;
    background:transparent !important;

    color:var(--nav-icon) !important;
    text-decoration:none !important;

    font-family:Roboto,'Hind Siliguri',sans-serif !important;
    font-size:10px !important;
    font-weight:600 !important;

    cursor:pointer !important;
    -webkit-tap-highlight-color:transparent;
}

.bottom-navigation .bottom-nav-item > svg {
    width:22px !important;
    height:22px !important;
    fill:none !important;
    stroke:currentColor !important;
    stroke-width:1.8 !important;
    stroke-linecap:round !important;
    stroke-linejoin:round !important;
}

.bottom-navigation .bottom-nav-item.active {
    color:var(--nav-active) !important;
}

.bottom-navigation .bottom-nav-cart {
    overflow:visible !important;
    color:#fff !important;
}

.bottom-navigation .cart-circle {
    position:absolute !important;
    width:48px !important;
    height:48px !important;
    top:50% !important;
    left:50% !important;

    transform:translate(-50%,-50%) !important;

    display:flex !important;
    align-items:center !important;
    justify-content:center !important;

    border-radius:50% !important;
    background:linear-gradient(145deg,#9b7048,#59351f) !important;

    box-shadow:
        0 5px 13px rgba(73,48,29,.28),
        inset 0 1px 3px rgba(255,255,255,.25);
}

.bottom-navigation .cart-circle svg {
    width:23px !important;
    height:23px !important;
    stroke:#fff !important;
}

.bottom-navigation .bottom-nav-cart > span {
    display:none !important;
}

.bottom-navigation .bottom-cart-count {
    position:absolute !important;
    top:-3px !important;
    right:-5px !important;

    min-width:19px !important;
    height:19px !important;
    padding:0 4px !important;

    display:flex !important;
    align-items:center !important;
    justify-content:center !important;

    background:#c58a48 !important;
    color:#fff !important;

    border:2px solid var(--nav-bg) !important;
    border-radius:50px !important;

    font-size:10px !important;
    font-weight:700 !important;
}

.bottom-navigation .bottom-nav-menu svg {
    stroke:currentColor !important;
}

body {
    padding-bottom:75px !important;
}
`;

/* ADD TO PAGE */
document.head.appendChild(style);
document.body.appendChild(nav);

/* LOAD COLORS FROM SUPABASE */
async function loadNavigationColors() {

    try {

        const cfg = window.HEALTHY_LIFE_CONFIG || {};

        const supabaseUrl = cfg.supabaseUrl;
        const supabaseKey = cfg.supabaseAnonKey;

        if (!supabaseUrl || !supabaseKey || !window.supabase) {
            applyColors(defaultColors);
            return;
        }

        const db = window.supabase.createClient(
            supabaseUrl,
            supabaseKey
        );

        const { data, error } = await db
            .from("settings")
            .select("settings")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        const saved = data?.settings?.navigation_bar || {};

        applyColors({
            background: saved.background || defaultColors.background,
            icon: saved.icon || defaultColors.icon,
            active: saved.active || defaultColors.active
        });

    } catch (error) {

        console.error("Navigation color loading error:", error);
        applyColors(defaultColors);

    }
}

/* APPLY COLORS */
function applyColors(colors) {

    nav.style.setProperty("--nav-bg", colors.background);
    nav.style.setProperty("--nav-icon", colors.icon);
    nav.style.setProperty("--nav-active", colors.active);

}

/* LOAD COLORS */
loadNavigationColors();

/* SEARCH */
document.getElementById("bottomSearch").addEventListener("click", function () {
    window.location.href = "index.html#products";
});

/* CART */
document.getElementById("bottomOpenCart").addEventListener("click", function () {

    const drawer = document.getElementById("cartDrawer");

    if (drawer) {
        return;
    }

    window.location.href = "checkout.html";

});

/* CART COUNT */
function updateBottomCartCount() {

    const countElement = document.getElementById("bottomCartCount");

    if (!countElement) return;

    try {

        const saved = localStorage.getItem("healthy_life_cart_v1");

        if (!saved) {
            countElement.textContent = "০";
            return;
        }

        const data = JSON.parse(saved);

        let items = [];

        if (Array.isArray(data)) {
            items = data;
        } else if (Array.isArray(data.items)) {
            items = data.items;
        } else if (Array.isArray(data.cart)) {
            items = data.cart;
        }

        const total = items.reduce(function (sum, item) {
            return sum + Number(item.quantity || item.qty || 1);
        }, 0);

        countElement.textContent = total.toLocaleString("bn-BD");

    } catch (error) {

        countElement.textContent = "০";

    }
}

updateBottomCartCount();

window.addEventListener("storage", updateBottomCartCount);

/* ACTIVE NAVIGATION */
const currentPage = location.pathname.split("/").pop() || "index.html";

if (currentPage === "account.html") {
    document.getElementById("bottomAccount").classList.add("active");
}

if (location.hash === "#products" || currentPage === "product.html") {
    nav.querySelector('[data-nav="menu"]')?.classList.add("active");
}

})();
