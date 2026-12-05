import React from "react";
import "./Footer.css";

export default function Footer() {
const leftDealers = [
"পিওরো (সজীব গ্রুপ)",
"কিউট ডায়াপার",
"ইজি ইন্ডাস্ট্রিজ লি.",
"কুইন্স ক্যাফে লি."
];

const rightDealers = [
"প্যারাগন টি",
"এটিআই টিস্যু ইন্ডাস্ট্রিজ লি.",
"মুসকান ড্রিংকিং ওয়াটার",
"ফেদার টিস্যু (বেঙ্গল গ্রুপ)"
];

return (
<>
<footer className="hl-footer">
<div className="hl-footer-content">

      <h2>অর্ডার করতে যোগাযোগ করুন</h2>

      <p>কাশিপুর [দক্ষিণ বাজার], সোনাইমুড়ী, নোয়াখালী</p>

      <p>
        আরএস টাওয়ার, কানকিরহাট পূর্ব বাজার,
        ডিবি রোড, সেনবাগ, নোয়াখালী
      </p>

      <p className="hl-phone">
        ফোন / WhatsApp: +880 1840-298392
      </p>

      <h2 className="hl-dealer-title">ডিলার শিপ</h2>

      <div className="hl-dealer-list">
        <div>
          {leftDealers.map((name, index) => (
            <p key={index}>{name}</p>
          ))}
        </div>

        <div>
          {rightDealers.map((name, index) => (
            <p key={index}>{name}</p>
          ))}
        </div>
      </div>

      <p className="hl-copyright">
        © 2026 হেলদি লাইফ। সর্বস্বত্ব সংরক্ষিত।
      </p>

      <div className="hl-logo-badge">
        <img src="/logo.png" alt="Healthy Life Logo" />
      </div>

    </div>

    <a href="#admin" className="hl-admin">
      এডমিন
    </a>
  </footer>

  <a
    className="hl-whatsapp"
    href="https://wa.me/8801840298392"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="WhatsApp"
  >
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#25D366"
        d="M16 2.5A13.4 13.4 0 0 0 4.5 22.8L2.7 29.5l6.9-1.8A13.5 13.5 0 1 0 16 2.5Z"
      />
      <path
        fill="#fff"
        d="M16 5a11 11 0 0 0-9.4 16.7l.3.5-1.1 4 4.1-1.1.5.3A11 11 0 1 0 16 5Zm6.1 15.8c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.2-2.1-.1-.5-.2-1.2-.4-2-.8-3.5-1.5-5.8-5.1-6-5.4-.2-.3-1.4-1.8-1.4-3.4s.8-2.4 1.1-2.7c.3-.3.6-.4.9-.4h.6c.2 0 .4 0 .6.5l.9 2.2c.1.2.1.4 0 .6-.1.2-.2.4-.4.6l-.6.7c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.8 1.8.3.1.5.1.7-.1l1-1.2c.2-.3.4-.3.7-.2l2.1 1c.3.1.5.2.5.4 0 .2 0 .9-.3 1.7Z"
      />
    </svg>
  </a>
</>

);
}
