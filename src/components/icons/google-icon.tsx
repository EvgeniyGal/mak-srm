// src/components/icons/google-icon.tsx
import * as React from "react";

// SVG content from https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg
const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width="1em" // Default size, can be overridden by className or style
    height="1em"
    {...props} // Spread other props like className, style, etc.
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.44 0 6.32 1.18 8.63 3.31L38.5 7.04C34.61 3.61 29.78 1.5 24 1.5 15 1.5 7.53 6.17 4.1 13.45l6.18 4.73C11.74 12.64 17.5 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.18 24.49c0-1.64-.15-3.21-.42-4.73H24v8.98h12.45c-.54 2.9-2.17 5.36-4.62 7.02l5.96 4.61C41.65 36.33 44.83 31 46.18 24.49z"
    />
    <path
      fill="#FBBC05"
      d="M10.28 18.18c-.65 2.02-.65 4.2 0 6.22l-6.18 4.73C2.1 25.54 1.5 21.8 1.5 18c0-3.8.6-7.54 2.68-10.9l6.1 4.68z"
    />
    <path
      fill="#34A853"
      d="M24 46.5c5.78 0 10.61-1.9 14.13-5.18l-5.96-4.61c-1.92 1.29-4.37 2.07-7.17 2.07-6.5 0-12.26-3.14-13.72-8.67l-6.18 4.73C7.53 40.33 15 46.5 24 46.5z"
    />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export default GoogleIcon;
