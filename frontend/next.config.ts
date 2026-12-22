import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  // Baseline framing/referrer/content-type policy; full script/connect CSP needs deployment inventory.
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'" },
    ] }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/login",
        destination: "/frontend_auth/auth_login/login_credentials_and_demo_access",
        permanent: false,
      },
      {
        source: "/frontend_auth",
        destination: "/frontend_auth/auth_login/login_credentials_and_demo_access",
        permanent: false,
      },
      {
        source: "/frontend_auth/auth/login",
        destination: "/frontend_auth/auth_login/login_credentials_and_demo_access",
        permanent: false,
      },
      {
        source: "/frontend_auth/auth_login",
        destination: "/frontend_auth/auth_login/login_credentials_and_demo_access",
        permanent: false,
      },
      {
        source: "/landing",
        destination: "/frontend_public/public_landing",
        permanent: false,
      },
      {
        source: "/frontend_public",
        destination: "/frontend_public/public_landing",
        permanent: false,
      },
      {
        source: "/trainer",
        destination: "/frontend_trainer/trainer_dashboard/dashboard_overview",
        permanent: false,
      },
      {
        source: "/trainer/dashboard",
        destination: "/frontend_trainer/trainer_dashboard/dashboard_overview",
        permanent: false,
      },
      {
        source: "/trainer/members",
        destination: "/frontend_trainer/trainer_members/members_directory_and_profile",
        permanent: false,
      },
      {
        source: "/frontend_trainer",
        destination: "/frontend_trainer/trainer_dashboard/dashboard_overview",
        permanent: false,
      },
      {
        source: "/frontend_trainer/trainer_dashboard",
        destination: "/frontend_trainer/trainer_dashboard/dashboard_overview",
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
