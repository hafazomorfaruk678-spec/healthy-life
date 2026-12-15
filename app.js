/* =========================================
   HEALTHY LIFE - COMPLETE APP.JS
   FIXED CART + PRODUCT DESIGN + RESPONSIVE
   FIXED MOBILE BANNER SWIPE
========================================= */

"use strict";

/* =========================================
   CONFIGURATION
========================================= */

const cfg = window.HEALTHY_LIFE_CONFIG || {};
const $ = id => document.getElementById(id);
const KEY = "healthy_life_cart_v1";

if (
  !window.supabase ||
  !cfg.supabaseUrl ||
  !cfg.supabaseAnonKey
) {
  if ($("productGrid")) {
    $("productGrid").textContent =
      "Supabase সংযোগ পাওয়া যায়নি। config.js পরীক্ষা করুন।";
  }

  throw new Error("Supabase configuration missing");
}

const db = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

let products = [];
let categoryNamesById = {};
let selectedCategory = "all";
let searchText = "";


/* =========================================
   COMMON HELPERS
========================================= */

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

function safe(url) {
  try {
    const parsed = new URL(url, location.origin);

    return /^https?:$/.test(parsed.protocol)
      ? parsed.href
      : "";

  } catch {
    return "";
  }
}

function money(number) {
  return "৳ " + Number(number || 0).toLocaleString("en-BD");
}

function validColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(String(value || ""))
    ? value
    : fallback;
}

function validNumber(value, fallback, min, max) {
  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.min(max, Math.max(min, number));
}

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ");
}


/* =========================================
   CART DATA
========================================= */

let cart = [];

try {
  cart = JSON.parse(localStorage.getItem(KEY) || "[]");

  if (!Array.isArray(cart)) {
    cart = [];
  }

} catch (error) {
  cart = [];
}

cart = cart.filter(item =>
  item &&
  item.id != null &&
  Number(item.quantity) > 0
);


/* =========================================
   SAVE CART
========================================= */

function saveCart() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Cart save error:", error);
    alert("কার্ট সংরক্ষণ করা যায়নি।");
  }

  renderCart();
}


/* =========================================
   CART RENDER
========================================= */

function renderCart() {
  const count = cart.reduce(
    (total, product) =>
      total + Number(product.quantity || 0),
    0
  );

  const countText = count.toLocaleString("bn-BD");

  if ($("cartCount")) {
    $("cartCount").textContent = countText;
  }

  if ($("bottomCartCount")) {
    $("bottomCartCount").textContent = countText;
  }

  const cartItems = $("cartItems");

  if (!cartItems) return;

  if (!cart.length) {
    cartItems.innerHTML = `
      <p class="cart-empty">
        আপনার কার্ট খালি
      </p>
    `;

    if ($("cartTotal")) {
      $("cartTotal").textContent = money(0);
    }

    $("cartCheckout")?.classList.add("disabled");

    return;
  }

  cartItems.innerHTML = cart.map(product => `
    <div class="cart-item">

      <div class="cart-item-info">

        <h3>${esc(product.name)}</h3>

        <p>
          ${money(product.price)}
          ×
          ${Number(product.quantity)}
        </p>

      </div>

      <div class="cart-item-actions">

        <button
          type="button"
          data-act="minus"
          data-id="${esc(product.id)}">
          −
        </button>

        <span>
          ${Number(product.quantity)}
        </span>

        <button
          type="button"
          data-act="plus"
          data-id="${esc(product.id)}">
          +
        </button>

        <button
          type="button"
          data-act="remove"
          data-id="${esc(product.id)}">
          মুছুন
        </button>

      </div>

    </div>
  `).join("");

  const total = cart.reduce(
    (sum, product) =>
      sum +
      Number(product.price || 0) *
      Number(product.quantity || 0),
    0
  );

  if ($("cartTotal")) {
    $("cartTotal").textContent = money(total);
  }

  $("cartCheckout")?.classList.remove("disabled");
}


/* =========================================
   OPEN CART DRAWER
========================================= */

function openCartDrawer() {
  renderCart();

  const drawer = $("cartDrawer");
  const backdrop = $("cartBackdrop");

  if (!drawer || !backdrop) {
    console.error("Cart drawer HTML পাওয়া যায়নি।");
    return;
  }

  drawer.classList.add("open");
  backdrop.classList.add("open");

  drawer.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";
}


