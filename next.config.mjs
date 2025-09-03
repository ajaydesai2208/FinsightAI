/** @type {import('next').NextConfig} */
const baseConfig = {
    images: {
        // Enable Next Image Optimization for better performance
    },
};

// Optional bundle analyzer without forcing an extra dependency at runtime
function withBundleAnalyzer(config) {
    if (process.env.ANALYZE !== 'true') return config;
    try {
        const withNextBundleAnalyzer = require('@next/bundle-analyzer')({
            enabled: true,
            openAnalyzer: false,
            analyzerMode: 'static',
            reportFilename: ({ isServer }) => `analyze/${isServer ? 'server' : 'client'}.html`,
        });
        return withNextBundleAnalyzer(config);
    } catch {
        return config;
    }
}

const nextConfig = withBundleAnalyzer(baseConfig);

export default nextConfig;
