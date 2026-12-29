/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  images: { loader: 'akamai', path: '' },
  poweredByHeader: false,
  experimental: { cpus: 3 },
};
