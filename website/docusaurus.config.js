// @ts-check
/** @type {import('@docusaurus/types').Config} */
module.exports = {
  title: "OpenInnovation Handbook",
  tagline: "Run an innovation challenge from registration to awards.",
  url: "https://salnikov.no",
  baseUrl: "/OpenInnovation/",
  trailingSlash: true,
  favicon: "openinnovation-mark.svg",
  onBrokenLinks: "throw",
  onBrokenAnchors: "throw",
  markdown: { hooks: { onBrokenMarkdownLinks: "throw", onBrokenMarkdownImages: "throw" } },
  staticDirectories: ["../public/brand"],
  presets: [
    ["classic", {
      docs: {
        path: "../docs",
        routeBasePath: "/",
        sidebarPath: require.resolve("./sidebars.js"),
      },
      blog: false,
      pages: false,
      theme: { customCss: require.resolve("./handbook.css") },
    }],
  ],
  themes: [
    ["@easyops-cn/docusaurus-search-local", {
      hashed: true,
      docsDir: "../docs",
      docsRouteBasePath: "/",
      indexBlog: false,
      highlightSearchTermsOnTargetPage: true,
    }],
  ],
  themeConfig: {
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: "OpenInnovation Handbook",
      logo: { alt: "", src: "openinnovation-mark.svg" },
      items: [
        { href: "https://openinnovation.salnikov.no/", label: "Open platform", position: "right" },
        { href: "https://github.com/webmaxru/OpenInnovation", label: "GitHub", position: "right" },
      ],
    },
  },
};
