const cfg = window.HEALTHY_LIFE_CONFIG || {};
const whatsapp = (cfg.whatsappNumber || "8801971806789").replace(/\D/g, "");
const waLink = (message) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
document.getElementById("headerOrder").href = waLink("আসসালামু আলাইকুম, আমি হেলদি লাইফ থেকে পণ্য অর্ডার করতে চাই।");
document.getElementById("contactOrder").href = waLink("আসসালামু আলাইকুম, হেলদি লাইফের পণ্য সম্পর্কে জানতে চাই।");
document.getElementById("year").textContent = new Date().getFullYear();

const demoProducts = [
 {id:"1",name:"দেশি হলুদের গুঁড়া",description:"বাছাইকৃত হলুদ নিজস্ব মেশিনে ভাঙানো",price:250,category_name:"মসলা",image_url:""},
 {id:"2",name:"মরিচের গুঁড়া",description:"বাছাইকৃত শুকনা মরিচের গুঁড়া",price:300,category_name:"মসলা",image_url:""},
 {id:"3",name:"জিরার গুঁড়া",description:"সুগন্ধি জিরা থেকে প্রস্তুত",price:450,category_name:"মসলা",image_url:""},
 {id:"4",name:"ধনিয়ার গুঁড়া",description:"বাছাইকৃত ধনিয়া থেকে প্রস্তুত",price:220,category_name:"মসলা",image_url:""},
 {id:"5",name:"খাঁটি মধু",description:"পণ্যের বিস্তারিত জানতে যোগাযোগ করুন",price:0,category_name:"অন্যান্য",image_url:""},
 {id:"6",name:"গাওয়া ঘি",description:"পণ্যের বিস্তারিত জানতে যোগাযোগ করুন",price:0,category_name:"অন্যান্য",image_url:""},
 {id:"7",name:"সরিষার তেল",description:"পণ্যের বিস্তারিত জানতে যোগাযোগ করুন",price:0,category_name:"অন্যান্য",image_url:""},
 {id:"8",name:"লাল চাল",description:"পণ্যের বিস্তারিত জানতে যোগাযোগ করুন",price:0,category_name:"অন্যান্য",image_url:""}
];
const supabaseReady = cfg.supabaseUrl && cfg.supabaseAnonKey && !cfg.supabaseUrl.includes("YOUR-PROJECT") && window.supabase;
const db = supabaseReady ? window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey) : null;
let products = demoProducts;
let selectedCategory = "all";

function renderFilters(items){
 const cats = [...new Set(items.map(p=>p.category_name).filter(Boolean))];
 document.getElementById("categoryFilters").innerHTML =
 `<button class="filter ${selectedCategory==="all"?"active":""}" data-category="all">সব পণ্য</button>`+
 cats.map(c=>`<button class="filter ${selectedCategory===c?"active":""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("");
 document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{selectedCategory=b.dataset.category;renderFilters(products);renderProducts();}));
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderProducts(){
 const shown=products.filter(p=>p.is_active!==false && (selectedCategory==="all"||p.category_name===selectedCategory));
 document.getElementById("productGrid").innerHTML=shown.length?shown.map(p=>`
 <article class="product-card"><div class="product-image">${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}">`:"✿"}</div>
 <div class="product-info"><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"")}</p>
 <div class="product-bottom"><span class="price">${Number(p.price)>0?`৳ ${Number(p.price)}`:"দাম জানতে কল করুন"}</span>
 <button class="buy-btn" data-buy="${escapeHtml(p.id)}">অর্ডার</button></div></div></article>`).join(""):`<p>এই ক্যাটাগরিতে এখনো পণ্য যোগ করা হয়নি।</p>`;
 document.querySelectorAll("[data-buy]").forEach(b=>b.addEventListener("click",()=>{const p=products.find(x=>String(x.id)===b.dataset.buy);window.open(waLink(`আসসালামু আলাইকুম, আমি ${p.name} অর্ডার করতে চাই।${Number(p.price)>0?` দাম: ৳${p.price}`:""} পরিমাণ: `),"_blank");}));
}
async function loadProducts(){
 if(db){
   const {data,error}=await db.from("products").select("id,name,description,price,image_url,is_active,categories(name)").eq("is_active",true).order("created_at",{ascending:false});
   if(!error && data){products=data.map(p=>({...p,category_name:p.categories?.name||"অন্যান্য"}));}
   else console.warn("Supabase products load failed:",error);
 }
 renderFilters(products);renderProducts();
}
loadProducts();
