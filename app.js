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

/* CART */

let cart = [];

try {
  cart = JSON.parse(localStorage.getItem(KEY) || "[]");

  if (!Array.isArray(cart)) {
    cart = [];
  }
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
  button_bg: "#795438",
  button_text: "#FFFFFF",
  box_border: "#E9DFD2"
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

    const settings = {
      ...productBoxDefaults,
      ...saved
    };

    const color = (value, fallback) =>
      /^#[0-9a-f]{6}$/i.test(String(value || ""))
        ? value
        : fallback;

    const buttonBg = color(
      settings.button_bg,
      productBoxDefaults.button_bg
    );

    const buttonText = color(
      settings.button_text,
      productBoxDefaults.button_text
    );

    const boxBorder = color(
      settings.box_border,
      productBoxDefaults.box_border
    );

    document.getElementById("productBoxDesignStyle")?.remove();

    const style = document.createElement("style");

    style.id = "productBoxDesignStyle";

    style.textContent = `
      .product-card {
        width: 100% !important;
        min-width: 0;
        min-height: 320px;
        height: auto;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        background: #FFFFFF;
        border: 1px solid ${boxBorder} !important;
        border-radius: 12px;
        padding: 10px;
        overflow: hidden;
      }

      .product-image {
        width: 100%;
        height: 160px;
        flex-shrink: 0;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .product-image img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        transform: none;
      }

      .product-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .product-info h3 {
        font-size: 15px;
        line-height: 1.5;
        color: #493A2B;
        margin: 9px 0 5px;
        overflow-wrap: anywhere;
      }

      .product-price {
        font-size: 18px;
        font-weight: 700;
        color: #795438;
        margin: 4px 0 0;
      }

      .product-actions {
        display: flex;
        gap: 7px;
        width: 100%;
        margin-top: auto;
        padding-top: 12px;
      }

      .product-actions button {
        flex: 1;
        min-width: 0;
        min-height: 38px;
        padding: 8px 3px;
        border: none;
        border-radius: 8px;
        background: ${buttonBg} !important;
        color: ${buttonText} !important;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: normal;
      }

      .product-actions button:hover {
        opacity: .88;
      }

      @media(max-width: 650px) {
        .product-card {
          min-height: 300px;
          padding: 8px;
        }

        .product-image {
          height: 135px;
        }

        .product-info h3 {
          font-size: 13px;
        }

        .product-price {
          font-size: 16px;
        }

        .product-actions {
          gap: 5px;
        }

        .product-actions button {
          font-size: 11px;
          min-height: 36px;
          padding: 7px 2px;
        }
      }
    `;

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

    if (categoryResult.error) {
      throw categoryResult.error;
    }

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
              ? `<img src="${imageUrl}"
                   alt="${esc(product.name)}"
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

            <button
              type="button"
              class="add-cart-btn"
              data-id="${esc(product.id)}"
              data-buy="0">

              কার্টে যোগ করুন

            </button>

            <button
              type="button"
              class="buy-now-btn"
              data-id="${esc(product.id)}"
              data-buy="1">

              এখনই কিনুন

            </button>

          </div>

        </div>

      </article>
    `;
  }).join("");

  grid.querySelectorAll(".product-actions button").forEach(button => {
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
