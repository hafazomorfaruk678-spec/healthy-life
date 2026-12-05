import React from "react";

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
      <style>{`
        .healthy-footer-wrapper {
          width: 100%;
          display: flex;
          justify-content: center;
          padding: 20px 12px;
          font-family: inherit;
          box-sizing: border-box;
        }

        .healthy-footer-wrapper * {
          box-sizing: border-box;
        }

        .healthy-footer-box {
          width: 100%;
          max-width: 720px;
          aspect-ratio: 4 / 3;
          background: #3A0503;
          color: #FFF1DC;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 4% 5% 3%;
          border: none;
          outline: none;
          overflow: hidden;
        }

        .healthy-footer-box h2 {
          color: #FFF1DC;
          font-size: clamp(23px, 4vw, 36px);
          font-weight: 800;
          line-height: 1.5;
          margin: 0 0 12px;
        }

        .healthy-footer-address {
          width: 100%;
          font-size: clamp(14px, 2.5vw, 25px);
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .healthy-footer-address p {
          margin: 0;
        }

        .healthy-footer-phone {
          color: #FFF1DC;
          font-size: clamp(14px, 2.7vw, 25px);
          font-weight: 800;
          text-decoration: none;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .healthy-footer-dealer-heading {
          margin-top: 24px !important;
          margin-bottom: 12px !important;
        }

        .healthy-footer-dealers {
          width: 90%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          text-align: center;
          font-size: clamp(12px, 2.3vw, 22px);
          line-height: 1.8;
        }

        .healthy-footer-dealers p {
          margin: 0 0 3px;
          overflow-wrap: anywhere;
        }

        .healthy-footer-copyright {
          font-size: clamp(12px, 2.2vw, 21px);
          line-height: 1.6;
          margin: 16px 0 10px;
        }

        .healthy-footer-logo {
          width: clamp(85px, 12vw, 145px);
          aspect-ratio: 1 / 1;
          flex-shrink: 0;
          border-radius: 50%;
          background: #FFF1DC;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
          margin-top: auto;
        }

        .healthy-footer-logo img {
          width: 90%;
          height: 90%;
          object-fit: contain;
        }

        .healthy-footer-admin {
          position: absolute;
          left: 5%;
          bottom: 5%;
          color: #FFF1DC;
          font-size: 16px;
          text-decoration: none;
        }

        /* WhatsApp Floating Button */

        .healthy-footer-whatsapp {
          position: fixed;
          right: 18px;
          bottom: 192px;
          width: 55px;
          height: 55px;
          background: #25D366;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 99999;
          text-decoration: none;
        }

        .healthy-footer-whatsapp svg {
          width: 34px;
          height: 34px;
          fill: white;
        }

        /* Mobile Responsive */

        @media (max-width: 600px) {

          .healthy-footer-wrapper {
            padding: 15px 10px;
          }

          .healthy-footer-box {
            aspect-ratio: auto;
            min-height: 0;
            padding: 25px 13px 85px;
          }

          .healthy-footer-box h2 {
            font-size: 23px;
          }

          .healthy-footer-address {
            font-size: 14px;
            line-height: 1.9;
          }

          .healthy-footer-phone {
            font-size: 14px;
          }

          .healthy-footer-dealer-heading {
            margin-top: 24px !important;
          }

          .healthy-footer-dealers {
            width: 100%;
            gap: 8px;
            font-size: 12px;
            line-height: 1.9;
          }

          .healthy-footer-copyright {
            font-size: 11px;
            margin-top: 18px;
          }

          .healthy-footer-logo {
            width: 100px;
            margin-top: 15px;
          }

          .healthy-footer-admin {
            left: 12px;
            bottom: 15px;
            font-size: 13px;
          }

          .healthy-footer-whatsapp {
            width: 52px;
            height: 52px;
            right: 12px;
            bottom: 192px;
          }
        }
      `}</style>

      <footer className="healthy-footer-wrapper">

        <div className="healthy-footer-box">

          <h2>অর্ডার করতে যোগাযোগ করুন</h2>

          <div className="healthy-footer-address">
            <p>
              কাশিপুর [দক্ষিণ বাজার], সোনাইমুড়ী, নোয়াখালী
            </p>

            <p>
              আরএস টাওয়ার, কানকিরহাট পূর্ব বাজার,
              ডিবি রোড, সেনবাগ, নোয়াখালী
            </p>
          </div>

          <a
            className="healthy-footer-phone"
            href="https://wa.me/8801840298392"
          >
            ফোন / WhatsApp: +880 1840-298392
          </a>

          <h2 className="healthy-footer-dealer-heading">
            ডিলার শিপ
          </h2>

          <div className="healthy-footer-dealers">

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

          <div className="healthy-footer-copyright">
            © 2026 হেলদি লাইফ। সর্বস্বত্ব সংরক্ষিত।
          </div>

          <div className="healthy-footer-logo">
            <img src="/logo.png" alt="Healthy Life" />
          </div>

          <a href="/admin" className="healthy-footer-admin">
            এডমিন
          </a>

        </div>

      </footer>

      {/* WhatsApp Floating Icon */}

      <a
        href="https://wa.me/8801840298392"
        className="healthy-footer-whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
      >
        <svg viewBox="0 0 32 32">
          <path d="M16 .5A15.5 15.5 0 0 0 2.7 24l-2 7.3 7.5-2A15.5 15.5 0 1 0 16 .5zm0 28a12.5 12.5 0 0 1-6.4-1.8l-.5-.3-4.4 1.2 1.2-4.3-.3-.5A12.5 12.5 0 1 1 16 28.5zm6.9-9.4c-.4-.2-2.3-1.1-2.7-1.2-.4-.1-.6-.2-.9.2-.3.4-1 1.2-1.2 1.4-.2.3-.4.3-.8.1-.4-.2-1.6-.6-3-1.9-1.1-1-1.9-2.2-2.1-2.6-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.7.1-.3 0-.5 0-.7-.1-.2-.9-2.1-1.2-2.8-.3-.7-.6-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.3-1.4 3.2s1.4 3.7 1.6 3.9c.2.3 2.7 4.1 6.5 5.7 3.8 1.6 3.8 1.1 4.5 1 .7-.1 2.3-.9 2.6-1.8.3-.9.3-1.6.2-1.8-.1-.2-.4-.3-.8-.5z"/>
        </svg>
      </a>
    </>
  );
}
