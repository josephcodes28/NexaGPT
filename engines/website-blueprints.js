const SHARED_CAPABILITIES = {
 customerAssistant: [
  "a customer-facing AI assistant that answers from the business profile, published policies and live database records only",
  "the assistant must never invent prices, stock, opening hours, availability, delivery dates or booking status; when data is missing it must offer a human contact route",
  "store support conversations only with a clear customer notice and documented retention policy; owner review must require authentication"
 ],
 ownerMedia: [
  "an owner-managed image gallery with upload, preview, reorder, caption, alt text and delete controls",
  "product, room, service and portfolio images must be stored using configurable persistent object storage or a documented image-hosting integration; do not rely on temporary server filesystem storage",
  "use authenticated upload authorization or short-lived signed uploads, validate file type and size, and never expose storage credentials in browser code",
  "show upload progress and genuine success or failure; do not display a photo as saved until storage confirms it"
 ],
 customerRetention: [
  "customer follow-up reminders must be opt-in, record consent timestamp and channel, respect quiet hours and unsubscribe/withdrawal requests",
  "do not claim email, SMS or WhatsApp reminders are active unless a real provider is configured and delivery is verified",
  "provide owner controls to review, pause and cancel scheduled follow-ups; avoid duplicate reminders"
 ],
 reliability: [
  "mobile-first accessible responsive design with clear loading, empty, success and error states",
  "database-backed records for all workflows presented as real bookings, orders, customer accounts or inventory",
  "validate data on the server, use parameterized database queries and enforce authorization on every owner operation",
  "include a clear deployment and environment setup guide; distinguish configured integrations from optional setup"
 ]
};

const INDUSTRIES = {
 restaurant: {
  label: "Restaurant / food service",
  customerFeatures: ["menu grouped by category", "dish photos, descriptions, dietary/allergen notes supplied by owner", "prices supplied by owner", "cart or order summary with quantities and options", "pickup/delivery choice and address where applicable", "WhatsApp order handoff containing dish names, quantities, options, prices and total", "opening hours, location and contact details", "order status or clear WhatsApp handoff status"],
  ownerFeatures: ["menu, categories, photos and price management", "incoming order management and status updates", "pickup/delivery settings and service hours", "customer contact details with consent", "sales and popular-item reporting"],
  backendNeeds: ["menu/product and image records", "orders and order items", "transaction-safe order creation and stock updates where stock is tracked", "owner order management API", "consent-based repeat-order reminders"]
 },
 hotel: {
  label: "Hotel / accommodation",
  customerFeatures: ["room categories and photo gallery", "room amenities, capacity and owner-provided rates", "availability search by check-in/check-out and guest count", "booking request with guest details", "clear booking status, deposit/payment status only when integrated, and cancellation policy", "location and contact"],
  ownerFeatures: ["room, photos, amenities and rate management", "availability calendar", "reservation management and guest records", "check-in/check-out status", "blackout dates and room maintenance blocks"],
  backendNeeds: ["room inventory and availability database", "transaction-safe availability checks and double-booking prevention", "reservation API and guest records", "secure staff roles if multiple staff accounts are required", "consent-based booking reminders"]
 },
 barber: {
  label: "Barber shop / salon / spa",
  customerFeatures: ["service menu, duration and owner-supplied prices", "barber/stylist profiles and portfolio gallery", "date, time and staff selection", "live available appointment slots", "booking request and confirmation status", "WhatsApp booking handoff with service, staff, date, time and price when requested"],
  ownerFeatures: ["staff profiles and working schedules", "appointment calendar", "service, duration and price management", "customer appointment history", "reschedule/cancel workflow and blocked time"],
  backendNeeds: ["booking database and slot locking", "server-side availability checks to prevent double booking", "staff schedule and service APIs", "consent-based appointment reminders and repeat-visit follow-ups"]
 },
 ecommerce: {
  label: "Online shop / ecommerce",
  customerFeatures: ["product catalogue and categories", "multiple product photos and product detail gallery", "size, colour and other variants", "quantity selection, cart and order summary", "delivery details and shipping options", "WhatsApp checkout handoff with item, variant, quantity, price and total when requested", "clear checkout and payment status; never simulate a successful payment"],
  ownerFeatures: ["product, variant, photo and stock management", "order management and fulfilment status", "customer records and order history", "discount management", "sales and inventory reporting"],
  backendNeeds: ["products, variants, images, inventory, orders and order items", "transaction-safe stock reservation and overselling prevention", "payment provider integration only when configured and verified", "secure owner APIs and customer order lookup"]
 },
 clinic: {
  label: "Clinic / healthcare practice",
  customerFeatures: ["services and departments", "practitioner profiles and credentials supplied by clinic", "appointment request with date and service", "clinic hours, location and contact", "privacy notice and secure patient enquiry flow"],
  ownerFeatures: ["appointment schedule", "practitioner availability", "service and clinic information management", "patient enquiry inbox with restricted access"],
  backendNeeds: ["appointment records and schedule conflict prevention", "strict access controls and minimal collection of sensitive patient information", "no public display of patient records", "secure hosting and applicable privacy/compliance review before launch"]
 },
 realestate: {
  label: "Real estate / property agency",
  customerFeatures: ["property listings with photo galleries and video links", "sale/rent filters, location, price and property features supplied by agent", "property detail pages", "viewing appointment requests", "enquiry and WhatsApp contact with selected property details"],
  ownerFeatures: ["property listing, photo and availability management", "lead and enquiry inbox", "viewing appointment management", "listing status and agent profiles"],
  backendNeeds: ["property and media database", "search/filter API", "lead records and viewing appointments", "owner-controlled listing publication and archive"]
 },
 school: {
  label: "School / education",
  customerFeatures: ["programmes, classes and admissions information", "school gallery and facilities", "admission enquiry/application form", "calendar, announcements and contact", "fee information only when supplied by school"],
  ownerFeatures: ["programme and announcement management", "admission enquiry review", "gallery management", "calendar and application status"],
  backendNeeds: ["admission enquiry and application records", "role-protected staff dashboard", "privacy-aware student/guardian data handling", "optional student portal only when specifically requested"]
 },
 events: {
  label: "Events / tickets / venue",
  customerFeatures: ["event listings with dates, venue and image gallery", "ticket types and availability", "registration or booking", "attendee instructions and contact", "ticket/payment confirmation only after verified payment integration"],
  ownerFeatures: ["event and ticket inventory management", "registrations and attendee list", "capacity and check-in management", "event status and schedule updates"],
  backendNeeds: ["event, ticket and registration database", "transaction-safe ticket capacity control", "unique registration references", "payment integration only when configured and verified"]
 },
 fitness: {
  label: "Gym / fitness / coaching",
  customerFeatures: ["membership plans and services", "trainer profiles and class timetable", "class or consultation booking", "facility gallery and contact", "membership enquiry"],
  ownerFeatures: ["plans, trainer and class schedule management", "membership and booking records", "attendance and customer history", "consent-based renewal reminders"],
  backendNeeds: ["class capacity and booking records", "membership status and renewal dates", "trainer schedule and customer records", "consent-based reminders with unsubscribe"]
 },
 portfolio: {
  label: "Professional portfolio / creative studio",
  customerFeatures: ["project and image galleries", "project case studies", "services and biography", "contact or quote enquiry", "social and professional links supplied by owner"],
  ownerFeatures: ["project, image, caption and category management", "enquiry inbox", "featured project ordering"],
  backendNeeds: ["project and media database", "secure content management", "lead/contact request storage"]
 },
 generic: {
  label: "General business / service website",
  customerFeatures: ["clear services and value proposition", "about and contact sections", "gallery or portfolio where relevant", "quote/contact request form", "WhatsApp contact when requested", "mobile responsive navigation"],
  ownerFeatures: ["editable business content and gallery", "lead/contact request inbox", "basic analytics"],
  backendNeeds: ["secure lead storage", "owner dashboard", "notification and consent controls"]
 }
};