/* =========================================
   CLOSE CART DRAWER
========================================= */

function closeCart() {
  $("cartDrawer")?.classList.remove("open");

  $("cartBackdrop")?.classList.remove("open");

  $("cartDrawer")?.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";
}


/* =========================================
   ADD TO CART
========================================= */

function addCart(product, buyNow = false) {
  if (!product || product.id == null) {
    return;
  }

  const existing = cart.find(
    item => String(item.id) === String(product.id)
  );

  if (existing) {
    existing.quantity =
      Number(existing.quantity || 0) + 1;

  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price || 0),
      image: product.display_image || "",
      quantity: 1
    });
  }

  saveCart();

  openCartDrawer();
}


/* =========================================
   CART BUTTON EVENTS
========================================= */

$("openCart")?.addEventListener("click", event => {
  event.preventDefault();
  openCartDrawer();
});

$("closeCart")?.addEventListener("click", closeCart);

$("cartBackdrop")?.addEventListener("click", closeCart);

$("cartItems")?.addEventListener("click", event => {
  const button = event.target.closest("[data-act]");

  if (!button) return;

  const id = button.dataset.id;

  const product = cart.find(
    item => String(item.id) === String(id)
  );

  if (!product) return;

  if (button.dataset.act === "plus") {
    product.quantity =
      Number(product.quantity || 0) + 1;
  }

  if (button.dataset.act === "minus") {
    product.quantity = Math.max(
      1,
      Number(product.quantity || 1) - 1
    );
  }

  if (button.dataset.act === "remove") {
    cart = cart.filter(
      item => String(item.id) !== String(id)
    );
  }

  saveCart();
});


/* =========================================
   ESC KEY - CLOSE CART
========================================= */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCart();
  }
});


/* =========================================
   PRODUCT LAYOUT CSS
========================================= */

function installProductLayoutFix() {
  if ($("healthyProductLayoutFix")) return;

  const style = document.createElement("style");

  style.id = "healthyProductLayoutFix";

  style.textContent = `

    #productGrid {
      display: grid !important;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px !important;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      justify-items: stretch !important;
      align-items: stretch !important;
      overflow: visible !important;
    }

    #productGrid .product-card {
      display: flex !important;
      flex-direction: column !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      height: var(--product-box-height, 270px) !important;
      min-height: var(--product-box-height, 270px) !important;
      box-sizing: border-box !important;
      padding: 2px !important;
      overflow: hidden !important;
      background: #fff !important;
      border: var(--product-box-border-width, 1px)
        solid var(--product-box-border, #E9DFD2) !important;
      border-radius: 10px !important;
      box-shadow: 0 4px 14px rgba(73,58,43,.08);
    }

    #productGrid .product-image {
      display: flex !important;
      width: 100% !important;
      height: 110px !important;
      min-height: 110px !important;
      max-height: 110px !important;
      flex: 0 0 110px !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      border-radius: 7px !important;
      background: #f7f1e6;
    }

    #productGrid .product-image img {
      display: block !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
    }

    #productGrid .product-info {
      display: flex !important;
      flex-direction: column !important;
      width: 100% !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      min-height: 0 !important;
      padding: 8px 5px 4px !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
    }

    #productGrid .product-info h3 {
      display: -webkit-box !important;
      -webkit-box-orient: vertical !important;
      -webkit-line-clamp: 2 !important;
      overflow: hidden !important;
      font-size: var(--product-name-size, 13px) !important;
      line-height: 1.4 !important;
      color: var(--product-name-color, #493A2B) !important;
      margin: 0 0 5px !important;
      overflow-wrap: anywhere !important;
    }

    #productGrid .product-price-area {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 5px !important;
      margin: 3px 0 5px !important;
    }

    #productGrid .product-current-price {
      font-size: var(--product-price-size, 14px) !important;
      font-weight: 700 !important;
      color: var(--product-price-color, #795438) !important;
    }

    #productGrid .product-old-price {
      font-size: var(--product-old-price-size, 11px) !important;
      color: var(--product-old-price-color, #999) !important;
      text-decoration: line-through !important;
    }

    #productGrid .product-discount {
      display: inline-block !important;
      font-size: 10px !important;
      margin-bottom: 4px !important;
    }

    #productGrid .product-actions {
      display: flex !important;
      flex-direction: var(--product-button-layout, row) !important;
      align-items: stretch !important;
      gap: var(--product-button-gap, 5px) !important;
      width: 100% !important;
      margin-top: auto !important;
      padding-top: 5px !important;
      flex-shrink: 0 !important;
      box-sizing: border-box !important;
    }

    #productGrid .product-actions button {
      flex: 1 1 0 !important;
      width: 50% !important;
      min-width: 0 !important;
      min-height: 34px !important;
      padding: 5px 2px !important;
      border: none !important;
      border-radius: 6px !important;
      font-family: inherit !important;
      font-size: 10px !important;
      font-weight: 600 !important;
      line-height: 1.3 !important;
      white-space: normal !important;
      overflow-wrap: anywhere !important;
      cursor: pointer !important;
    }

    #productGrid .add-cart-btn {
      background: var(--product-add-bg, #795438) !important;
      color: var(--product-add-text, #fff) !important;
    }

    #productGrid .buy-now-btn {
      background: var(--product-buy-bg, #37835C) !important;
      color: var(--product-buy-text, #fff) !important;
    }

    @media(max-width:900px) {
      #productGrid {
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
      }
    }

    @media(max-width:600px) {
      #productGrid {
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 9px !important;
      }

      #productGrid .product-info h3 {
        font-size: 12px !important;
      }

      #productGrid .product-current-price {
        font-size: 13px !important;
      }

      #productGrid .product-actions button {
        font-size: 9px !important;
      }
    }

    @media(max-width:350px) {
      #productGrid {
        gap: 7px !important;
      }

      #productGrid .product-info {
        padding: 7px 3px 3px !important;
      }

      #productGrid .product-info h3 {
        font-size: 11px !important;
      }

      #productGrid .product-actions {
        gap: 3px !important;
      }

      #productGrid .product-actions button {
        font-size: 8px !important;
      }
    }

  `;

  document.head.appendChild(style);
}

