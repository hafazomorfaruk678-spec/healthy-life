"use strict";

/* =====================================================
   HEALTHY LIFE WEBSITE
   Main JavaScript
===================================================== */

const cfg = window.HEALTHY_LIFE_CONFIG || {};
const $ = id => document.getElementById(id);

if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    console.error("Supabase configuration missing. Check config.js");
    throw new Error("Supabase configuration missing.");
}

const db = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey
);

const CART_KEY = "healthy_life_cart_v1";

let allProducts = [];
let allCategories = [];

let searchText = "";
let activeCategory = "all";
let banners = [];
let cart = loadCart();

let productBoxDesign = {};
let headerSettings = {};


/* =====================================================
   BASIC HELPERS
===================================================== */

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function money(value) {
    const number = Number(value || 0);

    return number.toLocaleString("bn-BD", {
        maximumFractionDigits: 2
    }) + "৳";
}

function numberValue(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

function validColor(value, fallback) {
    if (
        typeof value === "string" &&
        /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())
    ) {
        return value.trim();
    }

    return fallback;
}

function parseJSON(value, fallback = {}) {
    if (!value) return fallback;

    if (typeof value === "object") {
        return value;
    }

    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

function showMessage(message) {
    alert(message);
}

function getImageUrl(url) {
    if (!url) return "";

    const value = String(url).trim();

    if (
        value.startsWith("https://") ||
        value.startsWith("http://") ||
        value.startsWith("data:")
    ) {
        return value;
    }

    return value;
}


/* =====================================================
   CART STORAGE
===================================================== */

function loadCart() {
    try {
        const saved = localStorage.getItem(CART_KEY);
        const parsed = JSON.parse(saved || "[]");

        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
        console.error("Cart save error:", error);
    }

    renderCart();
}

function getCartCount() {
    return cart.reduce((total, item) => {
        return total + numberValue(item.quantity, 0);
    }, 0);
}

function getCartTotal() {
    return cart.reduce((total, item) => {
        return total +
            numberValue(item.price, 0) *
            numberValue(item.quantity, 0);
    }, 0);
}


/* =====================================================
   CART DRAWER
===================================================== */

function openCartDrawer() {
    const drawer = $("cartDrawer");
    const backdrop = $("cartBackdrop");

    if (drawer) drawer.classList.add("active");
    if (backdrop) backdrop.classList.add("active");

    document.body.classList.add("cart-open");
}

function closeCartDrawer() {
    const drawer = $("cartDrawer");
    const backdrop = $("cartBackdrop");

    if (drawer) drawer.classList.remove("active");
    if (backdrop) backdrop.classList.remove("active");

    document.body.classList.remove("cart-open");
}

function renderCart() {
    const cartItems = $("cartItems");
    const cartTotal = $("cartTotal");

    const count = getCartCount();

    const countElements = [
        $("headerCartCount"),
        $("bottomCartCount"),
        $("cartCount")
    ];

    countElements.forEach(element => {
        if (element) {
            element.textContent = count;
        }
    });

    if (cartTotal) {
        cartTotal.textContent = money(getCartTotal());
    }

    if (!cartItems) return;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <p>আপনার কার্ট খালি</p>
                <p>পছন্দের পণ্য কার্টে যোগ করুন।</p>
            </div>
        `;

        return;
    }

    cartItems.innerHTML = cart.map((item, index) => {
        const image = getImageUrl(item.image_url);

        return `
            <div class="cart-item">

                <div class="cart-item-image">
                    ${
                        image
                            ? `<img src="${esc(image)}" alt="${esc(item.name)}">`
                            : `<span>পণ্য</span>`
                    }
                </div>

                <div class="cart-item-info">

                    <h4>${esc(item.name)}</h4>

                    <p>${money(item.price)}</p>

                    <div class="cart-item-controls">

                        <button
                            type="button"
                            data-cart-action="minus"
                            data-index="${index}">
                            −
                        </button>

                        <span>${numberValue(item.quantity, 1)}</span>

                        <button
                            type="button"
                            data-cart-action="plus"
                            data-index="${index}">
                            +
                        </button>

                        <button
                            type="button"
                            data-cart-action="remove"
                            data-index="${index}">
                            মুছুন
                        </button>

                    </div>

                </div>

            </div>
        `;
    }).join("");
}


/* =====================================================
   CART ACTIONS
===================================================== */

function addCart(product, buyNow = false) {
    if (!product) return;

    const productId = String(product.id);

    const existing = cart.find(item => {
        return String(item.id) === productId;
    });

    if (existing) {
        existing.quantity = numberValue(existing.quantity, 1) + 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name || product.name_bn || "পণ্য",
            price: numberValue(product.price, 0),
            image_url: product.image_url || "",
            quantity: 1
        });
    }

    saveCart();

    if (buyNow) {
        window.location.href = "checkout.html";
        return;
    }

    openCartDrawer();
}

function updateCartItem(index, action) {
    const item = cart[index];

    if (!item) return;

    if (action === "plus") {
        item.quantity = numberValue(item.quantity, 1) + 1;
    }

    if (action === "minus") {
        item.quantity = numberValue(item.quantity, 1) - 1;

        if (item.quantity <= 0) {
            cart.splice(index, 1);
        }
    }

    if (action === "remove") {
        cart.splice(index, 1);
    }

    saveCart();
}


/* =====================================================
   CART EVENT LISTENERS
===================================================== */

document.addEventListener("click", event => {

    const cartButton = event.target.closest(
        "#headerOpenCart, #openCart, #bottomOpenCart"
    );

    if (cartButton) {
        event.preventDefault();
        openCartDrawer();
    }

    const closeButton = event.target.closest(
        "#closeCart, #cartBackdrop"
    );

    if (closeButton) {
        closeCartDrawer();
    }

    const actionButton = event.target.closest(
        "[data-cart-action]"
    );

    if (actionButton) {
        const index = Number(actionButton.dataset.index);
        const action = actionButton.dataset.cartAction;

        updateCartItem(index, action);
    }

});


/* =====================================================
   WEBSITE COLOR SETTINGS
===================================================== */

async function loadWebsiteColors() {
    try {
        const { data, error } = await db
            .from("website_color_settings")
            .select("settings")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        const settings = data?.settings || {};

        const background = validColor(
            settings.publicBackground,
            ""
        );

        const text = validColor(
            settings.publicText,
            ""
        );

        if (background) {
            document.body.style.backgroundColor = background;

            const main = $("main");

            if (main) {
                main.style.backgroundColor = background;
            }
        }

        if (text) {
            document.body.style.color = text;
        }

    } catch (error) {
        console.error("Website color settings:", error);
    }
}


/* =====================================================
   PRODUCT BOX DESIGN SETTINGS
===================================================== */

const defaultProductBoxDesign = {
    box_border: "#e9dfd2",
    add_bg: "#795438",
    buy_bg: "#493a2b",

    name_color: "#493a2b",
    price_color: "#795438",

    add_text_color: "#ffffff",
    buy_text_color: "#ffffff",

    box_width: 100,
    box_height: 0,

    border_width: 1,
    button_gap: 8,

    button_layout: "row",

    show_image: true,
    show_name: true,
    show_price: true,
    show_old_price: true,
    show_add_button: true,
    show_buy_button: true,

    name_size: 16,
    price_size: 17,

    add_font_size: 13,
    buy_font_size: 13
};


async function loadProductBoxDesign() {
    try {
        const { data, error } = await db
            .from("settings")
            .select("value")
            .eq("key", "product_box_design")
            .maybeSingle();

        if (error) throw error;

        const saved = parseJSON(data?.value, {});

        productBoxDesign = {
            ...defaultProductBoxDesign,
            ...saved
        };

        applyProductBoxDesign();

    } catch (error) {
        console.error("Product box settings:", error);

        productBoxDesign = {
            ...defaultProductBoxDesign
        };

        applyProductBoxDesign();
    }
}


function applyProductBoxDesign() {

    const oldStyle = $("healthyProductBoxStyles");

    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");

    style.id = "healthyProductBoxStyles";

    const design = productBoxDesign;

    const border = validColor(
        design.box_border,
        "#e9dfd2"
    );

    const addBg = validColor(
        design.add_bg,
        "#795438"
    );

    const buyBg = validColor(
        design.buy_bg,
        "#493a2b"
    );

    const nameColor = validColor(
        design.name_color,
        "#493a2b"
    );

    const priceColor = validColor(
        design.price_color,
        "#795438"
    );

    const addText = validColor(
        design.add_text_color,
        "#ffffff"
    );

    const buyText = validColor(
        design.buy_text_color,
        "#ffffff"
    );

    const borderWidth = Math.max(
        0,
        Math.min(5, numberValue(design.border_width, 1))
    );

    const buttonGap = Math.max(
        0,
        Math.min(30, numberValue(design.button_gap, 8))
    );

    const nameSize = Math.max(
        10,
        Math.min(30, numberValue(design.name_size, 16))
    );

    const priceSize = Math.max(
        10,
        Math.min(30, numberValue(design.price_size, 17))
    );

    const addFont = Math.max(
        10,
        Math.min(22, numberValue(design.add_font_size, 13))
    );

    const buyFont = Math.max(
        10,
        Math.min(22, numberValue(design.buy_font_size, 13))
    );

    const layout = design.button_layout === "column"
        ? "column"
        : "row";

    style.textContent = `

        .product-card,
        .product-box {
            border: ${borderWidth}px solid ${border} !important;
        }

        .product-card .product-name,
        .product-box .product-name {
            color: ${nameColor} !important;
            font-size: ${nameSize}px !important;
        }

        .product-card .product-price,
        .product-box .product-price {
            color: ${priceColor} !important;
            font-size: ${priceSize}px !important;
        }

        .product-card .product-buttons,
        .product-box .product-buttons {
            display: flex !important;
            flex-direction: ${layout} !important;
            gap: ${buttonGap}px !important;
        }

        .product-card .add-cart-btn,
        .product-box .add-cart-btn {
            background: ${addBg} !important;
            color: ${addText} !important;
            font-size: ${addFont}px !important;
        }

        .product-card .buy-now-btn,
        .product-box .buy-now-btn {
            background: ${buyBg} !important;
            color: ${buyText} !important;
            font-size: ${buyFont}px !important;
        }

        ${
            design.show_image === false
                ? ".product-card .product-image, .product-box .product-image {display:none !important;}"
                : ""
        }

        ${
            design.show_name === false
                ? ".product-card .product-name, .product-box .product-name {display:none !important;}"
                : ""
        }

        ${
            design.show_price === false
                ? ".product-card .product-price, .product-box .product-price {display:none !important;}"
                : ""
        }

        ${
            design.show_old_price === false
                ? ".product-card .old-price, .product-box .old-price {display:none !important;}"
                : ""
        }

        ${
            design.show_add_button === false
                ? ".product-card .add-cart-btn, .product-box .add-cart-btn {display:none !important;}"
                : ""
        }

        ${
            design.show_buy_button === false
                ? ".product-card .buy-now-btn, .product-box .buy-now-btn {display:none !important;}"
                : ""
        }

    `;

    document.head.appendChild(style);
}


/* =====================================================
   HEADER SETTINGS
===================================================== */

async function loadHeaderSettings() {

    try {

        const { data, error } = await db
            .from("header_settings")
            .select("settings")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        headerSettings = data?.settings || {};

        applyHeaderSettings();

    } catch (error) {

        console.error("Header settings:", error);

    }

}


function applyHeaderSettings() {

    const settings = headerSettings;

    const header = $("siteHeader");

    if (header) {

        const background = validColor(
            settings.background_color ||
            settings.background,
            ""
        );

        if (background) {
            header.style.backgroundColor = background;
        }

    }

    const siteName = $("siteName");

    if (siteName && settings.site_name) {
        siteName.textContent = settings.site_name;
    }

    const logo = $("siteLogo");

    if (logo && settings.logo_url) {

        const url = getImageUrl(settings.logo_url);

        if (logo.tagName === "IMG") {

            logo.src = url;

        } else {

            let image = logo.querySelector("img");

            if (!image) {

                image = document.createElement("img");

                image.alt = "Healthy Life";

                logo.appendChild(image);

            }

            image.src = url;

        }

    }

}


/* =====================================================
   PRODUCT IMAGE HELPERS
===================================================== */

function getProductImages(product) {

    let images = [];

    if (Array.isArray(product.images)) {

        images = [...product.images];

    } else if (typeof product.images === "string") {

        try {

            const parsed = JSON.parse(product.images);

            if (Array.isArray(parsed)) {
                images = parsed;
            } else if (parsed) {
                images = [parsed];
            }

        } catch {

            images = product.images
                .split(",")
                .map(item => item.trim())
                .filter(Boolean);

        }

    }

    if (product.image_url) {
        images.unshift(product.image_url);
    }

    return [...new Set(images.filter(Boolean))];

}


function getMainProductImage(product) {

    const images = getProductImages(product);

    return images.length
        ? getImageUrl(images[0])
        : "";

}


/* =====================================================
   PRODUCT CARD
===================================================== */

function renderProductCard(product) {

    const image = getMainProductImage(product);

    const name = product.name_bn ||
        product.name ||
        product.name_en ||
        "পণ্য";

    const price = numberValue(product.price, 0);

    const oldPrice = numberValue(
        product.old_price,
        0
    );

    return `

        <article class="product-card" data-product-id="${esc(product.id)}">

            <a
                class="product-image"
                href="product.html?id=${encodeURIComponent(product.id)}"
            >

                ${
                    image
                        ? `<img src="${esc(image)}" alt="${esc(name)}" loading="lazy">`
                        : `<div class="no-product-image">ছবি নেই</div>`
                }

            </a>

            <div class="product-info">

                <a
                    class="product-name"
                    href="product.html?id=${encodeURIComponent(product.id)}"
                >
                    ${esc(name)}
                </a>

                <div class="product-price-area">

                    <span class="product-price">
                        ${money(price)}
                    </span>

                    ${
                        oldPrice > price
                            ? `<del class="old-price">${money(oldPrice)}</del>`
                            : ""
                    }

                </div>

                <div class="product-buttons">

                    <button
                        type="button"
                        class="add-cart-btn"
                        data-product-action="add"
                        data-product-id="${esc(product.id)}"
                    >
                        কার্টে যোগ করুন
                    </button>

                    <button
                        type="button"
                        class="buy-now-btn"
                        data-product-action="buy"
                        data-product-id="${esc(product.id)}"
                    >
                        অর্ডার করুন
                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =====================================================
   PRODUCT FILTER AND SEARCH
===================================================== */

function getFilteredProducts() {

    return allProducts.filter(product => {

        const categoryId = String(
            product.category_id ?? ""
        );

        const categoryName = String(
            product.category_name ||
            product.category ||
            ""
        ).toLowerCase();

        const matchesCategory =
            activeCategory === "all" ||
            categoryId === String(activeCategory) ||
            categoryName === String(activeCategory).toLowerCase();

        const name = String(
            product.name_bn ||
            product.name ||
            product.name_en ||
            ""
        ).toLowerCase();

        const matchesSearch =
            !searchText ||
            name.includes(searchText.toLowerCase());

        return matchesCategory && matchesSearch;

    });

}


function renderProducts() {

    const grid = $("productGrid");

    if (!grid) return;

    const products = getFilteredProducts();

    if (products.length === 0) {

        grid.innerHTML = `
            <div class="no-products">
                <p>কোনো পণ্য পাওয়া যায়নি।</p>
            </div>
        `;

        return;

    }

    grid.innerHTML = products
        .map(renderProductCard)
        .join("");

}


/* =====================================================
   LOAD PRODUCTS
===================================================== */

async function loadProducts() {

    const grid = $("productGrid");

    try {

        if (grid) {
            grid.innerHTML = "<p>পণ্য লোড হচ্ছে...</p>";
        }

        const { data, error } = await db
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("created_at", {
                ascending: false
            });

        if (error) {

            console.error("Products loading error:", error);

            alert("পণ্য লোড সমস্যা: " + error.message);

            throw error;

        }

        allProducts = Array.isArray(data) ? data : [];

        renderProducts();

        console.log(
            "Products loaded successfully:",
            allProducts.length
        );

    } catch (error) {

        console.error("Products loading error:", error);

        if (grid) {

            grid.innerHTML = `
                <p class="load-error">
                    পণ্য লোড করা যায়নি।
                    ${esc(error.message || "অজানা সমস্যা")}
                </p>
            `;

        }

    }

}


/* =====================================================
   LOAD CATEGORIES
===================================================== */

async function loadCategories() {
    try {
        const { data, error } = await db
            .from("categories")
            .select("*")
            .order("created_at", { ascending: true });

        if (error) throw error;

        allCategories = data || [];

        renderCategories();

    } catch (error) {
        console.error("Categories loading error:", error);
    }
}


function renderCategories() {
    const container = $("categoryFilters");

    if (!container) return;

    let html = `
        <button
            type="button"
            class="category-filter active"
            data-category="all">
            সব পণ্য
        </button>
    `;

    html += allCategories.map(category => {
        const name = category.name_bn ||
            category.name ||
            category.name_en ||
            "ক্যাটাগরি";

        return `
            <button
                type="button"
                class="category-filter"
                data-category="${esc(category.id)}">
                ${esc(name)}
            </button>
        `;
    }).join("");

    container.innerHTML = html;
}


/* =====================================================
   CATEGORY CLICK
===================================================== */

document.addEventListener("click", event => {

    const button = event.target.closest("[data-category]");

    if (!button) return;

    activeCategory = button.dataset.category || "all";

    document.querySelectorAll("[data-category]")
        .forEach(element => {
            element.classList.remove("active");
        });

    button.classList.add("active");

    renderProducts();

});


/* =====================================================
   PRODUCT BUTTON CLICK
===================================================== */

document.addEventListener("click", event => {

    const button = event.target.closest("[data-product-action]");

    if (!button) return;

    const productId = button.dataset.productId;

    const product = allProducts.find(item => {
        return String(item.id) === String(productId);
    });

    if (!product) return;

    const action = button.dataset.productAction;

    if (action === "add") {
        addCart(product, false);
    }

    if (action === "buy") {
        addCart(product, true);
    }

});


/* =====================================================
   SEARCH
===================================================== */

function handleSearch(value) {
    searchText = String(value || "").trim();

    renderProducts();
}

const productSearch = $("productSearch");

if (productSearch) {
    productSearch.addEventListener("input", event => {
        handleSearch(event.target.value);
    });
}

const headerSearchForm = $("headerSearchForm");

if (headerSearchForm) {
    headerSearchForm.addEventListener("submit", event => {
        event.preventDefault();

        const input = headerSearchForm.querySelector("input");

        if (input) {
            handleSearch(input.value);
        }
    });
}


/* =====================================================
   BANNER SLIDER
===================================================== */

let bannerIndex = 0;
let bannerTimer = null;

let bannerStartX = 0;
let bannerStartY = 0;
let bannerCurrentX = 0;

let bannerDragging = false;
let bannerHorizontal = false;
let bannerPointerId = null;

let bannerWidth = 0;

const BANNER_GAP = 10;
const BANNER_AUTOPLAY_TIME = 10000;


function getBannerElements() {
    return {
        section: $("bannerSection"),
        slider: $("bannerSlider"),
        track: $("bannerTrack"),
        dots: $("bannerDots")
    };
}


/* =====================================================
   LOAD BANNERS
===================================================== */

async function loadBanners() {

    const { section } = getBannerElements();

    try {

        const { data, error } = await db
            .from("banners")
            .select("*")
            .order("sort", {
                ascending: true
            });

        if (error) throw error;

        banners = (data || []).filter(banner => {
            return getBannerImage(banner);
        });

        if (!banners.length) {
            if (section) section.hidden = true;
            console.warn("কোনো ব্যানার পাওয়া যায়নি।");
            return;
        }

        if (section) section.hidden = false;

        renderBanners();

        console.log("ব্যানার সফলভাবে লোড হয়েছে:", banners.length);

    } catch (error) {

        console.error("Banner loading error:", error);

        alert("ব্যানার লোড সমস্যা: " + error.message);

        if (section) section.hidden = true;

    }

}


function getBannerImage(banner) {
    return (
        banner.image_url ||
        banner.image ||
        banner.banner_image ||
        ""
    );
}


/* =====================================================
   RENDER BANNERS
===================================================== */

function renderBanners() {

    const {
        section,
        slider,
        track,
        dots
    } = getBannerElements();

    if (!slider || !track) return;

    if (!banners.length) {
        if (section) section.hidden = true;
        return;
    }

    if (section) section.hidden = false;

    track.innerHTML = banners.map((banner, index) => {

        const image = getBannerImage(banner);

        return `
            <div
                class="banner-slide"
                data-banner-index="${index}">

                <img
                    src="${esc(getImageUrl(image))}"
                    alt="${esc(banner.title || "ব্যানার")}"
                    draggable="false">

            </div>
        `;

    }).join("");


    if (dots) {

        dots.innerHTML = banners.map((banner, index) => {

            return `
                <button
                    type="button"
                    class="banner-dot ${index === 0 ? "active" : ""}"
                    data-banner-dot="${index}"
                    aria-label="ব্যানার ${index + 1}">
                </button>
            `;

        }).join("");

    }

    setupBannerStyles();

    bannerIndex = 0;

    updateBannerPosition(false);

    setupBannerSwipe();

    startBannerAutoplay();

}


/* =====================================================
   BANNER DESIGN - 19:9 RESPONSIVE
===================================================== */

function setupBannerStyles() {

    const oldStyle = $("healthyBannerStyles");

    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");

    style.id = "healthyBannerStyles";

    style.textContent = `

        #bannerSection {
            display: block;
            width: min(1250px, calc(100% - 28px));
            margin: 20px auto 0;
            padding: 0;
            overflow: hidden;
        }

        #bannerSection[hidden] {
            display: none !important;
        }

        #bannerSlider {
            width: 100%;
            aspect-ratio: 19 / 9;
            overflow: hidden;
            position: relative;
            touch-action: pan-y;
            user-select: none;
            -webkit-user-select: none;
            border-radius: 16px;
            background: #f7f3eb;
        }

        #bannerTrack {
            display: flex;
            flex-wrap: nowrap;
            gap: ${BANNER_GAP}px;
            width: 100%;
            height: 100%;
            transform: translate3d(0,0,0);
            transition: transform 450ms ease;
            will-change: transform;
        }

        .banner-slide {
            flex: 0 0 100%;
            width: 100%;
            min-width: 100%;
            height: 100%;
            box-sizing: border-box;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: hidden;
            background: #f7f3eb;
            border-radius: 16px;
        }

        .banner-slide img {
            display: block;
            width: 100%;
            height: 100%;
            max-width: 100%;
            object-fit: cover;
            pointer-events: none;
            user-select: none;
            -webkit-user-drag: none;
        }

        #bannerDots {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 8px;
            padding: 12px 0;
        }

        .banner-dot {
            width: 8px;
            height: 8px;
            padding: 0;
            border: none;
            border-radius: 50%;
            background: #c8b9a5;
            cursor: pointer;
            transition: all 300ms ease;
        }

        .banner-dot.active {
            width: 24px;
            border-radius: 10px;
            background: #795438;
        }

        @media (max-width: 600px) {

            #bannerSection {
                width: calc(100% - 20px);
                margin: 14px auto 0;
            }

            #bannerSlider,
            .banner-slide {
                border-radius: 10px;
            }

            #bannerDots {
                padding: 10px 0;
            }

        }

    `;

    document.head.appendChild(style);

}


/* =====================================================
   BANNER POSITION - SMOOTH ANIMATION
===================================================== */

function getBannerWidth() {

    const { slider } = getBannerElements();

    if (!slider) return 0;

    return slider.clientWidth;

}


function updateBannerPosition(animate = true) {

    const {
        slider,
        track,
        dots
    } = getBannerElements();

    if (!slider || !track) return;

    bannerWidth = getBannerWidth();

    const position =
        bannerIndex * (bannerWidth + BANNER_GAP);

    track.style.transition = animate
        ? "transform 450ms ease"
        : "none";

    track.style.transform =
        `translate3d(-${position}px,0,0)`;

    if (dots) {

        dots.querySelectorAll(".banner-dot")
            .forEach((dot, index) => {

                dot.classList.toggle(
                    "active",
                    index === bannerIndex
                );

            });

    }

}


/* =====================================================
   NEXT AND PREVIOUS BANNER
===================================================== */

function nextBanner() {

    if (banners.length <= 1) return;

    bannerIndex++;

    if (bannerIndex >= banners.length) {
        bannerIndex = 0;
    }

    updateBannerPosition(true);

}


function previousBanner() {

    if (banners.length <= 1) return;

    bannerIndex--;

    if (bannerIndex < 0) {
        bannerIndex = banners.length - 1;
    }

    updateBannerPosition(true);

}


/* =====================================================
   BANNER AUTOPLAY
===================================================== */

function startBannerAutoplay() {

    stopBannerAutoplay();

    if (banners.length <= 1) return;

    bannerTimer = setInterval(() => {

        if (!bannerDragging) {
            nextBanner();
        }

    }, BANNER_AUTOPLAY_TIME);

}


function stopBannerAutoplay() {

    if (bannerTimer) {
        clearInterval(bannerTimer);
        bannerTimer = null;
    }

}


/* =====================================================
   BANNER SWIPE
===================================================== */

function setupBannerSwipe() {

    const { slider, track, dots } = getBannerElements();

    if (!slider || !track) return;

    if (slider.dataset.swipeReady === "1") return;

    slider.dataset.swipeReady = "1";


    slider.addEventListener("pointerdown", event => {

        if (
            event.pointerType === "mouse" &&
            event.button !== 0
        ) {
            return;
        }

        bannerStartX = event.clientX;
        bannerStartY = event.clientY;
        bannerCurrentX = event.clientX;

        bannerDragging = true;
        bannerHorizontal = false;
        bannerPointerId = event.pointerId;

        bannerWidth = getBannerWidth();

        stopBannerAutoplay();

    });


    slider.addEventListener("pointermove", event => {

        if (!bannerDragging) return;

        if (event.pointerId !== bannerPointerId) return;

        const diffX = event.clientX - bannerStartX;
        const diffY = event.clientY - bannerStartY;

        bannerCurrentX = event.clientX;

        if (!bannerHorizontal) {

            if (Math.abs(diffY) > Math.abs(diffX)) {

                bannerDragging = false;
                bannerPointerId = null;

                startBannerAutoplay();

                return;

            }

            if (Math.abs(diffX) > 8) {

                bannerHorizontal = true;

                try {
                    slider.setPointerCapture(event.pointerId);
                } catch {}

            }

        }

        if (bannerHorizontal) {

            event.preventDefault();

            const base =
                bannerIndex * (bannerWidth + BANNER_GAP);

            track.style.transition = "none";

            track.style.transform =
                `translate3d(${-base + diffX}px,0,0)`;

        }

    });


    function finishSwipe(event) {

        if (!bannerDragging) return;

        if (
            bannerPointerId !== null &&
            event.pointerId !== bannerPointerId
        ) {
            return;
        }

        const diff = bannerCurrentX - bannerStartX;

        if (bannerHorizontal) {

            if (diff < -50) {
                nextBanner();
            } else if (diff > 50) {
                previousBanner();
            } else {
                updateBannerPosition(true);
            }

        }

        bannerDragging = false;
        bannerHorizontal = false;
        bannerPointerId = null;

        startBannerAutoplay();

    }


    slider.addEventListener("pointerup", finishSwipe);

    slider.addEventListener("pointercancel", finishSwipe);


    slider.addEventListener("lostpointercapture", () => {

        if (!bannerDragging) return;

        bannerDragging = false;
        bannerHorizontal = false;
        bannerPointerId = null;

        updateBannerPosition(true);

        startBannerAutoplay();

    });


    if (dots) {

        dots.addEventListener("click", event => {

            const button = event.target.closest("[data-banner-dot]");

            if (!button) return;

            bannerIndex = Number(button.dataset.bannerDot);

            if (
                !Number.isInteger(bannerIndex) ||
                bannerIndex < 0 ||
                bannerIndex >= banners.length
            ) {
                bannerIndex = 0;
            }

            updateBannerPosition(true);

            startBannerAutoplay();

        });

    }

}


/* =====================================================
   BANNER RESIZE
===================================================== */

window.addEventListener("resize", () => {

    if (!banners.length) return;

    updateBannerPosition(false);

});


/* =====================================================
   BANNER CLICK
===================================================== */

document.addEventListener("click", event => {

    const slide = event.target.closest(".banner-slide");

    if (!slide) return;

    const index = Number(slide.dataset.bannerIndex);

    const banner = banners[index];

    if (!banner) return;

    if (banner.link_url) {

        window.location.href = banner.link_url;

        return;

    }

    if (banner.category_id) {

        activeCategory = String(banner.category_id);

        renderProducts();

        const productSection = $("productGrid");

        if (productSection) {

            productSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    }

});


/* =====================================================
   CART CHECKOUT BUTTON
===================================================== */

const cartCheckout = $("cartCheckout");

if (cartCheckout) {

    cartCheckout.addEventListener("click", event => {

        if (cart.length === 0) {

            event.preventDefault();

            showMessage("আপনার কার্ট খালি।");

            return;

        }

        window.location.href = "checkout.html";

    });

}


/* =====================================================
   GLOBAL ERROR REPORTING
===================================================== */

window.addEventListener("error", event => {

    console.error("JavaScript error:", event.message);

});

window.addEventListener("unhandledrejection", event => {

    console.error("Promise error:", event.reason);

});


/* =====================================================
   INITIALIZE WEBSITE
===================================================== */

async function initializeHealthyLife() {

    renderCart();

    await Promise.all([

        loadWebsiteColors(),

        loadProductBoxDesign(),

        loadHeaderSettings(),

        loadBanners(),

        loadCategories(),

        loadProducts()

    ]);

    renderCart();

    console.log("Healthy Life website initialized.");

}

initializeHealthyLife();
