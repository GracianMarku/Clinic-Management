export interface LocalizedText { en: string; sq: string }
export interface PublicDoctor {
  id: string;
  name: string;
  specialty: LocalizedText;
  biography?: LocalizedText;
  photoUrl?: string;
}

// Publish only clinic-approved information here. Empty values show honest placeholders.
// This public configuration must never contain patient data or private Identity records.
export const clinicContent: {
  name: LocalizedText | null;
  phone: string | null;
  email: string | null;
  address: LocalizedText | null;
  openingHours: { label: LocalizedText; hours: string }[];
  mapUrl: string | null;
  socialLinks: { label: string; url: string }[];
  doctors: PublicDoctor[];
} = {
  name: null, phone: null, email: null, address: null,
  openingHours: [], mapUrl: null, socialLinks: [], doctors: [],
};

// Illustrative catalogue. Replace these bilingual entries and set servicesVerified
// only after the clinic confirms the actual services and descriptions.
export const servicesVerified = false;
export interface PublicService {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  detail: LocalizedText;
}
export const publicServices = [
  {
    "id": "consultation",
    "name": {
      "en": "General consultation",
      "sq": "Konsult\u00eb e p\u00ebrgjithshme"
    },
    "description": {
      "en": "A conversation about your concerns, questions, and possible next steps.",
      "sq": "Nj\u00eb bised\u00eb p\u00ebr shqet\u00ebsimet, pyetjet dhe hapat e mundsh\u00ebm."
    },
    "detail": {
      "en": "Example service: an initial discussion of a health concern. The clinic must confirm whether this service is offered and how a visit can be arranged.",
      "sq": "Shembull sh\u00ebrbimi: nj\u00eb bised\u00eb fillestare p\u00ebr nj\u00eb shqet\u00ebsim sh\u00ebndet\u00ebsor. Klinika duhet t\u00eb konfirmoj\u00eb n\u00ebse e ofron k\u00ebt\u00eb sh\u00ebrbim dhe si organizohet vizita."
    }
  },
  {
    "id": "prevention",
    "name": {
      "en": "Preventive care",
      "sq": "Kujdes parandalues"
    },
    "description": {
      "en": "Time to discuss routine health questions and planning ahead.",
      "sq": "Koh\u00eb p\u00ebr pyetje t\u00eb zakonshme sh\u00ebndet\u00ebsore dhe planifikim."
    },
    "detail": {
      "en": "Example service: a discussion of preventive health needs. Specific assessments, eligibility and availability must be confirmed with the clinic.",
      "sq": "Shembull sh\u00ebrbimi: bised\u00eb p\u00ebr nevojat e kujdesit parandalues. Vler\u00ebsimet, kriteret dhe disponueshm\u00ebria duhen konfirmuar me klinik\u00ebn."
    }
  },
  {
    "id": "family",
    "name": {
      "en": "Family healthcare",
      "sq": "Kujdes p\u00ebr familjen"
    },
    "description": {
      "en": "Explore the care options that may be available for your family.",
      "sq": "Eksploroni mund\u00ebsit\u00eb e kujdesit q\u00eb mund t\u00eb ofrohen p\u00ebr familjen tuaj."
    },
    "detail": {
      "en": "Example service: care enquiries for different family members. Please confirm the clinic\u2019s age groups, services and appointment arrangements before visiting.",
      "sq": "Shembull sh\u00ebrbimi: pyetje p\u00ebr kujdesin e an\u00ebtar\u00ebve t\u00eb familjes. Konfirmoni grupmoshat, sh\u00ebrbimet dhe organizimin e termineve p\u00ebrpara vizit\u00ebs."
    }
  },
  {
    "id": "followup",
    "name": {
      "en": "Follow-up visits",
      "sq": "Vizita pasuese"
    },
    "description": {
      "en": "A chance to revisit questions and discuss the next stage of care.",
      "sq": "Mund\u00ebsi p\u00ebr t\u00eb rishikuar pyetjet dhe faz\u00ebn e radh\u00ebs t\u00eb kujdesit."
    },
    "detail": {
      "en": "Example service: a further conversation after an earlier visit. Scheduling and any preparation should be confirmed directly with the clinic.",
      "sq": "Shembull sh\u00ebrbimi: nj\u00eb bised\u00eb e m\u00ebtejshme pas nj\u00eb vizite. Orari dhe p\u00ebrgatitjet duhen konfirmuar drejtp\u00ebrdrejt me klinik\u00ebn."
    }
  }
] as const satisfies readonly PublicService[];
export type ServiceId = (typeof publicServices)[number]["id"];
export const publicNavigation = [
  { path: "/", key: "home" }, { path: "/about", key: "about" },
  { path: "/services", key: "services" }, { path: "/doctors", key: "doctors" },
  { path: "/contact", key: "contact" },
] as const;

export function localized(value: LocalizedText, language: string | undefined): string {
  return language === "sq" ? value.sq : value.en;
}

// Only configured web links can leave the public site. No map/social embeds load by default.
export function webLink(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch { return undefined; }
}

export function phoneLink(): string | undefined {
  const phone = clinicContent.phone?.replace(/[\s().-]/g, "");
  return phone && /^\+?[0-9]{5,15}$/.test(phone) ? `tel:${phone}` : undefined;
}
export function emailLink(): string | undefined {
  const email = clinicContent.email?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${encodeURIComponent(email)}` : undefined;
}
