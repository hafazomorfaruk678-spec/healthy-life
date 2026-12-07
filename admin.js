// ===================================
// HEALTHY LIFE - ADMIN PANEL
// ===================================

const cfg = window.HEALTHY_LIFE_CONFIG;

const el = id => document.getElementById(id);

function showStatus(message) {
  const status = el("status");
  if (status) status.textContent = message;
}

if (!cfg || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
  showStatus("Supabase কনফিগারেশন পাওয়া যায়নি।");
  throw new Error("Supabase configuration missing");
}

const client = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

// অন্য স্ক্রিপ্টের প্রয়োজনে
window.db = client;


// ===================================
// HTML SECURITY
// ===================================

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}


// ===================================
// LOGIN
// ===================================

el("loginBtn").addEventListener("click", async () => {
  const email = el("email").value.trim();
  const password = el("password").value;

  if (!email || !password) {
    showStatus("ইমেইল ও পাসওয়ার্ড লিখুন।");
    return;
  }

  showStatus("লগইন হচ্ছে...");

  const { error } = await client.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showStatus("লগইন হয়নি: " + error.message);
    return;
  }

  await checkAdmin();
});


// ===================================
// FORGOT PASSWORD
// ===================================

el("forgotBtn").addEventListener("click", async () => {
  const email = el("email").value.trim();

  if (!email) {
    showStatus("আগে ইমেইল লিখুন।");
    return;
  }

  showStatus("রিকভারি লিংক পাঠানো হচ্ছে...");

  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + location.pathname
  });

  showStatus(
    error
      ? "সমস্যা হয়েছে: " + error.message
      : "পাসওয়ার্ড পরিবর্তনের লিংক ইমেইলে পাঠানো হয়েছে।"
  );
});


// ===================================
// PASSWORD RECOVERY
// ===================================

client.auth.onAuthStateChange(async event => {
  if (event === "PASSWORD_RECOVERY") {
    const newPassword = prompt("নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৮ অক্ষর):");

    if (!newPassword || newPassword.length < 8) {
      showStatus("কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");
      return;
    }

    const { error } = await client.auth.updateUser({
      password: newPassword
    });

    showStatus(
      error
        ? "পাসওয়ার্ড পরিবর্তন হয়নি: " + error.message
        : "পাসওয়ার্ড পরিবর্তন হয়েছে।"
    );
  }
});


// ===================================
// ADMIN CHECK
// ===================================

async function checkAdmin() {
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    el("loginCard").classList.remove("hidden");
    el("panel").classList.add("hidden");
    showStatus("অ্যাডমিন হিসেবে লগইন করুন।");
    return;
  }

  if (data.user.app_metadata?.role !== "admin") {
    el("loginCard").classList.remove("hidden");
    el("panel").classList.add("hidden");
    showStatus("এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।");
    return;
  }

  el("loginCard").classList.add("hidden");
  el("panel").classList.remove("hidden");

  showStatus("অ্যাডমিন প্যানেলে স্বাগতম!");

  await loadCategories();
  await loadItems();
}


// ===================================
// LOAD CATEGORIES
// ===================================

async function loadCategories() {
  const { data, error } = await client
    .from("categories")
    .select("id, name_bn, name_en, sort")
    .order("sort", { ascending: true });

  if (error) {
    showStatus("ক্যাটাগরি লোড হয়নি: " + error.message);
    return;
  }

  const categories = data || [];

  el("category").innerHTML =
    '<option value="">ক্যাটাগরি নির্বাচন করুন</option>' +
    categories.map(c =>
      `<option value="${esc(c.id)}">${esc(c.name_bn)}</option>`
    ).join("");
}


// ===================================
// ADD CATEGORY
// ===================================

el("addCategory").addEventListener("click", async () => {
  const name = el("newCategory").value.trim();

  if (!name) {
    showStatus("ক্যাটাগরির নাম লিখুন।");
    return;
  }

  showStatus("ক্যাটাগরি যোগ হচ্ছে...");

  const { data: rows, error: sortError } = await client
    .from("categories")
    .select("sort")
    .order("sort", { ascending: false })
    .limit(1);

  if (sortError) {
    showStatus("সমস্যা: " + sortError.message);
    return;
  }

  const nextSort = (rows?.[0]?.sort ?? 0) + 1;

  const { error } = await client
    .from("categories")
    .insert({
      name_bn: name,
      name_en: name,
      sort: nextSort
    });

  if (error) {
    showStatus("ক্যাটাগরি যোগ হয়নি: " + error.message);
    return;
  }

  el("newCategory").value = "";

  await loadCategories();

  showStatus("ক্যাটাগরি সফলভাবে যোগ হয়েছে!");
});


