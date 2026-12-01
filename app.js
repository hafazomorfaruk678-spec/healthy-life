// HEALTHY LIFE - REAL PRODUCTS ONLY

const cfg = window.HEALTHY_LIFE_CONFIG;
const db = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

const whatsapp = (cfg.whatsappNumber || "8801971806789")
  .replace(/\D/g, "");

const waLink = text =>
  `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;

document.getElementById("headerOrder").href =
  waLink("আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।");

document.getElementById("contactOrder").href =
  waLink("আমি হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।");

document.getElementById("year").textContent =
  new Date().getFullYear();

function escapeHtml(value = "") {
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

async function loadProducts() {
  const grid = document.getElementById("productGrid");

  grid.textContent = "পণ্য লোড হচ্ছে...";

  const { data: categories, error: catError } = await db
    .from("categories")
    .select("id,name_bn,sort")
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
    categoryMap[c.id] = c.name_bn;
  });

  products = (data || []).map(p => ({
    ...p,
    category_name: categoryMap[p.category_id] || "অন্যান্য"
  }));

  renderFilters();
  renderProducts();
}

function renderFilters() {
  const cats = [
    ...new Set(products.map(p => p.category_name))
  ];

  document.getElementById("categoryFilters").innerHTML =
    `<button class="filter active" data-category="all">সব পণ্য</button>` +
    cats.map(c => `
      <button class="filter" data-category="${escapeHtml(c)}">
        ${escapeHtml(c)}
      </button>
    `).join("");

  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;

      document.querySelectorAll(".filter").forEach(b =>
        b.classList.toggle("active", b.dataset.category === selectedCategory)
      );

      renderProducts();
    });
  });
}

function renderProducts() {
  const shown = products.filter(p =>
    selectedCategory === "all" ||
    p.category_name === selectedCategory
  );

  document.getElementById("productGrid").innerHTML =
    shown.length ? shown.map(p => `
      <article class="product-card">

        ${p.image_url ? `
          <div class="product-image">
            <img src="${escapeHtml(p.image_url)}"
                 alt="${escapeHtml(p.name)}">
          </div>
        ` : ""}

        <div class="product-info">
          <h3>${escapeHtml(p.name)}</h3>

          ${p.description ? `
            <p>${escapeHtml(p.description)}</p>
          ` : ""}

          <div class="product-bottom">
            <span class="price">৳ ${Number(p.price)}</span>

            <button class="buy-btn"
              data-buy="${escapeHtml(p.id)}">
              অর্ডার
            </button>
          </div>
        </div>
      </article>
    `).join("") : "<p>এখনো কোনো পণ্য যোগ করা হয়নি।</p>";

  document.querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const p = products.find(x =>
        String(x.id) === button.dataset.buy
      );

      if (!p) return;

      window.open(
        waLink(`আমি ${p.name} অর্ডার করতে চাই। দাম: ৳${p.price}`),
        "_blank"
      );
    });
  });
}

loadProducts();