installProductLayoutFix();


/* =========================================
   WEBSITE COLOR SETTINGS
========================================= */

const websiteColorDefaults = {
  publicBackground: "#FFFDF7",
  publicText: "#493A2B"
};

async function loadWebsiteColors() {
  try {
    const { data, error } = await db
      .from("website_color_settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    applyWebsiteColors({
      ...websiteColorDefaults,
      ...(data?.settings || {})
    });

  } catch (error) {
    console.error("Website color settings error:", error);
  }
}

function applyWebsiteColors(settings = {}) {
  const background = validColor(
    settings.publicBackground,
    websiteColorDefaults.publicBackground
  );

  const text = validColor(
    settings.publicText,
    websiteColorDefaults.publicText
  );

  let style = $("websiteColorStyle");

  if (!style) {
    style = document.createElement("style");
    style.id = "websiteColorStyle";
    document.head.appendChild(style);
  }

  style.textContent = `

    main {
      background-color: ${background} !important;
    }

    main h1,
    main h2,
    main h3,
    main h4,
    main p,
    main span,
    main small,
    main label,
    main li,
    main strong {
      color: ${text};
    }

  `;
}


/* =========================================
   PRODUCT BOX DEFAULT SETTINGS
========================================= */

const productBoxDefaults = {

  box_border: "#E9DFD2",

  add_bg: "#795438",
  buy_bg: "#37835C",

  button_text: "#FFFFFF",
  add_text: "#FFFFFF",
  buy_text: "#FFFFFF",

  box_width: 182.4,
  box_height: 270,

  border_width: 1,
  button_gap: 5,

  button_layout: "row",

  show_add_button: true,
  show_buy_button: true,

  add_font_size: 10,
  buy_font_size: 10,

  add_x: 0,
  add_y: 0,

  buy_x: 0,
  buy_y: 0,

  name_color: "#493A2B",
  name_font_size: 13,
  name_x: 0,
  name_y: 0,

  price_color: "#795438",
  price_font_size: 14,
  price_x: 0,
  price_y: 0,

  old_price_color: "#999999",
  old_price_font_size: 11,
  old_price_x: 0,
  old_price_y: 0
};

let currentProductBoxSettings = {
  ...productBoxDefaults
};
