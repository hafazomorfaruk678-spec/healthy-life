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
    return Number(value || 0).toLocaleString("bn-BD", {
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

    if (typeof value === "object") return value;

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
    return url ? String(url).trim() : "";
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

    [
        $("headerCartCount"),
        $("bottomCartCount"),
        $("cartCount")
    ].forEach(element => {
        if (element) element.textContent = count;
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

                        <button type="button"
                            data-cart-action="minus"
                            data-index="${index}">−</button>

                        <span>${numberValue(item.quantity, 1)}</span>

                        <button type="button"
                            data-cart-action="plus"
                            data-index="${index}">+</button>

                        <button type="button"
                            data-cart-action="remove"
                            data-index="${index}">মুছুন</button>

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

    const existing = cart.find(item =>
        String(item.id) === productId
    );

    if (existing) {
        existing.quantity =
            numberValue(existing.quantity, 1) + 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name_bn ||
                product.name ||
                product.name_en ||
                "পণ্য",
            price: numberValue(product.price, 0),
            image_url: getMainProductImage(product),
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
        updateCartItem(
            Number(actionButton.dataset.index),
            actionButton.dataset.cartAction
        );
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
    box_width: 182.4,
    box_height: 249.6,

    box_border: "#E9DFD2",
    border_width: 1,
    border_radius: 9,

    name_color: "#493A2B",
    name_font_size: 13,
    name_x: 0,
    name_y: 0,

    price_color: "#795438",
    price_font_size: 14,
    price_x: 0,
    price_y: 0,

    old_price_color: "#999999",
    old_price_font_size: 10,
    old_line_color: "#999999",
    old_line_width: 1,
    old_x: 0,
    old_y: 0,

    add_bg: "#795438",
    add_text: "#FFFFFF",
    add_icon: "#FFFFFF",
    add_font_size: 11,
    add_padding_x: 3,
    add_padding_y: 4,
    add_x: 0,
    add_y: 0,

    show_add_button: true
};

productBoxDesign = { ...defaultProductBoxDesign };

/* =====================================================
   LOAD PRODUCT BOX DESIGN FROM SUPABASE
===================================================== */

async function loadProductBoxDesign() {
    try {

        const { data, error } = await db
            .from("settings")
            .select("value")
            .eq("key", "product_box_design")
            .maybeSingle();

        if (error) throw error;

        let savedSettings = {};

        if (data && data.value) {
            savedSettings = parseJSON(data.value, {});
        }

        productBoxDesign = {
            ...defaultProductBoxDesign,
            ...savedSettings
        };

        applyProductBoxDesign();

        console.log(
            "Product box design loaded:",
            productBoxDesign
        );

    } catch (error) {

        console.error(
            "Product box design loading error:",
            error
        );

        productBoxDesign = {
            ...defaultProductBoxDesign
        };

        applyProductBoxDesign();
    }
}

/* =====================================================
   APPLY PRODUCT BOX DESIGN
===================================================== */

function applyProductBoxDesign() {

    const oldStyle = $("healthyProductBoxStyles");

    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");

    style.id = "healthyProductBoxStyles";

    const d = productBoxDesign;

    const border = validColor(d.box_border, "#E9DFD2");
    const nameColor = validColor(d.name_color, "#493A2B");
    const priceColor = validColor(d.price_color, "#795438");
    const oldPriceColor = validColor(d.old_price_color, "#999999");
    const oldLineColor = validColor(d.old_line_color, "#999999");
    const addBg = validColor(d.add_bg, "#795438");
    const addText = validColor(d.add_text, "#FFFFFF");
    const addIcon = validColor(d.add_icon, "#FFFFFF");

    const borderWidth = Math.max(0, Math.min(5, numberValue(d.border_width, 1)));
    const radius = Math.max(0, Math.min(30, numberValue(d.border_radius, 9)));

    const nameSize = Math.max(8, Math.min(30, numberValue(d.name_font_size, 13)));
    const priceSize = Math.max(8, Math.min(30, numberValue(d.price_font_size, 14)));
    const oldPriceSize = Math.max(8, Math.min(25, numberValue(d.old_price_font_size, 10)));

    const oldLineWidth = Math.max(0, Math.min(5, numberValue(d.old_line_width, 1)));

    const addFontSize = Math.max(8, Math.min(22, numberValue(d.add_font_size, 11)));
    const addPaddingX = Math.max(0, Math.min(30, numberValue(d.add_padding_x, 3)));
    const addPaddingY = Math.max(0, Math.min(30, numberValue(d.add_padding_y, 4)));

    const boxWidth = Math.max(100, numberValue(d.box_width, 182.4));
    const boxHeight = Math.max(150, numberValue(d.box_height, 249.6));

    style.textContent = `

        /* PRODUCT GRID */

        #productGrid {
            display: grid !important;
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
            gap: 16px !important;
            width: 100% !important;
            box-sizing: border-box !important;
            justify-items: center !important;
            align-items: stretch !important;
        }

        /* PRODUCT CARD */

        #productGrid .product-card {
            width: min(100%, ${boxWidth}px) !important;
            min-width: 0 !important;
            max-width: ${boxWidth}px !important;

            height: ${boxHeight}px !important;
            min-height: ${boxHeight}px !important;
            max-height: ${boxHeight}px !important;

            box-sizing: border-box !important;

            border: ${borderWidth}px solid ${border} !important;
            border-radius: ${radius}px !important;

            overflow: hidden !important;

            display: flex !important;
            flex-direction: column !important;
        }

        /* PRODUCT IMAGE */

        #productGrid .product-image {
            width: 100% !important;
            height: 125px !important;
            min-height: 125px !important;
            max-height: 125px !important;
            flex: 0 0 125px !important;
            overflow: hidden !important;
        }

        #productGrid .product-image img {
            width: 100% !important;
            height: 100% !important;
            object-fit: cover !important;
        }

        /* PRODUCT INFORMATION */

        #productGrid .product-info {
            width: 100% !important;
            min-width: 0 !important;
            flex: 1 1 auto !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
        }

        /* PRODUCT NAME */

        #productGrid .product-name {
            color: ${nameColor} !important;
            font-size: ${nameSize}px !important;

            transform: translate(
                ${numberValue(d.name_x, 0)}px,
                ${numberValue(d.name_y, 0)}px
            );
        }

        /* PRODUCT PRICE */

        #productGrid .product-price {
            color: ${priceColor} !important;
            font-size: ${priceSize}px !important;

            transform: translate(
                ${numberValue(d.price_x, 0)}px,
                ${numberValue(d.price_y, 0)}px
            );
        }

        #productGrid .old-price {
            color: ${oldPriceColor} !important;
            font-size: ${oldPriceSize}px !important;

            text-decoration-line: line-through !important;
            text-decoration-color: ${oldLineColor} !important;
            text-decoration-thickness: ${oldLineWidth}px !important;

            transform: translate(
                ${numberValue(d.old_x, 0)}px,
                ${numberValue(d.old_y, 0)}px
            );
        }

        /* BUTTONS */

        #productGrid .product-buttons {
            display: flex !important;
            width: 100% !important;
            margin-top: auto !important;
            gap: 0 !important;
        }

        #productGrid .buy-now-btn {
            display: none !important;
        }

        #productGrid .add-cart-btn {
            display: ${d.show_add_button === false ? "none" : "flex"} !important;

            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;

            box-sizing: border-box !important;

            background: ${addBg} !important;
            color: ${addText} !important;

            font-size: ${addFontSize}px !important;

            padding: ${addPaddingY}px ${addPaddingX}px !important;

            transform: translate(
                ${numberValue(d.add_x, 0)}px,
                ${numberValue(d.add_y, 0)}px
            );

            align-items: center !important;
            justify-content: center !important;
            gap: 5px !important;
            white-space: nowrap !important;
        }

        #productGrid .add-cart-btn svg {
            width: 16px !important;
            height: 16px !important;
            flex-shrink: 0 !important;
            color: ${addIcon} !important;
            stroke: ${addIcon} !important;
        }

        /* TABLET */

        @media (max-width: 900px) {
            #productGrid {
                grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                gap: 16px !important;
            }
        }

        /* MOBILE */

        @media (max-width: 600px) {
            #productGrid {
                grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                column-gap: 16px !important;
                row-gap: 18px !important;
                padding: 0 8px !important;
                justify-items: stretch !important;
            }

            #productGrid .product-card {
                width: 100% !important;
                min-width: 0 !important;
                max-width: none !important;

                height: 275px !important;
                min-height: 275px !important;
                max-height: 275px !important;
            }
        }

        /* SMALL MOBILE */

        @media (max-width: 350px) {
            #productGrid {
                column-gap: 12px !important;
                row-gap: 14px !important;
                padding: 0 6px !important;
            }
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
            settings.background_color || settings.background,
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
    const oldPrice = numberValue(product.old_price, 0);

    return `
        <article class="product-card"
            data-product-id="${esc(product.id)}">

            <a class="product-image"
                href="product.html?id=${encodeURIComponent(product.id)}">

                ${
                    image
                    ? `<img src="${esc(image)}"
                        alt="${esc(name)}" loading="lazy">`
                    : `<div class="no-product-image">ছবি নেই</div>`
                }

            </a>

            <div class="product-info">

                <a class="product-name"
                    href="product.html?id=${encodeURIComponent(product.id)}">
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

                    <button type="button"
                        class="add-cart-btn"
                        data-product-action="add"
                        data-product-id="${esc(product.id)}">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true">

                            <circle cx="9" cy="21" r="1"></circle>
                            <circle cx="20" cy="21" r="1"></circle>
                            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"></path>

                        </svg>

                        <span>Add to Cart</span>

                    </button>

                </div>

            </div>

        </article>
    `;
}


/* =====================================================
   RENDER PRODUCTS
===================================================== */

function renderProducts() {

    const grid = $("productGrid");

    if (!grid) {
        console.error("productGrid element not found in HTML.");
        return;
    }

    let products = [...allProducts];

    if (activeCategory !== "all") {
        products = products.filter(product =>
            String(product.category_id) === String(activeCategory)
        );
    }

    if (searchText) {
        const search = searchText.toLowerCase();

        products = products.filter(product => {

            const name = [
                product.name,
                product.name_bn,
                product.name_en
            ].join(" ").toLowerCase();

            return name.includes(search);
        });
    }

    if (products.length === 0) {
        grid.innerHTML = `
            <div class="empty-products">
                <p>কোনো পণ্য পাওয়া যায়নি।</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = products
        .map(product => renderProductCard(product))
        .join("");
}


/* =====================================================
   LOAD PRODUCTS
===================================================== */

async function loadProducts() {

    const grid = $("productGrid");

    if (grid) {
        grid.innerHTML = `
            <p class="loading-products">
                পণ্য লোড হচ্ছে...
            </p>
        `;
    }

    try {

        console.log("Loading products from Supabase...");

        const { data, error } = await db
            .from("products")
            .select("*");

        if (error) throw error;

        if (!Array.isArray(data)) {
            throw new Error("পণ্যের তথ্য পাওয়া যায়নি।");
        }

        allProducts = data.filter(product => {
            return !(
                product.is_active === false ||
                product.is_active === "false" ||
                product.is_active === 0
            );
        });

        allProducts.sort((a, b) => {
            return new Date(b.created_at || 0) -
                new Date(a.created_at || 0);
        });

        renderProducts();

        console.log(
            "Products loaded successfully:",
            allProducts.length
        );

    } catch (error) {

        console.error("Products loading error:", error);

        if (grid) {
            grid.innerHTML = `
                <div class="load-error">
                    <p>পণ্য লোড করা যায়নি।</p>
                    <p>${esc(error.message || "অজানা সমস্যা")}</p>

                    <button type="button" id="retryProducts">
                        আবার চেষ্টা করুন
                    </button>
                </div>
            `;
        }
    }
}

/* =====================================================
   CATEGORY CAROUSEL
===================================================== */

function getCategoryName(category) {
    return category.name_bn ||
        category.name ||
        category.title ||
        category.name_en ||
        "ক্যাটাগরি";
}

function getCategoryImage(category) {
    return category.image_url ||
        category.image ||
        category.category_image ||
        category.icon_url ||
        "";
}

function renderCategoryCarousel() {

    const section = $("categoryCarouselSection");
    const track = $("categoryTrack");
    const dots = $("categoryDots");

    if (!section || !track || !dots) return;

    const categories = allCategories.filter(category =>
        category.is_active !== false &&
        category.is_active !== 0 &&
        category.is_active !== "false"
    );

    if (!categories.length) {
        section.hidden = true;
        return;
    }

    section.hidden = false;

    

    const categoryCards = categories.map(category => {

        const image = getCategoryImage(category);
        const name = getCategoryName(category);

        return `
            <button
                class="category-card ${
                    String(activeCategory) === String(category.id)
                    ? "active" : ""
                }"
                data-category="${esc(category.id)}"
                type="button">

                <div class="category-image">

                    ${
                        image
                        ? `<img src="${esc(image)}"
                            alt="${esc(name)}"
                            loading="lazy">`
                        : `<span class="category-placeholder">🌿</span>`
                    }

                </div>

                <span class="category-name">
                    ${esc(name)}
                </span>

            </button>
        `;

    }).join("");

    track.innerHTML = categoryCards;

    dots.innerHTML = Array.from(
       { length: categories.length },
        (_, index) => `
            <button
                type="button"
                class="category-dot ${
                    index === 0 ? "active" : ""
                }"
                data-category-dot="${index}">
            </button>
        `
    ).join("");

    applyCategoryCarouselStyles();
    setupCategoryCarousel();
}


/* =====================================================
   CATEGORY CAROUSEL STYLE
===================================================== */

function applyCategoryCarouselStyles() {

    const oldStyle = $("healthyCategoryStyles");

    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");

    style.id = "healthyCategoryStyles";

    style.textContent = `

        #categoryCarouselSection {
            width: 100%;
            padding: 0 12px;
            margin: 12px auto 18px;
        }

        #categoryCarouselSection[hidden] {
            display: none !important;
        }

        .category-heading h2 {
            font-size: 19px;
            font-weight: 600;
            color: #493A2B;
            margin: 0 0 12px;
            text-align: center;
            
        }

        #categoryCarousel {
            width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
        }

        #categoryCarousel::-webkit-scrollbar {
            display: none;
        }

        #categoryTrack {
            display: flex;
            gap: 13px;
            width: max-content;
            min-width: 100%;
        }

        .category-card {
            width: 78px;
            min-width: 78px;
            padding: 0;
            border: 0;
            background: transparent;
            text-align: center;
            cursor: pointer;
            color: #493A2B;
        }

        .category-image {
            width: 72px;
            height: 72px;
            margin: auto;
            overflow: hidden;
            border-radius: 12px;
            border: 1px solid #E9DFD2;
            background: #FFFDF8;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .category-image img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .category-placeholder {
            font-size: 25px;
            color: #795438;
        }

        .category-card.active .category-image {
            border: 2px solid #795438;
        }

        .category-name {
            display: block;
            margin-top: 5px;
            font-size: 12px;
            line-height: 1.4;
        }

        #categoryDots {
    display: none !important;
}

        .category-dot {
            width: 5px;
            height: 5px;
            border: 0;
            border-radius: 50%;
            padding: 0;
            background: #C9B9A4;
        }

        .category-dot.active {
            width: 13px;
            border-radius: 5px;
            background: #795438;
        }

        @media(max-width:600px) {
            .category-card {
                width: 72px;
                min-width: 72px;
            }

            .category-image {
                width: 68px;
                height: 68px;
            }
        }

    `;

    document.head.appendChild(style);
}


/* =====================================================
   CATEGORY CAROUSEL DOTS
===================================================== */

function setupCategoryCarousel() {

    const carousel = $("categoryCarousel");
    const track = $("categoryTrack");
    const dots = $("categoryDots");

    if (!carousel || !track || !dots) return;

    if (carousel.dataset.ready === "1") return;

    carousel.dataset.ready = "1";

    carousel.addEventListener("scroll", () => {

        const cards = track.querySelectorAll(".category-card");
        const dotButtons = dots.querySelectorAll(".category-dot");

        let nearestIndex = 0;
        let nearestDistance = Infinity;

        cards.forEach((card, index) => {

            const distance = Math.abs(
                card.getBoundingClientRect().left -
                carousel.getBoundingClientRect().left
            );

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = index;
            }

        });

        dotButtons.forEach((dot, index) => {
            dot.classList.toggle(
                "active",
                index === nearestIndex
            );
        });

    });

    dots.addEventListener("click", event => {

        const button = event.target.closest("[data-category-dot]");

        if (!button) return;

        const index = Number(button.dataset.categoryDot);
        const card = track.children[index];

        if (card) {
            carousel.scrollTo({
                left: card.offsetLeft - track.offsetLeft,
                behavior: "smooth"
            });
        }

    });

}


/* =====================================================
   LOAD CATEGORIES
===================================================== */

async function loadCategories() {

    try {

        const { data, error } = await db
            .from("categories")
            .select("*");

        if (error) throw error;

        allCategories = Array.isArray(data) ? data : [];

        renderCategoryCarousel();

        console.log("Categories loaded:", allCategories.length);

    } catch (error) {

        console.error("Categories loading error:", error);

        allCategories = [];

        const section = $("categoryCarouselSection");

        if (section) section.hidden = true;
    }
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
            element.classList.toggle(
                "active",
                element.dataset.category === activeCategory
            );
        });

    renderProducts();

});

