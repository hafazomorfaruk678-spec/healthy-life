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
    $("cartItems").innerHTML = "<p>আপনার কার্ট খালি</p>";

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

    if (error) {
      console.error("Website color settings error:", error.message);
      return;
    }

    const saved = data?.settings || {};

    const settings = {
      ...websiteColorDefaults,
      ...saved
    };

    applyWebsiteColors(settings);

  } catch (error) {
    console.error("Website colors could not load:", error);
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
  box_width: 100,
  box_height: 360,
  box_background: "#FFFFFF",
  box_border: "#E9DFD2",
  box_radius: 12,
  box_padding: 10,
  image_height: 170,
  image_scale: 100,
  image_x: 0,
  image_y: 0,
  name_size: 16,
  name_color: "#493A2B",
  name_x: 0,
  name_y: 0,
  price_size: 19,
  price_color: "#795438",
  price_x: 0,
  price_y: 0,
  button_height: 38,
  button_width: 100,
  button_text_size: 14,
  button_x: 0,
  button_y: 0,
  add_bg: "#795438",
  add_text: "#FFFFFF",
  buy_bg: "#37835C",
  buy_text: "#FFFFFF"
};

async function loadProductBoxDesign() {
  try {
    const { data, error } = await db
      .from("settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    const saved = data?.settings?.product_box_design || {};

    const s = {
      ...productBoxDefaults,
      ...saved
    };

    const color = (v, fallback) =>
      /^#[0-9a-f]{6}$/i.test(String(v || ""))
        ? v
        : fallback;

    const num = (v, fallback, min, max) => {
      const n = Number(v);
      return Number.isFinite(n)
        ? Math.max(min, Math.min(max, n))
        : fallback;
    };

    const style = document.createElement("style");
    style.id = "productBoxDesignStyle";

    style.textContent = `
      .product-card {
        width: ${num(s.box_width,100,60,100)}% !important;
        min-height: ${num(s.box_height,360,220,600)}px !important;
        background: ${color(s.box_background,"#FFFFFF")} !important;
        border: 1px solid ${color(s.box_border,"#E9DFD2")} !important;
        border-radius: ${num(s.box_radius,12,0,30)}px !important;
        padding: ${num(s.box_padding,10,0,24)}px !important;
        justify-self: center;
        overflow: hidden;
      }

      .product-image {
        height: ${num(s.image_height,170,80,280)}px !important;
        overflow: hidden;
      }

      .product-image img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        transform:
          translate(
            ${num(s.image_x,0,-60,60)}px,
            ${num(s.image_y,0,-60,60)}px
          )
          scale(${num(s.image_scale,100,50,150)/100});
      }

      .product-info h3 {
        font-size: ${num(s.name_size,16,10,30)}px !important;
        color: ${color(s.name_color,"#493A2B")} !important;
        transform:
          translate(
            ${num(s.name_x,0,-60,60)}px,
            ${num(s.name_y,0,-40,60)}px
          );
      }

      .product-price {
        font-size: ${num(s.price_size,19,10,32)}px !important;
        color: ${color(s.price_color,"#795438")} !important;
        transform:
          translate(
            ${num(s.price_x,0,-60,60)}px,
            ${num(s.price_y,0,-40,60)}px
          );
      }

      .product-actions {
        width: ${num(s.button_width,100,50,100)}% !important;
        transform:
          translate(
            ${num(s.button_x,0,-60,60)}px,
            ${num(s.button_y,0,-40,60)}px
          );
      }

      .product-actions button {
        min-height: ${num(s.button_height,38,24,70)}px !important;
        font-size: ${num(s.button_text_size,14,9,22)}px !important;
      }

      .product-actions button:first-child {
        background: ${color(s.add_bg,"#795438")} !important;
        color: ${color(s.add_text,"#FFFFFF")} !important;
      }

      .product-actions button:last-child {
        background: ${color(s.buy_bg,"#37835C")} !important;
        color: ${color(s.buy_text,"#FFFFFF")} !important;
      }
    `;

    document.getElementById("productBoxDesignStyle")?.remove();
    document.head.appendChild(style);

    console.log("Product box design loaded successfully.");

  } catch (error) {
    console.error("Product box design error:", error);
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

  const name = document.querySelector(".brand-text strong") ||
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

/* BANNERS */

async function loadBanners() {
  const section = $("bannerSection");
  const image = $("bannerImage");

  if (!section || !image) return;

  try {
    const { data, error } = await db
      .from("banners")
      .select("*")
      .order("sort");

    if (error) throw error;

    const banner = (data || []).find(item => item.image);

    if (!banner) {
      section.style.display = "none";
      return;
    }

    const imageUrl = safe(banner.image);

    if (!imageUrl) {
      section.style.display = "none";
      return;
    }

    image.src = imageUrl;
    image.alt = banner.title || "হেলদি লাইফ ব্যানার";
    section.style.display = "block";

    const link = safe(banner.link || "");

    image.onclick = link
      ? () => window.open(link, "_blank", "noopener,noreferrer")
      : null;

  } catch (error) {
    console.error("Banner loading error:", error);
  }
}

/* PRODUCTS */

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

    if (productResult.error) {
      throw productResult.error;
    }

    const categoryMap = {};

    (categoryResult.data || []).forEach(category => {
      categoryMap[String(category.id)] =
        category.name_bn || category.name_en || "অন্যান্য";
    });

    products = (productResult.data || []).map(product => ({
      ...product,

      category_name:
        categoryMap[String(product.category_id)] || "অন্যান্য",

      display_image:
        product.image_url ||
        (Array.isArray(product.images) ? product.images[0] : "")
    }));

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

    return `
      <article class="product-card">

        <div class="product-image">
          ${
            imageUrl
              ? `<img src="${imageUrl}" alt="${esc(product.name)}"
                   loading="lazy">`
              : `<div class="no-image">ছবি পাওয়া যায়নি</div>`
          }
        </div>

        <div class="product-info">
          <h3>${esc(product.name)}</h3>

          <p class="product-price">
            ${money(product.price)}
          </p>

          <div class="product-actions">
            <button type="button"
              data-id="${esc(product.id)}"
              data-buy="0">
              কার্টে যোগ করুন
            </button>

            <button type="button"
              data-id="${esc(product.id)}"
              data-buy="1">
              কিনুন
            </button>
          </div>
        </div>

      </article>
    `;
  }).join("");

  grid.querySelectorAll("[data-id]").forEach(button => {
    button.addEventListener("click", () => {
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

  $("products")?.scrollIntoView({ behavior: "smooth" });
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
