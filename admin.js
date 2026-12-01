const cfg = window.HEALTHY_LIFE_CONFIG || {};
const statusBox = document.getElementById("status");
const el = id => document.getElementById(id);

let client = null;
let categories = [];
let items = [];

if (cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) {
client = window.supabase.createClient(
cfg.supabaseUrl,
cfg.supabaseAnonKey
);
statusBox.textContent = "Supabase সংযোগ প্রস্তুত।";
} else {
statusBox.textContent = "config.js সেটিংস পরীক্ষা করুন।";
}

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
}[c]));

function showError(message) {
statusBox.textContent = message;
}

// LOGIN
el("loginBtn").onclick = async () => {
if (!client) return showError("Supabase সংযোগ নেই।");

const { error } = await client.auth.signInWithPassword({
email: el("email").value.trim(),
password: el("password").value
});

if (error) return showError(error.message);

await boot();
};

// PASSWORD RESET
el("forgotBtn").onclick = async () => {
if (!client) return showError("Supabase সংযোগ নেই।");

const email = el("email").value.trim();

if (!email) {
alert("আগে ইমেইল লিখুন।");
return;
}

const { error } = await client.auth.resetPasswordForEmail(email, {
redirectTo: location.origin + location.pathname
});

if (error) return showError(error.message);

showError("পাসওয়ার্ড পরিবর্তনের লিংক ইমেইলে পাঠানো হয়েছে।");
};

// PASSWORD RECOVERY
if (client) {
client.auth.onAuthStateChange(async event => {
if (event === "PASSWORD_RECOVERY") {
const newPassword = prompt("নতুন পাসওয়ার্ড লিখুন:");

  if (!newPassword || newPassword.length < 8) {
    alert("কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");
    return;
  }

  const { error } = await client.auth.updateUser({
    password: newPassword
  });

  if (error) return showError(error.message);

  alert("নতুন পাসওয়ার্ড সেট হয়েছে।");
  await client.auth.signOut();
  location.reload();
}

});
}

// LOGOUT
el("logoutBtn").onclick = async () => {
await client.auth.signOut();
location.reload();
};

// ADMIN START
async function boot() {
const { data, error } = await client.auth.getUser();

if (error || !data.user) {
return showError("লগইন যাচাই করা যায়নি।");
}

el("loginCard").classList.add("hidden");
el("panel").classList.remove("hidden");

showError("লগইন হয়েছে।");

await loadCategories();
await loadItems();
}

// LOAD CATEGORIES
async function loadCategories() {
const { data, error } = await client
.from("categories")
.select("id,name")
.order("name");

if (error) return showError("ক্যাটাগরি সমস্যা: " + error.message);

categories = data || [];

el("category").innerHTML = categories.map(c =>
"<option value="${esc(c.id)}">${esc(c.name)}</option>"
).join("");
}

// LOAD PRODUCTS
async function loadItems() {
const { data, error } = await client
.from("products")
.select("id,name,price,is_active,description,image_url,category_id")
.order("created_at", { ascending: false });

if (error) return showError("পণ্য সমস্যা: " + error.message);

items = data || [];

el("productRows").innerHTML = items.map(p => "<tr> <td>${esc(p.name)}</td> <td>৳ ${esc(p.price)}</td> <td>${p.is_active ? "সক্রিয়" : "লুকানো"}</td> <td> <button class="btn secondary" onclick="editItem('${esc(p.id)}')">এডিট</button> <button class="btn" onclick="deleteItem('${esc(p.id)}')">ডিলিট</button> </td> </tr>").join("");
}

// SAVE PRODUCT
el("productForm").onsubmit = async event => {
event.preventDefault();

if (!client) return showError("Supabase সংযোগ নেই।");

showError("পণ্য সেভ হচ্ছে...");

try {
const id = el("productId").value;
const old = items.find(p => String(p.id) === id);

let imageUrl = old?.image_url || null;
const file = el("image").files[0];

// IMAGE UPLOAD: bucket name is images
if (file) {
  if (!file.type.startsWith("image/")) {
    return showError("শুধু ছবি আপলোড করা যাবে।");
  }

  const ext = file.name.split(".").pop().toLowerCase();
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await client.storage
    .from("images")
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (uploadError) {
    return showError("ছবি আপলোড সমস্যা: " + uploadError.message);
  }

  imageUrl = client.storage
    .from("images")
    .getPublicUrl(path).data.publicUrl;
}

const row = {
  name: el("name").value.trim(),
  price: Number(el("price").value),
  description: el("description").value.trim(),
  category_id: el("category").value || null,
  image_url: imageUrl,
  is_active: el("active").checked
};

const result = id
  ? await client.from("products").update(row).eq("id", id)
  : await client.from("products").insert(row);

if (result.error) {
  return showError("Save error: " + result.error.message);
}

showError("পণ্য সেভ হয়েছে!");

el("productForm").reset();
el("productId").value = "";
el("active").checked = true;

await loadItems();

} catch (error) {
showError("সমস্যা: " + error.message);
}
};

// RESET FORM
el("resetBtn").onclick = () => {
el("productForm").reset();
el("productId").value = "";
el("active").checked = true;
};

// EDIT PRODUCT
window.editItem = id => {
const p = items.find(x => String(x.id) === String(id));
if (!p) return;

el("productId").value = p.id;
el("name").value = p.name;
el("price").value = p.price;
el("description").value = p.description || "";
el("category").value = p.category_id || "";
el("active").checked = !!p.is_active;

window.scrollTo({ top: 0, behavior: "smooth" });
};

// DELETE PRODUCT
window.deleteItem = async id => {
if (!confirm("এই পণ্যটি মুছে ফেলবেন?")) return;

const { error } = await client
.from("products")
.delete()
.eq("id", id);

if (error) return showError(error.message);

showError("পণ্য মুছে ফেলা হয়েছে।");
await loadItems();
};

// ADD CATEGORY
el("addCategory").onclick = async () => {
const name = el("newCategory").value.trim();

if (!name) return alert("ক্যাটাগরির নাম লিখুন।");

const { error } = await client
.from("categories")
.insert({ name });

if (error) return showError(error.message);

el("newCategory").value = "";
showError("ক্যাটাগরি যোগ হয়েছে।");

await loadCategories();
};

// RESTORE SESSION
if (client) {
client.auth.getSession().then(({ data, error }) => {
if (error) return showError(error.message);
if (data.session) boot();
});
}
