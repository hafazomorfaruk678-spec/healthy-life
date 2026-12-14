/* =========================================
   HEALTHY LIFE - COMPLETE APP.JS
   Fixed Cart, Product Design, Banner,
   Search, Categories, Header & Supabase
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

  throw new Error("Supabase config missing");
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
   HELPERS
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
    if (!url) return "";

    const parsed = new URL(url, location.origin);

    return /^https?:$/.test(parsed.protocol)
      ? parsed.href
      : "";
  } catch {
    return "";
  }
}

const money = number =>
  "৳ " + Number(number || 0).toLocaleString("en-BD");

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
   PRODUCT DESIGN DEFAULTS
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

/* =========================================
   PRODUCT LAYOUT CSS
========================================= */

function installProductLayoutFix() {
  if ($("healthyProductLayoutFix")) return;

  const style = document.createElement("style");

  style.id = "healthyProductLayoutFix";

  style.textContent = `

    #productGrid {
      display:grid !important;
      grid-template-columns:repeat(4,minmax(0,1fr)) !important;
      gap:12px !important;
      width:100% !important;
      max-width:100% !important;
      box-sizing:border-box !important;
      justify-items:stretch !important;
      align-items:stretch !important;
    }

    #productGrid .product-card {
      display:flex !important;
      flex-direction:column !important;
      width:100% !important;
      max-width:none !important;
      min-width:0 !important;
      height:var(--product-box-height,270px) !important;
      min-height:var(--product-box-height,270px) !important;
      box-sizing:border-box !important;
      padding:2px !important;
      overflow:hidden !important;
      background:#fff !important;
      border:var(--product-box-border-width,1px) solid
        var(--product-box-border,#E9DFD2) !important;
      border-radius:10px !important;
      box-shadow:0 4px 14px rgba(73,58,43,.08);
    }

    #productGrid .product-image {
      display:flex !important;
      width:100% !important;
      height:110px !important;
      min-height:110px !important;
      max-height:110px !important;
      flex:0 0 110px !important;
      margin:0 !important;
      padding:0 !important;
      overflow:hidden !important;
      border-radius:7px !important;
      background:#f7f1e6;
    }

    #productGrid .product-image img {
      display:block !important;
      width:100% !important;
      height:100% !important;
      object-fit:cover !important;
    }

    #productGrid .product-info {
      display:flex !important;
      flex-direction:column !important;
      width:100% !important;
      flex:1 1 auto !important;
      min-width:0 !important;
      min-height:0 !important;
      padding:8px 5px 4px !important;
      overflow:hidden !important;
      box-sizing:border-box !important;
    }

    #productGrid .product-info h3 {
      display:-webkit-box !important;
      -webkit-box-orient:vertical !important;
      -webkit-line-clamp:2 !important;
      overflow:hidden !important;
      font-size:var(--product-name-size,13px) !important;
      line-height:1.4 !important;
      color:var(--product-name-color,#493A2B) !important;
      margin:0 0 5px !important;
      overflow-wrap:anywhere !important;
    }

    #productGrid .product-price-area {
      display:flex !important;
      flex-wrap:wrap !important;
      align-items:center !important;
      gap:5px !important;
      margin:3px 0 5px !important;
    }

    #productGrid .product-current-price {
      font-size:var(--product-price-size,14px) !important;
      font-weight:700 !important;
      color:var(--product-price-color,#795438) !important;
    }

    #productGrid .product-old-price {
      font-size:var(--product-old-price-size,11px) !important;
      color:var(--product-old-price-color,#999) !important;
      text-decoration:line-through !important;
    }

    #productGrid .product-discount {
      display:inline-block !important;
      font-size:10px !important;
      margin-bottom:4px !important;
    }

    #productGrid .product-actions {
      display:flex !important;
      flex-direction:var(--product-button-layout,row) !important;
      align-items:stretch !important;
      gap:var(--product-button-gap,5px) !important;
      width:100% !important;
      margin-top:auto !important;
      padding-top:5px !important;
      flex-shrink:0 !important;
      box-sizing:border-box !important;
    }

    #productGrid .product-actions button {
      flex:1 1 0 !important;
      min-width:0 !important;
      min-height:34px !important;
      height:auto !important;
      padding:5px 2px !important;
      border:0 !important;
      border-radius:6px !important;
      font-family:inherit !important;
      font-size:10px !important;
      font-weight:600 !important;
      line-height:1.3 !important;
      white-space:normal !important;
      overflow-wrap:anywhere !important;
      cursor:pointer !important;
    }

    #productGrid .add-cart-btn {
      background:var(--product-add-bg,#795438) !important;
      color:var(--product-add-text,#fff) !important;
    }

    #productGrid .buy-now-btn {
      background:var(--product-buy-bg,#37835C) !important;
      color:var(--product-buy-text,#fff) !important;
    }

    @media(max-width:900px) {
      #productGrid {
        grid-template-columns:repeat(3,minmax(0,1fr)) !important;
        gap:10px !important;
      }
    }

    @media(max-width:600px) {
      #productGrid {
        grid-template-columns:repeat(2,minmax(0,1fr)) !important;
        gap:9px !important;
      }

      #productGrid .product-info h3 {
        font-size:12px !important;
      }

      #productGrid .product-current-price {
        font-size:13px !important;
      }

      #productGrid .product-actions button {
        font-size:9px !important;
      }
    }

    @media(max-width:350px) {
      #productGrid {
        gap:7px !important;
      }

      #productGrid .product-info {
        padding:7px 3px 3px !important;
      }

      #productGrid .product-info h3 {
        font-size:11px !important;
      }

      #productGrid .product-actions {
        gap:3px !important;
      }

      #productGrid .product-actions button {
        font-size:8px !important;
      }
    }

  `;

  document.head.appendChild(style);
}

