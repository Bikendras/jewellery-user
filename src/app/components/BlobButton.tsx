"use client";

import React from "react";

type BlobButtonProps = {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
};

export default function BlobButton({ children, className = "", onClick }: BlobButtonProps) {
  return (
    <>
      <button onClick={onClick} className={`blob-btn ${className}`}>
        {children}

        <span className="blob-btn__inner">
          <span className="blob-btn__blobs">
            <span className="blob-btn__blob"></span>
            <span className="blob-btn__blob"></span>
            <span className="blob-btn__blob"></span>
            <span className="blob-btn__blob"></span>
          </span>
        </span>
      </button>

      {/* GOO FILTER */}
      <svg className="absolute w-0 h-0">
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="10"></feGaussianBlur>

            <feColorMatrix
              in="blur"
              mode="matrix"
              values="
                1 0 0 0 0  
                0 1 0 0 0  
                0 0 1 0 0  
                0 0 0 21 -7
              "
              result="goo"
            ></feColorMatrix>

            <feBlend in="SourceGraphic" in2="goo" result="mix"></feBlend>
          </filter>
        </defs>
      </svg>

      <style jsx>{`
        .blob-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: 16px 42px;
          border: 1.5px solid #caa46d;
          background: transparent;
          color: #caa46d;
          font-size: 14px;
          font-weight: 500;
          letter-spacing: 3px;
          text-transform:  ;
          cursor: pointer;
          transition: color 0.45s ease;
          z-index: 1;

          /* SQUARE CORNERS */
          border-radius: 0px;
        }

        .blob-btn:hover {
          color: white;
        }

        .blob-btn::before {
          content: "";
          position: absolute;
          inset: 0;
          border: 1.5px solid #caa46d;
          z-index: 1;

          /* SQUARE */
          border-radius: 0px;
        }

        .blob-btn__inner {
          position: absolute;
          inset: 0;
          overflow: hidden;
          background: transparent;
          z-index: -1;

          /* SQUARE */
          border-radius: 0px;
        }

        .blob-btn__blobs {
          position: relative;
          display: block;
          height: 100%;
          filter: url("#goo");
        }

        .blob-btn__blob {
          position: absolute;
          top: 2px;
          width: 25%;
          height: 100%;
          background: #caa46d;
          border-radius: 100%;
          transform: translate3d(0, 150%, 0) scale(1.5);
          transition: transform 0.5s ease;
        }

        .blob-btn__blob:nth-child(1) {
          left: 0%;
          transition-delay: 0s;
        }

        .blob-btn__blob:nth-child(2) {
          left: 30%;
          transition-delay: 0.08s;
        }

        .blob-btn__blob:nth-child(3) {
          left: 60%;
          transition-delay: 0.16s;
        }

        .blob-btn__blob:nth-child(4) {
          left: 90%;
          transition-delay: 0.24s;
        }

        .blob-btn:hover .blob-btn__blob {
          transform: translateZ(0) scale(1.5);
        }
      `}</style>
    </>
  );
}
