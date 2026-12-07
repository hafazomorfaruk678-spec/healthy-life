const cfg=window.HEALTHY_LIFE_CONFIG||{},$=id=>document.getElementById(id),KEY="healthy_life_cart_v1";

if(!window.supabase||!cfg.supabaseUrl||!cfg.supabaseAnonKey){
 if($("productGrid"))$("productGrid").textContent="Supabase সংযোগ পাওয়া যায়নি। config.js পরীক্ষা করুন।";
 throw Error("Supabase config missing");
}

const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);

let products=[],selectedCategory="all",searchText="";

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const safe=u=>{
 try{
  let x=new URL(u,location.origin);
  return /^https?:$/.test(x.protocol)?x.href:"";
 }catch{return "";}
};

const money=n=>"৳ "+Number(n||0).toLocaleString("en-BD");

let cart=[];
try{
 cart=JSON.parse(localStorage.getItem(KEY)||"[]");
 if(!Array.isArray(cart))cart=[];
}catch{}

function saveCart(){
 localStorage.setItem(KEY,JSON.stringify(cart));
 renderCart();
}

function renderCart(){
 if($("cartCount"))$("cartCount").textContent=cart.reduce((n,p)=>n+Number(p.quantity),0);

 if(!$("cartItems"))return;

 if(!cart.length){
  $("cartItems").innerHTML='<p class="cart-empty">আপনার কার্ট খালি</p>';
  $("cartTotal").textContent=money(0);
  $("cartCheckout").classList.add("disabled");
  return;
 }

 $("cartItems").innerHTML=cart.map(p=>`
 <div class="cart-line">
  <img src="${esc(safe(p.image))}" alt="">
  <div>
   <h3>${esc(p.name)}</h3>
   <p>${money(p.price)} × ${p.quantity}</p>
   <div class="quantity-controls">
    <button data-act="minus" data-id="${esc(p.id)}">−</button>
    ${p.quantity}
    <button data-act="plus" data-id="${esc(p.id)}">+</button>
   </div>
  </div>
  <button class="remove-cart-item" data-act="remove" data-id="${esc(p.id)}">মুছুন</button>
 </div>`).join("");

 $("cartTotal").textContent=money(cart.reduce((s,p)=>s+p.price*p.quantity,0));
 $("cartCheckout").classList.remove("disabled");
}

function openCart(){
 $("cartDrawer")?.classList.add("open");
 $("cartBackdrop")?.classList.add("open");
}

function addCart(p,buy){
 let old=cart.find(x=>String(x.id)===String(p.id));

 if(old)old.quantity++;
 else cart.push({
  id:p.id,
  name:p.name,
  price:Number(p.price),
  image:p.display_image,
  quantity:1
 });

 saveCart();

 if(buy)location.href="checkout.html";
 else openCart();
}

$("openCart")?.addEventListener("click",openCart);

$("closeCart")?.addEventListener("click",()=>{
 $("cartDrawer").classList.remove("open");
 $("cartBackdrop").classList.remove("open");
});

$("cartBackdrop")?.addEventListener("click",()=>{
 $("cartDrawer").classList.remove("open");
 $("cartBackdrop").classList.remove("open");
});

$("cartItems")?.addEventListener("click",e=>{
 let b=e.target.closest("[data-act]");
 if(!b)return;

 let p=cart.find(x=>String(x.id)===b.dataset.id);
 if(!p)return;

 if(b.dataset.act==="plus")p.quantity++;
 if(b.dataset.act==="minus")p.quantity=Math.max(1,p.quantity-1);
 if(b.dataset.act==="remove")cart=cart.filter(x=>String(x.id)!==b.dataset.id);

 saveCart();
});


/* HEADER SETTINGS */

const headerDefaults={
 background:"#E8D5BC",
 height:64,
 logo_size:54,
 logo_x:0,
 logo_y:0,
 site_name:"হেলদি লাইফ",
 name_size:27,
 name_color:"#49301D",
 name_x:0,
 name_y:0,
 logo_url:"20261203_113550.png"
};

async function loadHeaderSettings(){
 try{
  const {data,error}=await db
   .from("header_settings")
   .select("settings")
   .eq("id",1)
   .maybeSingle();

  if(error){
   console.error("Header settings error:",error.message);
   return;
  }

  const s={...headerDefaults,...(data?.settings||{})};

  applyHeaderSettings(s);

 }catch(e){
  console.error("Header settings could not load:",e);
 }
}

