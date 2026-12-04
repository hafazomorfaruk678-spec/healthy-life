// ======================================
// HEALTHY LIFE - COMPLETE APP SCRIPT
// ======================================

const cfg = window.HEALTHY_LIFE_CONFIG || {};
const $ = id => document.getElementById(id);

const status = message => {
  const el = $("status");
  if (el) el.textContent = message;
};

// ======================================
// SUPABASE CONNECTION
// ======================================

if (
  !window.supabase ||
  !cfg.supabaseUrl ||
  !cfg.supabaseAnonKey
) {
  const grid = $("productGrid");

  if (grid) {
    grid.textContent = "Supabase সংযোগ পাওয়া যায়নি।";
  }

  status("Supabase সংযোগ পাওয়া যায়নি। config.js পরীক্ষা করুন।");

  throw new Error("Supabase configuration missing");
}

const db = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

let products = [];
let selectedCategory = "all";
let searchText = "";

// ======================================
// SECURITY
// ======================================

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function safeLink(value) {
  try {
    const url = new URL(value, window.location.origin);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return url.href;
    }
  } catch (error) {}

  return "";
}

// ======================================
// WHATSAPP
// ======================================

const whatsapp = (
  cfg.whatsappNumber || "8801840298392"
).replace(/\D/g, "");

function waLink(message) {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
}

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
// SEARCH
// ======================================

function normalizeText(value = "") {
  return String(value)
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

const searchInput = $("productSearch");

if (searchInput) {
  searchInput.addEventListener("input", function () {
    searchText = normalizeText(this.value);
    renderProducts();
  });
}

// ======================================
// LOAD BANNERS
// ======================================

async function loadBanners() {
  const section = $("bannerSection");
  const image = $("bannerImage");
  const title = $("bannerTitle");
  const subtitle = $("bannerSubtitle");

  if (!section || !image) return;

  const { data, error } = await db
    .from("banners")
    .select("*")
    .order("sort", { ascending: true });

  if (error) {
    console.error("Banner error:", error.message);
    return;
  }

  const banners = data || [];

  if (!banners.length || !banners[0].image) {
    section.style.display = "none";
    return;
  }

  const banner = banners[0];

  const imageUrl = safeLink(banner.image);

  if (!imageUrl) {
    section.style.display = "none";
    return;
  }

  image.src = imageUrl;
  image.alt = banner.title || "হেলদি লাইফ ব্যানার";

  if (title) {
    title.textContent = banner.title || "";
  }

  if (subtitle) {
    subtitle.textContent = banner.subtitle || "";
  }

  const link = safeLink(banner.link || "");

  image.onclick = null;

  if (link) {
    image.style.cursor = "pointer";

    image.onclick = () => {
      window.open(link, "_blank", "noopener,noreferrer");
    };
  } else {
    image.style.cursor = "default";
  }

  section.style.display = "block";
}

// ======================================
// LOAD PRODUCTS
// ======================================

async function loadProducts() {
  const grid = $("productGrid");

  if (!grid) {
    console.warn("productGrid পাওয়া যায়নি।");
    return;
  }

  grid.textContent = "পণ্য লোড হচ্ছে...";

  const categoryResult = await db
    .from("categories")
    .select("id,name_bn,name_en,sort")
    .order("sort", { ascending: true });

  if (categoryResult.error) {
    console.error(
      "Category error:",
      categoryResult.error.message
    );
  }

  const categories = categoryResult.data || [];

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
      category.name_bn ||
      category.name_en ||
      "অন্যান্য";
  });

  products = (result.data || []).map(product => ({
    ...product,

    category_name:
      categoryMap[String(product.category_id)] ||
      "অন্যান্য",

    display_image:
      product.image_url ||
      (
        Array.isArray(product.images)
          ? product.images[0]
          : ""
      )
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
    ...new Set(
      products.map(product => product.category_name)
    )
  ];

  filterBox.innerHTML = "";

  const allButton = document.createElement("button");

  allButton.type = "button";
  allButton.className =
    "filter" +
    (selectedCategory === "all" ? " active" : "");

  allButton.textContent = "সব পণ্য";
  allButton.dataset.category = "all";

  filterBox.appendChild(allButton);

  categories.forEach(category => {
    const button = document.createElement("button");

    button.type = "button";

    button.className =
      "filter" +
      (
        selectedCategory === category
          ? " active"
          : ""
      );

    button.textContent = category;
    button.dataset.category = category;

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
// PRODUCT DISPLAY
// ======================================

function renderProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  const shown = products.filter(product => {
    const categoryMatch =
      selectedCategory === "all" ||
      product.category_name === selectedCategory;

    const productName = normalizeText(
      product.name || ""
    );

    const searchMatch =
      !searchText ||
      productName.includes(searchText);

    return categoryMatch && searchMatch;
  });

  if (!shown.length) {
    grid.innerHTML = `
      <p class="no-products">
        দুঃখিত, কোনো পণ্য পাওয়া যায়নি।
      </p>
    `;

    return;
  }

  grid.innerHTML = shown.map(product => {
    const productLink =
      "product.html?id=" +
      encodeURIComponent(product.id);

    const imageUrl = safeLink(
      product.display_image || ""
    );

    return `
      <a
        class="product-card"
        href="${esc(productLink)}"
        style="
          display:block;
          text-decoration:none;
          color:inherit;
        "
      >

        <div class="product-image">

          ${
            imageUrl
              ? `
                <img
                  src="${esc(imageUrl)}"
                  alt="${esc(product.name || "")}"
                  loading="lazy"
                  style="
                    width:100%;
                    height:100%;
                    object-fit:contain;
                  "
                >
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

          <div class="product-bottom">

            <span class="price">
              ৳ ${Number(product.price || 0)}
            </span>

            <span class="buy-btn">
              বিস্তারিত দেখুন
            </span>

          </div>

        </div>

      </a>
    `;
  }).join("");
}

// ======================================
// START
// ======================================

async function startWebsite() {
  try {
    await Promise.all([
      loadBanners(),
      loadProducts()
    ]);
  } catch (error) {
    console.error("Website error:", error);

    const grid = $("productGrid");

    if (grid) {
      grid.textContent =
        "ওয়েবসাইটে সমস্যা হয়েছে। আবার চেষ্টা করুন।";
    }
  }
}

startWebsite();
