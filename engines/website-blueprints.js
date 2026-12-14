const INDUSTRIES = {
 restaurant: {
  label: "Restaurant / food service",
  customerFeatures: ["menu grouped by category", "dish photos and descriptions", "prices supplied by owner", "cart or order summary", "pickup/delivery choice", "WhatsApp order handoff containing dish names, quantities, options, prices and total", "opening hours", "location and contact details"],
  ownerFeatures: ["menu and price management", "incoming order management", "order status workflow", "customer contact details with consent", "sales and popular-item reporting"],
  futureBackend: ["persistent product/menu database", "secure owner dashboard and staff roles", "validated order API", "order notifications", "consent-based customer follow-up automation"]
 },
 hotel: {
  label: "Hotel / accommodation",
  customerFeatures: ["room categories and photo gallery", "room amenities", "guest capacity", "availability search by check-in/check-out and guests", "booking request with guest details", "clear booking status and cancellation policy", "location and contact"],
  ownerFeatures: ["room and rate management", "availability calendar", "reservation management", "guest records", "check-in/check-out status"],
  futureBackend: ["room inventory and availability database", "double-booking prevention", "reservation API", "secure staff dashboard", "email/WhatsApp booking notifications"]
 },
 barber: {
  label: "Barber shop / salon",
  customerFeatures: ["service menu and duration", "barber/stylist profiles", "price list supplied by owner", "photo gallery", "date and time booking request", "staff selection", "booking confirmation status", "WhatsApp booking handoff with service, staff, date, time and price"],
  ownerFeatures: ["staff schedules", "appointment calendar", "service and price management", "customer appointment history", "reschedule/cancel workflow"],
  futureBackend: ["real availability and slot locking", "booking database", "staff accounts and permissions", "appointment reminders with opt-in", "repeat-visit campaigns with consent and unsubscribe"]
 },
 ecommerce: {
  label: "Online shop / ecommerce",
  customerFeatures: ["product catalogue and categories", "product details and gallery", "variant and quantity selection", "cart and order summary", "delivery details", "WhatsApp checkout handoff with item, variant, quantity, price and total when requested"],
  ownerFeatures: ["product and stock management", "order management", "customer records", "discount management", "sales reporting"],
  futureBackend: ["product and inventory database", "secure checkout/order API", "payment provider integration", "stock reservation", "customer account and order history"]
 },
 generic: {
  label: "General business / service website",
  customerFeatures: ["clear services and value proposition", "about and contact sections", "gallery or portfolio where relevant", "quote/contact request form", "WhatsApp contact when requested", "mobile responsive navigation"],
  ownerFeatures: ["editable business content", "lead/contact request inbox", "basic analytics"],
  futureBackend: ["secure lead storage", "owner dashboard", "notification and consent controls"]
 }
};

export function classifyWebsiteIndustry(message = "") {
 const value=String(message).toLowerCase();
 if(/\\b(hotel|resort|guest ?house|lodge|accommodation|room booking)\\b/.test(value)) return "hotel";
 if(/\\b(barber|barbershop|hair salon|salon|beauty salon|nail salon|spa|stylist)\\b/.test(value)) return "barber";
 if(/\\b(restaurant|food|cafe|café|eatery|food truck|catering|menu|takeaway|takeout)\\b/.test(value)) return "restaurant";
 if(/\\b(e-?commerce|online shop|online store|shopping website|fashion store|product catalogue|product catalog|sell products)\\b/.test(value)) return "ecommerce";
 return "generic";
}

export function getWebsiteBlueprint(message = "") {
 const industry=classifyWebsiteIndustry(message);
 return {industry,...INDUSTRIES[industry]};
}
