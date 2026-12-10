const cfg = window.HEALTHY_LIFE_CONFIG || {};
const $ = id => document.getElementById(id);
const KEY = "healthy_life_cart_v1";

if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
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

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const safe = url => {
  try {
    const parsed = new URL(url, location.origin);
    return /^https?:$/.test(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
};

const money = number =>
  "৳ " + Number(number || 0).toLocaleString("en-BD");


/* CART */

let cart = [];

try {
  cart = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch {
  cart = [];
}

function saveCart() {
  localStorage.setItem(KEY, JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const count = cart.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = count;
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
        <p>${money(product.price)} × ${Number(product.quantity)}</p>
      </div>

      <div class="cart-item-actions">
        <button type="button" data-act="minus" data-id="${esc(product.id)}">−</button>
        <span>${Number(product.quantity)}</span>
        <button type="button" data-act="plus" data-id="${esc(product.id)}">+</button>
        <button type="button" data-act="remove" data-id="${esc(product.id)}">মুছুন</button>
      </div>
    </div>
  `).join("");

  const total = cart.reduce(
    (sum, product) =>
      sum + Number(product.price) * Number(product.quantity),
    0
  );

  if ($("cartTotal")) {
    $("cartTotal").textContent = money(total);
  }

  $("cartCheckout")?.classList.remove("disabled");
}

function openCart() {
  $("cartDrawer")?.classList.add("open");
  $("cartBackdrop")?.classList.add("open");
}

function closeCart() {
  $("cartDrawer")?.classList.remove("open");
  $("cartBackdrop")?.classList.remove("open");
}

function addCart(product, buyNow = false) {
  const existing = cart.find(
    item => String(item.id) === String(product.id)
  );

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image: product.display_image,
      quantity: 1
    });
  }

  saveCart();

  if (buyNow) {
    location.href = "checkout.html";
  } else {
    openCart();
  }
}

$("openCart")?.addEventListener("click", openCart);
$("closeCart")?.addEventListener("click", closeCart);
$("cartBackdrop")?.addEventListener("click", closeCart);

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
    product.quantity = Math.max(1, product.quantity - 1);
  }

  if (button.dataset.act === "remove") {
    cart = cart.filter(
      item => String(item.id) !== button.dataset.id
    );
  }

  saveCart();
});


/* WEBSITE COLOR SETTINGS */

const websiteColorDefaults = {
  publicBackground: "#FFFDF7",
  publicText: "#493A2B"
};

function validWebsiteColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(String(value || ""))
    ? value
    : fallback;
}

async function loadWebsiteColors() {
  try {
    const { data, error } = await db
      .from("website_color_settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    const saved = data?.settings || {};

    const settings = {
      ...websiteColorDefaults,
      ...saved
    };

    applyWebsiteColors(settings);
  } catch (error) {
    console.error("Website color settings error:", error);
  }
}

function applyWebsiteColors(settings) {
  const background = validWebsiteColor(
    settings.publicBackground,
    websiteColorDefaults.publicBackground
  );

  const text = validWebsiteColor(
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


/* PRODUCT BOX DESIGN */

const productBoxDefaults = {
  box_border: "#E9DFD2",
  add_bg: "#795438",
  buy_bg: "#37835C",
  button_text: "#FFFFFF",

  box_width: 300,
  box_height: 0,
  border_width: 2,

  add_text: "#FFFFFF",
  buy_text: "#FFFFFF",

  button_gap: 6,
  button_layout: "row"
};

let currentProductBoxSettings = {
  ...productBoxDefaults
};

function validProductColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(String(value || ""))
    ? value
    : fallback;
}

function validNumber(value, fallback, min, max) {
  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.min(max, Math.max(min, number));
}

function normalizeProductBoxSettings(settings = {}) {
  return {
    box_border: validProductColor(
      settings.box_border,
      productBoxDefaults.box_border
    ),

    add_bg: validProductColor(
      settings.add_bg,
      productBoxDefaults.add_bg
    ),

    buy_bg: validProductColor(
      settings.buy_bg,
      productBoxDefaults.buy_bg
    ),

    button_text: validProductColor(
      settings.button_text,
      productBoxDefaults.button_text
    ),

    box_width: validNumber(
      settings.box_width,
      productBoxDefaults.box_width,
      180,
      600
    ),

    box_height: validNumber(
      settings.box_height,
      productBoxDefaults.box_height,
      0,
      1000
    ),

    border_width: validNumber(
      settings.border_width,
      productBoxDefaults.border_width,
      0,
      15
    ),

    add_text: validProductColor(
      settings.add_text,
      settings.button_text || productBoxDefaults.add_text
    ),

    buy_text: validProductColor(
      settings.buy_text,
      settings.button_text || productBoxDefaults.buy_text
    ),

    button_gap: validNumber(
      settings.button_gap,
      productBoxDefaults.button_gap,
      0,
      40
    ),

    button_layout:
      settings.button_layout === "column" ? "column" : "row"
  };
}

function applyProductBoxDesign(settings = {}) {
  const s = normalizeProductBoxSettings(settings);

  currentProductBoxSettings = s;

  const root = document.documentElement;

  root.style.setProperty("--product-box-border", s.box_border);
  root.style.setProperty("--product-add-bg", s.add_bg);
  root.style.setProperty("--product-buy-bg", s.buy_bg);
  root.style.setProperty("--product-button-text", s.button_text);

  root.style.setProperty("--product-box-width", s.box_width + "px");
  root.style.setProperty("--product-box-height", s.box_height + "px");
  root.style.setProperty("--product-box-border-width", s.border_width + "px");

  root.style.setProperty("--product-add-text", s.add_text);
  root.style.setProperty("--product-buy-text", s.buy_text);

  root.style.setProperty("--product-button-gap", s.button_gap + "px");
  root.style.setProperty("--product-button-layout", s.button_layout);

  console.log("Product box design applied:", s);
}

async function loadProductBoxDesign() {
  try {
    const { data, error } = await db
      .from("settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    const allSettings =
      data?.settings &&
      typeof data.settings === "object" &&
      !Array.isArray(data.settings)
        ? data.settings
        : {};

    const saved =
      allSettings.product_box_design &&
      typeof allSettings.product_box_design === "object"
        ? allSettings.product_box_design
        : {};

    applyProductBoxDesign(saved);
  } catch (error) {
    console.error("Product box design loading error:", error);
    applyProductBoxDesign(productBoxDefaults);
  }
}


/* HEADER SETTINGS */

const headerDefaults = {
  background: "#E8D5BC",
  height: 64,
  logo_size: 54,
  logo_x: 0,
  logo_y: 0,
  site_name: "হেলদি লাইফ",
  name_size: 27,
  name_color: "#49301D",
  name_x: 0,
  name_y: 0,
  logo_url: "20261203_113550.png"
};

async function loadHeaderSettings() {
  try {
    const { data, error } = await db
      .from("header_settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("Header settings error:", error.message);
      return;
    }

    const saved = data?.settings || {};

    const settings = {
      ...headerDefaults,
      ...saved,
      site_name: saved.site_name || saved.siteName ||
        headerDefaults.site_name,
      logo_url: saved.logo_url || saved.logo ||
        headerDefaults.logo_url
    };

    applyHeaderSettings(settings);
  } catch (error) {
    console.error("Header settings could not load:", error);
  }
}

function applyHeaderSettings(settings) {
  const header = document.querySelector(".site-header");
  if (!header) return;

  header.style.backgroundColor = settings.background;
  header.style.height = Number(settings.height || 64) + "px";
  header.style.minHeight = Number(settings.height || 64) + "px";

  const logo = document.querySelector(".brand-logo");

  if (logo) {
    const size = Number(settings.logo_size || 54);

    logo.style.width = size + "px";
    logo.style.height = size + "px";
    logo.style.objectFit = "contain";

    logo.style.transform =
      `translate(${Number(settings.logo_x || 0)}px,` +
      `${Number(settings.logo_y || 0)}px)`;

    const logoUrl = safe(settings.logo_url || settings.logo);

    if (logoUrl) {
      logo.src = logoUrl;
    }
  }

  const name =
    document.querySelector(".brand-text strong") ||
    document.querySelector(".brand strong");

  if (name) {
    name.textContent =
      settings.site_name || settings.siteName || "হেলদি লাইফ";

    name.style.fontSize =
      Number(settings.name_size || 27) + "px";

    name.style.color =
      settings.name_color || "#49301D";

    name.style.transform =
      `translate(${Number(settings.name_x || 0)}px,` +
      `${Number(settings.name_y || 0)}px)`;
  }
}


/* MULTIPLE BANNER SLIDER */

function addBannerStyles() {
  if ($("healthyBannerSliderStyle")) return;

  const style = document.createElement("style");
  style.id = "healthyBannerSliderStyle";

  style.textContent = `
    #bannerSection.has-banners {
      display: block !important;
      width: 100%;
    }

    #bannerSection[hidden] {
      display: none !important;
    }

    .healthy-banner-box {
      position: relative;
      width: 100%;
      max-width: 1200px;
      aspect-ratio: 16 / 7;
      margin: 0 auto;
      overflow: hidden;
      border-radius: 12px;
      background: #f1eee8;
      cursor: pointer;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
    }

    .healthy-banner-slides {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    .healthy-banner-slide {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      transform: translateX(100%);
      opacity: 0;
      visibility: hidden;
      z-index: 0;
      transition:
        transform 700ms cubic-bezier(.22,.61,.36,1),
        opacity 700ms ease,
        visibility 700ms ease;
    }

    .healthy-banner-slide.active {
      transform: translateX(0);
      opacity: 1;
      visibility: visible;
      z-index: 2;
    }

    .healthy-banner-slide.leaving {
      transform: translateX(-100%);
      opacity: 0;
      visibility: visible;
      z-index: 1;
    }

    .healthy-banner-slide img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      pointer-events: none;
      -webkit-user-drag: none;
    }

    .healthy-banner-arrow {
      display: none !important;
    }

    .healthy-banner-dots {
      position: absolute;
      bottom: 10px;
      left: 0;
      right: 0;
      z-index: 6;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 7px;
      pointer-events: none;
    }

    .healthy-banner-dot {
      width: 5px;
      height: 5px;
      min-width: 5px;
      min-height: 5px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: rgba(255,255,255,.8);
      cursor: pointer;
      pointer-events: auto;
    }

    .healthy-banner-dot.active {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #795438;
    }

    @media (max-width: 600px) {
      .healthy-banner-box {
        aspect-ratio: 16 / 9;
        border-radius: 8px;
      }

      .healthy-banner-dots {
        bottom: 8px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .healthy-banner-slide {
        transition-duration: 200ms;
      }
    }
  `;

  document.head.appendChild(style);
}


/* BANNER CATEGORY NAVIGATION */

function openBannerCategory(banner) {
  const categoryId = banner?.category_id;

  if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
    const categoryName = categoryNamesById[String(categoryId)];

    if (categoryName) {
      selectedCategory = categoryName;
      searchText = "";

      if ($("productSearch")) {
        $("productSearch").value = "";
      }

      renderFilters();
      renderProducts();

      const target = $("products") || $("productGrid");

      target?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      return;
    }
  }

  const target = $("products") || $("productGrid");

  target?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}


/* LOAD BANNERS */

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

    if (section._bannerTimer) {
      clearInterval(section._bannerTimer);
      section._bannerTimer = null;
    }

    let currentIndex = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let suppressBannerClick = false;

    section.innerHTML = `
      <div class="healthy-banner-box">
        <div class="healthy-banner-slides">
          ${banners.map((banner, index) => `
            <div class="healthy-banner-slide ${index === 0 ? "active" : ""}">
              <img
                src="${esc(banner.imageUrl)}"
                alt="${esc(banner.title || "হেলদি লাইফ ব্যানার")}"
                ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}
                draggable="false"
              >
            </div>
          `).join("")}
        </div>

        ${
          banners.length > 1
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

    const slides = section.querySelectorAll(
      ".healthy-banner-slide"
    );

    const dots = section.querySelectorAll(
      ".healthy-banner-dot"
    );

    function showBanner(index) {
      if (banners.length <= 1) return;

      const nextIndex = (index + banners.length) % banners.length;

      if (nextIndex === currentIndex) return;

      const oldSlide = slides[currentIndex];
      const nextSlide = slides[nextIndex];

      oldSlide.classList.remove("active");
      oldSlide.classList.add("leaving");

      nextSlide.classList.add("active");

      currentIndex = nextIndex;

      dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === currentIndex);
      });

      setTimeout(() => {
        oldSlide.classList.remove("leaving");
      }, 750);
    }

    dots.forEach(dot => {
      dot.addEventListener("click", event => {
        event.stopPropagation();

        showBanner(
          Number(dot.dataset.bannerIndex)
        );
      });
    });

    box.addEventListener("touchstart", event => {
      const touch = event.changedTouches[0];

      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    }, { passive: true });

    box.addEventListener("touchend", event => {
      const touch = event.changedTouches[0];

      const differenceX = touch.clientX - touchStartX;
      const differenceY = touch.clientY - touchStartY;

      if (
        Math.abs(differenceX) > 45 &&
        Math.abs(differenceX) > Math.abs(differenceY)
      ) {
        suppressBannerClick = true;

        if (differenceX < 0) {
          showBanner(currentIndex + 1);
        } else {
          showBanner(currentIndex - 1);
        }

        setTimeout(() => {
          suppressBannerClick = false;
        }, 500);
      }
    }, { passive: true });

    box.addEventListener("click", event => {
      if (event.target.closest(".healthy-banner-dot")) {
        return;
      }

      if (suppressBannerClick) {
        suppressBannerClick = false;
        return;
      }

      openBannerCategory(banners[currentIndex]);
    });

    function startBannerTimer() {
      if (banners.length <= 1) return;

      if (section._bannerTimer) {
        clearInterval(section._bannerTimer);
      }

      section._bannerTimer = setInterval(() => {
        showBanner(currentIndex + 1);
      }, 10000);
    }

    function stopBannerTimer() {
      if (section._bannerTimer) {
        clearInterval(section._bannerTimer);
        section._bannerTimer = null;
      }
    }

    box.addEventListener("mouseenter", stopBannerTimer);
    box.addEventListener("mouseleave", startBannerTimer);

    startBannerTimer();

    console.log("Banners loaded:", banners.length);

  } catch (error) {
    console.error("Banner loading error:", error);
  }
}