// ===================================
// LOAD PRODUCTS
// ===================================

async function loadItems() {
  const { data, error } = await client
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showStatus("পণ্য লোড হয়নি: " + error.message);
    return;
  }

  const items = data || [];

  if (!items.length) {
    el("productRows").innerHTML =
      '<tr><td colspan="4">এখনো কোনো পণ্য যোগ করা হয়নি।</td></tr>';
    return;
  }

  el("productRows").innerHTML = items.map(p => `
    <tr>
      <td>${esc(p.name)}</td>
      <td>৳ ${esc(p.price)}</td>
      <td>${(p.is_active ?? p.active) ? "সক্রিয়" : "লুকানো"}</td>
      <td>
        <button class="secondary"
          onclick="editItem('${esc(p.id)}')">এডিট</button>

        <button class="red-btn"
          onclick="deleteItem('${esc(p.id)}')">ডিলিট</button>
      </td>
    </tr>
  `).join("");
}


// ===================================
// SAVE PRODUCT
// ===================================

el("productForm").addEventListener("submit", async event => {
  event.preventDefault();

  const id = el("productId").value;
  const file = el("image").files[0];

  let imageUrl = null;

  if (file) {
    const extension = file.name.split(".").pop().toLowerCase();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

    showStatus("ছবি আপলোড হচ্ছে...");

    const { data, error } = await client.storage
      .from("images")
      .upload(fileName, file, {
        upsert: false
      });

    if (error) {
      showStatus("ছবি আপলোড হয়নি: " + error.message);
      return;
    }

    const { data: publicData } = client.storage
      .from("images")
      .getPublicUrl(data.path);

    imageUrl = publicData.publicUrl;
  }

  const product = {
    name: el("name").value.trim(),
    price: Number(el("price").value),
    category_id: el("category").value || null,
    description: el("description").value.trim(),
    is_active: el("active").checked
  };

  if (imageUrl) {
    product.image_url = imageUrl;
  }

  if (!product.name || !Number.isFinite(product.price) || product.price < 0) {
    showStatus("পণ্যের নাম ও সঠিক দাম লিখুন।");
    return;
  }

  showStatus("পণ্য সেভ হচ্ছে...");

  let result;

  if (id) {
    result = await client
      .from("products")
      .update(product)
      .eq("id", id);
  } else {
    result = await client
      .from("products")
      .insert(product);
  }

  if (result.error) {
    showStatus("সেভ হয়নি: " + result.error.message);
    return;
  }

  showStatus("পণ্য সফলভাবে সেভ হয়েছে!");

  resetForm();
  await loadItems();
});


// ===================================
// RESET FORM
// ===================================

function resetForm() {
  el("productForm").reset();
  el("productId").value = "";
  el("active").checked = true;
}

el("resetBtn").addEventListener("click", resetForm);


// ===================================
// EDIT PRODUCT
// ===================================

window.editItem = async function(id) {
  const { data, error } = await client
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    showStatus("পণ্য পাওয়া যায়নি: " + error.message);
    return;
  }

  el("productId").value = data.id;
  el("name").value = data.name || "";
  el("price").value = data.price ?? "";
  el("category").value = data.category_id || "";
  el("description").value = data.description || "";
  el("active").checked = data.is_active ?? data.active ?? true;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
};


// ===================================
// DELETE PRODUCT
// ===================================

window.deleteItem = async function(id) {
  if (!confirm("এই পণ্যটি ডিলিট করতে চান?")) return;

  const { error } = await client
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    showStatus("ডিলিট হয়নি: " + error.message);
    return;
  }

  showStatus("পণ্য ডিলিট হয়েছে।");
  await loadItems();
};


// ===================================
// LOGOUT
// ===================================

el("logoutBtn").addEventListener("click", async () => {
  await client.auth.signOut();
  location.reload();
});


// ===================================
// START
// ===================================

(async function start() {
  showStatus("Supabase সংযোগ পরীক্ষা করা হচ্ছে...");
  await checkAdmin();
})();
