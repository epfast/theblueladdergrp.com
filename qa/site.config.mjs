// The only file to change when copying this setup to another client site.
export default {
  liveUrl: "https://www.theblueladdergrp.com",

  // The pages to check: every main page, and one of each repeating kind.
  pages: [
    "/",
    "/about",
    "/services",
    "/eos-for-contractors",
    "/blog",
    "/contact",
  ],

  // Menu labels and where each one must lead.
  menu: [
    { label: "About", path: "/about" },
    { label: "Services", path: "/services" },
    { label: "EOS for Contractors", path: "/eos-for-contractors" },
    { label: "Blog", path: "/blog" },
    { label: "Contact Us", path: "/contact" },
    { label: "Home", path: "/" },
  ],
  // Only for sites whose phone menu holds other pages than the desktop one.
  // Add "under" when a heading in the menu must be tapped first.
  phoneMenu: null,
  // The button that opens the menu on a phone. Null finds it by its name.
  menuButton: "header button",

  // Pages that must have a form. With an id, it must be that embedded
  // GoHighLevel form; without one, a built-in form is accepted as well.
  forms: [
    { path: "/contact", id: "PeEO6YvrwUSktwrmCFTZ" },
  ],
  formHosts: [
    "https://hub.lumierepixel.com",
    "https://links.lumierepixel.com",
    "https://hub.sjfast.com",
    "https://links.sjfast.com",
  ],

  // Site themes a visitor can pick. Null means the site has no theme switch.
  themes: [null],

  // Faults that were already there when checks began, and do no visible harm.
  knownProblems: [],

  // Moving decoration and third-party boxes, hidden in screenshots so that they compare.
  hideInScreenshots: ["canvas", "iframe", "video"],
};
