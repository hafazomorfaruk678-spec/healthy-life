// ==================================
// HEALTHY LIFE - PUBLIC WEBSITE
// ==================================

const cfg = window.HEALTHY_LIFE_CONFIG || {};

const whatsapp = (cfg.whatsappNumber || "8801971806789")
  .replace(/\D/g, "");

const waLink = message =>
  `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

document.getElementById("headerOrder").href =
  waLink("আসসালামু আলাইকুম, আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।");

document.getElementById("contactOrder").href =
  waLink("আসসালামু আলাইকুম, হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।");

document.getElementById("year").textContent =
  new Date().getFullYear();

const db = cfg.supabaseUrl && cfg.supabaseAnonKey
  ? window.supabase.createClient(
      cfg.supabaseUrl,
      cfg.supabaseAnonKey
    )
  : null;

let products = [];
let selectedCategory = "all";


// ==================================
// HTML SECURITY
// ==================================

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}


// ==================================
// CATEGORY FILTERS
// ==================================

function renderFilters() {
  const cats = [
    ...new Set(products.map(p => p.category_name).filter(Boolean))
  ];

  document.getElementById("categoryFilters").innerHTML =
    `<button class="filter ${selectedCategory === "all" ? "active" : ""}"
      data-category="all">সব পণ্য</button>` +

    cats.map(c => `
      <button class="filter ${selectedCategory === c ? "active" : ""}"
        data-category="${escapeHtml(c)}">
        ${escapeHtml(c)}
      </button>
    `).join("");

  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      renderFilters();
      renderProducts();
    });
  });
}


// ==================================
// SHOW PRODUCTS
// ==================================

function renderProducts() {
  const shown = products.filter(p =>
    p.is_active !== false &&
    (selectedCategory === "all" ||
      p.category_name === selectedCategory)
  );

  document.getElementById("productGrid").innerHTML =
    shown.length
      ? shown.map(p => `
        <article class="product-card">

          <div class="product-image">
            ${p.image_url
              ? `<img src="${escapeHtml(p.image_url)}"
                  alt="${escapeHtml(p.name)}"
                  loading="lazy">`
              : "✿"}
          </div>

          <div class="product-info">

            <h3>${escapeHtml(p.name)}</h3>

            <p>${escapeHtml(p.description || "")}</p>

            <div class="product-bottom">

              <span class="price">
                ${Number(p.price) > 0
                  ? `৳ ${Number(p.price)}`
                  : "দাম জানতে কল করুন"}
              </span>

              <button class="buy-btn"
                data-buy="${escapeHtml(p.id)}">
                অর্ডার
              </button>

            </div>
          </div>

        </article>
      `).join("")
      : "<p>এখনো কোনো পণ্য যোগ করা হয়নি।</p>";

  document.querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const p = products.find(
        x => String(x.id) === button.dataset.buy
      );

      if (!p) return;

      const message =
        `আসসালামু আলাইকুম, আমি ${p.name} অর্ডার করতে চাই। দাম: ৳${p.price}। পরিমাণ: `;

      window.open(waLink(message), "_blank");
    });
  });
}


// ==================================
// LOAD PRODUCTS AND CATEGORIES
// ==================================

async function loadProducts() {
  if (!db) {
    document.getElementById("productGrid").textContent =
      "Supabase সংযোগ পাওয়া যায়নি।";
    return;
  }

  document.getElementById("productGrid").textContent =
    "পণ্য লোড হচ্ছে...";

  const { data: categories, error: categoryError } =
    await db.from("categories")
      .select("id,name_bn,sort")
      .order("sort", { ascending: true });

  if (categoryError) {
    console.error("Category error:", categoryError);
  }

  const { data, error } = await db
    .from("products")
    .select("id,name,description,price,image_url,is_active,category_id")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Product error:", error);

    document.getElementById("productGrid").textContent =
      "পণ্য লোড হয়নি: " + error.message;

    return;
  }

  const categoryMap = {};

  (categories || []).forEach(c => {
    categoryMap[String(c.id)] = c.name_bn;
  });

  products = (data || []).map(p => ({
    ...p,
    category_name:
      categoryMap[String(p.category_id)] || "অন্যান্য"
  }));

  renderFilters();
  renderProducts();
}


// ==================================
// START
// ==================================

loadProducts();