function applyHeaderSettings(s){

 const header=document.querySelector(".site-header");

 if(!header)return;

 /* Header background and height */

 header.style.backgroundColor=s.background||headerDefaults.background;

 header.style.height=Number(s.height||64)+"px";
 header.style.minHeight=Number(s.height||64)+"px";

 /* Logo */

 const logo=document.querySelector(".brand-logo");

 if(logo){

  const logoSize=Number(s.logo_size||54);

  logo.style.width=logoSize+"px";
  logo.style.height=logoSize+"px";
  logo.style.objectFit="contain";

  logo.style.transform=
   `translate(${Number(s.logo_x||0)}px,${Number(s.logo_y||0)}px)`;

  const logoUrl=safe(s.logo_url||headerDefaults.logo_url);

  if(logoUrl)logo.src=logoUrl;
 }

 /* Website name */

 const nameElement=
  document.querySelector(".brand-text strong")||
  document.querySelector(".brand strong");

 if(nameElement){

  nameElement.textContent=s.site_name||headerDefaults.site_name;

  nameElement.style.fontSize=Number(s.name_size||27)+"px";
  nameElement.style.color=s.name_color||headerDefaults.name_color;

  nameElement.style.transform=
   `translate(${Number(s.name_x||0)}px,${Number(s.name_y||0)}px)`;
 }

}


/* BANNERS */

async function loadBanners(){

 let s=$("bannerSection"),i=$("bannerImage");

 if(!s||!i)return;

 let {data,error}=await db.from("banners").select("*").order("sort");

 if(error)return;

 let b=(data||[]).find(x=>x.image);

 if(!b){
  s.style.display="none";
  return;
 }

 i.src=safe(b.image);
 s.style.display="block";

 let l=safe(b.link||"");

 i.onclick=l?()=>open(l,"_blank","noopener"):null;
}


/* PRODUCTS */

async function loadProducts(){

 let g=$("productGrid");

 if(!g)return;

 g.textContent="পণ্য লোড হচ্ছে...";

 let [c,r]=await Promise.all([
  db.from("categories").select("*").order("sort"),
  db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false})
 ]);

 if(r.error){
  g.textContent="পণ্য লোড হয়নি: "+r.error.message;
  return;
 }

 let map={};

 (c.data||[]).forEach(x=>{
  map[String(x.id)]=x.name_bn||x.name_en||"অন্যান্য";
 });

 products=(r.data||[]).map(p=>({
  ...p,
  category_name:map[String(p.category_id)]||"অন্যান্য",
  display_image:p.image_url||(Array.isArray(p.images)?p.images[0]:"")
 }));

 renderFilters();
 renderProducts();
}

function renderFilters(){

 let box=$("categoryFilters");

 if(!box)return;

 let cats=[...new Set(products.map(p=>p.category_name))];

 box.innerHTML=['all',...cats].map(c=>`
 <button class="filter ${selectedCategory===c?"active":""}" data-cat="${esc(c)}">
 ${c==="all"?"সব পণ্য":esc(c)}
 </button>`).join("");

 box.querySelectorAll("button").forEach(b=>{
  b.onclick=()=>{
   selectedCategory=b.dataset.cat;
   renderFilters();
   renderProducts();
  };
 });
}

function renderProducts(){

 let g=$("productGrid");

 if(!g)return;

 let shown=products.filter(p=>
  (selectedCategory==="all"||p.category_name===selectedCategory)&&
  (!searchText||(p.name||"").toLowerCase().includes(searchText))
 );

 if(!shown.length){
  g.textContent="দুঃখিত, কোনো পণ্য পাওয়া যায়নি।";
  return;
 }

 g.innerHTML=shown.map(p=>`
 <article class="product-card">
  <div class="product-image">
   ${safe(p.display_image)?`<img src="${esc(safe(p.display_image))}" alt="${esc(p.name)}">`:"ছবি পাওয়া যায়নি"}
  </div>
  <div class="product-info">
   <h3>${esc(p.name)}</h3>
   <p class="product-price">${money(p.price)}</p>
   <div class="product-actions">
    <button class="add-cart-btn" data-id="${esc(p.id)}" data-buy="0">Add to Cart</button>
    <button class="buy-now-btn" data-id="${esc(p.id)}" data-buy="1">Buy Now</button>
   </div>
  </div>
 </article>`).join("");

 g.querySelectorAll("[data-id]").forEach(b=>{
  b.onclick=()=>{
   let p=products.find(x=>String(x.id)===b.dataset.id);
   if(p)addCart(p,b.dataset.buy==="1");
  };
 });
}


/* SEARCH */

$("headerSearchForm")?.addEventListener("submit",e=>{

 e.preventDefault();

 searchText=($("productSearch").value||"").trim().toLowerCase();

 selectedCategory="all";

 renderFilters();
 renderProducts();

 $("products")?.scrollIntoView({behavior:"smooth"});
});

$("clearSearch")?.addEventListener("click",()=>{
 $("productSearch").value="";
 searchText="";
 renderProducts();
});


/* START */

renderCart();

Promise.all([
 loadHeaderSettings(),
 loadBanners(),
 loadProducts()
]).catch(e=>{
 console.error(e);

 if($("productGrid")){
  $("productGrid").textContent="ওয়েবসাইট লোড করতে সমস্যা হয়েছে।";
 }
});