/* =====================================================
   PRODUCT BUTTON CLICK
===================================================== */

document.addEventListener("click", event => {

    const button = event.target.closest("[data-product-action]");

    if (!button) return;

    const productId = button.dataset.productId;

    const product = allProducts.find(item =>
        String(item.id) === String(productId)
    );

    if (!product) return;

    const action = button.dataset.productAction;

    if (action === "add") {
        addCart(product, false);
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

let bannerIndex = 1;
let bannerTimer = null;

let bannerStartX = 0;
let bannerCurrentX = 0;

let bannerDragging = false;
let bannerHorizontal = false;

let bannerPointerId = null;
let bannerWidth = 0;

let suppressBannerClick = false;

const BANNER_GAP = 10;
const BANNER_AUTOPLAY_TIME = 10000;
const BANNER_SWIPE_THRESHOLD = 40;


/* =====================================================
   BANNER ELEMENTS
===================================================== */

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
            .order("sort", { ascending: true });

        if (error) throw error;

        banners = (data || []).filter(getBannerImage);

        if (!banners.length) {

            if (section) section.hidden = true;

            stopBannerAutoplay();

            return;
        }

        if (section) section.hidden = false;

        renderBanners();

    } catch (error) {

        console.error("Banner loading error:", error);

        if (section) section.hidden = true;
    }
}


/* =====================================================
   GET BANNER IMAGE
===================================================== */

function getBannerImage(banner) {

    return banner.image_url ||
        banner.image ||
        banner.banner_image ||
        "";
}


/* =====================================================
   RENDER BANNERS
===================================================== */

function renderBanners() {

    const { section, slider, track, dots } =
        getBannerElements();

    if (!slider || !track) return;

    if (!banners.length) {
        if (section) section.hidden = true;
        return;
    }

    if (section) section.hidden = false;

    const slides = banners.map((banner, index) => {

        return `
            <div class="banner-slide"
                data-banner-index="${index}">

                <img
                    src="${esc(getImageUrl(getBannerImage(banner)))}"
                    alt="${esc(banner.title || "ব্যানার")}"
                    draggable="false">

            </div>
        `;

    });

    const lastClone = slides[slides.length - 1];
    const firstClone = slides[0];

    track.innerHTML = [
        lastClone,
        ...slides,
        firstClone
    ].join("");

    if (dots) {

        dots.innerHTML = banners.map((banner, index) => {

            return `
                <button
                    type="button"
                    class="banner-dot ${index === 0 ? "active" : ""}"
                    data-banner-dot="${index}">
                </button>
            `;

        }).join("");
    }

    bannerIndex = 1;

    setupBannerStyles();

    updateBannerPosition(false);

    setupBannerSwipe();

    startBannerAutoplay();
}

/* =====================================================
   BANNER STYLES
===================================================== */

function setupBannerStyles() {

    const oldStyle = $("healthyBannerStyles");

    if (oldStyle) oldStyle.remove();

    const style = document.createElement("style");

    style.id = "healthyBannerStyles";

    style.textContent = `

        #bannerSection {
            display: block;
            width: min(1250px, calc(100% - 16px));
            margin: 1.9px auto 0;
            padding: 0;
            overflow: hidden;
        }

        #bannerSection[hidden] {
            display: none !important;
        }

        #bannerSlider {
            width: 100%;
            height: calc(100vw * 9 / 19 + 20px);
            max-height: 600px;
            overflow: hidden;
            position: relative;
            touch-action: pan-y;
            user-select: none;
            -webkit-user-select: none;
            border-radius: 5px;
            background: transparent;
            box-shadow: none !important;
            border: none !important;
        }

        #bannerTrack {
            display: flex;
            flex-wrap: nowrap;
            gap: 10px;
            width: 100%;
            height: 100%;
            transform: translateX(0);
            transition: transform 350ms ease;
            will-change: transform;
            background: #ffffff;
        }

        #bannerTrack.is-dragging {
            transition: none !important;
        }

        .banner-slide {
            flex: 0 0 100%;
            width: 100%;
            min-width: 100%;
            height: 100%;
            overflow: hidden;
            border-radius: 4px;
        }

        .banner-slide img {
            display: block;
            width: calc(100% + 8px);
            height: 100%;
            margin-left: -4px;
            object-fit: cover;
            pointer-events: none;
            user-select: none;
            -webkit-user-drag: none;
            border-radius: 5px;
        }

        #bannerDots {
    position: relative !important;
    transform: translateY(-15px) !important;
    z-index: 10 !important;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 5px;
    padding: 0 !important;
    margin: 0 !important;
}

        #bannerDots .banner-dot {
    appearance: none !important;
    width: 5px !important;
    height: 5px !important;
    min-width: 5px !important;
    min-height: 5px !important;
    padding: 0 !important;
    margin: 0 !important;
    border: none !important;
    border-radius: 4px !important;
    background: #FFFFFF !important;
    transform: rotate(0deg);
}

#bannerDots .banner-dot {
appearance: none !important;
width: 6px !important;
height: 6px !important;
min-width: 6px !important;
min-height: 6px !important;
padding: 0 !important;
margin: 0 3px !important;
border: none !important;
border-radius: 0 !important;
background: #795438 !important;
transform: rotate(0deg) !important;
}

#bannerDots .banner-dot.active {
width: 8px !important;
height: 8px !important;
min-width: 8px !important;
min-height: 8px !important;
background: #E8A23A !important;
transform: rotate(45deg) !important;
}
            }
        }

    `;

    document.head.appendChild(style);
}




/* =====================================================
   UPDATE BANNER POSITION
===================================================== */

function updateBannerPosition(smooth = true) {

    const { slider, track, dots } =
        getBannerElements();

    if (!slider || !track || !banners.length) return;

    bannerWidth = slider.clientWidth;

    const position = bannerIndex *
        (bannerWidth + BANNER_GAP);

    track.style.transition = smooth
        ? "transform 350ms ease"
        : "none";

    track.style.transform =
        `translateX(-${position}px)`;

    if (!smooth) {
        track.offsetHeight;
        track.style.transition = "";
    }

    if (dots) {

        const activeIndex =
            (bannerIndex - 1 + banners.length) % banners.length;

        dots.querySelectorAll(".banner-dot")
            .forEach((dot, index) => {

                dot.classList.toggle(
                    "active",
                    index === activeIndex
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

    updateBannerPosition(true);
}

function previousBanner() {

    if (banners.length <= 1) return;

    bannerIndex--;

    updateBannerPosition(true);
}


/* =====================================================
   INFINITE BANNER LOOP
===================================================== */

function setupBannerLoop() {

    const { track } = getBannerElements();

    if (!track) return;

    if (track.dataset.loopReady === "1") return;

    track.dataset.loopReady = "1";

    track.addEventListener("transitionend", event => {

        if (event.propertyName !== "transform") return;

        if (bannerIndex === banners.length + 1) {

            bannerIndex = 1;

            updateBannerPosition(false);
        }

        else if (bannerIndex === 0) {

            bannerIndex = banners.length;

            updateBannerPosition(false);
        }

    });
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

    const { slider, track, dots } =
        getBannerElements();

    if (!slider || !track) return;

    setupBannerLoop();

    if (slider.dataset.swipeReady === "1") return;

    slider.dataset.swipeReady = "1";

    slider.addEventListener("pointerdown", event => {

        if (
            event.pointerType === "mouse" &&
            event.button !== 0
        ) return;

        bannerStartX = event.clientX;
        bannerCurrentX = event.clientX;

        bannerDragging = true;
        bannerHorizontal = false;

        bannerPointerId = event.pointerId;
        bannerWidth = slider.clientWidth;

        stopBannerAutoplay();
    });


    slider.addEventListener("pointermove", event => {

        if (
            !bannerDragging ||
            event.pointerId !== bannerPointerId
        ) return;

        const diffX = event.clientX - bannerStartX;

        bannerCurrentX = event.clientX;

        if (
            !bannerHorizontal &&
            Math.abs(diffX) > 5
        ) {

            bannerHorizontal = true;

            track.classList.add("is-dragging");

            try {
                slider.setPointerCapture(event.pointerId);
            } catch {}
        }

        if (bannerHorizontal) {

            const base = bannerIndex *
                (bannerWidth + BANNER_GAP);

            track.style.transform =
                `translateX(${-base + diffX}px)`;
        }

    });


    function finishSwipe(event, cancelled = false) {

        if (!bannerDragging) return;

        if (
            event.pointerId !== undefined &&
            event.pointerId !== bannerPointerId
        ) return;

        const diff = bannerCurrentX - bannerStartX;

        track.classList.remove("is-dragging");

        if (bannerHorizontal) {

            suppressBannerClick = true;

            if (
                !cancelled &&
                diff < -BANNER_SWIPE_THRESHOLD
            ) {

                nextBanner();

            } else if (
                !cancelled &&
                diff > BANNER_SWIPE_THRESHOLD
            ) {

                previousBanner();

            } else {

                updateBannerPosition(true);
            }

            setTimeout(() => {
                suppressBannerClick = false;
            }, 400);

        } else {

            updateBannerPosition(true);
        }

        bannerDragging = false;
        bannerHorizontal = false;
        bannerPointerId = null;

        startBannerAutoplay();
    }


    slider.addEventListener("pointerup", event => {
        finishSwipe(event, false);
    });

    slider.addEventListener("pointercancel", event => {
        finishSwipe(event, true);
    });


    slider.addEventListener("click", event => {

        if (suppressBannerClick) {

            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
        }

    }, true);


    if (dots) {

        dots.addEventListener("click", event => {

            const button =
                event.target.closest("[data-banner-dot]");

            if (!button) return;

            const index = Number(button.dataset.bannerDot);

            if (
                !Number.isInteger(index) ||
                index < 0 ||
                index >= banners.length
            ) return;

            bannerIndex = index + 1;

            updateBannerPosition(true);

            startBannerAutoplay();
        });
    }
}


/* =====================================================
   BANNER RESIZE
===================================================== */

window.addEventListener("resize", () => {

    if (banners.length && !bannerDragging) {
        updateBannerPosition(false);
    }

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

    await Promise.allSettled([

        loadWebsiteColors(),

        loadNavigationBarSettings(),

        loadProductBoxDesign(),

        loadHeaderSettings(),

        loadBanners(),

        loadCategories(),

        loadProducts()

    ]);

    renderCart();

    console.log("Healthy Life website initialized.");
}
/* =====================================================
   MOBILE NAVIGATION COLOR SETTINGS
===================================================== */

async function loadNavigationBarSettings() {

    const defaults = {
        background: "#fffdf8",
        icon: "#795438",
        active: "#37835c"
    };

    try {

        const { data, error } = await db
            .from("settings")
            .select("settings")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        const saved = data?.settings?.navigation_bar || {};

        const background = validColor(
            saved.background,
            defaults.background
        );

        const icon = validColor(
            saved.icon,
            defaults.icon
        );

        const active = validColor(
            saved.active,
            defaults.active
        );

        let style = document.getElementById(
            "healthyNavigationBarStyles"
        );

        if (!style) {

            style = document.createElement("style");

            style.id = "healthyNavigationBarStyles";

            document.head.appendChild(style);

        }

        style.textContent = `

            .bottom-navigation {
                background-color: ${background} !important;
            }

            .bottom-navigation .bottom-nav-item {
                color: ${icon} !important;
            }

            .bottom-navigation .bottom-nav-item svg {
                stroke: ${icon} !important;
            }

            .bottom-navigation .bottom-nav-item.active {
                color: ${active} !important;
            }

            .bottom-navigation .bottom-nav-item.active svg {
                stroke: ${active} !important;
            }

            .bottom-navigation .bottom-nav-item.active svg path {
                stroke: ${active} !important;
            }

        `;

        console.log("Navigation colors loaded successfully.");

    } catch (error) {

        console.error(
            "Navigation color error:",
            error.message
        );

    }
}


/* =====================================================
   INITIALIZE WEBSITE
===================================================== */

async function initializeHealthyLife() {

    renderCart();

    await Promise.allSettled([

        loadWebsiteColors(),

        loadNavigationBarSettings(),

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
