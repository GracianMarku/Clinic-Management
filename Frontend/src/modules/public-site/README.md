# Public clinic website

## Implementation

The existing React application now has an independent public layout, public navigation and seven page components: Home, About, Services, Doctors, Contact, Appointment Request and Not Found. Styling is scoped to `.public-site`; no dashboard layout or business module was edited. Existing shadcn Buttons, Base UI Dialog, Lucide, React Router and i18next are reused. Routes load on demand to keep the management screens out of the initial public-page download.

Public routes: `/`, `/about`, `/services`, `/doctors`, `/contact`, `/book-appointment`.
The existing `/login` is retained. Internal routes remain `/dashboard`, `/patients`, `/patients/:id`, `/appointments`, `/users`, with their original providers and MainLayout. Successful login still redirects to `/dashboard`.

No public component imports a patient/user API or sends an appointment/contact submission. The booking page is informational and contact-based. With the current empty contact configuration it explicitly says that online requests and confirmed contact details are unavailable. It never claims a request was sent or an appointment was made.

## Clinic configuration

Edit `data/clinicContent.ts`:

- `name`: confirmed brand name in `en` and `sq`; null uses the clearly temporary Clinic/Klinika brand.
- `phone`, `email`: confirmed contact details. Valid configured values enable call/email actions; null values display pending text.
- `address`: confirmed address in both languages.
- `openingHours`: approved label/hour rows. An empty list displays a pending state.
- `mapUrl`: confirmed HTTP(S) directions link. No map or location service is embedded or loaded before configuration.
- `socialLinks`: real labels and HTTP(S) URLs only. Empty configuration produces no social links.
- `doctors`: only approved public names, bilingual specialties/biographies and authorized photos. It must never contain Identity account exports, credentials or patient information. The empty array intentionally shows an honest profile-unavailable state. Configured entries use the prepared profile-card layout.
- `publicServices`: the centralized bilingual sample catalogue. Replace the examples with verified clinic services; select an appropriate icon in ServicesSection when changing service IDs. Set `servicesVerified` only after approval.

General copy, navigation and states are in `translations/en.json` and `translations/al.json`, registered under `publicSite`. The existing `clinic-language` preference is reused. The About introduction and proposed values are explicitly marked as awaiting approval and must also be reviewed before launch. No founding date, accreditation, experience claim, statistic, testimonial or real clinician identity was invented.

## Image provenance

Images are locally stored, sized WebP assets. No visitor request is sent to Unsplash. Hero widths are 640 and 1400 pixels; the secondary photo is 1000 pixels. Together the three images are approximately 255 KiB. Both photographs were visually inspected. Descriptive alt text and stock-photo captions are provided; neither photo is presented as the clinic's actual facilities or staff.

- Clinic corridor: Tasha Kostyuk, https://unsplash.com/photos/empty-hospital-corridor-with-benches-and-doors-Pk-KuizxQv8
- Stethoscope: Hush Naidoo Jade Photography, https://unsplash.com/photos/black-and-gray-stethoscope-yo01Z-9HQAw
- License: https://unsplash.com/license (permits download, modification and commercial use). Downloaded 2026-11-16. Replace with authorized clinic photography when available.

## Backend requirements (no backend changes made)

| Priority | Existing component | Missing capability and why it matters | Recommended follow-up |
| --- | --- | --- | --- |
| Critical | `Controllers/AppointmentController.cs`, `Controllers/PatientController.cs`, `Program.cs`; frontend Login/router/apiClient | JWT validation is configured, but the inspected internal controllers have no authorization attributes or fallback policy. Internal routes have no guards, and Login does not retain/attach its returned token. A public navigation bar cannot secure patient records. | Complete the existing JWT lifecycle and enforce backend authentication and appropriate roles on internal endpoints; then add matching route guards. Do not deploy this application publicly until access control is reviewed. |
| Critical | `Controllers/AuthController.cs`, `Services/Implementations/AuthService.cs` | Registration accepts the requested role and is not protected. This can grant privileged accounts if reachable publicly. | Restrict internal account provisioning to authorized administrators and validate allowed roles server-side. |
| Important | Appointment controller/Create DTO/service | Internal creation needs existing PatientId, DoctorId, exact times and status. It is an internal scheduling operation, not a privacy-safe anonymous request. | Add a separate public request workflow with minimal contact/preferences, validation, consent/retention rules, abuse protection and staff review/confirmation. Keep patient lookup and internal scheduling data private. The public UI must not choose a patient ID or expose the patient list. |
| Important | Appointment entity/service; Identity user/role handling | DoctorId is a string without an Identity relationship or doctor-role verification. No safe public profile endpoint exists. | Validate doctor accounts internally and expose a separate, approved public profile DTO/endpoint containing only publishable name, specialty, biography, authorized photo and optional public identifier. Never return raw Identity users. |
| Important | No contact controller/submission service | There is no verified message-delivery mechanism; a frontend form would otherwise imply delivery without delivering. | Add a validated contact endpoint or explicitly approved real delivery service, with abuse protection, delivery handling and an accurate success/failure contract. Until then use configured call/email actions. |
| Important | Appointment DateTime fields/service/repository | The service compares to UtcNow, but SQL datetime2 responses omit offsets and there is no public availability/confirmation contract. | Define and enforce UTC/offset semantics, clinic timezone, availability and confirmation policy before enabling public scheduling. |
| Optional | No public content endpoint | The website's approved services, clinic details and public profiles are currently configuration-based. | Add a controlled public-content/CMS interface only if staff need updates without a frontend release. Static approved configuration works meanwhile. |

