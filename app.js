// =================================
// HEALTHY LIFE - REAL STORE
// =================================

const cfg = window.HEALTHY_LIFE_CONFIG || {};

const db = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

const whatsapp = (cfg.whatsappNumber || "8801971806789")
  .replace(/\D/g, "");

const waLink = message =>
  `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

const $ = id => document.getElementById(id);

$("headerOrder").href = waLink(
  "আসসালামু আলাইকুম, আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।"
);

$("contactOrder").href = waLink(
  "আসসালামু আলাইকুম, হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।"
);

$("year").textContent = new Date().getFullYear();

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

let products = [];
let selectedCategory = "all";


// =================================
// LOAD PRODUCTS
// =================================

async function loadProducts() {
  const grid = $("productGrid");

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
    .select("id,name,description,price,image_url,is_active,category_id")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    grid.textContent = "পণ্য লোড হয়নি: " + error.message;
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


// =================================
// CATEGORY FILTER
// =================================

function renderFilters() {
  const categories = [
    ...new Set(products.map(p => p.category_name))
  ];

  $("categoryFilters").innerHTML =
    `<button class="filter active" data-category="all">
      সব পণ্য
    </button>` +

    categories.map(c => `
      <button class="filter" data-category="${esc(c)}">
        ${esc(c)}
      </button>
    `).join("");

  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;

      document.querySelectorAll(".filter").forEach(b => {
        b.classList.toggle(
          "active",
          b.dataset.category === selectedCategory
        );
      });

      renderProducts();
    });
  });
}


// =================================
// DISPLAY PRODUCTS
// =================================

function renderProducts() {
  const shown = products.filter(p =>
    selectedCategory === "all" ||
    p.category_name === selectedCategory
  );

  $("productGrid").innerHTML = shown.length
    ? shown.map(p => `
      <article class="product-card">

        ${p.image_url ? `
          <div class="product-image">
            <img
              src="${esc(p.image_url)}"
              alt="${esc(p.name)}"
              loading="lazy"
              onerror="this.parentElement.remove()">
          </div>
        ` : ""}

        <div class="product-info">

          <h3>${esc(p.name)}</h3>

          ${p.description ? `
            <p>${esc(p.description)}</p>
          ` : ""}

          <div class="product-bottom">

            <span class="price">
              ৳ ${Number(p.price)}
            </span>

            <button class="buy-btn"
              data-buy="${esc(p.id)}">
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

      window.open(
        waLink(
          `আমি ${p.name} অর্ডার করতে চাই। দাম: ৳${p.price}`
        ),
        "_blank"
      );
    });
  });
}


// =================================
// START WEBSITE
// =================================

loadProducts();