/* PRODUCT IMAGE HELPERS */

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


/* PRODUCT DETAIL MODAL STYLES */

function addProductDetailStyles() {
  if ($("healthyProductDetailStyle")) return;

  const style = document.createElement("style");
  style.id = "healthyProductDetailStyle";

  style.textContent = `
    .product-card {
      cursor: pointer;
    }

    .product-card .product-actions {
      cursor: default;
    }

    .product-card .product-image img {
      transition: transform .3s ease;
    }

    .product-card:hover .product-image img {
      transform: scale(1.035);
    }

    .product-detail-hint {
      display: block;
      margin-top: 7px;
      font-size: 12px;
      color: #795438;
      text-align: center;
    }

    .product-price-area {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin: 8px 0;
    }

    .product-old-price {
      color: #d62828 !important;
      text-decoration: line-through;
      font-size: 14px;
      font-weight: 500;
    }

    .product-current-price {
      color: #37835c !important;
      font-size: 19px;
      font-weight: 700;
    }

    .product-discount {
      display: inline-block;
      background: #fff0ed;
      color: #d62828 !important;
      padding: 4px 8px;
      border-radius: 5px;
      font-size: 12px;
      font-weight: 700;
    }

    .healthy-product-modal {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 15px;
      background: rgba(0,0,0,.65);
      overflow-y: auto;
    }

    .healthy-product-modal.open {
      display: flex;
    }

    .healthy-product-modal-box {
      position: relative;
      width: 100%;
      max-width: 850px;
      max-height: 92vh;
      overflow-y: auto;
      background: #fffdf8;
      color: #493a2b;
      border-radius: 14px;
      padding: 22px;
      box-shadow: 0 12px 45px rgba(0,0,0,.25);
    }

    .healthy-product-close {
      position: sticky;
      top: 0;
      float: right;
      z-index: 5;
      width: 36px;
      height: 36px;
      border: 0;
      border-radius: 50%;
      background: #795438;
      color: white;
      font-size: 24px;
      line-height: 1;
      cursor: pointer;
    }

    .healthy-product-detail-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 25px;
      clear: both;
    }

    .healthy-product-main-image {
      width: 100%;
      aspect-ratio: 1 / 1;
      object-fit: contain;
      background: #f5f0e7;
      border-radius: 10px;
    }

    .healthy-product-thumbnails {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }

    .healthy-product-thumb {
      width: 65px;
      height: 65px;
      padding: 3px;
      border: 2px solid #e9dfd2;
      border-radius: 7px;
      background: white;
      cursor: pointer;
    }

    .healthy-product-thumb.active {
      border-color: #795438;
    }

    .healthy-product-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 4px;
    }

    .healthy-product-detail-info h2 {
      margin: 5px 0 12px;
      font-size: 25px;
      color: #493a2b;
    }

    .healthy-product-description {
      margin-top: 18px;
      line-height: 1.8;
      white-space: pre-line;
      color: #493a2b;
      overflow-wrap: anywhere;
    }

    .healthy-product-category {
      display: inline-block;
      padding: 5px 10px;
      margin-bottom: 10px;
      border-radius: 20px;
      background: #f1e6d6;
      color: #795438;
      font-size: 12px;
    }

    .healthy-product-modal-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }

    .healthy-product-modal-actions button {
      flex: 1;
      min-width: 120px;
      padding: 11px;
      border: 0;
      border-radius: 7px;
      color: white;
      font-weight: 600;
      cursor: pointer;
    }

    .healthy-modal-add {
      background: #795438;
    }

    .healthy-modal-buy {
      background: #37835c;
    }

    @media (max-width: 650px) {
      .healthy-product-modal {
        padding: 8px;
        align-items: flex-start;
      }

      .healthy-product-modal-box {
        max-height: 96vh;
        padding: 14px;
        margin: auto 0;
      }

      .healthy-product-detail-layout {
        grid-template-columns: 1fr;
        gap: 18px;
      }

      .healthy-product-main-image {
        max-height: 320px;
      }

      .healthy-product-detail-info h2 {
        font-size: 21px;
      }

      .healthy-product-thumb {
        width: 55px;
        height: 55px;
      }
    }
  `;

  document.head.appendChild(style);
}


