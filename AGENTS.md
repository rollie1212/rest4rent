# rest4rent · SEO and public site rules

Apply these rules to public pages, the catalogue, publishing workflow and editorial work. The project is an SSR Node.js app on Railway with PostgreSQL. Read README.md and run the relevant checks before shipping.

## Brand

The approved public name is **rest4rent**. Use exactly this lowercase spelling with the digit 4 in every language, including the wordmark, admin, page titles, Open Graph and structured data. Keep it unchanged unless the owner explicitly requests a rename.

## Search intent and navigation

- Serve Czech at /, Russian at /ru/ and English at /en/. Preserve existing journal URLs. Use one stable, human-readable listing path under /nabidky/ with the language prefix. Freeze its slug on publication. Changing the title, price or status must not silently change a shared link.
- Make the homepage explain both Prague business transfers and apartment sales. Lead with the current inventory. Separate apartments, operating businesses, food service, retail, valuation, editorial and contact journeys. Give each a relevant next step. Keep property IDs attached to enquiries.
- Use real anchors with href, descriptive text and visible breadcrumbs. Cards, related listings and language switches must work without JavaScript. Return complete HTML on direct requests. Never rely on a modal, click handler or fragment for a listing's only URL.
- Give every indexable page one descriptive H1, a distinct localized title and description, a self-canonical URL, reciprocal hreflang links (including x-default), Open Graph image, URL and description. Generate absolute URLs from SITE_URL. Avoid tracking or filter parameters in canonicals.
- Generate sitemap.xml from live public routes. Exclude samples, drafts, archived listings, private endpoints, admin, forms and untranslated duplicates. Use real modification times only. Serve 404 for withdrawn offers, and remove their image access and internal links. Allow search crawlers on public content in robots.txt. Protect private data with authentication and noindex, independently of robots.txt.
- Use escaped JSON-LD matching visible facts. Choose WebSite and RealEstateAgent for rest4rent, Article for editorial content, ItemList for collections, Service for services, Offer for business transfers, RealEstateListing for real property and BreadcrumbList for navigation. Only mark up visible questions and answers. Distinguish the one-time transfer price from monthly rent. Never market a business takeover as ownership of the building.
- Use responsive WebP photos, explicit aspect ratios, descriptive localized alt text and lazy loading below the fold. Explain illustrative imagery. Keep private addresses and financial details out of markup unless approved for publication.

## Editorial standards

- Prioritize original content about buying and selling operating businesses in Prague, especially hospitality. Maintain useful guides for apartment sellers too. Answer the main question first, include practical checks, examples, calculations, pitfalls, visible FAQs, relevant listings and a consultation link. Avoid interchangeable neighbourhood landing pages.
- Treat asking prices, rents, estimates and closed sales as different measures. For reports give the source, period, sample size, calculation and limitations. Reconcile price fields against text across languages. Get expert review for legal content. Never invent broker credentials, reviews, figures, publication dates or contact details.
- Before adding Ukrainian, supply actual translations, forms, CRM handling and reciprocal metadata. Keep new locales out of the sitemap until ready. Confirm the operator, brokerage history, identity, company registration, phone, email and brand relationship before adding them to copy, schema or external profiles.
- When the owner supplies a verified domain, update SITE_URL, redirect the previous Railway host preserving URLs, submit the sitemap in Search Console and Bing Webmaster Tools, and review analytics consent and profile consistency. Do not promise rankings or AI citations.

## Release checks

Run npm test and the isolated PostgreSQL admin-check.mjs flow described in README.md for publishing changes. Check rendered HTML without JS, sitemap, languages, navigation, photo access, mobile layouts, lead handoff, archive exclusions and real production URLs. Keep secrets, lead data, test exports and local credentials out of Git.
