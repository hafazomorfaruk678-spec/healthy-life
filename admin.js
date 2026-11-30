const cfg=window.HEALTHY_LIFE_CONFIG||{};
const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes("YOUR-PROJECT")&&window.supabase;
const statusBox=document.getElementById("status");
let client=null,categories=[],items=[];
const el=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(configured){client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);statusBox.textContent="Supabase সংযোগ প্রস্তুত। অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।";}
else{statusBox.textContent="Supabase চালু করতে config.example.js ফাইলটি config.js নামে কপি করে Project URL ও anon key বসান।";}
el("loginBtn").onclick=async()=>{if(!client)return alert("আগে config.js সেটআপ করুন।");const {error}=await client.auth.signInWithPassword({email:el("email").value,password:el("password").value});if(error){statusBox.textContent=error.message;return;}await boot();};
el("logoutBtn").onclick=async()=>{await client.auth.signOut();el("panel").classList.add("hidden");el("loginCard").classList.remove("hidden");};
async function boot(){const {data:{user}}=await client.auth.getUser();if(!user)return;el("loginCard").classList.add("hidden");el("panel").classList.remove("hidden");statusBox.textContent="লগইন হয়েছে।";await loadCategories();await loadItems();}
async function loadCategories(){const {data,error}=await client.from("categories").select("id,name").order("name");if(error){statusBox.textContent="Categories error: "+error.message;return;}categories=data||[];el("category").innerHTML=categories.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");}
async function loadItems(){const {data,error}=await client.from("products").select("id,name,price,is_active,description,image_url,category_id").order("created_at",{ascending:false});if(error){statusBox.textContent="Products error: "+error.message;return;}items=data||[];el("productRows").innerHTML=items.map(p=>`<tr><td>${esc(p.name)}</td><td>৳ ${p.price}</td><td>${p.is_active?"সক্রিয়":"লুকানো"}</td><td><button class="btn secondary" onclick="editItem('${p.id}')">এডিট</button><button class="btn" onclick="deleteItem('${p.id}')">ডিলিট</button></td></tr>`).join("");}
el("productForm").onsubmit=async e=>{e.preventDefault();let imageUrl=null;const id=el("productId").value;const old=items.find(p=>String(p.id)===id);imageUrl=old?.image_url||null;const file=el("image").files[0];if(file){const ext=file.name.split(".").pop().toLowerCase();const path=`${crypto.randomUUID()}.${ext}`;const {error:upErr}=await client.storage.from("product-images").upload(path,file,{upsert:false});if(upErr){statusBox.textContent="ছবি আপলোড হয়নি: "+upErr.message;return;}imageUrl=client.storage.from("product-images").getPublicUrl(path).data.publicUrl;}
const row={name:el("name").value.trim(),price:Number(el("price").value),description:el("description").value.trim(),category_id:el("category").value||null,image_url:imageUrl,is_active:el("active").checked};
const result=id?await client.from("products").update(row).eq("id",id):await client.from("products").insert(row);
if(result.error){statusBox.textContent="Save error: "+result.error.message;return;}statusBox.textContent="পণ্য সেভ হয়েছে।";el("productForm").reset();el("productId").value="";el("active").checked=true;await loadItems();};
el("resetBtn").onclick=()=>{el("productForm").reset();el("productId").value="";el("active").checked=true;};
window.editItem=id=>{const p=items.find(x=>String(x.id)===String(id));if(!p)return;el("productId").value=p.id;el("name").value=p.name;el("price").value=p.price;el("description").value=p.description||"";el("category").value=p.category_id||"";el("active").checked=!!p.is_active;window.scrollTo({top:0,behavior:"smooth"});};
window.deleteItem=async id=>{if(!confirm("এই পণ্যটি মুছে ফেলবেন?"))return;const {error}=await client.from("products").delete().eq("id",id);if(error){statusBox.textContent=error.message;return;}await loadItems();};
el("addCategory").onclick=async()=>{const name=el("newCategory").value.trim();if(!name)return;const {error}=await client.from("categories").insert({name});if(error){statusBox.textContent=error.message;return;}el("newCategory").value="";await loadCategories();};
if(client){client.auth.getSession().then(({data})=>{if(data.session)boot();});}