/* CREATE PRODUCT DETAIL MODAL */

function createProductDetailModal() {
  if ($("healthyProductModal")) return;

  const modal = document.createElement("div");

  modal.id = "healthyProductModal";
  modal.className = "healthy-product-modal";

  modal.innerHTML = `
    <div class="healthy-product-modal-box" role="dialog" aria-modal="true">
      <button
        type="button"
        class="healthy-product-close"
        aria-label="বন্ধ করুন">×</button>

      <div id="healthyProductModalContent"></div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener("click", event => {
    if (
      event.target === modal ||
      event.target.closest(".healthy-product-close")
    ) {
      closeProductDetail();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeProductDetail();
    }
  });
}

function closeProductDetail() {
  $("healthyProductModal")?.classList.remove("open");
  document.body.style.overflow = "";
}


/* OPEN PRODUCT DETAILS */

function openProductDetail(product) {
  addProductDetailStyles();
  createProductDetailModal();

  const modal = $("healthyProductModal");
  const content = $("healthyProductModalContent");

  if (!modal || !content) return;

  const images = getProductImages(product);
  const oldPrice = Number(product.old_price || 0);
  const currentPrice = Number(product.price || 0);

  const hasDiscount =
    oldPrice > currentPrice && currentPrice >= 0;

  const discount = hasDiscount
    ? oldPrice - currentPrice
    : 0;

  const mainImage = images.mainImage;

  content.innerHTML = `
    <div class="healthy-product-detail-layout">

      <div class="healthy-product-gallery">

        ${
          mainImage
            ? `
              <img
                id="healthyProductMainImage"
                class="healthy-product-main-image"
                src="${esc(mainImage)}"
                alt="${esc(product.name)}">
            `
            : `
              <div class="healthy-product-main-image no-image">
                ছবি পাওয়া যায়নি
              </div>
            `
        }

        <div class="healthy-product-thumbnails">
          ${images.allImages.map((image, index) => `
            <button
              type="button"
              class="healthy-product-thumb ${index === 0 ? "active" : ""}"
              data-product-image="${esc(image)}">
              <img src="${esc(image)}" alt="পণ্যের ছবি ${index + 1}">
            </button>
          `).join("")}
        </div>

      </div>

      <div class="healthy-product-detail-info">

        <span class="healthy-product-category">
          ${esc(product.category_name || "অন্যান্য")}
        </span>

        <h2>${esc(product.name)}</h2>

        <div class="product-price-area">

          ${
            hasDiscount
              ? `<span class="product-old-price">${money(oldPrice)}</span>`
              : ""
          }

          <span class="product-current-price">
            ${money(currentPrice)}
          </span>

        </div>

        ${
          hasDiscount
            ? `<span class="product-discount">
                ${money(discount)} ছাড়
              </span>`
            : ""
        }

        <div class="healthy-product-description">
          ${
            product.description
              ? esc(product.description)
              : "এই পণ্যের বিস্তারিত বিবরণ দেওয়া হয়নি।"
          }
        </div>

        <div class="healthy-product-modal-actions">

          <button
            type="button"
            class="healthy-modal-add"
            data-modal-action="cart"
            data-id="${esc(product.id)}">
            Add to Cart
          </button>

          <button
            type="button"
            class="healthy-modal-buy"
            data-modal-action="buy"
            data-id="${esc(product.id)}">
            Order Now
          </button>

        </div>

      </div>

    </div>
  `;

  content.querySelectorAll("[data-product-image]").forEach(button => {
    button.addEventListener("click", () => {
      const main = $("healthyProductMainImage");

      if (main) {
        main.src = button.dataset.productImage;
      }

      content.querySelectorAll(".healthy-product-thumb").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
    });
  });

  content.querySelectorAll("[data-modal-action]").forEach(button => {
    button.addEventListener("click", () => {
      const selectedProduct = products.find(
        item => String(item.id) === button.dataset.id
      );

      if (!selectedProduct) return;

      const buyNow = button.dataset.modalAction === "buy";

      closeProductDetail();
      addCart(selectedProduct, buyNow);
    });
  });

  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}


/* LOAD PRODUCTS */

async function loadProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  grid.textContent = "পণ্য লোড হচ্ছে...";

  try {
    const [categoryResult, productResult] = await Promise.all([
      db.from("categories").select("*").order("sort"),

      db.from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
    ]);

    if (categoryResult.error) throw categoryResult.error;
    if (productResult.error) throw productResult.error;

    const categoryMap = {};

    categoryNamesById = {};

    (categoryResult.data || []).forEach(category => {
      const categoryName =
        category.name_bn || category.name_en || "অন্যান্য";

      categoryMap[String(category.id)] = categoryName;

      categoryNamesById[String(category.id)] = categoryName;
    });

    products = (productResult.data || []).map(product => {
      const imageData = getProductImages(product);

      return {
        ...product,

        category_name:
          categoryMap[String(product.category_id)] || "অন্যান্য",

        display_image:
          imageData.mainImage,

        detail_images:
          imageData.detailImages
      };
    });

    renderFilters();
    renderProducts();

  } catch (error) {
    console.error("Product loading error:", error);
    grid.textContent = "পণ্য লোড হয়নি: " + error.message;
  }
}

function renderFilters() {
  const box = $("categoryFilters");
  if (!box) return;

  const categories = [
    ...new Set(products.map(product => product.category_name))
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

function applyProductCardStyles(grid) {
  const s = currentProductBoxSettings;

  grid.querySelectorAll(".product-card").forEach(card => {
    card.style.borderColor = s.box_border;
    card.style.borderWidth = s.border_width + "px";
    card.style.borderStyle = "solid";

    card.style.maxWidth = s.box_width + "px";

    if (s.box_height > 0) {
      card.style.minHeight = s.box_height + "px";
    } else {
      card.style.minHeight = "";
    }
  });

  grid.querySelectorAll(".product-actions").forEach(actions => {
    actions.style.gap = s.button_gap + "px";
    actions.style.flexDirection = s.button_layout;
  });

  grid.querySelectorAll(".add-cart-btn").forEach(button => {
    button.style.backgroundColor = s.add_bg;
    button.style.color = s.add_text;
  });

  grid.querySelectorAll(".buy-now-btn").forEach(button => {
    button.style.backgroundColor = s.buy_bg;
    button.style.color = s.buy_text;
  });
}

function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  const shown = products.filter(product => {
    const matchesCategory =
      selectedCategory === "all" ||
      product.category_name === selectedCategory;

    const matchesSearch =
      !searchText ||
      String(product.name || "")
        .toLowerCase()
        .includes(searchText);

    return matchesCategory && matchesSearch;
  });

  if (!shown.length) {
    grid.textContent = "দুঃখিত, কোনো পণ্য পাওয়া যায়নি।";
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
              ? `<img src="${esc(imageUrl)}"
                   alt="${esc(product.name)}"
                   loading="lazy">`
              : `<div class="no-image">ছবি পাওয়া যায়নি</div>`
          }
        </div>

        <div class="product-info">

          <h3>${esc(product.name)}</h3>

          <div class="product-price-area">

            ${
              hasDiscount
                ? `<span class="product-old-price">
                    ${money(oldPrice)}
                  </span>`
                : ""
            }

            <span class="product-current-price">
              ${money(currentPrice)}
            </span>

          </div>

          ${
            hasDiscount
              ? `<span class="product-discount">
                  ${money(discount)} ছাড়
                </span>`
              : ""
          }

          <span class="product-detail-hint">
            বিস্তারিত দেখতে ক্লিক করুন
          </span>

          <div class="product-actions">

            <button
              type="button"
              class="add-cart-btn"
              data-id="${esc(product.id)}"
              data-buy="0">
              Add to Cart
            </button>

            <button
              type="button"
              class="buy-now-btn"
              data-id="${esc(product.id)}"
              data-buy="1">
              Order Now
            </button>

          </div>

        </div>

      </article>
    `;
  }).join("");

  applyProductCardStyles(grid);

  grid.querySelectorAll(".product-card").forEach(card => {
    card.addEventListener("click", event => {

      if (event.target.closest(".product-actions")) {
        return;
      }

      const product = products.find(
        item => String(item.id) === card.dataset.productDetail
      );

      if (product) {
        openProductDetail(product);
      }
    });
  });

  grid.querySelectorAll(".product-actions button").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();

      const product = products.find(
        item => String(item.id) === button.dataset.id
      );

      if (product) {
        addCart(product, button.dataset.buy === "1");
      }
    });
  });
}


/* SEARCH */

$("headerSearchForm")?.addEventListener("submit", event => {
  event.preventDefault();

  searchText = ($("productSearch")?.value || "")
    .trim()
    .toLowerCase();

  selectedCategory = "all";

  renderFilters();
  renderProducts();

  $("products")?.scrollIntoView({
    behavior: "smooth"
  });
});

$("clearSearch")?.addEventListener("click", () => {
  if ($("productSearch")) {
    $("productSearch").value = "";
  }

  searchText = "";
  renderProducts();
});


/* START */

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
