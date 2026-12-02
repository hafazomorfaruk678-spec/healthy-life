// ======================================
// HEALTHY LIFE - COMPLETE WEBSITE SCRIPT
// ======================================

const cfg = window.HEALTHY_LIFE_CONFIG || {};

if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
  document.getElementById("productGrid").textContent =
    "Supabase সংযোগ পাওয়া যায়নি। config.js পরীক্ষা করুন।";
  throw new Error("Supabase configuration missing");
}

const db = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

const $ = id => document.getElementById(id);

const whatsapp = (cfg.whatsappNumber || "8801971806789")
  .replace(/\D/g, "");

function waLink(message) {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
}

// ======================================
// HEADER AND FOOTER
// ======================================

if ($("headerOrder")) {
  $("headerOrder").href = waLink(
    "আসসালামু আলাইকুম, আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।"
  );
}

if ($("contactOrder")) {
  $("contactOrder").href = waLink(
    "আসসালামু আলাইকুম, হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।"
  );
}

if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}

// ======================================
// SECURITY
// ======================================

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// ======================================
// PRODUCT DATA
// ======================================

let products = [];
let selectedCategory = "all";

// ======================================
// LOAD PRODUCTS
// ======================================

async function loadProducts() {
  const grid = $("productGrid");

  if (!grid) {
    console.error("productGrid পাওয়া যায়নি");
    return;
  }

  grid.textContent = "পণ্য লোড হচ্ছে...";

  // ক্যাটাগরি লোড
  let categories = [];

  const categoryResult = await db
    .from("categories")
    .select("id,name_bn,name_en,sort")
    .order("sort", { ascending: true });

  if (categoryResult.error) {
    console.warn(
      "ক্যাটাগরি লোড হয়নি:",
      categoryResult.error.message
    );
  } else {
    categories = categoryResult.data || [];
  }

  // পণ্য লোড
  const result = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (result.error) {
    grid.textContent =
      "পণ্য লোড হয়নি: " + result.error.message;
    return;
  }

  const categoryMap = {};

  categories.forEach(category => {
    categoryMap[String(category.id)] =
      category.name_bn || category.name_en || "অন্যান্য";
  });

  products = (result.data || []).map(product => ({
    ...product,

    category_name:
      categoryMap[String(product.category_id)] || "অন্যান্য",

    display_image:
      product.image_url ||
      (Array.isArray(product.images)
        ? product.images[0]
        : "")
  }));

  renderFilters();
  renderProducts();
}

// ======================================
// CATEGORY FILTER
// ======================================

function renderFilters() {
  const filterBox = $("categoryFilters");

  if (!filterBox) return;

  const categories = [
    ...new Set(products.map(p => p.category_name))
  ];

  filterBox.innerHTML = `
    <button class="filter ${
      selectedCategory === "all" ? "active" : ""
    }" data-category="all">
      সব পণ্য
    </button>
  `;

  categories.forEach(category => {
    const button = document.createElement("button");

    button.className =
      "filter" +
      (selectedCategory === category ? " active" : "");

    button.dataset.category = category;
    button.textContent = category;

    filterBox.appendChild(button);
  });

  filterBox.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;

      renderFilters();
      renderProducts();
    });
  });
}

// ======================================
// DISPLAY PRODUCTS
// ======================================

function renderProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  const shown = products.filter(product =>
    selectedCategory === "all" ||
    product.category_name === selectedCategory
  );

  if (shown.length === 0) {
    grid.innerHTML =
      "<p>এখনো কোনো পণ্য যোগ করা হয়নি।</p>";
    return;
  }

  grid.innerHTML = shown.map(product => `
    <article class="product-card">

      <div class="product-image">
        ${
          product.display_image
            ? `
              <img
                src="${esc(product.display_image)}"
                alt="${esc(product.name)}"
                loading="lazy"
                onerror="this.style.display='none'">
            `
            : `
              <div class="no-image">
                ছবি পাওয়া যায়নি
              </div>
            `
        }
      </div>

      <div class="product-info">

        <h3>${esc(product.name || "")}</h3>

        ${
          product.description
            ? `<p>${esc(product.description)}</p>`
            : ""
        }

        <div class="product-bottom">

          <span class="price">
            ৳ ${Number(product.price || 0)}
          </span>

          <button
            class="buy-btn"
            data-buy="${esc(product.id)}">
            অর্ডার
          </button>

        </div>

      </div>

    </article>
  `).join("");

  // WhatsApp অর্ডার
  grid.querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const product = products.find(
        p => String(p.id) === button.dataset.buy
      );

      if (!product) return;

      const message =
        `আসসালামু আলাইকুম। আমি ${product.name} অর্ডার করতে চাই। দাম: ৳${product.price}`;

      window.open(
        waLink(message),
        "_blank"
      );
    });
  });
}

// ======================================
// START WEBSITE
// ======================================

loadProducts().catch(error => {
  console.error(error);

  const grid = $("productGrid");

  if (grid) {
    grid.textContent =
      "ওয়েবসাইটে সমস্যা হয়েছে। আবার চেষ্টা করুন।";
  }
});