installProductLayoutFix();

/* =========================================
   CART
========================================= */

let cart = [];

try {
  cart = JSON.parse(localStorage.getItem(KEY) || "[]");

  if (!Array.isArray(cart)) cart = [];

} catch {
  cart = [];
}

function saveCart() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Cart save error:", error);
  }

  renderCart();
}

function renderCart() {
  const count = cart.reduce(
    (total, product) =>
      total + Number(product.quantity || 0),
    0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = count.toLocaleString("bn-BD");
  }

  if ($("bottomCartCount")) {
    $("bottomCartCount").textContent =
      count.toLocaleString("bn-BD");
  }

  if (!$("cartItems")) return;

  if (!cart.length) {
    $("cartItems").innerHTML =
      '<p class="cart-empty">আপনার কার্ট খালি</p>';

    if ($("cartTotal")) {
      $("cartTotal").textContent = money(0);
    }

    $("cartCheckout")?.classList.add("disabled");

    return;
  }

  $("cartItems").innerHTML = cart.map(product => `
    <div class="cart-item">

      <div class="cart-item-info">
        <h3>${esc(product.name)}</h3>
        <p>
          ${money(product.price)} ×
          ${Number(product.quantity)}
        </p>
      </div>

      <div class="cart-item-actions">

        <button type="button"
          data-act="minus"
          data-id="${esc(product.id)}">−</button>

        <span>${Number(product.quantity)}</span>

        <button type="button"
          data-act="plus"
          data-id="${esc(product.id)}">+</button>

        <button type="button"
          data-act="remove"
          data-id="${esc(product.id)}">মুছুন</button>

      </div>

    </div>
  `).join("");

  const total = cart.reduce(
    (sum, product) =>
      sum +
      Number(product.price) *
      Number(product.quantity),
    0
  );

  if ($("cartTotal")) {
    $("cartTotal").textContent = money(total);
  }

  $("cartCheckout")?.classList.remove("disabled");
}

/* =========================================
   OPEN AND CLOSE CART DRAWER
========================================= */

function openCartDrawer() {
  renderCart();

  const drawer = $("cartDrawer");
  const backdrop = $("cartBackdrop");

  if (!drawer || !backdrop) return;

  drawer.classList.add("open");
  backdrop.classList.add("open");

  drawer.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";
}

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
  if (
    !product ||
    product.id === undefined ||
    product.id === null
  ) {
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

  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch (error) {
    console.error(error);
    alert("কার্টে পণ্য যোগ করা যায়নি।");
    return;
  }

  renderCart();

  openCartDrawer();
}

/* =========================================
   CART BUTTON EVENTS
========================================= */

$("openCart")?.addEventListener("click", event => {
  event.preventDefault();
  event.stopPropagation();

  openCartDrawer();
});

$("closeCart")?.addEventListener("click", closeCart);

$("cartBackdrop")?.addEventListener("click", closeCart);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCart();
  }
});

/* =========================================
   CART ITEM EVENTS
========================================= */

