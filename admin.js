const cfg = window.HEALTHY_LIFE_CONFIG;

const client = window.supabase.createClient(
  cfg.supabaseUrl,
  cfg.supabaseAnonKey
);

const el = id => document.getElementById(id);

function showStatus(message) {
  el("status").textContent = message;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// লগইন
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

// পাসওয়ার্ড ভুলে গেলে
el("forgotBtn").addEventListener("click", async () => {
  const email = el("email").value.trim();

  if (!email) {
    showStatus("আগে ইমেইল লিখুন।");
    return;
  }

  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + location.pathname
  });

  if (error) {
    showStatus("সমস্যা: " + error.message);
  } else {
    showStatus("পাসওয়ার্ড পরিবর্তনের লিংক ইমেইলে পাঠানো হয়েছে।");
  }
});

// নতুন পাসওয়ার্ড
client.auth.onAuthStateChange(async event => {
  if (event === "PASSWORD_RECOVERY") {
    const newPassword = prompt("নতুন পাসওয়ার্ড লিখুন:");

    if (!newPassword || newPassword.length < 8) {
      showStatus("কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");
      return;
    }

    const { error } = await client.auth.updateUser({
      password: newPassword
    });

    if (error) {
      showStatus("পাসওয়ার্ড পরিবর্তন হয়নি: " + error.message);
    } else {
      showStatus("পাসওয়ার্ড পরিবর্তন হয়েছে।");
    }
  }
});

// অ্যাডমিন যাচাই
async function checkAdmin() {
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    el("loginCard").classList.remove("hidden");
    el("panel").classList.add("hidden");
    showStatus("অ্যাডমিন হিসেবে লগইন করুন।");
    return;
  }

  if (data.user.app_metadata?.role !== "admin") {
    showStatus("এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।");
    return;
  }

  el("loginCard").classList.add("hidden");
  el("panel").classList.remove("hidden");

  showStatus("অ্যাডমিন প্যানেলে স্বাগতম!");

  await loadCategories();
  await loadItems();
}

// ক্যাটাগরি
async function loadCategories() {
  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("name");

  if (error) {
    showStatus("ক্যাটাগরি লোড হয়নি: " + error.message);
    return;
  }

  el("category").innerHTML = (data || []).map(c =>
    `<option value="${esc(c.id)}">${esc(c.name)}</option>`
  ).join("");
}

// পণ্যের তালিকা
async function loadItems() {
  const { data, error } = await client
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showStatus("পণ্য লোড হয়নি: " + error.message);
    return;
  }

  el("productRows").innerHTML = (data || []).map(p => `
    <tr>
      <td>${esc(p.name)}</td>
      <td>৳ ${esc(p.price)}</td>
      <td>${p.is_active ? "সক্রিয়" : "লুকানো"}</td>
      <td>
        <button class="btn secondary"
          onclick="editItem('${esc(p.id)}')">এডিট</button>
        <button class="btn"
          onclick="deleteItem('${esc(p.id)}')">ডিলিট</button>
      </td>
    </tr>
  `).join("");
}

// পণ্য সেভ
el("productForm").addEventListener("submit", async event => {
  event.preventDefault();

  const id = el("productId").value;
  const file = el("image").files[0];

  let imageUrl = null;

  if (file) {
    const fileName = Date.now() + "-" +
      file.name.replace(/\s/g, "-");

    const { data, error } = await client.storage
      .from("images")
      .upload(fileName, file);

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
    description: el("description").value,
    active: el("active").checked,
    is_active: el("active").checked
  };

  if (imageUrl) {
    product.image_url = imageUrl;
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

// ফর্ম রিসেট
function resetForm() {
  el("productForm").reset();
  el("productId").value = "";
  el("active").checked = true;
}

el("resetBtn").addEventListener("click", resetForm);

// পণ্য এডিট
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
  el("price").value = data.price || "";
  el("category").value = data.category_id || "";
  el("description").value = data.description || "";
  el("active").checked = data.is_active ?? data.active ?? true;

  window.scrollTo({ top: 0, behavior: "smooth" });
};

// পণ্য ডিলিট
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

// ক্যাটাগরি যোগ
el("addCategory").addEventListener("click", async () => {
  const name = el("newCategory").value.trim();

  if (!name) {
    showStatus("ক্যাটাগরির নাম লিখুন।");
    return;
  }

  const { error } = await client
    .from("categories")
    .insert({ name });

  if (error) {
    showStatus("ক্যাটাগরি যোগ হয়নি: " + error.message);
    return;
  }

  el("newCategory").value = "";
  showStatus("ক্যাটাগরি যোগ হয়েছে।");
  await loadCategories();
});

// লগআউট
el("logoutBtn").addEventListener("click", async () => {
  await client.auth.signOut();
  location.reload();
});

// শুরু
(async function start() {
  try {
    if (!cfg || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      showStatus("config.js ফাইলের সেটিংস পরীক্ষা করুন।");
      return;
    }

    showStatus("Supabase সংযোগ পরীক্ষা করা হচ্ছে...");
    await checkAdmin();
  } catch (error) {
    showStatus("সমস্যা: " + error.message);
  }
})();
