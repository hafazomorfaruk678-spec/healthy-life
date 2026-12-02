// ==================================
// HEALTHY LIFE - DATABASE PRODUCTS
// ==================================

const cfg = window.HEALTHY_LIFE_CONFIG || {};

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

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Header and contact buttons
if ($("headerOrder")) {
  $("headerOrder").href = waLink("আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।");
}

if ($("contactOrder")) {
  $("contactOrder").href = waLink("হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।");
}

if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}

let products = [];
let selectedCategory = "all";

// ==================================
// LOAD PRODUCTS
// ==================================

async function loadProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  grid.textContent = "পণ্য লোড হচ্ছে...";

  const { data: categories, error: catError } = await db
    .from("categories")
    .select("id,name_bn,name_en,sort")
    .order("sort", { ascending: true });

  if (catError) {
    grid.textContent = "ক্যাটাগরি লোড হয়নি: " + catError.message;
    return;
  }

  const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    grid.textContent = "পণ্য লোড হয়নি: " + error.message;
    return;
  }

  const categoryMap = {};

  (categories || []).forEach(category => {
    categoryMap[String(category.id)] = category.name_bn;
  });

  products = (data || []).map(product => ({
    ...product,
    category_name:
      categoryMap[String(product.category_id)] || "অন্যান্য"
  }));

  renderFilters();
  renderProducts();
}

// ==================================
// CATEGORY FILTER
// ==================================

function renderFilters() {
  const box = $("categoryFilters");
  if (!box) return;

  const categories = [
    ...new Set(products.map(p => p.category_name))
  ];

  box.innerHTML = `
    <button class="filter active" data-category="all">
      সব পণ্য
    </button>
    ${categories.map(category => `
      <button class="filter" data-category="${esc(category)}">
        ${esc(category)}
      </button>
    `).join("")}
  `;

  box.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;

      box.querySelectorAll(".filter").forEach(item => {
        item.classList.toggle(
          "active",
          item.dataset.category === selectedCategory
        );
      });

      renderProducts();
    });
  });
}

// ==================================
// PRODUCT IMAGE
// ==================================

function getProductImage(product) {
  let image = product.image_url || "";

  if (!image && Array.isArray(product.images)) {
    image = product.images[0] || "";
  }

  if (!image && typeof product.images === "string") {
    image = product.images;
  }

  return image;
}

// ==================================
// DISPLAY PRODUCTS
// ==================================

function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  const shown = products.filter(product =>
    selectedCategory === "all" ||
    product.category_name === selectedCategory
  );

  if (!shown.length) {
    grid.innerHTML = "<p>এখনো কোনো পণ্য যোগ করা হয়নি।</p>";
    return;
  }

  grid.innerHTML = shown.map(product => {
    const image = getProductImage(product);

    return `
      <article class="product-card">

        ${image ? `
          <div class="product-image">
            <img
              src="${esc(image)}"
              alt="${esc(product.name)}"
              loading="lazy"
              onerror="this.parentElement.style.display='none'">
          </div>
        ` : ""}

        <div class="product-info">

          <h3>${esc(product.name || "")}</h3>

          ${product.description ? `
            <p>${esc(product.description)}</p>
          ` : ""}

          ${product.unit ? `
            <p>${esc(product.unit)}</p>
          ` : ""}

          <div class="product-bottom">

            <strong class="price">
              ৳ ${Number(product.price || 0).toLocaleString("bn-BD")}
            </strong>

            <button class="buy-btn" data-buy="${esc(product.id)}">
              অর্ডার
            </button>

          </div>
        </div>
      </article>
    `;
  }).join("");

  grid.querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const product = products.find(
        p => String(p.id) === button.dataset.buy
      );

      if (!product) return;

      const message =
        `আমি ${product.name} অর্ডার করতে চাই। দাম: ${product.price} টাকা।`;

      window.open(waLink(message), "_blank");
    });
  });
}

// ==================================
// START
// ==================================

loadProducts();
