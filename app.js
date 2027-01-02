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
/* =====================================================
   CART RENDER - FULL SCREEN DESIGN
===================================================== */

function renderCart() {

    const cartItems = $("cartItems");
    const cartTotal = $("cartTotal");
    const cartSummary = $("cartSummary");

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

    if (cartSummary) {
        cartSummary.style.display =
            cart.length === 0 ? "none" : "block";
    }

    if (!cartItems) return;

    let style = $("healthyCartDesignStyles");

    if (!style) {
        style = document.createElement("style");
        style.id = "healthyCartDesignStyles";
        document.head.appendChild(style);
    }

    style.textContent = `
        .cart-drawer {
            background: #f7f3eb !important;
            padding: 0 !important;
        }

        .cart-head {
            position: sticky !important;
            top: 0 !important;
            z-index: 20 !important;
            background: #fffdf8 !important;
            padding: 16px !important;
            border-bottom: 1px solid #E9DFD2 !important;
        }

        .cart-head h2 {
            color: #493A2B !important;
            font-size: 19px !important;
            font-weight: 600 !important;
        }

        .cart-items {
            padding: 12px !important;
            padding-bottom: 160px !important;
        }

        .healthy-cart-item {
            display: flex !important;
            align-items: center !important;
            gap: 12px !important;
            background: #fffdf8 !important;
            border: 1px solid #E9DFD2 !important;
            border-radius: 10px !important;
            padding: 10px !important;
            margin-bottom: 12px !important;
        }

        .healthy-cart-image {
            width: 92px !important;
            height: 104px !important;
            object-fit: contain !important;
            background: #fff !important;
            border-radius: 8px !important;
            flex-shrink: 0 !important;
        }

        .healthy-cart-info {
            flex: 1 !important;
            min-width: 0 !important;
        }

        .healthy-cart-name {
            font-size: 14px !important;
            font-weight: 600 !important;
            color: #493A2B !important;
            margin-bottom: 8px !important;
        }

        .healthy-cart-price {
            color: #795438 !important;
            font-size: 15px !important;
            font-weight: 700 !important;
            margin-top: 8px !important;
        }

        .healthy-cart-controls {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            margin-top: 10px !important;
        }

        .healthy-cart-controls button {
            width: 30px !important;
            height: 30px !important;
            border: none !important;
            border-radius: 6px !important;
            font-size: 19px !important;
            font-weight: bold !important;
            color: white !important;
        }

        .healthy-cart-minus {
            background: #37835C !important;
        }

        .healthy-cart-plus {
            background: #C0392B !important;
        }

        .healthy-cart-quantity {
            font-size: 14px !important;
            font-weight: 600 !important;
            color: #493A2B !important;
        }

        .healthy-cart-remove {
            border: none !important;
            background: transparent !important;
            color: #C0392B !important;
            font-size: 21px !important;
            cursor: pointer !important;
        }

        .cart-summary {
            position: sticky !important;
            bottom: 0 !important;
            z-index: 30 !important;
            background: #fffdf8 !important;
            padding: 16px !important;
            border-top: 1px solid #E9DFD2 !important;
            box-shadow: 0 -3px 12px rgba(0,0,0,.06) !important;
        }

        .cart-total-row {
            display: flex !important;
            justify-content: space-between !important;
            color: #493A2B !important;
            font-size: 16px !important;
            margin-bottom: 14px !important;
        }

        .cart-checkout {
            display: block !important;
            width: 100% !important;
            text-align: center !important;
            background: #795438 !important;
            color: white !important;
            padding: 13px !important;
            border-radius: 8px !important;
            font-size: 16px !important;
            font-weight: 600 !important;
            text-decoration: none !important;
        }

        .cart-checkout.disabled {
            opacity: .5 !important;
            pointer-events: none !important;
        }

        .healthy-cart-empty {
            text-align: center !important;
            padding: 80px 15px !important;
            color: #8c8175 !important;
            font-size: 16px !important;
        }

        .healthy-cart-empty-icon {
            font-size: 55px !important;
            margin-bottom: 15px !important;
        }
    `;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="healthy-cart-empty">
                <div class="healthy-cart-empty-icon">🛒</div>
                <div>No items in your cart!</div>
            </div>
        `;

        return;
    }

    cartItems.innerHTML = cart.map((item, index) => {

        const image = item.image_url || "";
        const name = item.name || "Product";
        const price = numberValue(item.price, 0);
        const quantity = numberValue(item.quantity, 1);

        return `
            <div class="healthy-cart-item">

                <img
                    class="healthy-cart-image"
                    src="${image}"
                    alt="${name}"
                >

                <div class="healthy-cart-info">

                    <div class="healthy-cart-name">
                        ${name}
                    </div>

                    <div class="healthy-cart-controls">

                        <button
                            class="healthy-cart-minus"
                            data-cart-action="minus"
                            data-index="${index}"
                            type="button">−</button>

                        <span class="healthy-cart-quantity">
                            ${quantity}
                        </span>

                        <button
                            class="healthy-cart-plus"
                            data-cart-action="plus"
                            data-index="${index}"
                            type="button">+</button>

                    </div>

                    <div class="healthy-cart-price">
                        ${money(price * quantity)}
                    </div>

                </div>

                <button
                    class="healthy-cart-remove"
                    data-cart-action="remove"
                    data-index="${index}"
                    type="button"
                    aria-label="Remove product">×</button>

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
   CART EVENT LISTENERS - FIXED
===================================================== */

document.addEventListener("click", function(event) {

    const cartButton = event.target.closest(
        "#openCart, #headerOpenCart, #bottomOpenCart"
    );
if (cartButton) {
    event.preventDefault();
    renderCart();
    openCartDrawer();
    return;
}

    const closeButton = event.target.closest(
        "#closeCart, #cartBackdrop"
    );

    if (closeButton) {
        event.preventDefault();
        closeCartDrawer();
        return;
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
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px !important;
width: 100% !important;
padding: 0 2px !important;
    box-sizing: border-box !important;
    justify-items: stretch !important;
    align-items: start !important;
}

/* PRODUCT CARD */
#productGrid .product-card {
    width: 100% !important;
    min-width: 0 !important;
    max-width: none !important;
    height: 280px !important;
    min-height: 280px !important;
    max-height: 280px !important;
    box-sizing: border-box !important;
    overflow: hidden !important;
    border-radius: 8px !important;
}

/* PRODUCT IMAGE */
#productGrid .product-image {
    width: 100% !important;
    height: 125px !important;
    min-height: 125px !important;
    max-height: 125px !important;
    flex: 0 0 125px !important;
}

/* TABLET */
@media (max-width: 900px) {
    #productGrid {
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    }
}