export function classifyWebsiteIndustry(message = "") {
 const value=String(message).toLowerCase();
 if (/\\b(hotel|resort|guest ?house|lodge|accommodation|room booking)\\b/.test(value)) return "hotel";
 if (/\\b(barber|barbershop|hair salon|salon|beauty salon|nail salon|spa|stylist)\\b/.test(value)) return "barber";
 if (/\\b(restaurant|food|cafe|café|eatery|food truck|catering|menu|takeaway|takeout)\\b/.test(value)) return "restaurant";
 if (/\\b(e-?commerce|online shop|online store|shopping website|fashion store|clothing store|product catalogue|product catalog|sell products)\\b/.test(value)) return "ecommerce";
 if (/\\b(clinic|medical practice|doctor|dentist|dental|healthcare|physiotherapy)\\b/.test(value)) return "clinic";
 if (/\\b(real estate|realty|property agency|property listing|house for sale|apartments? for rent)\\b/.test(value)) return "realestate";
 if (/\\b(school|college|academy|university|admissions|education website)\\b/.test(value)) return "school";
 if (/\\b(event|concert|conference|ticketing|tickets|venue booking|wedding planner)\\b/.test(value)) return "events";
 if (/\\b(gym|fitness|personal trainer|fitness studio|yoga studio|workout classes)\\b/.test(value)) return "fitness";
 if (/\\b(portfolio|photographer|creative studio|graphic designer|artist website|freelancer portfolio)\\b/.test(value)) return "portfolio";
 return "generic";
}

export function getWebsiteBlueprint(message = "") {
 const industry=classifyWebsiteIndustry(message);
 return {industry,...INDUSTRIES[industry],sharedCapabilities:SHARED_CAPABILITIES};
}