## Verification and limits

- The standard TypeScript/build command is blocked by the existing `LoginPage.tsx:9` TS6133 error: `isLoading` is declared but never read. Login was deliberately left byte-for-byte unchanged. No compiler setting was changed to hide it.
- Strict application type-checking with only unused-local checking disabled and the Node-config type-check pass. A separate standard check identifies the existing Login error.
- The Vite production bundler succeeds. Route-based chunks include the retained internal screens and the new public pages. Existing Vite configuration warnings are outside this task.
- React server rendering checks exercised 14 page/language combinations, 340 rendered navigation links, heading structure, missing-contact states, local image references and the absence of fake submission forms. This verifies rendered markup, not browser interaction or layout.
- Both translation dictionaries have matching keys and interpolation variables. Bilingual service descriptions are centralized in configuration.
- The existing local frontend returned HTTP 200. No public booking/contact API integration is claimed; there is intentionally no submission flow.
- Chrome automation was denied, so desktop/mobile visual checks, keyboard behavior and actual browser navigation remain manual checks. No screenshots or browser tests are claimed.
- Protected backend and existing feature/layout source files were checked against pre-change byte hashes. No backend, database schema, patient record, appointment record or authentication behavior was changed by this task.

## Manual browser checklist

1. Start the existing backend as usual and run `npm run dev` in Frontend. Open the printed local URL: `/` must show the public homepage rather than redirect to Dashboard.
2. Follow header and footer links to About, Services, Doctors and Contact. Each page must have its public header/footer. Follow service Learn More links: the correct service card should scroll below the sticky header.
3. Use Book Appointment in the header, hero, mobile menu and CTA. `/book-appointment` must explain that online requests are unavailable. It must not display a fake form, collect patient information or send requests to internal APIs.
4. With default configuration, verify pending phone/email/address/hours/map details, no active call/email/map/social links, clearly labeled sample services and no fabricated doctor cards. Inspect Network: public navigation must not call `/api/Patient`, `/api/Appointment` or private user APIs.
5. Switch English/Shqip on each public page. Check headings, notices, buttons, service descriptions and footer. Refresh and navigate to an internal page: the saved language preference must persist.
6. Check at 1440, 1024, 768, 390 and 320 CSS pixels. Confirm no horizontal page overflow, readable text, correctly cropped images and a usable mobile menu. Test menu opening, Escape, focus trapping, close-button focus return and navigation after clicking Book Appointment.
7. Navigate using Tab and Shift+Tab. Verify the skip link, visible focus states, language selector, links and menu controls. Enable reduced motion and confirm no required interaction depends on animation.
8. Login must open the original `/login` page. With a legitimate test account, confirm successful login still opens `/dashboard`. Smoke-test Users, Patients CRUD and Appointments CRUD using synthetic records; no changes to those modules were made here.
9. Add real, approved clinic configuration locally when supplied. Verify the call/mail actions and external map/social links; approved public doctor entries must render name, specialty, optional biography/photo and the booking information link. Do not publish synthetic profiles or example contact details.
10. Check direct navigation/refresh on all public paths and an unknown path. The unknown path should show the public 404 page. Configure production hosting to fall back to `index.html` for client-side routes.

Before a real launch, confirm contact details, opening hours, brand, services, About copy, authorized facility photos and clinician profiles, and resolve the access-control issues above.