$("cartItems")?.addEventListener("click", event => {
  const button = event.target.closest("[data-act]");

  if (!button) return;

  const product = cart.find(
    item => String(item.id) === button.dataset.id
  );

  if (!product) return;

  if (button.dataset.act === "plus") {
    product.quantity++;
  }

  if (button.dataset.act === "minus") {
    product.quantity = Math.max(
      1,
      Number(product.quantity) - 1
    );
  }

  if (button.dataset.act === "remove") {
    cart = cart.filter(
      item => String(item.id) !== button.dataset.id
    );
  }

  saveCart();
});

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
      background-color:${background} !important;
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
      color:${text};
    }
  `;
}

/* =========================================
   PRODUCT BOX SETTINGS
========================================= */

function normalizeProductBoxSettings(settings = {}) {
  const d = productBoxDefaults;

  return {
    ...d,
    ...settings,

    box_border: validColor(settings.box_border, d.box_border),

    add_bg: validColor(settings.add_bg, d.add_bg),
    buy_bg: validColor(settings.buy_bg, d.buy_bg),

    button_text: validColor(settings.button_text, d.button_text),
    add_text: validColor(settings.add_text, d.add_text),
    buy_text: validColor(settings.buy_text, d.buy_text),

    box_width: validNumber(
      settings.box_width, d.box_width, 100, 600
    ),

    box_height: validNumber(
      settings.box_height, d.box_height, 100, 1000
    ),

    border_width: validNumber(
      settings.border_width, d.border_width, 0, 15
    ),

    button_gap: validNumber(
      settings.button_gap, d.button_gap, 0, 40
    ),

    button_layout:
      settings.button_layout === "column"
        ? "column"
        : "row",

    show_add_button:
      typeof settings.show_add_button === "boolean"
        ? settings.show_add_button
        : d.show_add_button,

    show_buy_button:
      typeof settings.show_buy_button === "boolean"
        ? settings.show_buy_button
        : d.show_buy_button,

    add_font_size: validNumber(
      settings.add_font_size, d.add_font_size, 8, 40
    ),

    buy_font_size: validNumber(
      settings.buy_font_size, d.buy_font_size, 8, 40
    ),

    add_x: validNumber(settings.add_x, 0, -100, 100),
    add_y: validNumber(settings.add_y, 0, -100, 100),

    buy_x: validNumber(settings.buy_x, 0, -100, 100),
    buy_y: validNumber(settings.buy_y, 0, -100, 100),

    name_color: validColor(settings.name_color, d.name_color),

    name_font_size: validNumber(
      settings.name_font_size, d.name_font_size, 8, 40
    ),

    name_x: validNumber(settings.name_x, 0, -100, 100),
    name_y: validNumber(settings.name_y, 0, -100, 100),

    price_color: validColor(settings.price_color, d.price_color),

    price_font_size: validNumber(
      settings.price_font_size, d.price_font_size, 8, 45
    ),

    price_x: validNumber(settings.price_x, 0, -100, 100),
    price_y: validNumber(settings.price_y, 0, -100, 100),

    old_price_color: validColor(
      settings.old_price_color, d.old_price_color
    ),

    old_price_font_size: validNumber(
      settings.old_price_font_size, d.old_price_font_size, 8, 40
    ),

    old_price_x: validNumber(settings.old_price_x, 0, -100, 100),
    old_price_y: validNumber(settings.old_price_y, 0, -100, 100)
  };
}

/* =========================================
   APPLY PRODUCT BOX DESIGN
========================================= */

function applyProductBoxDesign(settings = {}) {
  const s = normalizeProductBoxSettings(settings);

  currentProductBoxSettings = s;

  const root = document.documentElement;

  const variables = {
    "--product-box-border": s.box_border,

    "--product-add-bg": s.add_bg,
    "--product-buy-bg": s.buy_bg,

    "--product-box-width": s.box_width + "px",
    "--product-box-height": s.box_height + "px",

    "--product-box-border-width": s.border_width + "px",

    "--product-add-text": s.add_text,
    "--product-buy-text": s.buy_text,

    "--product-button-gap": s.button_gap + "px",
    "--product-button-layout": s.button_layout,

    "--product-name-color": s.name_color,
    "--product-name-size": s.name_font_size + "px",

    "--product-price-color": s.price_color,
    "--product-price-size": s.price_font_size + "px",

    "--product-old-price-color": s.old_price_color,
    "--product-old-price-size": s.old_price_font_size + "px"
  };

  Object.entries(variables).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  const grid = $("productGrid");

  if (grid) {
    applyProductCardStyles(grid);
  }
}

async function loadProductBoxDesign() {
  try {
    const { data, error } = await db
      .from("settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    const saved =
      data?.settings?.product_box_design || {};

    applyProductBoxDesign(saved);

  } catch (error) {
    console.error("Product box design loading error:", error);

    applyProductBoxDesign(productBoxDefaults);
  }
}

/* =========================================
   HEADER SETTINGS
========================================= */

const headerDefaults = {
  background: "#E8D5BC",
  color: "#493A2B",
  height: 64,

  logo_size: 54,
  logo_x: 0,
  logo_y: 0,

  site_name: "হেলদি লাইফ",
  name_size: 27,
  name_color: "#49301D",
  name_x: 0,
  name_y: 0,

  logo_url: "20261203_113550.png",

  menu_size: 22,
  menu_x: 0,
  menu_y: 0,

  cart_size: 22,
  cart_x: 0,
  cart_y: 0,

  border_color: "#E9DFD2",
  border_width: 0,

  font_family: "Hind Siliguri",
  english_font_family: "Arial"
};

async function loadHeaderSettings() {
  try {
    const { data, error } = await db
      .from("header_settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    const saved = data?.settings || {};

    applyHeaderSettings({
      ...headerDefaults,
      ...saved,

      site_name:
        saved.site_name ||
        saved.siteName ||
        headerDefaults.site_name,

      logo_url:
        saved.logo_url ||
        saved.logo ||
        headerDefaults.logo_url
    });

  } catch (error) {
    console.error("Header settings error:", error);
  }
}

function applyHeaderSettings(settings = {}) {
  const header = document.querySelector(".site-header");

  if (!header) return;

  const height = validNumber(settings.height, 64, 40, 180);

  header.style.backgroundColor = validColor(
    settings.background,
    headerDefaults.background
  );

  header.style.color = validColor(
    settings.color,
    headerDefaults.color
  );

  header.style.height = height + "px";
  header.style.minHeight = height + "px";

  header.style.border =
    validNumber(settings.border_width, 0, 0, 15) +
    "px solid " +
    validColor(settings.border_color, headerDefaults.border_color);

  const fontFamily = String(
    settings.font_family || headerDefaults.font_family
  );

  header.style.fontFamily = `"${fontFamily}",sans-serif`;

  const logo = header.querySelector(".brand-logo");

  if (logo) {
    const size = validNumber(settings.logo_size, 54, 20, 120);

    logo.style.width = size + "px";
    logo.style.height = size + "px";
    logo.style.objectFit = "contain";

    logo.style.transform =
      `translate(${validNumber(settings.logo_x, 0, -100, 100)}px,` +
      `${validNumber(settings.logo_y, 0, -100, 100)}px)`;

    const logoUrl = safe(settings.logo_url || settings.logo);

    if (logoUrl) logo.src = logoUrl;
  }

  const name =
    header.querySelector(".brand-text strong") ||
    header.querySelector(".brand strong");

  if (name) {
    name.textContent =
      settings.site_name ||
      settings.siteName ||
      headerDefaults.site_name;

    name.style.fontSize =
      validNumber(settings.name_size, 27, 12, 48) + "px";

    name.style.color = validColor(
      settings.name_color,
      headerDefaults.name_color
    );

    name.style.transform =
      `translate(${validNumber(settings.name_x, 0, -100, 100)}px,` +
      `${validNumber(settings.name_y, 0, -100, 100)}px)`;
  }

  const menu = header.querySelector(".header-menu");
  const cartButton = header.querySelector(".header-cart");

  if (menu) {
    const icon = menu.querySelector("svg");
    const size = validNumber(settings.menu_size, 22, 12, 60);

    if (icon) {
      icon.style.width = size + "px";
      icon.style.height = size + "px";
    }

    menu.style.transform =
      `translate(${validNumber(settings.menu_x, 0, -100, 100)}px,` +
      `${validNumber(settings.menu_y, 0, -100, 100)}px)`;
  }

  if (cartButton) {
    const icon = cartButton.querySelector("svg");
    const size = validNumber(settings.cart_size, 22, 12, 60);

    if (icon) {
      icon.style.width = size + "px";
      icon.style.height = size + "px";
    }

    cartButton.style.transform =
      `translate(${validNumber(settings.cart_x, 0, -100, 100)}px,` +
      `${validNumber(settings.cart_y, 0, -100, 100)}px)`;
  }
}

/* =========================================
   BANNER CATEGORY NAVIGATION
========================================= */

function openBannerCategory(banner) {
  if (!banner) return;

  const categoryId =
    banner.category_id ??
    banner.categoryId ??
    banner.category_id_fk;

  const categoryName =
    banner.category_name_bn ||
    banner.category_name ||
    banner.category ||
    banner.categoryName ||
    "";

  let matchedCategory = "";

  if (categoryId !== undefined && categoryId !== null) {
    const id = String(categoryId);

    matchedCategory =
      categoryNamesById[id] ||
      products.find(
        product => String(product.category_id) === id
      )?.category_name ||
      "";
  }

  if (!matchedCategory && categoryName) {
    const normalized = normalizeSearchText(categoryName);

    matchedCategory =
      products.find(
        product =>
          normalizeSearchText(product.category_name) === normalized
      )?.category_name || "";
  }

  if (!matchedCategory) return;

  selectedCategory = matchedCategory;
  searchText = "";

  if ($("productSearch")) {
    $("productSearch").value = "";
  }

  renderFilters();
  renderProducts();

  ($("products") || $("productGrid"))?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* =========================================
   BANNER STYLES
========================================= */

function addBannerStyles() {
  if ($("healthyBannerSliderStyle")) return;

  const style = document.createElement("style");

  style.id = "healthyBannerSliderStyle";

  style.textContent = `

    #bannerSection.has-banners {
      display:block !important;
      width:100%;
      background:#fff !important;
    }

    #bannerSection[hidden] {
      display:none !important;
    }

    .healthy-banner-box {
      position:relative;
      width:100%;
      max-width:1200px;
      aspect-ratio:16 / 7;
      margin:0 auto;
      overflow:hidden;
      border-radius:16px;
      background:#fff;
      cursor:grab;
      touch-action:pan-y;
      user-select:none;
    }

    .healthy-banner-track {
      display:flex;
      width:max-content;
      height:100%;
      gap:3px;
      background:#fff;
      transform:translate3d(0,0,0);
      transition:transform 450ms ease;
      will-change:transform;
    }

    .healthy-banner-slide {
      position:relative;
      flex:0 0 var(--healthy-banner-width);
      width:var(--healthy-banner-width);
      height:100%;
      overflow:hidden;
      border-radius:16px;
      background:#fff;
    }

    .healthy-banner-slide img {
      display:block;
      width:100%;
      height:100%;
      object-fit:cover;
      border-radius:16px;
      pointer-events:none;
      user-select:none;
      -webkit-user-drag:none;
    }

    .healthy-banner-dots {
      position:absolute;
      bottom:10px;
      left:0;
      right:0;
      z-index:5;
      display:flex;
      justify-content:center;
      align-items:center;
      gap:7px;
    }

    .healthy-banner-dot {
      width:6px;
      height:6px;
      min-width:6px;
      min-height:6px;
      padding:0;
      border:0;
      border-radius:50%;
      background:rgba(255,255,255,.8);
      cursor:pointer;
    }

    .healthy-banner-dot.active {
      background:#795438;
    }

    @media(max-width:600px) {
      .healthy-banner-box {
        aspect-ratio:16 / 9;
        border-radius:12px;
      }

      .healthy-banner-slide,
      .healthy-banner-slide img {
        border-radius:12px;
      }

      .healthy-banner-dots {
        bottom:8px;
      }
    }
  `;

  document.head.appendChild(style);
}

/* =========================================
   LOAD BANNERS
========================================= */

async function loadBanners() {
  const section = $("bannerSection");

  if (!section) return;

  try {
    const { data, error } = await db
      .from("banners")
      .select("*")
      .order("sort", { ascending: true });

    if (error) throw error;

    const banners = (data || [])
      .map(item => ({
        ...item,
        imageUrl: safe(item.image)
      }))
      .filter(item => item.imageUrl);

    if (!banners.length) {
      section.innerHTML = "";
      section.classList.remove("has-banners");
      section.hidden = true;
      section.style.display = "none";
      return;
    }

    addBannerStyles();

    const total = banners.length;

    let currentIndex = 0;
    let trackIndex = 1;

    let pointerStartX = 0;
    let pointerStartY = 0;
    let dragX = 0;

    let pointerDown = false;
    let horizontalGesture = false;
    let activePointerId = null;

    let suppressClick = false;
    let autoTimer = null;
    let isAnimating = false;
    let resizeTimer = null;

    const slides = [
      banners[total - 1],
      ...banners,
      banners[0]
    ];

    section.innerHTML = `
      <div class="healthy-banner-box">

        <div class="healthy-banner-track">

          ${slides.map((banner, index) => `
            <div class="healthy-banner-slide">

              <img
                src="${esc(banner.imageUrl)}"
                alt="${esc(banner.title || "হেলদি লাইফ ব্যানার")}"
                ${index === 1 ? 'fetchpriority="high"' : 'loading="lazy"'}
                draggable="false">

            </div>
          `).join("")}

        </div>

        ${
          total > 1
            ? `
              <div class="healthy-banner-dots">
                ${banners.map((banner, index) => `
                  <button
                    type="button"
                    class="healthy-banner-dot ${index === 0 ? "active" : ""}"
                    data-banner-index="${index}"
                    aria-label="ব্যানার ${index + 1}">
                  </button>
                `).join("")}
              </div>
            `
            : ""
        }

      </div>
    `;

    section.hidden = false;
    section.classList.add("has-banners");
    section.style.display = "block";

    const box = section.querySelector(".healthy-banner-box");
    const track = section.querySelector(".healthy-banner-track");

    const dots = Array.from(
      section.querySelectorAll(".healthy-banner-dot")
    );

    if (!box || !track) return;

    function getWidth() {
      return box.getBoundingClientRect().width;
    }

    function getStep() {
      return getWidth() + 3;
    }

    function updateSlideWidth() {
      track.style.setProperty(
        "--healthy-banner-width",
        getWidth() + "px"
      );
    }

    function setTrackPosition(position, animate = false) {
      track.style.transition = animate
        ? "transform 450ms ease"
        : "none";

      track.style.transform =
        `translate3d(${position}px,0,0)`;
    }

    function updateDots() {
      dots.forEach((dot, index) => {
        dot.classList.toggle(
          "active",
          index === currentIndex
        );
      });
    }

    function stopAutoSlide() {
      clearInterval(autoTimer);
      autoTimer = null;
    }

    function startAutoSlide() {
      stopAutoSlide();

      if (total <= 1) return;

      autoTimer = setInterval(() => {
        if (!pointerDown && !isAnimating) {
          nextSlide();
        }
      }, 10000);
    }

    function finishTransition() {
      if (!isAnimating) return;

      isAnimating = false;

      if (trackIndex === total + 1) {
        trackIndex = 1;
        setTrackPosition(-trackIndex * getStep(), false);
      }

      if (trackIndex === 0) {
        trackIndex = total;
        setTrackPosition(-trackIndex * getStep(), false);
      }
    }

    function moveToTrackIndex(index, animate = true) {
      trackIndex = index;
      setTrackPosition(-trackIndex * getStep(), animate);
    }

    function goToSlide(index) {
      if (total <= 1 || isAnimating) return;

      const nextIndex = (index + total) % total;

      if (nextIndex === currentIndex) return;

      currentIndex = nextIndex;
      isAnimating = true;

      moveToTrackIndex(currentIndex + 1, true);
      updateDots();
    }

    function nextSlide() {
      if (total <= 1 || isAnimating) return;

      currentIndex = (currentIndex + 1) % total;
      isAnimating = true;

      moveToTrackIndex(trackIndex + 1, true);
      updateDots();
    }

    function previousSlide() {
      if (total <= 1 || isAnimating) return;

      currentIndex = (currentIndex - 1 + total) % total;
      isAnimating = true;

      moveToTrackIndex(trackIndex - 1, true);
      updateDots();
    }

    dots.forEach(dot => {
      dot.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();

        const index = Number(dot.dataset.bannerIndex);

        if (!Number.isInteger(index)) return;

        stopAutoSlide();
        goToSlide(index);
        startAutoSlide();
      });
    });

    box.addEventListener("pointerdown", event => {
      if (total <= 1 || isAnimating) return;

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      pointerDown = true;
      horizontalGesture = false;
      activePointerId = event.pointerId;

      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      dragX = 0;

      stopAutoSlide();
    });

    box.addEventListener("pointermove", event => {
      if (!pointerDown || event.pointerId !== activePointerId) {
        return;
      }

      const dx = event.clientX - pointerStartX;
      const dy = event.clientY - pointerStartY;

      if (!horizontalGesture) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;

        if (Math.abs(dy) > Math.abs(dx)) {
          pointerDown = false;
          activePointerId = null;
          startAutoSlide();
          return;
        }

        horizontalGesture = true;
        box.classList.add("dragging");

        try {
          box.setPointerCapture(event.pointerId);
        } catch {}
      }

      dragX = dx;

      setTrackPosition(
        -trackIndex * getStep() + dragX,
        false
      );
    });

    function finishDrag(event, cancelled = false) {
      if (!pointerDown) return;

      if (
        event &&
        activePointerId !== null &&
        event.pointerId !== activePointerId
      ) return;

      pointerDown = false;
      box.classList.remove("dragging");

      const wasHorizontal = horizontalGesture;

      horizontalGesture = false;
      activePointerId = null;

      if (!wasHorizontal) {
        startAutoSlide();
        return;
      }

      suppressClick = true;

      setTimeout(() => {
        suppressClick = false;
      }, 500);

      const threshold = Math.max(55, getWidth() * 0.18);

      if (!cancelled && Math.abs(dragX) >= threshold) {
        if (dragX < 0) {
          nextSlide();
        } else {
          previousSlide();
        }
      } else {
        isAnimating = true;
        setTrackPosition(-trackIndex * getStep(), true);
      }

      dragX = 0;

      startAutoSlide();
    }

    box.addEventListener("pointerup", event => {
      finishDrag(event, false);
    });

    box.addEventListener("pointercancel", event => {
      finishDrag(event, true);
    });

    track.addEventListener("transitionend", finishTransition);

    box.addEventListener("click", event => {
      if (event.target.closest(".healthy-banner-dot")) return;

      if (suppressClick || pointerDown || horizontalGesture) return;

      openBannerCategory(banners[currentIndex]);
    });

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        if (pointerDown) return;

        updateSlideWidth();

        setTrackPosition(-trackIndex * getStep(), false);
      }, 100);
    });

    updateSlideWidth();

    trackIndex = 1;
    currentIndex = 0;

    setTrackPosition(-trackIndex * getStep(), false);

    updateDots();
    startAutoSlide();

    console.log("Banners loaded:", total);

  } catch (error) {
    console.error("Banner loading error:", error);
  }
}

/* =========================================
   PRODUCT IMAGE HELPERS
========================================= */

function getProductImages(product) {
  let savedImages = product.images || [];

  if (typeof savedImages === "string") {
    try {
      savedImages = JSON.parse(savedImages);
    } catch {
      savedImages = [savedImages];
    }
  }

  if (!Array.isArray(savedImages)) {
    savedImages = [];
  }

  const mainImage =
    safe(product.image_url) ||
    safe(savedImages[0]) ||
    "";

  const allImages = savedImages
    .map(image => safe(image))
    .filter(Boolean);

  const detailImages = allImages
    .filter(image => image !== mainImage)
    .slice(0, 5);

  return {
    mainImage,
    detailImages,
    allImages: [
      ...new Set([mainImage, ...detailImages].filter(Boolean))
    ]
  };
}

/* =========================================
   PRODUCT DETAIL PAGE
========================================= */

function openProductDetail(product) {
  if (
    !product ||
    product.id === undefined ||
    product.id === null
  ) {
    return;
  }

  location.href =
    "product.html?id=" + encodeURIComponent(product.id);
}

/* =========================================
   LOAD PRODUCTS
========================================= */

async function loadProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  grid.textContent = "পণ্য লোড হচ্ছে...";

  try {
    const [categoryResult, productResult] = await Promise.all([

      db.from("categories")
        .select("*")
        .order("sort"),

      db.from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })

    ]);

    if (categoryResult.error) {
      throw categoryResult.error;
    }

    if (productResult.error) {
      throw productResult.error;
    }

    const categoryMap = {};

    categoryNamesById = {};

    (categoryResult.data || []).forEach(category => {
      const categoryName =
        category.name_bn ||
        category.name_en ||
        "অন্যান্য";

      categoryMap[String(category.id)] = categoryName;

      categoryNamesById[String(category.id)] = categoryName;
    });

    products = (productResult.data || []).map(product => {
      const imageData = getProductImages(product);

      return {
        ...product,

        category_name:
          categoryMap[String(product.category_id)] ||
          "অন্যান্য",

        display_image: imageData.mainImage,

        detail_images: imageData.detailImages
      };
    });

    renderFilters();
    renderProducts();

  } catch (error) {
    console.error("Product loading error:", error);

    grid.textContent =
      "পণ্য লোড হয়নি: " + error.message;
  }
}

/* =========================================
   CATEGORY FILTERS
========================================= */

function renderFilters() {
  const box = $("categoryFilters");

  if (!box) return;

  const categories = [
    ...new Set(
      products.map(product => product.category_name)
    )
  ];

  box.innerHTML = ["all", ...categories].map(category => `
    <button
      type="button"
      class="filter ${selectedCategory === category ? "active" : ""}"
      data-cat="${esc(category)}">

      ${category === "all" ? "সব পণ্য" : esc(category)}

    </button>
  `).join("");

  box.querySelectorAll("[data-cat]").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.cat;

      renderFilters();
      renderProducts();
    });
  });
}

/* =========================================
   PRODUCT CARD STYLES
========================================= */

function applyProductCardStyles(grid) {
  installProductLayoutFix();

  const s = currentProductBoxSettings;

  grid.style.display = "grid";

  grid.style.gridTemplateColumns =
    window.innerWidth <= 600
      ? "repeat(2,minmax(0,1fr))"
      : window.innerWidth <= 900
        ? "repeat(3,minmax(0,1fr))"
        : "repeat(4,minmax(0,1fr))";

  grid.style.gap =
    window.innerWidth <= 600 ? "9px" : "12px";

  grid.style.justifyItems = "stretch";
  grid.style.alignItems = "stretch";

  grid.style.width = "100%";
  grid.style.maxWidth = "100%";
  grid.style.boxSizing = "border-box";

  grid.querySelectorAll(".product-card").forEach(card => {
    card.style.width = "100%";
    card.style.maxWidth = "none";

    card.style.height = s.box_height + "px";
    card.style.minHeight = s.box_height + "px";
    card.style.maxHeight = "none";

    card.style.padding = "2px";
    card.style.overflow = "hidden";
    card.style.boxSizing = "border-box";

    card.style.borderColor = s.box_border;
    card.style.borderWidth = s.border_width + "px";
    card.style.borderStyle = "solid";

    card.style.borderRadius = "10px";
    card.style.display = "flex";
    card.style.flexDirection = "column";
    card.style.background = "#fff";
  });

  grid.querySelectorAll(".product-image").forEach(box => {
    box.style.width = "100%";
    box.style.height = "110px";
    box.style.minHeight = "110px";
    box.style.maxHeight = "110px";
    box.style.aspectRatio = "auto";
    box.style.flex = "0 0 110px";
    box.style.flexShrink = "0";
    box.style.margin = "0";
    box.style.padding = "0";
    box.style.overflow = "hidden";
    box.style.borderRadius = "7px";
    box.style.background = "#f7f1e6";
  });

  grid.querySelectorAll(".product-image img").forEach(image => {
    image.style.width = "100%";
    image.style.height = "100%";
    image.style.objectFit = "cover";
    image.style.display = "block";
  });

  grid.querySelectorAll(".no-image").forEach(noImage => {
    noImage.style.width = "100%";
    noImage.style.height = "100%";
    noImage.style.display = "flex";
    noImage.style.alignItems = "center";
    noImage.style.justifyContent = "center";
    noImage.style.fontSize = "11px";
  });

  grid.querySelectorAll(".product-info").forEach(info => {
    info.style.width = "100%";
    info.style.boxSizing = "border-box";
    info.style.padding = "8px 5px 4px";
    info.style.flex = "1 1 auto";
    info.style.minHeight = "0";
    info.style.display = "flex";
    info.style.flexDirection = "column";
    info.style.overflow = "hidden";
  });

  grid.querySelectorAll(".product-info h3").forEach(name => {
    name.style.color = s.name_color;
    name.style.fontSize = s.name_font_size + "px";
    name.style.lineHeight = "1.4";
    name.style.margin = "0 0 5px";
    name.style.padding = "0";
    name.style.display = "-webkit-box";
    name.style.webkitBoxOrient = "vertical";
    name.style.webkitLineClamp = "2";
    name.style.overflow = "hidden";
    name.style.wordBreak = "break-word";

    name.style.transform =
      `translate(${s.name_x}px,${s.name_y}px)`;
  });

  grid.querySelectorAll(".product-price-area").forEach(area => {
    area.style.display = "flex";
    area.style.flexWrap = "wrap";
    area.style.alignItems = "center";
    area.style.gap = "5px";
    area.style.margin = "3px 0 5px";
  });

  grid.querySelectorAll(".product-current-price").forEach(price => {
    price.style.color = s.price_color;
    price.style.fontSize = s.price_font_size + "px";
    price.style.fontWeight = "700";
    price.style.lineHeight = "1.3";

    price.style.transform =
      `translate(${s.price_x}px,${s.price_y}px)`;
  });

  grid.querySelectorAll(".product-old-price").forEach(price => {
    price.style.color = s.old_price_color;
    price.style.fontSize = s.old_price_font_size + "px";
    price.style.textDecoration = "line-through";
    price.style.lineHeight = "1.2";

    price.style.transform =
      `translate(${s.old_price_x}px,${s.old_price_y}px)`;
  });

  grid.querySelectorAll(".product-discount").forEach(discount => {
    discount.style.color = s.price_color;
    discount.style.fontSize = "10px";
    discount.style.lineHeight = "1.2";
  });

  grid.querySelectorAll(".product-actions").forEach(actions => {
    actions.style.setProperty(
      "gap",
      s.button_gap + "px",
      "important"
    );

    actions.style.setProperty(
      "flex-direction",
      s.button_layout,
      "important"
    );

    actions.style.display =
      (!s.show_add_button && !s.show_buy_button)
        ? "none"
        : "flex";

    actions.style.marginTop = "auto";
    actions.style.flexShrink = "0";
    actions.style.width = "100%";
    actions.style.paddingTop = "5px";
    actions.style.boxSizing = "border-box";
  });

  grid.querySelectorAll(".add-cart-btn").forEach(button => {
    button.style.setProperty(
      "display",
      s.show_add_button ? "block" : "none",
      "important"
    );

    button.style.backgroundColor = s.add_bg;
    button.style.color = s.add_text;
    button.style.fontSize = s.add_font_size + "px";
    button.style.flex = "1 1 0";
    button.style.minWidth = "0";
    button.style.width = "50%";
    button.style.padding = "5px 2px";
    button.style.border = "none";
    button.style.borderRadius = "6px";
    button.style.whiteSpace = "normal";
    button.style.lineHeight = "1.3";
    button.style.cursor = "pointer";

    button.style.transform =
      `translate(${s.add_x}px,${s.add_y}px)`;
  });

  grid.querySelectorAll(".buy-now-btn").forEach(button => {
    button.style.setProperty(
      "display",
      s.show_buy_button ? "block" : "none",
      "important"
    );

    button.style.backgroundColor = s.buy_bg;
    button.style.color = s.buy_text;
    button.style.fontSize = s.buy_font_size + "px";
    button.style.flex = "1 1 0";
    button.style.minWidth = "0";
    button.style.width = "50%";
    button.style.padding = "5px 2px";
    button.style.border = "none";
    button.style.borderRadius = "6px";
    button.style.whiteSpace = "normal";
    button.style.lineHeight = "1.3";
    button.style.cursor = "pointer";

    button.style.transform =
      `translate(${s.buy_x}px,${s.buy_y}px)`;
  });
}

/* =========================================
   SMART SEARCH
========================================= */

function matchesProductName(productName, query) {
  const name = normalizeSearchText(productName);
  const search = normalizeSearchText(query);

  if (!search) return true;

  if (name.includes(search)) return true;

  const searchWords = search.split(" ");
  const nameWords = name.split(" ");

  return searchWords.every(searchWord =>
    nameWords.some(nameWord =>
      nameWord.startsWith(searchWord)
    )
  );
}

/* =========================================
   RENDER PRODUCTS
========================================= */

function renderProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  const shown = products.filter(product => {
    const matchesCategory =
      selectedCategory === "all" ||
      product.category_name === selectedCategory;

    const matchesSearch = matchesProductName(
      product.name,
      searchText
    );

    return matchesCategory && matchesSearch;
  });

  if (!shown.length) {
    grid.textContent =
      "দুঃখিত, কোনো পণ্য পাওয়া যায়নি।";
    return;
  }

  grid.innerHTML = shown.map(product => {
    const imageUrl = safe(product.display_image);

    const oldPrice = Number(product.old_price || 0);
    const currentPrice = Number(product.price || 0);

    const hasDiscount =
      oldPrice > currentPrice && currentPrice >= 0;

    const discount = hasDiscount
      ? oldPrice - currentPrice
      : 0;

    return `
      <article
        class="product-card"
        data-product-detail="${esc(product.id)}">

        <div class="product-image">

          ${
            imageUrl
              ? `
                <img
                  src="${esc(imageUrl)}"
                  alt="${esc(product.name)}"
                  loading="lazy">
              `
              : `
                <div class="no-image">
                  ছবি পাওয়া যায়নি
                </div>
              `
          }

        </div>

        <div class="product-info">

          <h3>${esc(product.name)}</h3>

          <div class="product-price-area">

            ${
              hasDiscount
                ? `
                  <span class="product-old-price">
                    ${money(oldPrice)}
                  </span>
                `
                : ""
            }

            <span class="product-current-price">
              ${money(currentPrice)}
            </span>

          </div>

          ${
            hasDiscount
              ? `
                <span class="product-discount">
                  ${money(discount)} ছাড়
                </span>
              `
              : ""
          }

          <div class="product-actions">

            <button
              type="button"
              class="add-cart-btn"
              data-id="${esc(product.id)}">

              কার্টে যোগ

            </button>

            <button
              type="button"
              class="buy-now-btn"
              data-id="${esc(product.id)}">

              অর্ডার করুন

            </button>

          </div>

        </div>

      </article>
    `;
  }).join("");

  applyProductCardStyles(grid);

  /* PRODUCT DETAIL CLICK */

  grid.querySelectorAll(".product-card").forEach(card => {
    card.addEventListener("click", event => {
      if (event.target.closest(".product-actions")) return;

      const product = products.find(
        item => String(item.id) === card.dataset.productDetail
      );

      if (product) {
        openProductDetail(product);
      }
    });
  });

  /* PRODUCT BUTTON CLICK */

  grid.querySelectorAll(".product-actions button").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      const product = products.find(
        item => String(item.id) === button.dataset.id
      );

      if (product) {
        addCart(product, button.classList.contains("buy-now-btn"));
      }
    });
  });
}

/* =========================================
   LIVE SEARCH
========================================= */

const productSearchInput = $("productSearch");

productSearchInput?.addEventListener("input", () => {
  searchText = normalizeSearchText(
    productSearchInput.value
  );

  selectedCategory = "all";

  renderFilters();
  renderProducts();
});

$("headerSearchForm")?.addEventListener("submit", event => {
  event.preventDefault();

  searchText = normalizeSearchText(
    productSearchInput?.value || ""
  );

  selectedCategory = "all";

  renderFilters();
  renderProducts();
});

/* =========================================
   RESPONSIVE PRODUCT GRID
========================================= */

window.addEventListener("resize", () => {
  const grid = $("productGrid");

  if (grid && products.length) {
    applyProductCardStyles(grid);
  }
});

/* =========================================
   START WEBSITE
========================================= */

renderCart();

Promise.all([
  loadWebsiteColors(),
  loadProductBoxDesign(),
  loadHeaderSettings(),
  loadBanners(),
  loadProducts()
]).catch(error => {
  console.error("Website startup error:", error);

  if ($("productGrid")) {
    $("productGrid").textContent =
      "ওয়েবসাইট লোড করতে সমস্যা হয়েছে।";
  }
});