/* SMALL MOBILE */
@media (max-width: 350px) {
    #productGrid {
        gap: 6px !important;
        padding: 0 2px !important;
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
    display: flex !important;
    justify-content: center;
    align-items: center;
    gap: 5px;
    padding: 0 !important;
    margin: 0 !important;
}

#bannerDots .banner-dot,
#bannerDots .banner-dot.active {
    appearance: none !important;
    width: 3px !important;
    height: 3px !important;
    min-width: 3px !important;
    min-height: 3px !important;
    padding: 0 !important;
    margin: 0 3px !important;
    border: none !important;
    border-radius: 2px !important;
    background: #795438 !important;
    transform: none !important;
}

#bannerDots .banner-dot.active {
    background: #E8A23A !important;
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

    track.removeAttribute("data-loop-ready");
    track.dataset.loopReady = "1";

    track.addEventListener("transitionend", event => {

        if (event.propertyName !== "transform") return;

        if (bannerIndex >= banners.length + 1) {

            bannerIndex = 1;

            updateBannerPosition(false);

        } else if (bannerIndex <= 0) {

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
/* ===== HEALTHY LIFE - নতুন কার্ট ডিজাইন ===== */
function renderCart() {
    const DELIVERY = 0; // আপনার ডেলিভারি চার্জ লিখুন
    const box = $("cartItems");
    const summary = $("cartSummary");
    const count = getCartCount();
    const taka = n => "৳ " + numberValue(n).toLocaleString("en-US");

    ["headerCartCount", "bottomCartCount", "cartCount"].forEach(id => {
        if ($(id)) $(id).textContent = count;
    });

    if (summary) summary.style.display = cart.length ? "block" : "none";
    if (!box) return;

    if (!$("hcCartStyles")) {
        const style = document.createElement("style");
        style.id = "hcCartStyles";
        style.textContent = `
.cart-drawer{background:#fff!important;padding:0!important;width:100%!important;max-width:480px!important;font-family:'Hind Siliguri',sans-serif;overflow-y:auto!important}
.cart-head{display:flex!important;justify-content:space-between!important;align-items:center!important;position:sticky!important;top:0;z-index:20;background:#fff!important;padding:10px 14px!important;border-bottom:1px solid #e5e5e5!important}
.cart-head h2{margin:0!important;font-size:19px!important;font-weight:600!important;color:#000!important}
#closeCart{width:36px!important;height:36px!important;border:2px solid #000!important;border-radius:4px!important;background:#fff!important;color:#000!important;font-size:22px!important;padding:0!important}
.cart-items{padding:8px 12px!important}
.hc-item{display:flex;gap:10px;border:1px solid #e5e5e5;border-radius:6px;padding:7px;margin-bottom:8px}
.hc-item img{width:62px;height:62px;object-fit:contain;border-radius:5px;background:#fdf0bf}
.hc-info{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;color:#000;font-weight:600}
.hc-line{display:flex;justify-content:space-between;align-items:center;gap:6px}
.hc-item button{width:28px;height:28px;border:0;border-radius:4px;color:#fff;font-size:19px;padding:0;display:flex;align-items:center;justify-content:center}
.hc-item .hc-del{background:#fdecea;color:#b3261e}
.hc-item .hc-minus{background:#0b4a27}
.hc-item .hc-plus{background:#b3261e}
.hc-qty{display:inline-block;min-width:26px;text-align:center}
.hc-total{border:1px solid #e5e5e5;border-radius:6px;padding:9px 12px;color:#000;font-weight:600}
.hc-total h3{margin:0 0 6px;font-size:16px;border-bottom:1px solid #f2c200;padding-bottom:5px}
.hc-empty{display:flex;justify-content:center;padding:90px 0}
.hc-empty div{width:140px;height:140px;border-radius:50%;background:#f3f3f3;display:flex;align-items:center;justify-content:center}
.cart-summary{position:sticky!important;bottom:0;background:#fff!important;padding:10px 12px!important}
.cart-total-row{display:none!important}
.cart-checkout{display:block!important;text-align:center!important;background:#8b1713!important;color:#fff!important;border-radius:6px!important;padding:10px!important;font-size:18px!important;font-weight:600!important;text-decoration:none!important}
        `;
        document.head.appendChild(style);
    }

    const head = document.querySelector("#cartDrawer .cart-head");
    if (head) {
        head.innerHTML = `
            <h2>${cart.length ? "My Cart" : "Start Shopping"}</h2>
            <button id="closeCart" type="button" aria-label="কার্ট বন্ধ করুন">→</button>`;
    }

    if ($("cartCheckout")) {
        $("cartCheckout").textContent = "চেকআউট করুন →";
        $("cartCheckout").classList.toggle("disabled", !cart.length);
    }

    if (!cart.length) {
        box.innerHTML = `
            <div class="hc-empty"><div>
                <svg width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6"/>
                    <circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/>
                </svg>
            </div></div>`;
        return;
    }

    box.innerHTML = cart.map((item, i) => {
        const qty = numberValue(item.quantity, 1);
        return `
        <div class="hc-item">
            <img src="${esc(item.image_url)}" alt="${esc(item.name)}">
            <div class="hc-info">
                <div class="hc-line">
                    <span>${esc(item.name)}</span>
                    <button type="button" class="hc-del" data-cart-action="remove" data-index="${i}" aria-label="মুছুন"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>
                </div>
                <div class="hc-line">
                    <span>${taka(numberValue(item.price) * qty)}</span>
                    <span class="hc-line">
                        <button type="button" class="hc-minus" data-cart-action="minus" data-index="${i}">−</button>
                        <span class="hc-qty">${qty}</span>
                        <button type="button" class="hc-plus" data-cart-action="plus" data-index="${i}">+</button>
                    </span>
                </div>
            </div>
        </div>`;
    }).join("") + `
        <div class="hc-total">
            <h3>আপনার অর্ডার</h3>
            <div class="hc-line"><span>মোট দাম</span><span>${taka(getCartTotal())}</span></div>
            <div class="hc-line"><span>ডেলিভারি চার্জ</span><span>${DELIVERY ? taka(DELIVERY) : "চেকআউটে জানা যাবে"}</span></div>
        </div>`;
}
/* ===== মেনুতে ক্যাটাগরি ===== */
(function () {
    const style = document.createElement("style");
    style.textContent = `
    style.textContent = `
/* SIDEBAR SLIDE ANIMATION */

.hm-bg {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0);
    z-index: 20000;
    visibility: hidden;
    opacity: 0;
    transition: opacity .30s ease, background .30s ease, visibility .30s ease;
}

.hm-bg.open {
    visibility: visible;
    opacity: 1;
    background: rgba(0,0,0,.45);
}

.hm {
    width: 78%;
    max-width: 340px;
    height: 100%;
    overflow-y: auto;
    background: #fff;
    color: #000;
    font-family: 'Hind Siliguri', sans-serif;
    font-weight: 600;
    padding-bottom: 30px;
    transform: translateX(-105%);
    transition: transform .38s cubic-bezier(.22,.61,.36,1);
    will-change: transform;
}

.hm-bg.open .hm {
    transform: translateX(0);
}

.hm-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    box-sizing: border-box;
    padding: 12px 16px;
    border: 0;
    border-bottom: 1px solid #eee;
    background: #fff;
    color: #000;
    font: inherit;
    font-size: 16px;
    text-align: left;
}

.hm-close {
    width: 34px;
    height: 34px;
    border: 2px solid #000;
    border-radius: 4px;
    background: #fff;
    color: #000;
    font-size: 20px;
    padding: 0;
}
    `;
    document.head.appendChild(style);

    const bg = document.createElement("div");
    bg.className = "hm-bg";
    document.body.appendChild(bg);

    function openMenu() {
        const list = allCategories.filter(c =>
            c.is_active !== false && c.is_active !== 0 && c.is_active !== "false");

        bg.innerHTML = `
            <div class="hm">
                <div class="hm-row"><span>ক্যাটাগরি</span>
                    <button type="button" class="hm-close" aria-label="বন্ধ করুন">×</button></div>
                <button type="button" class="hm-row" data-menu-cat="all"><span>সব পণ্য</span><span>›</span></button>
                ${list.map(c => `
                <button type="button" class="hm-row" data-menu-cat="${esc(c.id)}">
                    <span>${esc(getCategoryName(c))}</span><span>›</span>
                </button>`).join("")}
            </div>`;
        bg.classList.add("open");
    }

    document.addEventListener("click", event => {
        if (event.target.closest(".header-menu, .bottom-nav-menu")) {
            event.preventDefault();
            openMenu();
            return;
        }

        if (event.target === bg || event.target.closest(".hm-close")) {
            bg.classList.remove("open");
            return;
        }

        const row = event.target.closest("[data-menu-cat]");
        if (!row) return;

        bg.classList.remove("open");
        const id = row.dataset.menuCat;

        if (!$("productGrid")) {
            location.href = "index.html?cat=" + encodeURIComponent(id);
            return;
        }

        activeCategory = id;
        renderProducts();
        renderCategoryCarousel();
        $("productGrid").scrollIntoView({ behavior: "smooth" });
    });

    const chosen = new URLSearchParams(location.search).get("cat");
    if (chosen) activeCategory = chosen;
})();
/* ===== নতুন পণ্য বক্স ===== */
function renderProductCard(product) {
    const image = getMainProductImage(product);
    const name = product.name_bn || product.name || product.name_en || "পণ্য";
    const price = numberValue(product.price);
    const old = numberValue(product.old_price);
    const link = "product.html?id=" + encodeURIComponent(product.id);
    const off = old > price ? Math.round((old - price) / old * 100) : 0;

    return `
    <article class="hl-card">
        <a class="hl-img" href="${link}">
            ${image ? `<img src="${esc(image)}" alt="${esc(name)}" loading="lazy">` : "ছবি নেই"}
        </a>
        <div class="hl-info">
            <a class="hl-name" href="${link}">${esc(name)}</a>
            <div class="hl-price">
                <span>৳ ${price}</span>
                ${off ? `<span class="hl-old">${old}</span>` : ""}
            </div>
            <span class="hl-save" style="${off ? "" : "visibility:hidden"}">Save ${off}%</span>
            <button type="button" class="hl-add" data-product-action="add" data-product-id="${esc(product.id)}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12.5 21H8.6a3 3 0 0 1-3-2.6L4.4 10a2 2 0 0 1 2-2.3h11.3a2 2 0 0 1 2 2.3l-.3 2.2"/>
                    <path d="M9 11V6a3 3 0 0 1 6 0v5M16 19h6M19 16v6"/>
                </svg>
                Add to Cart
            </button>
        </div>
    </article>`;
}

(function () {
    const style = document.createElement("style");
    style.textContent = `
#products #productGrid{padding:6px!important;background:#f6f6f6}
.hl-card{min-width:0;background:#fff;color:#000;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden;font-family:'Hind Siliguri',sans-serif;font-weight:600}
.hl-img{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:1/1;text-decoration:none;color:#777}
.hl-img img{width:100%;height:100%;object-fit:contain}
.hl-info{padding:6px 8px 8px;text-align:left}
.hl-name{display:block;font-size:17px;color:#000;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hl-price{display:flex;gap:10px;font-size:17px}
.hl-old{color:#777;position:relative}
.hl-old::after{content:"";position:absolute;left:-2px;right:-2px;top:50%;height:1px;background:#d00}
.hl-save{display:inline-block;background:#fde0e0;color:#c00;border-radius:4px;padding:0 8px;font-size:13px;margin-top:6px}
.hl-add{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;margin-top:16px;padding:7px 0;border:0;border-radius:5px;background:#8b1713;color:#fff;font:600 14px 'Hind Siliguri',sans-serif}
    `;
    document.head.appendChild(style);
})();
/* ===== পণ্য বক্স সাদা, বাইরে মূল ব্যাকগ্রাউন্ড, শেষে ফুটার ===== */
(function () {
    const style = document.createElement("style");
    style.textContent = `
/* পণ্যের পেছনে আলাদা রং থাকবে না */
#products,
#products #productGrid {
    background: transparent !important;
    height: auto !important;
    max-height: none !important;
    overflow: visible !important;
}

/* প্রতিটি পণ্য বক্স সাদা */
#productGrid .hl-card,
#productGrid .hl-info {
    background: #ffffff !important;
}

/* সব পণ্যের পরে ফুটার */
#healthyFooter {
    height: auto !important;
    max-height: none !important;
    min-height: 2in !important;
    margin-top: 16px !important;
    overflow: visible !important;
}

/* নিচের মেনু যেন ফুটার না ঢাকে */
body {
    padding-bottom: 58px !important;
}
    `;
    document.head.appendChild(style);
})();
/* ===== পণ্য বক্সের ফাঁকা ===== */
(function () {
    const style = document.createElement("style");
    style.textContent = `
#products { padding-left: 0 !important; padding-right: 0 !important; }
#products #productGrid { gap: 14px !important; padding: 14px 14px !important; }
    `;
    document.head.appendChild(style);
})();
/* ===== পণ্য বক্স: পুরো ডিজাইন ===== */
function renderProductCard(product) {
    const image = getMainProductImage(product);
    const name = product.name_bn || product.name || product.name_en || "পণ্য";
    const price = numberValue(product.price);
    const old = numberValue(product.old_price);
    const link = "product.html?id=" + encodeURIComponent(product.id);
    const off = old > price ? Math.round((old - price) / old * 100) : 0;

    return `
    <article class="hl-card">
        <a class="hl-img" href="${link}">
            ${image ? `<img src="${esc(image)}" alt="${esc(name)}" loading="lazy">` : "ছবি নেই"}
        </a>
        <div class="hl-info">
            <a class="hl-name" href="${link}">${esc(name)}</a>
            <div class="hl-price">
                <span>৳ ${price}</span>
                ${off ? `<span class="hl-old">${old}</span>` : ""}
            </div>
            <span class="hl-save" style="${off ? "" : "visibility:hidden"}">Save ${off}%</span>
            <button type="button" class="hl-add" data-product-action="add" data-product-id="${esc(product.id)}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12.5 21H8.6a3 3 0 0 1-3-2.6L4.4 10a2 2 0 0 1 2-2.3h11.3a2 2 0 0 1 2 2.3l-.3 2.2"/>
                    <path d="M9 11V6a3 3 0 0 1 6 0v5M16 19h6M19 16v6"/>
                </svg>
                Add to Cart
            </button>
        </div>
    </article>`;
}

(function () {
    const style = document.createElement("style");
    style.textContent = `
#products { padding-left:0!important; padding-right:0!important; background:transparent!important; height:auto!important; max-height:none!important; overflow:visible!important; }
#products #productGrid { gap:14px!important; padding:14px!important; background:#f6f6f6!important; height:auto!important; max-height:none!important; overflow:visible!important; }
#productGrid .hl-card { min-width:0; background:#fff; color:#000; border:1px solid #e5e5e5; border-radius:8px; overflow:hidden; font-family:'Hind Siliguri',sans-serif; font-weight:600; }
.hl-img { display:flex; align-items:center; justify-content:center; width:100%; aspect-ratio:1/1; color:#777; text-decoration:none; }
.hl-img img { width:100%; height:100%; object-fit:contain; }
.hl-info { padding:6px 8px 8px; text-align:left; }
.hl-name { display:block; font-size:16px; color:#000; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.hl-price { display:flex; gap:10px; font-size:16px; }
.hl-old { color:#777; position:relative; }
.hl-old::after { content:""; position:absolute; left:-2px; right:-2px; top:50%; height:1px; background:#d00; }
.hl-save { display:inline-block; background:#fde0e0; color:#c00; border-radius:4px; padding:0 8px; font-size:13px; margin-top:6px; }
.hl-add { display:flex; align-items:center; justify-content:center; gap:6px; width:100%; margin-top:16px; padding:7px 0; border:0; border-radius:5px; background:#8b1713; color:#fff; font:600 14px 'Hind Siliguri',sans-serif; }
#healthyFooter { height:auto!important; max-height:none!important; min-height:2in!important; overflow:visible!important; margin-top:16px!important; }
body { padding-bottom:58px!important; }
    `;
    document.head.appendChild(style);
})();
/* ===== পণ্য বক্স: চূড়ান্ত ডিজাইন ===== */
function renderProductCard(product) {
    const image = getMainProductImage(product);
    const name = product.name_bn || product.name || product.name_en || "পণ্য";
    const price = numberValue(product.price);
    const old = numberValue(product.old_price);
    const link = "product.html?id=" + encodeURIComponent(product.id);
    const off = old > price ? Math.round((old - price) / old * 100) : 0;

    return `
    <article class="hl-card">
        <a class="hl-img" href="${link}">
            ${image ? `<img src="${esc(image)}" alt="${esc(name)}" loading="lazy">` : "ছবি নেই"}
        </a>
        <div class="hl-info">
            <a class="hl-name" href="${link}">${esc(name)}</a>
            <div class="hl-price">
                <span>৳ ${price}</span>
                ${off ? `<span class="hl-old">${old}</span>` : ""}
            </div>
            <span class="hl-save" style="${off ? "" : "visibility:hidden"}">Save ${off}%</span>
            <button type="button" class="hl-add" data-product-action="add" data-product-id="${esc(product.id)}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12.5 21H8.6a3 3 0 0 1-3-2.6L4.4 10a2 2 0 0 1 2-2.3h11.3a2 2 0 0 1 2 2.3l-.3 2.2"/>
                    <path d="M9 11V6a3 3 0 0 1 6 0v5M16 19h6M19 16v6"/>
                </svg>
                Add to Cart
            </button>
        </div>
    </article>`;
}

(function () {
    const style = document.createElement("style");
    style.textContent = `
#products { padding-left:0!important; padding-right:0!important; background:transparent!important; height:auto!important; max-height:none!important; overflow:visible!important; }
#products #productGrid { gap:14px!important; padding:14px!important; background:transparent!important; height:auto!important; max-height:none!important; overflow:visible!important; }
#productGrid .hl-card { min-width:0; background:#fff; color:#000; border:1px solid #e5e5e5; border-radius:8px; overflow:hidden; font-family:'Hind Siliguri',sans-serif; font-weight:600; }
.hl-img { display:flex; align-items:center; justify-content:center; width:100%; aspect-ratio:1/1; color:#777; text-decoration:none; }
.hl-img img { width:100%; height:100%; object-fit:contain; }
.hl-info { padding:6px 8px 8px; text-align:left; }
.hl-name { display:block; font-size:16px; color:#000; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.hl-price { display:flex; gap:10px; font-size:16px; }
.hl-old { color:#777; position:relative; }
.hl-old::after { content:""; position:absolute; left:-2px; right:-2px; top:50%; height:1px; background:#d00; }
.hl-save { display:inline-block; background:#fde0e0; color:#c00; border-radius:4px; padding:0 8px; font-size:13px; margin-top:6px; }
.hl-add { display:flex; align-items:center; justify-content:center; gap:6px; width:100%; margin-top:16px; padding:7px 0; border:0; border-radius:5px; background:#8b1713; color:#fff; font:600 14px 'Hind Siliguri',sans-serif; }
#healthyFooter { height:auto!important; max-height:none!important; min-height:2in!important; overflow:visible!important; margin-top:16px!important; }
body { padding-bottom:58px!important; }
    `;
    document.head.appendChild(style);
})();
/* ===== অ্যানিমেশন ২: বল হয়ে লাফিয়ে কার্টে ===== */
function addCart(product, buyNow = false) {
    if (!product) return;

    const existing = cart.find(i => String(i.id) === String(product.id));
    if (existing) {
        existing.quantity = numberValue(existing.quantity, 1) + 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name_bn || product.name || product.name_en || "পণ্য",
            price: numberValue(product.price),
            image_url: getMainProductImage(product),
            quantity: 1
        });
    }
    saveCart();

    if (buyNow) {
        window.location.href = "checkout.html";
        return;
    }
    flyToCart(product);
}

function flyToCart(product) {
    const button = document.querySelector(
        `[data-product-id="${CSS.escape(String(product.id))}"][data-product-action="add"]`);
    const image = button?.closest("article")?.querySelector("img") || $("pdMain");
    const target = document.querySelector(".bottom-navigation .cart-circle") || $("openCart");
    if (!image || !target) return;

    const from = image.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const size = Math.min(from.width, from.height);
    const copy = image.cloneNode();
    copy.removeAttribute("id");
    copy.style.cssText = `position:fixed;left:${from.left + (from.width - size) / 2}px;top:${from.top + (from.height - size) / 2}px;width:${size}px;height:${size}px;object-fit:cover;z-index:30000;pointer-events:none;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.25)`;
    document.body.appendChild(copy);

    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const move = (a, b, s) => `translate(${a}px,${b}px) scale(${s})`;

    copy.animate([
        { transform: move(0, 0, 1), borderRadius: "10px" },
        { transform: move(0, 0, 0.45), borderRadius: "50%", offset: 0.2 },
        { transform: move(x * 0.3, -20, 0.45), borderRadius: "50%", offset: 0.4 },
        { transform: move(x * 0.55, y, "0.45,0.3"), borderRadius: "50%", offset: 0.65 },
        { transform: move(x * 0.8, y * 0.4, 0.4), borderRadius: "50%", offset: 0.82 },
        { transform: move(x, y, 0.1), borderRadius: "50%" }
    ], { duration: 1300, easing: "ease-in-out" }).onfinish = () => {
        copy.remove();
        target.animate(
            [{ scale: "1" }, { scale: "1.35" }, { scale: ".9" }, { scale: "1" }],
            { duration: 400 });
    };
}
/* ===== নতুন ফুটার ===== */
(async function () {
    const footer = $("healthyFooter");
    if (!footer) return;

    const { data, error } = await db.from("footer_settings")
        .select("settings").eq("id", 1).maybeSingle();
    if (error) return;

    const s = data?.settings || {};
    const sec = id => (s.sections || []).find(x => x.id === id && x.visible !== false)?.content || "";

    const icons = document.createElement("link");
    icons.rel = "stylesheet";
    icons.href = "https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css";
    document.head.appendChild(icons);

    const color = validColor(s.color, "#FFFFFF");
    const iconStyle = `color:${validColor(s.icon_color, "#D9B98C")};font-size:${numberValue(s.icon_size, 22)}px`;
    const web = u => /^https?:\/\//i.test(u || "") ? u : "";

    const row = (icon, text, href) => text ? `
        <a ${href ? `href="${esc(href)}"` : ""} style="display:flex;gap:10px;margin-bottom:10px;color:inherit;text-decoration:none">
            <i class="ti ti-${icon}" style="${iconStyle}"></i><span>${esc(text)}</span>
        </a>` : "";

    const address = s.address ?? sec("contact");
    const phone = s.phone ?? sec("phone");

    let number = String(s.whatsapp || "").replace(/\D/g, "");
    if (number.startsWith("0")) number = "88" + number;
    const whatsapp = web(s.whatsapp) || (number ? "https://wa.me/" + number : "");

    const social = [
        ["facebook", web(s.facebook)], ["tiktok", web(s.tiktok)],
        ["instagram", web(s.instagram)], ["youtube", web(s.youtube)],
        ["whatsapp", whatsapp]
    ].filter(x => x[1]).map(([name, url]) => `
        <a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}">
            <i class="ti ti-brand-${name}" style="${iconStyle}"></i>
        </a>`).join("");

    footer.style.cssText = `display:block!important;background:${validColor(s.background, "#493A2B")}!important;color:${color}!important;height:auto!important;max-height:none!important;min-height:${numberValue(s.height, 0)}px!important;overflow:visible!important;padding:22px 16px!important;text-align:left;font-family:'Hind Siliguri',sans-serif;line-height:1.7`;

    footer.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            ${s.logo ? `<img src="${esc(s.logo)}" alt="" style="width:${numberValue(s.logo_size, 42)}px">` : ""}
            <span style="font-size:24px;font-weight:600">হেলদি লাইফ</span>
        </div>
        <p style="margin:0 0 16px">omor is an e-commerce platform dedicated to providing safe and reliable food to every home.</p>
        ${row("map-pin", address, web(s.address_link))}
        ${row("phone", phone, "tel:" + String(phone).replace(/[^\d+]/g, ""))}
        ${row("mail", s.email, "mailto:" + s.email)}
        <div style="display:flex;gap:18px;margin:14px 0">${social}</div>
        <p style="text-align:center;font-size:13px;margin:0">${esc(sec("copyright") || "© 2026 হেলদি লাইফ")}</p>`;
})();
/* ===== পণ্যের পেজে আরও পণ্য ও ফুটার ===== */
(function () {
    if (!location.pathname.includes("product")) return;

    if (!$("productGrid")) {
        const section = document.createElement("section");
        section.id = "products";
        section.innerHTML = `
            <h2 style="margin:20px 14px 0;font-size:19px">আরও পণ্য</h2>
            <div id="productGrid"></div>`;
        document.body.appendChild(section);
    }

    if (!$("healthyFooter")) {
        const footer = document.createElement("footer");
        footer.id = "healthyFooter";
        document.body.appendChild(footer);
    }

    const id = new URLSearchParams(location.search).get("id") || "";
    const style = document.createElement("style");
    style.textContent = `
#productGrid .hl-card:has(a[href="product.html?id=${CSS.escape(encodeURIComponent(id))}"]){display:none}`;
    document.head.appendChild(style);
})();
/* ===== ফুটার (চূড়ান্ত) ===== */
;(async function () {
    const old = $("healthyFooter");
    if (!old) return;
    const footer = old.cloneNode(false); // আগের ফুটার কোড আর এটি বদলাতে পারবে না
    old.replaceWith(footer);

    const [set, cat] = await Promise.all([
        db.from("footer_settings").select("settings").eq("id", 1).maybeSingle(),
        db.from("categories").select("*")
    ]);
    const s = set.data?.settings || {};
    const cats = (cat.data || []).filter(c => c.is_active !== false);
    const sec = id => (s.sections || []).find(x => x.id === id)?.content || "";
    const web = u => /^https?:\/\//i.test(u || "") ? u : "";
    const css = href => {
        const l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = href;
        document.head.appendChild(l);
    };
    css("https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css");

    let font = s.name_font || "Hind Siliguri";
    if (s.name_font_url) {
        new FontFace("hlFooterName", `url("${s.name_font_url}")`).load()
            .then(f => document.fonts.add(f)).catch(console.error);
        font = "hlFooterName";
    } else {
        css(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}&display=swap`);
    }

    const bg = validColor(s.theme_bg, "#FFFFFF");
    const text = validColor(s.theme_text, "#666666");
    const icon = validColor(s.theme_icon, "#F28522");
    const head = bg.toUpperCase() === "#FFFFFF" ? "#1F2430" : text;

    const style = document.createElement("style");
    style.textContent = `
.hl-footer a{color:inherit;text-decoration:none}
.hl-footer i{color:${icon};font-size:${numberValue(s.icon_size, 22)}px}
.hl-footer .ft-row{display:flex;gap:14px;margin-bottom:12px;font-size:16px}
.hl-footer .ft-social{display:inline-flex;align-items:center;justify-content:center;width:50px;height:50px;border-radius:50%;background:rgba(128,128,128,.07);margin:0 9px 9px 0}
.hl-footer .ft-cols{display:grid;grid-template-columns:1fr 1fr;gap:32px 14px;margin-top:28px}
.hl-footer .ft-cols a,.hl-footer .ft-cols span{display:block;padding:6px 0}
.hl-footer h3{margin:0 0 10px;font-size:18px;font-weight:600;color:${head}}`;
    document.head.appendChild(style);

    const row = (name, value, href) => value ? `
        <a class="ft-row" ${href ? `href="${esc(href)}"` : ""}><i class="ti ti-${name}"></i><span>${esc(value)}</span></a>` : "";

    const column = (title, value) => {
        const lines = String(value).split("\n").map(x => x.trim()).filter(Boolean);
        if (!lines.length) return "";
        return `<div><h3>${title}</h3>${lines.map(line => {
            const [label, link = ""] = line.split("|").map(x => x.trim());
            if (/^(https?:\/\/|tel:|mailto:|[\w-]+\.html)/i.test(link)) {
                return `<a href="${esc(link)}">${esc(label)}</a>`;
            }
            const c = cats.find(x => getCategoryName(x) === label);
            return c ? `<a href="#products" data-category="${esc(c.id)}">${esc(label)}</a>`
                     : `<span>${esc(label)}</span>`;
        }).join("")}</div>`;
    };

    let number = String(s.whatsapp || "").replace(/\D/g, "");
    if (number.startsWith("0")) number = "88" + number;
    const social = [
        ["facebook", web(s.facebook)], ["tiktok", web(s.tiktok)],
        ["instagram", web(s.instagram)], ["youtube", web(s.youtube)],
        ["whatsapp", web(s.whatsapp) || (number ? "https://wa.me/" + number : "")]
    ].filter(x => x[1]).map(([name, url]) =>
        `<a class="ft-social" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}"><i class="ti ti-brand-${name}"></i></a>`
    ).join("");

    const phone = s.phone ?? sec("phone");
    const logo = s.logo || "20261203_113550.png";

    footer.classList.add("hl-footer");
    footer.style.cssText = `display:block!important;background:${bg}!important;color:${text}!important;height:auto!important;max-height:none!important;min-height:${numberValue(s.height, 0)}px!important;overflow:visible!important;padding:26px 14px!important;text-align:left;line-height:1.6`;

    footer.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px">
            <img src="${esc(logo)}" alt="" style="width:${numberValue(s.logo_size, 60)}px">
            <span style="font-family:'${esc(font)}','Hind Siliguri',sans-serif;font-size:27px;font-weight:600;color:${icon}">${esc(s.footer_name || "হেলদি লাইফ")}</span>
        </div>
        <p style="margin:0 0 20px">${esc(s.intro ?? "omor is an e-commerce platform dedicated to providing safe and reliable food to every home.")}</p>
        ${row("map-pin", s.address ?? sec("contact"), web(s.address_link))}
        ${row("phone", phone, "tel:" + String(phone).replace(/[^\d+]/g, ""))}
        ${row("mail", s.email, "mailto:" + s.email)}
        <div style="margin-top:22px">${social}</div>
        <div class="ft-cols">
            ${column("Information", s.info ?? "About us\nContact us\nCompany Information\nTerms & Conditions\nPrivacy Policy")}
            ${column("Shop By", s.shop ?? cats.map(getCategoryName).join("\n"))}
            ${column("Support", s.support ?? "Support Center\nHow to Order\nOrder Tracking | account.html\nPayment\nShipping\nFAQ")}
            ${column("Consumer Policy", s.policy ?? "Happy Return\nRefund Policy\nExchange\nCancellation\nPre-Order")}
        </div>
        <div style="border-top:1px solid #ddd;margin-top:30px;padding-top:12px;text-align:center;font-size:13px">${esc(s.copyright ?? "© 2026 হেলদি লাইফ")}</div>`;
})();
/* ===== ফুটার: বর্ডার ও অবস্থান ===== */
;(async function () {
    const { data } = await db.from("footer_settings")
        .select("settings").eq("id", 1).maybeSingle();
    const s = data?.settings || {};
    const n = k => numberValue(s[k], 0);
    const style = document.createElement("style");
    style.textContent = `
#healthyFooter.hl-footer{border:${n("box_border_width")}px solid ${validColor(s.box_border_color, "#F28522")}!important}
#healthyFooter.hl-footer>div:first-child>img{position:relative;left:${n("logo_x")}px;top:${n("logo_y")}px}
#healthyFooter.hl-footer>div:first-child>span{position:relative;left:${n("name_x")}px;top:${n("name_y")}px}`;
    document.head.appendChild(style);
})();
