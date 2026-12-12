/* =================================
   HEALTHY LIFE - APP.JS
================================= */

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


/* =================================
   CART
================================= */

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


/* =================================
   WEBSITE COLOR SETTINGS
================================= */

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


/* =================================
   PRODUCT BOX DESIGN SETTINGS
================================= */

const productBoxDefaults = {
  box_border: "#E9DFD2",
  add_bg: "#795438",
  buy_bg: "#37835C",
  button_text: "#FFFFFF",
  add_text: "#FFFFFF",
  buy_text: "#FFFFFF",
  box_width: 300,
  box_height: 0,
  border_width: 2,
  button_gap: 6,
  button_layout: "row",
  show_add_button: true,
  show_buy_button: true,
  add_font_size: 12,
  buy_font_size: 12,
  add_x: 0,
  add_y: 0,
  buy_x: 0,
  buy_y: 0,
  name_color: "#493A2B",
  name_font_size: 15,
  name_x: 0,
  name_y: 0,
  price_color: "#795438",
  price_font_size: 17,
  price_x: 0,
  price_y: 0,
  old_price_color: "#999999",
  old_price_font_size: 13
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

function validBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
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

    add_text: validProductColor(
      settings.add_text,
      settings.button_text || productBoxDefaults.add_text
    ),

    buy_text: validProductColor(
      settings.buy_text,
      settings.button_text || productBoxDefaults.buy_text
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

    button_gap: validNumber(
      settings.button_gap,
      productBoxDefaults.button_gap,
      0,
      40
    ),

    button_layout:
      settings.button_layout === "column" ? "column" : "row",

    show_add_button: validBoolean(
      settings.show_add_button,
      productBoxDefaults.show_add_button
    ),

    show_buy_button: validBoolean(
      settings.show_buy_button,
      productBoxDefaults.show_buy_button
    ),

    add_font_size: validNumber(
      settings.add_font_size,
      productBoxDefaults.add_font_size,
      8,
      40
    ),

    buy_font_size: validNumber(
      settings.buy_font_size,
      productBoxDefaults.buy_font_size,
      8,
      40
    ),

    add_x: validNumber(settings.add_x, 0, -100, 100),
    add_y: validNumber(settings.add_y, 0, -100, 100),

    buy_x: validNumber(settings.buy_x, 0, -100, 100),
    buy_y: validNumber(settings.buy_y, 0, -100, 100),

    name_color: validProductColor(
      settings.name_color,
      productBoxDefaults.name_color
    ),

    name_font_size: validNumber(
      settings.name_font_size,
      productBoxDefaults.name_font_size,
      8,
      40
    ),

    name_x: validNumber(settings.name_x, 0, -100, 100),
    name_y: validNumber(settings.name_y, 0, -100, 100),

    price_color: validProductColor(
      settings.price_color,
      productBoxDefaults.price_color
    ),

    price_font_size: validNumber(
      settings.price_font_size,
      productBoxDefaults.price_font_size,
      8,
      45
    ),

    price_x: validNumber(settings.price_x, 0, -100, 100),
    price_y: validNumber(settings.price_y, 0, -100, 100),

    old_price_color: validProductColor(
      settings.old_price_color,
      productBoxDefaults.old_price_color
    ),

    old_price_font_size: validNumber(
      settings.old_price_font_size,
      productBoxDefaults.old_price_font_size,
      8,
      40
    )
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

  root.style.setProperty(
    "--product-box-border-width",
    s.border_width + "px"
  );

  root.style.setProperty("--product-add-text", s.add_text);
  root.style.setProperty("--product-buy-text", s.buy_text);
  root.style.setProperty("--product-button-gap", s.button_gap + "px");
  root.style.setProperty("--product-button-layout", s.button_layout);

  root.style.setProperty("--product-name-color", s.name_color);
  root.style.setProperty("--product-name-size", s.name_font_size + "px");

  root.style.setProperty("--product-price-color", s.price_color);
  root.style.setProperty("--product-price-size", s.price_font_size + "px");

  root.style.setProperty("--product-old-price-color", s.old_price_color);

  root.style.setProperty(
    "--product-old-price-size",
    s.old_price_font_size + "px"
  );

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


/* =================================
   HEADER SETTINGS
================================= */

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


/* =================================
   AUTOMATIC + SWIPE BANNER
   10 SECOND AUTO SLIDE
   LIGHT SLIDE EFFECT
================================= */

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
      cursor: grab;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    .healthy-banner-box.dragging {
      cursor: grabbing;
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
      width: 100%;
      height: 100%;
      transform: translate3d(100%, 0, 0);
      transition: none;
      z-index: 0;
      will-change: transform;
    }

    .healthy-banner-slide.active {
      transform: translate3d(0, 0, 0);
      z-index: 2;
    }

    .healthy-banner-slide img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      pointer-events: none;
      user-select: none;
      -webkit-user-drag: none;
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
  `;

  document.head.appendChild(style);
}


/* =================================
   BANNER CATEGORY OPEN
================================= */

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

  if (
    categoryId !== undefined &&
    categoryId !== null &&
    String(categoryId).trim() !== ""
  ) {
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

  if (!matchedCategory) {
    console.warn(
      "এই ব্যানারের জন্য ক্যাটাগরি পাওয়া যায়নি।",
      banner
    );
    return;
  }

  selectedCategory = matchedCategory;
  searchText = "";

  if ($("productSearch")) {
    $("productSearch").value = "";
  }

  renderFilters();
  renderProducts();

  $("productGrid")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}


/* =================================
   LOAD BANNERS
================================= */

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

    let currentIndex = 0;

    let startX = 0;
    let startY = 0;
    let dragX = 0;

    let pointerDown = false;
    let horizontalDrag = false;
    let activePointerId = null;

    let autoTimer = null;
    let animationTimer = null;
    let suppressClick = false;

    section.innerHTML = `
      <div class="healthy-banner-box">

        <div class="healthy-banner-slides">

          ${banners.map((banner, index) => `
            <div
              class="healthy-banner-slide ${index === 0 ? "active" : ""}"
              data-index="${index}">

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
                    data-index="${index}"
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

    const slides = Array.from(
      section.querySelectorAll(".healthy-banner-slide")
    );

    const dots = Array.from(
      section.querySelectorAll(".healthy-banner-dot")
    );


    /* স্লাইডের অবস্থান */

    function setSlidePosition(slide, position, transition = "none") {
      slide.style.transition = transition;
      slide.style.transform =
        `translate3d(${position}px, 0, 0)`;
    }


    /* সব স্লাইড ঠিক করা */

    function resetSlides() {
      const width = box.getBoundingClientRect().width;

      slides.forEach((slide, index) => {
        slide.style.transition = "none";

        slide.style.zIndex =
          index === currentIndex ? "2" : "0";

        if (index === currentIndex) {
          slide.style.transform = "translate3d(0,0,0)";
        } else {
          slide.style.transform =
            `translate3d(${width}px,0,0)`;
        }

        slide.classList.toggle(
          "active",
          index === currentIndex
        );
      });
    }


    /* ডট আপডেট */

    function updateDots() {
      dots.forEach((dot, index) => {
        dot.classList.toggle(
          "active",
          index === currentIndex
        );
      });
    }


    /* অটো স্লাইড বন্ধ ও চালু */

    function stopAutoSlide() {
      clearInterval(autoTimer);
      autoTimer = null;
    }

    function startAutoSlide() {
      stopAutoSlide();

      if (banners.length <= 1) return;

      autoTimer = setInterval(() => {
        if (!pointerDown) {
          goToSlide(currentIndex + 1, -1);
        }
      }, 10000);
    }


    /* একটি ব্যানার থেকে অন্য ব্যানারে যাওয়া */

    function goToSlide(nextIndex, direction) {
      if (banners.length <= 1) return;

      nextIndex =
        (nextIndex + banners.length) % banners.length;

      if (nextIndex === currentIndex) return;

      clearTimeout(animationTimer);

      const width = box.getBoundingClientRect().width;

      const oldSlide = slides[currentIndex];
      const newSlide = slides[nextIndex];

      const incomingPosition =
        direction < 0 ? width : -width;

      const outgoingPosition =
        direction < 0 ? -width : width;

      slides.forEach(slide => {
        slide.style.transition = "none";
      });

      newSlide.style.zIndex = "3";
      oldSlide.style.zIndex = "2";

      setSlidePosition(newSlide, incomingPosition);

      newSlide.getBoundingClientRect();

      setSlidePosition(
        oldSlide,
        outgoingPosition,
        "transform 280ms ease"
      );

      setSlidePosition(
        newSlide,
        0,
        "transform 280ms ease"
      );

      currentIndex = nextIndex;

      updateDots();

      animationTimer = setTimeout(() => {
        resetSlides();
      }, 300);
    }


    /* আঙুল টানার সময় ছবি সরানো */

    function dragSlides(distance) {
      const width = box.getBoundingClientRect().width;

      if (!width || banners.length <= 1) return;

      const direction = distance < 0 ? -1 : 1;

      const nextIndex =
        (
          currentIndex +
          (direction < 0 ? 1 : -1) +
          banners.length
        ) % banners.length;

      const currentSlide = slides[currentIndex];
      const nextSlide = slides[nextIndex];

      const nextPosition =
        distance + (direction < 0 ? width : -width);

      currentSlide.style.transition = "none";
      nextSlide.style.transition = "none";

      currentSlide.style.zIndex = "2";
      nextSlide.style.zIndex = "3";

      currentSlide.style.transform =
        `translate3d(${distance}px,0,0)`;

      nextSlide.style.transform =
        `translate3d(${nextPosition}px,0,0)`;
    }


    /* আঙুল বা মাউস ব্যানারে রাখা */

    box.addEventListener("pointerdown", event => {
      if (banners.length <= 1) return;

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      clearTimeout(animationTimer);

      pointerDown = true;
      horizontalDrag = false;

      activePointerId = event.pointerId;

      startX = event.clientX;
      startY = event.clientY;

      dragX = 0;

      stopAutoSlide();

      try {
        box.setPointerCapture(event.pointerId);
      } catch {}
    });


    /* আঙুল বা মাউস সরানো */

    box.addEventListener("pointermove", event => {
      if (!pointerDown) return;

      if (event.pointerId !== activePointerId) return;

      const differenceX = event.clientX - startX;
      const differenceY = event.clientY - startY;

      if (!horizontalDrag) {
        if (
          Math.abs(differenceX) < 6 &&
          Math.abs(differenceY) < 6
        ) {
          return;
        }

        if (Math.abs(differenceY) > Math.abs(differenceX)) {
          pointerDown = false;
          activePointerId = null;
          startAutoSlide();
          return;
        }

        horizontalDrag = true;
        box.classList.add("dragging");
      }

      dragX = differenceX;

      dragSlides(dragX);
    });


    /* আঙুল বা মাউস ছেড়ে দেওয়া */

    function endDrag(event) {
      if (!pointerDown) return;

      if (
        event &&
        activePointerId !== null &&
        event.pointerId !== activePointerId
      ) {
        return;
      }

      pointerDown = false;

      box.classList.remove("dragging");

      if (!horizontalDrag) {
        activePointerId = null;
        startAutoSlide();
        return;
      }

      suppressClick = true;

      const width = box.getBoundingClientRect().width;
      const threshold = Math.max(45, width * 0.15);

      if (Math.abs(dragX) >= threshold) {
        if (dragX < 0) {
          goToSlide(currentIndex + 1, -1);
        } else {
          goToSlide(currentIndex - 1, 1);
        }
      } else {
        const nextIndex =
          (
            currentIndex +
            (dragX < 0 ? 1 : -1) +
            banners.length
          ) % banners.length;

        const currentSlide = slides[currentIndex];
        const nextSlide = slides[nextIndex];

        const nextPosition =
          dragX < 0 ? width : -width;

        currentSlide.style.transition = "transform 180ms ease";
        nextSlide.style.transition = "transform 180ms ease";

        currentSlide.style.transform =
          "translate3d(0,0,0)";

        nextSlide.style.transform =
          `translate3d(${nextPosition}px,0,0)`;

        animationTimer = setTimeout(resetSlides, 200);
      }

      dragX = 0;
      activePointerId = null;
      horizontalDrag = false;

      startAutoSlide();
    }


    box.addEventListener("pointerup", endDrag);
    box.addEventListener("pointercancel", endDrag);


    /* ডট ক্লিক */

    dots.forEach(dot => {
      dot.addEventListener("click", event => {
        event.stopPropagation();

        const index = Number(dot.dataset.index);

        if (!Number.isInteger(index)) return;

        const difference = index - currentIndex;

        let direction = difference > 0 ? -1 : 1;

        if (Math.abs(difference) > banners.length / 2) {
          direction *= -1;
        }

        goToSlide(index, direction);
        startAutoSlide();
      });
    });


    /* ব্যানারে ক্লিক করলে ক্যাটাগরির পণ্য দেখাবে */

    box.addEventListener("click", event => {
      if (event.target.closest(".healthy-banner-dot")) {
        return;
      }

      if (suppressClick) {
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      const banner = banners[currentIndex];

      openBannerCategory(banner);
    });


    /* প্রথম অবস্থান */

    resetSlides();
    updateDots();

    /* ১০ সেকেন্ড পরপর অটো স্লাইড চালু */

    startAutoSlide();

    console.log("Automatic swipe banners loaded:", banners.length);

  } catch (error) {
    console.error("Banner loading error:", error);
  }
}


/* =================================
   PRODUCT IMAGE HELPERS
================================= */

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


/* =================================
   PRODUCT DETAIL PAGE
================================= */

function openProductDetail(product) {
  if (!product || product.id === undefined || product.id === null) {
    return;
  }

  location.href =
    "product.html?id=" + encodeURIComponent(product.id);
}


/* =================================
   LOAD PRODUCTS
================================= */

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


/* =================================
   CATEGORY FILTERS
================================= */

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


/* =================================
   APPLY PRODUCT CARD DESIGN
================================= */

function applyProductCardStyles(grid) {
  const s = currentProductBoxSettings;

  grid.querySelectorAll(".product-card").forEach(card => {
    card.style.boxSizing = "border-box";
    card.style.width = "100%";
    card.style.maxWidth = s.box_width + "px";

    card.style.minHeight =
      s.box_height > 0 ? s.box_height + "px" : "";

    card.style.borderColor = s.box_border;
    card.style.borderWidth = s.border_width + "px";
    card.style.borderStyle = "solid";
  });

  grid.querySelectorAll(".product-info h3").forEach(name => {
    name.style.color = s.name_color;
    name.style.fontSize = s.name_font_size + "px";

    name.style.transform =
      `translate(${s.name_x}px, ${s.name_y}px)`;
  });

  grid.querySelectorAll(".product-current-price").forEach(price => {
    price.style.color = s.price_color;
    price.style.fontSize = s.price_font_size + "px";

    price.style.transform =
      `translate(${s.price_x}px, ${s.price_y}px)`;
  });

  grid.querySelectorAll(".product-old-price").forEach(price => {
    price.style.color = s.old_price_color;
    price.style.fontSize = s.old_price_font_size + "px";
  });

  grid.querySelectorAll(".product-discount").forEach(discount => {
    discount.style.color = s.price_color;
  });

  grid.querySelectorAll(".product-actions").forEach(actions => {
    actions.style.gap = s.button_gap + "px";
    actions.style.flexDirection = s.button_layout;

    actions.style.display =
      (!s.show_add_button && !s.show_buy_button)
        ? "none"
        : "flex";
  });

  grid.querySelectorAll(".add-cart-btn").forEach(button => {
    button.style.display = s.show_add_button ? "" : "none";

    button.style.backgroundColor = s.add_bg;
    button.style.color = s.add_text;
    button.style.fontSize = s.add_font_size + "px";

    button.style.transform =
      `translate(${s.add_x}px, ${s.add_y}px)`;
  });

  grid.querySelectorAll(".buy-now-btn").forEach(button => {
    button.style.display = s.show_buy_button ? "" : "none";

    button.style.backgroundColor = s.buy_bg;
    button.style.color = s.buy_text;
    button.style.fontSize = s.buy_font_size + "px";

    button.style.transform =
      `translate(${s.buy_x}px, ${s.buy_y}px)`;
  });
}


/* =================================
   SMART SEARCH HELPERS
================================= */

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ");
}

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


/* =================================
   RENDER PRODUCTS
================================= */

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
        data-product-detail="${esc(product.id)}"
        style="cursor:pointer;">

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


/* =================================
   LIVE SEARCH
================================= */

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


/* =================================
   START WEBSITE
================================= */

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
