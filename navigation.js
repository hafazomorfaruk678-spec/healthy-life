(function () {
"use strict";

// আগে থেকে নেভিগেশন থাকলে দ্বিতীয়বার তৈরি করবে না
if (document.querySelector(".bottom-navigation")) return;

const nav = document.createElement("nav");
nav.className = "bottom-navigation";
nav.setAttribute("aria-label", "মোবাইল নেভিগেশন");

nav.innerHTML = `
<a href="index.html#home" class="bottom-nav-item">
<span class="nav-icon">⌂</span>
<span>HOME</span>
</a>

<a href="index.html#products" class="bottom-nav-item">
  <span class="nav-icon">⌕</span>
  <span>SEARCH</span>
</a>

<button type="button" class="bottom-nav-item bottom-nav-cart" id="bottomOpenCart">
  <span class="nav-icon">🛒</span>
  <span>CART</span>
  <span id="bottomCartCount">0</span>
</button>

<a href="index.html#products" class="bottom-nav-item bottom-nav-menu">
  <span class="nav-icon">☰</span>
  <span>MENU</span>
</a>

<a href="account.html" class="bottom-nav-item">
  <span class="nav-icon">♙</span>
  <span>ACCOUNT</span>
</a>

`;

const style = document.createElement("style");

style.textContent = `
.bottom-navigation {
position: fixed;
left: 0;
right: 0;
bottom: 0;
height: 58px;
padding-bottom: env(safe-area-inset-bottom);
background: #fffdf8;
border-top: 1px solid #E9DFD2;
display: flex;
align-items: center;
justify-content: space-around;
z-index: 99999;
box-sizing: content-box;
}

.bottom-navigation .bottom-nav-item {
  flex: 1;
  height: 100%;
  border: 0;
  background: transparent;
  color: #795438;
  text-decoration: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  font-family: Arial, sans-serif;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  position: relative;
}

.bottom-navigation .nav-icon {
  font-size: 21px;
  line-height: 22px;
}

.bottom-navigation .bottom-nav-item:active {
  opacity: .65;
}

.bottom-navigation #bottomCartCount {
  position: absolute;
  top: 4px;
  right: 22%;
  min-width: 15px;
  height: 15px;
  padding: 0 3px;
  border-radius: 20px;
  background: #C0392B;
  color: white;
  font-size: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
}

body {
  padding-bottom: 75px !important;
}

`;

document.head.appendChild(style);
document.body.appendChild(nav);

// অন্য পেজে CART চাপলে checkout পেজে যাবে
nav.querySelector("#bottomOpenCart").addEventListener("click", function () {
const drawer = document.getElementById("cartDrawer");

if (drawer) {
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");

  const backdrop = document.getElementById("cartBackdrop");
  if (backdrop) backdrop.classList.add("show");
} else {
  window.location.href = "checkout.html";
}

});

})();
